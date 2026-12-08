import {
  ALLOWED_MARKETS,
  MAX_LISTINGS,
  currencyOfSecid,
  marketLabel,
  toSecucode,
  type AggregateMode,
  type MarketCurrency,
} from "../src/companies.ts";
import { fetchEquityShares } from "./equity.ts";
import {
  fetchFundamentals,
  pickFinanceSecid,
  type Fundamentals,
} from "./finance.ts";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const REFERER = "https://quote.eastmoney.com/";
const UT = "b2884a393a59ad64002292a3e90d46a5";
const CACHE_TTL_MS = 30_000;

const FX_SECIDS = ["133.USDCNH", "133.HKDCNH"] as const;

export interface QuoteItem {
  secid: string;
  code: string;
  name: string;
  market: string;
  currency: MarketCurrency;
  price: number | null;
  changePct: number | null;
  marketCapNative: number | null;
  marketCapCny: number | null;
  marketCapUsd: number | null;
  quoteTime: number | null;
}

export interface ListingQuote extends QuoteItem {
  board?: string;
}

export interface CompanyQuote {
  id: string;
  name: string;
  aggregate: AggregateMode;
  primarySecid: string;
  marketCapCny: number | null;
  marketCapUsd: number | null;
  changePct: number | null;
  listings: ListingQuote[];
  fundamentals: Fundamentals | null;
  note: string | null;
  missing: string[];
}

export interface QuotesResponse {
  updatedAt: string;
  rates: { usdCny: number; hkdCny: number };
  items: QuoteItem[];
  missing: string[];
}

export interface CompanyQuotesResponse {
  updatedAt: string;
  rates: { usdCny: number; hkdCny: number };
  items: CompanyQuote[];
}

export interface CompanyRequest {
  id: string;
  name: string;
  primarySecid: string;
  aggregate: AggregateMode;
  listings: Array<{ secid: string; code?: string; market?: string; board?: string }>;
}

interface CacheEntry {
  expires: number;
  data: QuotesResponse;
}

const cache = new Map<string, CacheEntry>();

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "-" || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseSecids(raw: string | null): string[] {
  if (!raw?.trim()) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const secid = part.trim();
    if (!secid) continue;
    const market = secid.split(".")[0];
    if (!ALLOWED_MARKETS.has(market)) continue;
    if (!/^\d+\.[A-Za-z0-9]+$/.test(secid)) continue;
    const key = secid.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(secid);
    if (out.length >= MAX_LISTINGS) break;
  }
  return out;
}

const QUOTE_HOSTS = [
  "https://push2.eastmoney.com",
  "https://push2delay.eastmoney.com",
  "https://82.push2.eastmoney.com",
  "https://push2.eastmoney.cn",
] as const;

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Referer: REFERER,
      Accept: "application/json, text/plain, */*",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new Error(`上游 HTTP ${res.status}`);
  }
  return res.json();
}

function parseUlistDiff(json: {
  data?: { diff?: Record<string, unknown>[] | Record<string, Record<string, unknown>> };
}): Record<string, unknown>[] {
  const diff = json?.data?.diff;
  if (Array.isArray(diff)) return diff;
  if (diff) return Object.values(diff);
  return [];
}

