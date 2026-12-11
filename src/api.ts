import type { AggregateMode } from "./companies";
import type { WatchItem } from "./watchlist";

export interface ListingQuote {
  secid: string;
  code: string;
  name: string;
  market: string;
  currency: "CNY" | "HKD" | "USD";
  price: number | null;
  changePct: number | null;
  marketCapNative: number | null;
  marketCapCny: number | null;
  marketCapUsd: number | null;
  quoteTime: number | null;
  board?: string;
}

export interface Fundamentals {
  secid: string;
  secucode: string;
  market: "A" | "HK" | "US";
  reportLabel: string | null;
  reportDate: string | null;
  currency: "CNY" | "HKD" | "USD";
  revenue: number | null;
  revenueYoy: number | null;
  operatingCashFlow: number | null;
  netProfit: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  debtRatio: number | null;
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

export interface CompanyQuotesPayload {
  updatedAt: string;
  rates: { usdCny: number; hkdCny: number };
  items: CompanyQuote[];
}

export interface SearchHit {
  secid: string;
  code: string;
  name: string;
  market: string;
  type: string;
}

export async function fetchCompanyQuotes(watchlist: WatchItem[]): Promise<CompanyQuotesPayload> {
  const res = await fetch("/api/company-quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      companies: watchlist.map((w) => ({
        id: w.id,
        name: w.name,
        primarySecid: w.primarySecid,
        aggregate: w.aggregate,
        listings: w.listings,
      })),
    }),
  });
  const json = (await res.json()) as CompanyQuotesPayload & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || "行情拉取失败");
  }
  return json;
}

export async function searchApi(q: string): Promise<SearchHit[]> {
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
  const json = (await res.json()) as { items?: SearchHit[]; error?: string };
  if (!res.ok) {
    throw new Error(json.error || "搜索失败");
  }
  return json.items ?? [];
}

export async function fetchActivityApi(limit = 50): Promise<
  Array<{
    id: string;
    at: string;
    action: string;
    targetId?: string;
    targetName?: string;
    detail?: string;
    ip?: string;
  }>
> {
  const res = await fetch(`/api/activity?limit=${limit}`);
  const json = (await res.json()) as {
    items?: Array<{
      id: string;
      at: string;
      action: string;
      targetId?: string;
      targetName?: string;
      detail?: string;
      ip?: string;
    }>;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(json.error || "读取操作记录失败");
  }
  return json.items ?? [];
}
