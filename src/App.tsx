import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchActivityApi,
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
  actionLabel,
  loadActivity,
  recordActivity,
  type ActivityEvent,
} from "./activity";
import {
  BRAND_LEDGER,
  QUADRANT_META,
  brandPlotPos,
  brandQuadrant,
  type BrandEntry,
} from "./brandLedger";
import { FinanceRadar } from "./FinanceRadar";
import {
  addListingToWatchlist,
  loadWatchlist,
  removeFromWatchlist,
  resetWatchlist,
  type WatchItem,
} from "./watchlist";

type SortKey = "marketCap" | "changePct" | "revenue";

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

/** 营收统一换算为人民币，便于跨币种排序 */
function revenueCny(
  item: CardItem,
  rates: { usdCny: number; hkdCny: number } | null,
): number | null {
  const fin = item.fundamentals;
  if (!fin || fin.revenue === null || !Number.isFinite(fin.revenue)) return null;
  if (fin.currency === "USD") return fin.revenue * (rates?.usdCny ?? 7);
  if (fin.currency === "HKD") return fin.revenue * (rates?.hkdCny ?? 0.9);
  return fin.revenue;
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

function displayIp(ip?: string): string {
  if (!ip) return "";
  return ip.replace(/^::ffff:/, "");
}

export default function App() {
  const [watchlist, setWatchlist] = useState<WatchItem[]>(() => loadWatchlist());
  const [currency, setCurrency] = useState<DisplayCurrency>("CNY");
  const [quotes, setQuotes] = useState<CompanyQuote[]>([]);
  const [rates, setRates] = useState<{ usdCny: number; hkdCny: number } | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("marketCap");
  const [activity, setActivity] = useState<ActivityEvent[]>(() => loadActivity());
  const [showActivity, setShowActivity] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [showLedger, setShowLedger] = useState(false);
  const [ledgerFocus, setLedgerFocus] = useState<BrandEntry | null>(null);
  const ledgerEntries = BRAND_LEDGER;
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
      return;
    }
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
      if (sortKey === "revenue") {
        return (revenueCny(b, rates) ?? -1) - (revenueCny(a, rates) ?? -1);
      }
      return (displayCap(b, currency) ?? -1) - (displayCap(a, currency) ?? -1);
    });
    return list;
  }, [watchlist, quoteMap, sortKey, currency, rates]);

  function handleAdd(hit: SearchHit) {
    setWatchlist((list) => {
      if (list.some((item) => item.listings.some((l) => l.secid.toUpperCase() === hit.secid.toUpperCase()))) {
        return list;
      }
      const next = addListingToWatchlist(list, hit);
      recordActivity("add", {
        targetId: hit.secid,
        targetName: hit.name,
        detail: `${hit.code} · ${hit.market}`,
      });
      setActivity(loadActivity());
      return next;
    });
    setQuery("");
    setHits([]);
    setSearchOpen(false);
  }

  function handleRemove(id: string) {
    setWatchlist((list) => {
      const target = list.find((item) => item.id === id);
      const next = removeFromWatchlist(list, id);
      if (target) {
        recordActivity("remove", {
          targetId: target.id,
          targetName: target.name,
          detail: target.listings.map((l) => l.code).join(" / "),
        });
        setActivity(loadActivity());
      }
      return next;
    });
  }

  function handleReset() {
    recordActivity("reset", { detail: "恢复默认汽车集团名单" });
    setActivity(loadActivity());
    setWatchlist(resetWatchlist());
  }

  async function openActivityModal() {
    setShowActivity(true);
    setActivityLoading(true);
    setActivityError(null);
    try {
      const items = await fetchActivityApi(80);
      const mapped: ActivityEvent[] = items.map((e) => ({
        id: e.id,
        at: e.at,
        action: (e.action === "add" || e.action === "remove" || e.action === "reset"
          ? e.action
          : "add") as ActivityEvent["action"],
        targetId: e.targetId,
        targetName: e.targetName,
        detail: e.detail,
        ip: e.ip,
      }));
      setActivity(mapped.length > 0 ? mapped : loadActivity());
    } catch (err) {
      setActivity(loadActivity());
      setActivityError(err instanceof Error ? err.message : "服务端记录读取失败，已显示本地记录");
    } finally {
      setActivityLoading(false);
    }
  }

  function closeActivityModal() {
    setShowActivity(false);
  }

  useEffect(() => {
    if (!showActivity) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeActivityModal();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showActivity]);

  useEffect(() => {
    if (!showLedger) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setShowLedger(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showLedger]);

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
            <h1>车企市值排行榜</h1>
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
              <button
                type="button"
                className={`chip ${sortKey === "revenue" ? "active" : ""}`}
                onClick={() => setSortKey("revenue")}
              >
                按营收
              </button>
            </div>
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              恢复默认
            </button>
            <button
              type="button"
              className={`btn btn-ghost ${showLedger ? "active" : ""}`}
              onClick={() => setShowLedger(true)}
            >
              生死簿
            </button>
            <button
              type="button"
              className={`btn btn-ghost ${showActivity ? "active" : ""}`}
              onClick={() => void openActivityModal()}
            >
              操作记录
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

      {showLedger && (
        <div
          className="modal-backdrop ledger-backdrop"
          role="presentation"
          onClick={() => {
            setShowLedger(false);
            setLedgerFocus(null);
          }}
        >
          <div
            className="modal-dialog ledger-modal"
            role="dialog"
            aria-modal="true"
            aria-label="汽车品牌生死簿"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="ledger-head">
              <div className="ledger-brand">
                <span className="ledger-seal" aria-hidden>
                  簿
                </span>
                <div>
                  <h2>汽车品牌生死簿</h2>
                  <p>横轴自我造血，纵轴资金链韧性</p>
                </div>
              </div>
              <button
                type="button"
                className="ledger-close"
                onClick={() => {
                  setShowLedger(false);
                  setLedgerFocus(null);
                }}
              >
                关闭
              </button>
            </header>

            <div className="ledger-stage">
              <div className="ledger-map" role="img" aria-label="四象限：造血能力与资金链韧性">
                <div className="ledger-quad q-alms">
                  <span className="ledger-quad-title">{QUADRANT_META.alms.title}</span>
                </div>
                <div className="ledger-quad q-west">
                  <span className="ledger-quad-title">{QUADRANT_META.west.title}</span>
                </div>
                <div className="ledger-quad q-nether">
                  <span className="ledger-quad-title">{QUADRANT_META.nether.title}</span>
                </div>
                <div className="ledger-quad q-band">
                  <span className="ledger-quad-title">{QUADRANT_META.band.title}</span>
                </div>
                <img
                  className="ledger-worlds"
                  src="/ledger/worlds.jpg"
                  alt=""
                  aria-hidden
                />
                <div className="ledger-axis-x" aria-hidden />
                <div className="ledger-axis-y" aria-hidden />
                <span className="ledger-cap ledger-cap-x" aria-hidden>
                  自我造血 →
                </span>
                <span className="ledger-cap ledger-cap-y" aria-hidden>
                  资金链韧性
                </span>

                <div className="ledger-plot">
                {ledgerEntries.map((b) => {
                  const pos = brandPlotPos(b);
                  const q = brandQuadrant(b);
                  const active = ledgerFocus?.id === b.id;
                  const motionHash = [...b.id].reduce((a, c) => a + c.charCodeAt(0), 0);
                  const fallDelay =
                    b.fate === "dead" ? `${(motionHash % 14) * 0.09}s` : undefined;
                  const floatDelay =
                    b.fate === "alive" ? `${(motionHash % 11) * 0.35}s` : undefined;
                  const floatDur =
                    b.fate === "alive" ? `${5.5 + (motionHash % 5) * 0.45}s` : undefined;
                  /* 从右上角出发，略作错位，避免完全重叠 */
                  const fromX = 88 + (motionHash % 7);
                  const fromY = 86 + ((motionHash >> 2) % 7);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`ledger-dot ${b.fate} q-${q} ${active ? "is-active" : ""}`}
                      style={{
                        left: `${pos.x}%`,
                        bottom: `${pos.y}%`,
                        ...(b.fate === "dead"
                          ? {
                              ["--fall-delay" as string]: fallDelay,
                              ["--fall-from-x" as string]: `${fromX}%`,
                              ["--fall-from-y" as string]: `${fromY}%`,
                              ["--fall-to-x" as string]: `${pos.x}%`,
                              ["--fall-to-y" as string]: `${pos.y}%`,
                            }
                          : {
                              ["--float-delay" as string]: floatDelay,
                              ["--float-dur" as string]: floatDur,
                            }),
                      }}
                      title={`${b.name} · 造血 ${b.hematopoiesis} · 韧性 ${b.resilience}`}
                      onClick={() => setLedgerFocus(b)}
                    >
                      <span className="ledger-dot-name">{b.name}</span>
                    </button>
                  );
                })}
                </div>
              </div>

            {ledgerFocus && (
              <aside className={`ledger-focus ${ledgerFocus.fate}`}>
                <span className={`ledger-tag ${ledgerFocus.fate}`}>
                  {ledgerFocus.fate === "dead" ? "已故" : "仍在"}
                </span>
                <div className="ledger-focus-body">
                  <div className="ledger-focus-top">
                    <strong>{ledgerFocus.name}</strong>
                    <span className="ledger-year">{ledgerFocus.year ?? "在营"}</span>
                    <span className="ledger-focus-quad">
                      {QUADRANT_META[brandQuadrant(ledgerFocus)].title}
                    </span>
                  </div>
                  <p className="ledger-note">{ledgerFocus.note}</p>
                </div>
              </aside>
            )}
            </div>
          </div>
        </div>
      )}

      {showActivity && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={closeActivityModal}
        >
          <div
            className="modal-dialog activity-modal"
            role="dialog"
            aria-modal="true"
            aria-label="操作记录"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal-head">
              <div>
                <h2>操作记录</h2>
                <p>添加 / 删除会同步到服务端，并记录访问 IP。</p>
              </div>
              <button type="button" className="card-remove" onClick={closeActivityModal} aria-label="关闭">
                ×
              </button>
            </header>
            {activityError && <p className="activity-empty">{activityError}</p>}
            {activityLoading ? (
              <p className="activity-empty">加载中…</p>
            ) : activity.length === 0 ? (
              <p className="activity-empty">暂无操作记录</p>
            ) : (
              <ul className="activity-list">
                {activity.slice(0, 50).map((e) => (
                  <li key={e.id}>
                    <span className={`activity-tag ${e.action}`}>{actionLabel(e.action)}</span>
                    <span className="activity-name">{e.targetName || "—"}</span>
                    <span className="activity-detail">
                      {[e.detail, displayIp(e.ip) ? `IP ${displayIp(e.ip)}` : null]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                    <time dateTime={e.at}>{formatTime(e.at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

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
                      <div className="card-title-row">
                        <span
                          className={`rank-badge rank-${Math.min(index + 1, 4)}`}
                          aria-label={`第 ${index + 1} 名`}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <h2 className="card-name">{item.displayName}</h2>
                          <p className="card-sub">
                            {multi
                              ? item.listings.map((l) => boardLabel(l.board) || l.market).join(" + ")
                              : `${item.listings[0]?.code ?? ""} · ${item.listings[0]?.market ?? ""}`}
                          </p>
                        </div>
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
                    <div
                      className={`card-badge ${multi ? "" : "is-empty"}`}
                      aria-hidden={!multi}
                    >
                      {multi
                        ? item.aggregate === "ah"
                          ? "A+H 多地累计"
                          : item.aggregate === "sum"
                            ? "多地市值相加"
                            : "同股多地 · 不重复累计"
                        : "占位"}
                    </div>

                    <div className="card-row card-revenue">
                      <span>营收{fin?.reportLabel ? ` · ${fin.reportLabel}` : ""}</span>
                      <strong>
                        {fin
                          ? formatFinanceAmount(fin.revenue, fin.currency, currency, rates)
                          : "—"}
                        {fin && (
                          <span
                            className={pctClass(
                              fin.revenueYoy === null
                                ? null
                                : Math.abs(fin.revenueYoy) <= 3
                                  ? fin.revenueYoy * 100
                                  : fin.revenueYoy,
                            )}
                          >
                            {" "}
                            {formatYoy(fin.revenueYoy)}
                          </span>
                        )}
                      </strong>
                    </div>

                    <div className="card-listings">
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
                    </div>
                    <FinanceRadar fin={fin} />
                  </div>

                  <div className="flip-face flip-back company-card">
                    <header className="card-head">
                      <div className="card-title-row">
                        <span
                          className={`rank-badge rank-${Math.min(index + 1, 4)}`}
                          aria-label={`第 ${index + 1} 名`}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <h2 className="card-name">{item.displayName}</h2>
                          <p className="card-sub">
                            {fin?.reportLabel || "财务数据"}
                            {fin?.reportDate ? ` · ${fin.reportDate}` : ""}
                          </p>
                        </div>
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
