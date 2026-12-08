import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCompanyQuotes,
  searchApi,
  type CompanyQuote,
  type SearchHit,
} from "./api";
import {
  formatFinanceAmount,
  formatMarketCap,
  formatPct,
  formatPrice,
  formatRate,
  formatTime,
  formatYoy,
  type DisplayCurrency,
} from "./format";
import {
  addListingToWatchlist,
  loadWatchlist,
  removeFromWatchlist,
  resetWatchlist,
  type WatchItem,
} from "./watchlist";

type SortKey = "marketCap" | "changePct";

type CardItem = CompanyQuote & {
  displayName: string;
  status: "ready" | "loading" | "missing";
};

function pctClass(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct) || pct === 0) return "pct flat";
  return pct > 0 ? "pct up" : "pct down";
}

function displayCap(item: CardItem, currency: DisplayCurrency): number | null {
  return currency === "CNY" ? item.marketCapCny : item.marketCapUsd;
}

function boardLabel(board?: string): string {
  switch ((board || "").toUpperCase()) {
    case "A":
      return "A股";
    case "H":
      return "H股";
    case "US":
      return "美股";
    case "HK":
      return "港股";
    default:
      return board || "";
  }
}

export default function App() {
  const [watchlist, setWatchlist] = useState<WatchItem[]>(() => loadWatchlist());
  const [currency, setCurrency] = useState<DisplayCurrency>("CNY");
  const [quotes, setQuotes] = useState<CompanyQuote[]>([]);
  const [rates, setRates] = useState<{ usdCny: number; hkdCny: number } | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("marketCap");
  const lastGood = useRef<{
    quotes: CompanyQuote[];
    rates: { usdCny: number; hkdCny: number } | null;
    updatedAt: string | null;
  } | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const watchMap = useMemo(() => {
    const m = new Map<string, WatchItem>();
    for (const w of watchlist) {
      m.set(w.id, w);
      for (const l of w.listings) m.set(l.secid.toUpperCase(), w);
    }
    return m;
  }, [watchlist]);

  const quoteMap = useMemo(() => {
    const m = new Map<string, CompanyQuote>();
    for (const q of quotes) m.set(q.id, q);
    return m;
  }, [quotes]);

  async function loadQuotes(list: WatchItem[]) {
    if (list.length === 0) {
      setQuotes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchCompanyQuotes(list);
      setQuotes(data.items);
      setRates(data.rates);
      setUpdatedAt(data.updatedAt);
      setError(null);
      lastGood.current = {
        quotes: data.items,
        rates: data.rates,
        updatedAt: data.updatedAt,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "行情拉取失败";
      if (lastGood.current) {
        setQuotes(lastGood.current.quotes);
        setRates(lastGood.current.rates);
        setUpdatedAt(lastGood.current.updatedAt);
        setError(`${message}（显示上次成功结果）`);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadQuotes(watchlist);
    const timer = window.setInterval(() => {
      void loadQuotes(watchlist);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [watchlist]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      setSearchError(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const items = await searchApi(q);
        setHits(items);
        setSearchError(items.length === 0 ? "没有找到匹配的股票" : null);
        setSearchOpen(true);
      } catch (err) {
        setHits([]);
        setSearchError(err instanceof Error ? err.message : "搜索失败");
        setSearchOpen(true);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!searchBoxRef.current?.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const cards = useMemo(() => {
    const list: CardItem[] = watchlist.map((w) => {
      const q = quoteMap.get(w.id);
      if (q) {
        return {
          ...q,
          displayName: w.name || q.name,
          status: q.listings.length > 0 ? "ready" : "missing",
        };
      }
      return {
        id: w.id,
        name: w.name,
        displayName: w.name,
        aggregate: w.aggregate,
        primarySecid: w.primarySecid,
        marketCapCny: null,
        marketCapUsd: null,
        changePct: null,
        listings: [],
        fundamentals: null,
        note: null,
        missing: [],
        status: "loading",
      };
    });

    list.sort((a, b) => {
      if (sortKey === "changePct") {
        return (b.changePct ?? -Infinity) - (a.changePct ?? -Infinity);
      }
      return (displayCap(b, currency) ?? -1) - (displayCap(a, currency) ?? -1);
    });
    return list;
  }, [watchlist, quoteMap, sortKey, currency]);

  const maxCap = useMemo(() => {
    let m = 0;
    for (const item of cards) {
      const v = displayCap(item, currency);
      if (v !== null && v > m) m = v;
    }
    return m || 1;
  }, [cards, currency]);

  function handleAdd(hit: SearchHit) {
    setWatchlist((list) => addListingToWatchlist(list, hit));
    setQuery("");
    setHits([]);
    setSearchOpen(false);
  }

  function handleRemove(id: string) {
    setWatchlist((list) => removeFromWatchlist(list, id));
  }

  function handleReset() {
    setWatchlist(resetWatchlist());
  }

  function focusSearch() {
    searchInputRef.current?.focus();
    searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function isAdded(secid: string): boolean {
    return watchMap.has(secid.toUpperCase());
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div>
            <h1>新能源车企市值对比</h1>
            <p>以人民币为主；A+H 按股本累计，同股港美不重复加总。悬停查看营收与现金流。</p>
          </div>
          <div className="toolbar">
            <div className="chip-group" role="group" aria-label="币种">
              <button
                type="button"
                className={`chip ${currency === "CNY" ? "active" : ""}`}
                onClick={() => setCurrency("CNY")}
              >
                人民币
              </button>
              <button
                type="button"
                className={`chip ${currency === "USD" ? "active" : ""}`}
                onClick={() => setCurrency("USD")}
              >
                美元
              </button>
            </div>
            <div className="chip-group" role="group" aria-label="排序">
              <button
                type="button"
                className={`chip ${sortKey === "marketCap" ? "active" : ""}`}
                onClick={() => setSortKey("marketCap")}
              >
                按多地累计
              </button>
              <button
                type="button"
                className={`chip ${sortKey === "changePct" ? "active" : ""}`}
                onClick={() => setSortKey("changePct")}
              >
                按涨跌
              </button>
            </div>
            <button type="button" className="btn" onClick={() => void loadQuotes(watchlist)} disabled={loading}>
              {loading ? "刷新中…" : "刷新"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              恢复默认
            </button>
          </div>
        </div>

        <div className="search-wrap" ref={searchBoxRef}>
          <input
            ref={searchInputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (hits.length || searchError) setSearchOpen(true);
            }}
            placeholder="搜索名称 / 代码 / 拼音，添加企业卡片"
            aria-label="搜索并添加企业卡片"
            autoComplete="off"
          />
          {searchOpen && (hits.length > 0 || searchError) && (
            <div className="search-dropdown">
              {hits.map((hit) => {
                const added = isAdded(hit.secid);
                return (
                  <button
                    key={hit.secid}
                    type="button"
                    className="search-item"
                    disabled={added}
                    onClick={() => handleAdd(hit)}
                  >
                    <span>
                      <span className="name">{hit.name}</span>
                      <span className="sub">
                        {" "}
                        {hit.code} · {hit.market}
                      </span>
                    </span>
                    <span className="sub">{added ? "已添加" : "添加卡片"}</span>
                  </button>
                );
              })}
              {hits.length === 0 && searchError && <div className="search-empty">{searchError}</div>}
            </div>
          )}
          {searchError && !searchOpen && <p className="search-error">{searchError}</p>}
        </div>

        <div className="meta">
          <span>
            更新时间 <strong>{formatTime(updatedAt)}</strong>
          </span>
          {rates && (
            <span>
              汇率 USD/CNY <strong>{formatRate(rates.usdCny)}</strong> · HKD/CNY{" "}
              <strong>{formatRate(rates.hkdCny)}</strong>
            </span>
          )}
          <span>
            卡片 <strong>{watchlist.length}</strong> 张
          </span>
        </div>
      </header>

      {error && <div className="status error">{error}</div>}

      {watchlist.length === 0 ? (
        <section className="empty-board">
          <p>还没有企业卡片。搜索添加，或恢复默认名单。</p>
          <div className="empty-actions">
            <button type="button" className="btn" onClick={focusSearch}>
              去添加
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              恢复默认
            </button>
          </div>
        </section>
      ) : (
        <section className="card-grid" aria-label="企业市值卡片">
          {cards.map((item, index) => {
            const cap = displayCap(item, currency);
            const width = cap === null ? 0 : Math.max(8, (cap / maxCap) * 100);
            const multi = item.listings.length > 1;
            const fin = item.fundamentals;
            return (
              <article
                className={`flip-card ${item.status !== "ready" ? "is-pending" : ""}`}
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest(".card-remove")) return;
                  (e.currentTarget as HTMLElement).classList.toggle("is-flipped");
                }}
              >
                <div className="flip-inner">
                  <div className="flip-face flip-front company-card">
                    <header className="card-head">
                      <div>
                        <h2 className="card-name">{item.displayName}</h2>
                        <p className="card-sub">
                          {multi
                            ? item.listings.map((l) => boardLabel(l.board) || l.market).join(" + ")
                            : `${item.listings[0]?.code ?? ""} · ${item.listings[0]?.market ?? ""}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="card-remove"
                        onClick={() => handleRemove(item.id)}
                        aria-label={`删除 ${item.displayName} 卡片`}
                        title="删除卡片"
                      >
                        ×
                      </button>
                    </header>

                    <div className="card-cap">
                      {item.status === "loading"
                        ? "加载中…"
                        : item.status === "missing"
                          ? "暂无行情"
                          : formatMarketCap(cap, currency)}
                    </div>
                    {multi && (
                      <div className="card-badge">
                        {item.aggregate === "ah"
                          ? "A+H 多地累计"
                          : item.aggregate === "sum"
                            ? "多地市值相加"
                            : "同股多地 · 不重复累计"}
                      </div>
                    )}

                    {item.listings.map((listing) => {
                      const listingCap =
                        currency === "CNY" ? listing.marketCapCny : listing.marketCapUsd;
                      return (
                        <div className="listing-block" key={listing.secid}>
                          <div className="card-row">
                            <span>
                              {boardLabel(listing.board) || listing.market}
                              <span className="card-row-code"> {listing.code}</span>
                            </span>
                            <strong>
                              {formatPrice(listing.price, listing.currency)}
                              <span className={pctClass(listing.changePct)}>
                                {" "}
                                {formatPct(listing.changePct)}
                              </span>
                            </strong>
                          </div>
                          <div className="card-row listing-cap">
                            <span>当地市值</span>
                            <strong>{formatMarketCap(listingCap, currency)}</strong>
                          </div>
                        </div>
                      );
                    })}

                    {item.listings.length === 0 && (
                      <div className="card-row">
                        <span>行情</span>
                        <strong>—</strong>
                      </div>
                    )}

                    <div className="card-track" aria-hidden>
                      <div className="card-fill" style={{ width: `${width}%` }} />
                    </div>
                    <p className="card-hint">悬停查看营收 / 现金流</p>
                  </div>

                  <div className="flip-face flip-back company-card">
                    <header className="card-head">
                      <div>
                        <h2 className="card-name">{item.displayName}</h2>
                        <p className="card-sub">
                          {fin?.reportLabel || "财务数据"}
                          {fin?.reportDate ? ` · ${fin.reportDate}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="card-remove"
                        onClick={() => handleRemove(item.id)}
                        aria-label={`删除 ${item.displayName} 卡片`}
                        title="删除卡片"
                      >
                        ×
                      </button>
                    </header>

                    {fin ? (
                      <>
                        <div className="card-row">
                          <span>营业收入</span>
                          <strong>
                            {formatFinanceAmount(fin.revenue, fin.currency, currency, rates)}
                          </strong>
                        </div>
                        <div className="card-row">
                          <span>营收同比</span>
                          <strong className={pctClass(
                            fin.revenueYoy === null
                              ? null
                              : Math.abs(fin.revenueYoy) <= 3
                                ? fin.revenueYoy * 100
                                : fin.revenueYoy,
                          )}>
                            {formatYoy(fin.revenueYoy)}
                          </strong>
                        </div>
                        <div className="card-row">
                          <span>经营现金流</span>
                          <strong>
                            {formatFinanceAmount(
                              fin.operatingCashFlow,
                              fin.currency,
                              currency,
                              rates,
                            )}
                          </strong>
                        </div>
                        <div className="card-row">
                          <span>归母净利润</span>
                          <strong>
                            {formatFinanceAmount(fin.netProfit, fin.currency, currency, rates)}
                          </strong>
                        </div>
                        <p className="card-note">
                          口径优先国内上市地财报；金额已按当前币种换算。
                        </p>
                      </>
                    ) : (
                      <p className="card-note card-note-lg">暂无财报数据，稍后再试或检查上市代码。</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

        </section>
      )}

      <footer className="footer">
        数据来自东方财富公开行情与财报接口，可能有延迟。A+H 按两地股本分别计价；港美等同股两地只取主上市地市值，避免重复。仅供对比，不构成投资建议。
      </footer>
    </div>
  );
}