async function fetchEastmoneyUlistChunk(secids: string[]): Promise<Map<string, Record<string, unknown>>> {
  const map = new Map<string, Record<string, unknown>>();
  if (secids.length === 0) return map;

  const path =
    `/api/qt/ulist.np/get?fltt=2&invt=2` +
    `&fields=f2,f3,f12,f13,f14,f20,f124` +
    `&secids=${encodeURIComponent(secids.join(","))}` +
    `&ut=${UT}&np=1&pi=0&pz=${secids.length}`;

  let lastError: unknown;
  for (const host of QUOTE_HOSTS) {
    try {
      const json = (await fetchJson(`${host}${path}`)) as {
        data?: { diff?: Record<string, unknown>[] | Record<string, Record<string, unknown>> };
      };
      const rows = parseUlistDiff(json);
      for (const row of rows) {
        const code = String(row.f12 ?? "");
        const market = Number(row.f13);
        if (!code || !Number.isFinite(market)) continue;
        map.set(`${market}.${code}`, row);
        map.set(`${market}.${code.toUpperCase()}`, row);
      }
      return map;
    } catch (err) {
      lastError = err;
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`行情拉取失败（${detail}）`);
}

async function fetchEastmoneyUlist(secids: string[]): Promise<Map<string, Record<string, unknown>>> {
  const map = new Map<string, Record<string, unknown>>();
  if (secids.length === 0) return map;

  // 分批，避免 URL 过长 / 单次超时
  const chunkSize = 40;
  for (let i = 0; i < secids.length; i += chunkSize) {
    const chunk = secids.slice(i, i + chunkSize);
    const part = await fetchEastmoneyUlistChunk(chunk);
    for (const [k, v] of part) map.set(k, v);
  }
  return map;
}

async function fetchFallbackRates(): Promise<{ usdCny: number; hkdCny: number }> {
  const url = "https://open.er-api.com/v6/latest/USD";
  const json = (await fetchJson(url)) as {
    rates?: { CNY?: number; HKD?: number };
  };
  const usdCny = json.rates?.CNY;
  const usdHkd = json.rates?.HKD;
  if (!usdCny || !usdHkd) {
    throw new Error("汇率接口缺少 CNY/HKD");
  }
  return { usdCny, hkdCny: usdCny / usdHkd };
}

async function fetchRates(): Promise<{ usdCny: number; hkdCny: number }> {
  try {
    const rows = await fetchEastmoneyUlist([...FX_SECIDS]);
    const usd = rows.get("133.USDCNH");
    const hkd = rows.get("133.HKDCNH");
    const usdCny = num(usd?.f2);
    const hkdCny = num(hkd?.f2);
    if (usdCny && hkdCny && usdCny > 0 && hkdCny > 0) {
      return { usdCny, hkdCny };
    }
  } catch {
    // fall through
  }
  return fetchFallbackRates();
}

function toCny(native: number, currency: MarketCurrency, rates: { usdCny: number; hkdCny: number }): number {
  if (currency === "CNY") return native;
  if (currency === "USD") return native * rates.usdCny;
  return native * rates.hkdCny;
}

function lookupRow(
  rows: Map<string, Record<string, unknown>>,
  secid: string,
): Record<string, unknown> | undefined {
  return rows.get(secid) ?? rows.get(secid.toUpperCase());
}

function rowToQuote(secid: string, row: Record<string, unknown>, rates: { usdCny: number; hkdCny: number }): QuoteItem {
  const currency = currencyOfSecid(secid);
  const marketCapNative = num(row.f20);
  const marketCapCny =
    marketCapNative === null ? null : toCny(marketCapNative, currency, rates);
  const marketCapUsd = marketCapCny === null ? null : marketCapCny / rates.usdCny;
  return {
    secid,
    code: String(row.f12 ?? secid.split(".")[1] ?? ""),
    name: String(row.f14 ?? secid),
    market: marketLabel(secid),
    currency,
    price: num(row.f2),
    changePct: num(row.f3),
    marketCapNative,
    marketCapCny,
    marketCapUsd,
    quoteTime: num(row.f124),
  };
}

/** 东财 secid → 腾讯行情代码 */
function toTencentSymbol(secid: string): string | null {
  const [m, code] = secid.split(".");
  if (!code) return null;
  if (m === "0") return `sz${code}`;
  if (m === "1") return `sh${code}`;
  if (m === "116") return `hk${code.padStart(5, "0")}`;
  if (m === "105" || m === "106" || m === "107") return `us${code.toUpperCase()}`;
  return null;
}

/** 腾讯财经备用行情（云服务器上东财 push2 常不可达） */
async function fetchTencentQuotes(
  secids: string[],
  rates: { usdCny: number; hkdCny: number },
): Promise<Map<string, QuoteItem>> {
  const out = new Map<string, QuoteItem>();
  if (secids.length === 0) return out;

  const pairs: Array<{ secid: string; symbol: string }> = [];
  for (const secid of secids) {
    const symbol = toTencentSymbol(secid);
    if (symbol) pairs.push({ secid, symbol });
  }
  if (pairs.length === 0) return out;

  const chunkSize = 60;
  for (let i = 0; i < pairs.length; i += chunkSize) {
    const chunk = pairs.slice(i, i + chunkSize);
    const url = `https://qt.gtimg.cn/q=${chunk.map((p) => p.symbol).join(",")}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Referer: "https://finance.qq.com/",
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`腾讯行情 HTTP ${res.status}`);
    const text = await res.text();
    const bySymbol = new Map(chunk.map((p) => [p.symbol.toLowerCase(), p.secid]));

    for (const line of text.split("\n")) {
      const m = line.match(/^v_([^=]+)="(.*)";?\s*$/);
      if (!m) continue;
      const symbol = m[1].toLowerCase();
      const secid = bySymbol.get(symbol);
      if (!secid) continue;
      const f = m[2].split("~");
      const price = num(f[3]);
      const changePct = num(f[32]);
      // 总市值字段多为「亿」本地货币
      const mvYi = num(f[45]) ?? num(f[44]);
      const currency = currencyOfSecid(secid);
      const marketCapNative = mvYi === null ? null : mvYi * 1e8;
      const marketCapCny =
        marketCapNative === null ? null : toCny(marketCapNative, currency, rates);
      const marketCapUsd = marketCapCny === null ? null : marketCapCny / rates.usdCny;
      out.set(secid.toUpperCase(), {
        secid,
        code: String(f[2] || secid.split(".")[1] || ""),
        name: String(f[1] || secid),
        market: marketLabel(secid),
        currency,
        price,
        changePct,
        marketCapNative,
        marketCapCny,
        marketCapUsd,
        quoteTime: null,
      });
    }
  }
  return out;
}

export async function getQuotes(secids: string[]): Promise<QuotesResponse> {
  const key = secids.map((s) => s.toUpperCase()).sort().join(",");
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) {
    return hit.data;
  }

  const rates = await fetchRates();
  let rows = new Map<string, Record<string, unknown>>();
  try {
    rows = await fetchEastmoneyUlist(secids);
  } catch (err) {
    console.warn("[quotes] 东财行情失败，尝试腾讯备用:", err instanceof Error ? err.message : err);
  }

  const items: QuoteItem[] = [];
  const missing: string[] = [];
  const needFallback: string[] = [];

  for (const secid of secids) {
    const row = lookupRow(rows, secid);
    if (!row) {
      needFallback.push(secid);
      continue;
    }
    items.push(rowToQuote(secid, row, rates));
  }

  if (needFallback.length > 0) {
    try {
      const fallback = await fetchTencentQuotes(needFallback, rates);
      for (const secid of needFallback) {
        const q = fallback.get(secid.toUpperCase());
        if (q) items.push(q);
        else missing.push(secid);
      }
    } catch (err) {
      console.warn("[quotes] 腾讯备用失败:", err instanceof Error ? err.message : err);
      missing.push(...needFallback);
    }
  }

  if (items.length === 0 && secids.length > 0) {
    throw new Error("行情拉取失败：东财与腾讯备用均不可用");
  }

  const data: QuotesResponse = {
    updatedAt: new Date().toISOString(),
    rates,
    items,
    missing,
  };
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, data });
  return data;
}

async function aggregateAh(
  company: CompanyRequest,
  quoteMap: Map<string, QuoteItem>,
  rates: { usdCny: number; hkdCny: number },
): Promise<{ marketCapCny: number | null; note: string | null }> {
  const aListing = company.listings.find((l) => (l.board || "").toUpperCase() === "A")
    ?? company.listings.find((l) => ["0", "1"].includes(l.secid.split(".")[0]));
  const hListing = company.listings.find((l) => (l.board || "").toUpperCase() === "H")
    ?? company.listings.find((l) => l.secid.startsWith("116."));

  if (!aListing || !hListing) {
    const primary = quoteMap.get(company.primarySecid.toUpperCase());
    return {
      marketCapCny: primary?.marketCapCny ?? null,
      note: "缺少 A/H 上市地，已回退主上市地市值",
    };
  }

  const aQuote = quoteMap.get(aListing.secid.toUpperCase());
  const hQuote = quoteMap.get(hListing.secid.toUpperCase());
  if (!aQuote?.price || !hQuote?.price) {
    return {
      marketCapCny: aQuote?.marketCapCny ?? hQuote?.marketCapCny ?? null,
      note: "A/H 行情不完整，已回退可得市值",
    };
  }

  const secucode = toSecucode(aListing.secid);
  if (!secucode) {
    return { marketCapCny: aQuote.marketCapCny, note: "无法解析 A 股代码，已回退 A 股市值" };
  }

  const equity = await fetchEquityShares(secucode);
  if (!equity || equity.aShares <= 0) {
    return { marketCapCny: aQuote.marketCapCny, note: "股本数据缺失，已回退 A 股市值" };
  }

  const aCap = equity.aShares * aQuote.price;
  const hCapCny = equity.hShares * hQuote.price * rates.hkdCny;
  const total = aCap + hCapCny;
  const asOf = equity.asOf ? `股本截至 ${equity.asOf}` : "按最新股本";
  return {
    marketCapCny: total,
    note: `A+H 累计：A股股本×A价 + H股股本×H价（${asOf}）`,
  };
}

export async function getCompanyQuotes(companies: CompanyRequest[]): Promise<CompanyQuotesResponse> {
  const secids = parseSecids(
    companies.flatMap((c) => c.listings.map((l) => l.secid)).join(","),
  );
  const base = await getQuotes(secids);
  const quoteMap = new Map(base.items.map((q) => [q.secid.toUpperCase(), q]));

  const financeSecids = companies.map((c) =>
    pickFinanceSecid(c.listings, c.primarySecid),
  );
  const fundamentalsList = await Promise.all(
    financeSecids.map((secid) => fetchFundamentals(secid)),
  );

  const items: CompanyQuote[] = [];
  for (let i = 0; i < companies.length; i++) {
    const company = companies[i];
    const listings: ListingQuote[] = [];
    const missing: string[] = [];
    for (const listing of company.listings) {
      const q = quoteMap.get(listing.secid.toUpperCase());
      if (!q) {
        missing.push(listing.secid);
        continue;
      }
      listings.push({
        ...q,
        board: listing.board,
        code: listing.code || q.code,
        market: listing.market || q.market,
      });
    }

    const primary =
      listings.find((l) => l.secid.toUpperCase() === company.primarySecid.toUpperCase())
      ?? listings[0]
      ?? null;

    let marketCapCny: number | null = primary?.marketCapCny ?? null;
    let note: string | null = null;

    if (company.aggregate === "ah" && company.listings.length >= 2) {
      try {
        const ah = await aggregateAh(company, quoteMap, base.rates);
        marketCapCny = ah.marketCapCny;
        note = ah.note;
      } catch {
        marketCapCny = primary?.marketCapCny ?? null;
        note = "A+H 股本累计失败，已回退主上市地市值";
      }
    } else if (company.aggregate === "sum" && listings.length > 1) {
      let sum = 0;
      let n = 0;
      for (const l of listings) {
        if (l.marketCapCny !== null) {
          sum += l.marketCapCny;
          n += 1;
        }
      }
      marketCapCny = n > 0 ? sum : null;
      note = "多地累计：各上市地总市值直接相加（可能重复，慎用）";
    } else if (listings.length > 1) {
      note = "同股多地上市，市值不重复累计，取港股/主上市地口径";
    }

    const marketCapUsd = marketCapCny === null ? null : marketCapCny / base.rates.usdCny;

    items.push({
      id: company.id,
      name: company.name,
      aggregate: company.aggregate,
      primarySecid: company.primarySecid,
      marketCapCny,
      marketCapUsd,
      changePct: primary?.changePct ?? null,
      listings,
      fundamentals: fundamentalsList[i] ?? null,
      note,
      missing,
    });
  }

  return {
    updatedAt: base.updatedAt,
    rates: base.rates,
    items,
  };
}

export async function probeMarketCaps(): Promise<void> {
  const probeIds = ["105.TSLA", "0.002594"];
  const [rows, rates] = await Promise.all([fetchEastmoneyUlist(probeIds), fetchRates()]);
  for (const secid of probeIds) {
    const row = lookupRow(rows, secid);
    const native = num(row?.f20);
    const currency = currencyOfSecid(secid);
    const cny = native === null ? null : toCny(native, currency, rates);
    console.log(
      `[probe] ${secid} name=${row?.f14} f20=${native} currency=${currency} ≈CNY ${cny?.toExponential(3)} rates=${JSON.stringify(rates)}`,
    );
  }
}
