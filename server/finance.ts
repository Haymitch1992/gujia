const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export type FinanceCurrency = "CNY" | "HKD" | "USD";

export interface Fundamentals {
  secid: string;
  secucode: string;
  market: "A" | "HK" | "US";
  reportLabel: string | null;
  reportDate: string | null;
  currency: FinanceCurrency;
  revenue: number | null;
  revenueYoy: number | null;
  operatingCashFlow: number | null;
  netProfit: number | null;
  /** 销售毛利率，百分数 */
  grossMargin: number | null;
  /** 销售净利率，百分数 */
  netMargin: number | null;
  /** 加权平均净资产收益率，百分数 */
  roe: number | null;
  /** 资产负债率，百分数 */
  debtRatio: number | null;
}

interface CacheEntry {
  expires: number;
  data: Fundamentals | null;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000;

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "-" || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dateOnly(v: unknown): string | null {
  if (!v) return null;
  return String(v).slice(0, 10);
}

function normalizeCurrency(raw: unknown): FinanceCurrency {
  const s = String(raw ?? "").toUpperCase();
  if (s.includes("USD") || s.includes("美元")) return "USD";
  if (s.includes("HKD") || s.includes("港")) return "HKD";
  return "CNY";
}

/** 行情 secid → 财报 SECUCODE */
export function toFinanceSecucode(secid: string): { market: "A" | "HK" | "US"; secucode: string } | null {
  const [m, code] = secid.split(".");
  if (!code) return null;
  if (m === "0") return { market: "A", secucode: `${code}.SZ` };
  if (m === "1") return { market: "A", secucode: `${code}.SH` };
  if (m === "116") return { market: "HK", secucode: `${code.padStart(5, "0")}.HK` };
  if (m === "105") return { market: "US", secucode: `${code.toUpperCase()}.O` };
  if (m === "106") return { market: "US", secucode: `${code.toUpperCase()}.N` };
  if (m === "107") return { market: "US", secucode: `${code.toUpperCase()}.A` };
  return null;
}

async function datacenterGet(
  reportName: string,
  secucode: string,
  pageSize = 12,
): Promise<Record<string, unknown>[]> {
  const params = new URLSearchParams({
    reportName,
    columns: "ALL",
    filter: `(SECUCODE="${secucode}")`,
    pageNumber: "1",
    pageSize: String(pageSize),
    sortTypes: "-1",
    sortColumns: "REPORT_DATE",
    source: "HSF10",
    client: "PC",
  });
  const url = `https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Referer: "https://emweb.securities.eastmoney.com/",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    result?: { data?: Record<string, unknown>[] };
  };
  return json.result?.data ?? [];
}

function isCumulativeType(reportType: unknown, reportDataType?: unknown): boolean {
  const t = String(reportType ?? "");
  const d = String(reportDataType ?? "");
  if (/\/(FY|Q9|Q6|Q1)$/i.test(t)) return true;
  if (/年报|三季报|中报|一季报/.test(d) && !/第[一二三四]季报/.test(d)) return true;
  if (/年报|三季报|中报|一季报/.test(t)) return true;
  if (t.includes("累计")) return true;
  return false;
}

function pickCumulativeRow(rows: Record<string, unknown>[]): Record<string, unknown> | null {
  for (const row of rows) {
    if (isCumulativeType(row.REPORT_TYPE, row.REPORT_DATA_TYPE || row.REPORT_DATE_NAME)) {
      return row;
    }
  }
  return rows[0] ?? null;
}

async function findLongAmount(
  reportName: string,
  secucode: string,
  itemNames: string[],
  reportDate: string | null,
): Promise<number | null> {
  const rows = await datacenterGet(reportName, secucode, 200);
  const nameSet = new Set(itemNames);
  const matched = rows.filter((r) => nameSet.has(String(r.ITEM_NAME ?? "")));
  if (matched.length === 0) return null;

  const prefer = reportDate
    ? matched.filter((r) => dateOnly(r.REPORT_DATE) === reportDate)
    : matched;

  const pool = prefer.length > 0 ? prefer : matched;
  const cumulative = pool.find((r) => /累计|年报|三季报|中报|一季报/.test(String(r.REPORT_TYPE ?? "")));
  const row = cumulative ?? pool[0];
  return num(row?.AMOUNT);
}

async function fetchA(secid: string, secucode: string): Promise<Fundamentals | null> {
  const rows = await datacenterGet("RPT_F10_FINANCE_MAINFINADATA", secucode, 8);
  const row = pickCumulativeRow(rows);
  if (!row) return null;
  return {
    secid,
    secucode,
    market: "A",
    reportLabel: String(row.REPORT_DATE_NAME ?? row.REPORT_TYPE ?? "") || null,
    reportDate: dateOnly(row.REPORT_DATE),
    currency: normalizeCurrency(row.CURRENCY),
    revenue: num(row.TOTALOPERATEREVE) ?? num(row.OPERATEINCOME),
    revenueYoy: num(row.TOTALOPERATEREVETZ),
    operatingCashFlow: num(row.NETCASH_OPERATE_PK),
    netProfit: num(row.PARENTNETPROFIT),
    grossMargin: num(row.XSMLL),
    netMargin: num(row.XSJLL),
    roe: num(row.ROEJQ),
    debtRatio: num(row.ZCFZL),
  };
}

async function fetchHk(secid: string, secucode: string): Promise<Fundamentals | null> {
  const rows = await datacenterGet("RPT_HKF10_FN_GMAININDICATOR", secucode, 12);
  const row = pickCumulativeRow(rows);
  if (!row) return null;
  const reportDate = dateOnly(row.REPORT_DATE);
  const ocf = await findLongAmount(
    "RPT_HKSK_FN_CASHFLOW",
    secucode,
    ["经营业务现金净额", "经营活动产生的现金流量净额"],
    reportDate,
  );
  return {
    secid,
    secucode,
    market: "HK",
    reportLabel: String(row.REPORT_TYPE ?? row.REPORT_DATA_TYPE ?? "") || null,
    reportDate,
    currency: normalizeCurrency(row.CURRENCY_ABBR ?? row.CURRENCY),
    revenue: num(row.OPERATE_INCOME),
    revenueYoy: num(row.OPERATE_INCOME_YOY),
    operatingCashFlow: ocf,
    netProfit: num(row.HOLDER_PROFIT),
    grossMargin: num(row.GROSS_PROFIT_RATIO),
    netMargin: num(row.NET_PROFIT_RATIO),
    roe: num(row.ROE_AVG),
    debtRatio: num(row.DEBT_ASSET_RATIO),
  };
}

async function fetchUs(secid: string, secucode: string): Promise<Fundamentals | null> {
  const rows = await datacenterGet("RPT_USF10_FN_GMAININDICATOR", secucode, 16);
  const row = pickCumulativeRow(rows);
  if (!row) return null;
  const reportDate = dateOnly(row.REPORT_DATE);
  const ocf = await findLongAmount(
    "RPT_USSK_FN_CASHFLOW",
    secucode,
    ["经营活动产生的现金流量净额", "经营业务现金净额"],
    reportDate,
  );
  return {
    secid,
    secucode,
    market: "US",
    reportLabel: String(row.REPORT_DATA_TYPE ?? row.REPORT_TYPE ?? "") || null,
    reportDate,
    currency: normalizeCurrency(row.CURRENCY_ABBR ?? row.CURRENCY),
    revenue: num(row.OPERATE_INCOME),
    revenueYoy: num(row.OPERATE_INCOME_YOY),
    operatingCashFlow: ocf,
    netProfit: num(row.PARENT_HOLDER_NETPROFIT) ?? num(row.HOLDER_PROFIT),
    grossMargin: num(row.GROSS_PROFIT_RATIO),
    netMargin: num(row.NET_PROFIT_RATIO),
    roe: num(row.ROE_AVG),
    debtRatio: num(row.DEBT_ASSET_RATIO),
  };
}

export async function fetchFundamentals(secid: string): Promise<Fundamentals | null> {
  const key = `v2:${secid.toUpperCase()}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;

  const mapped = toFinanceSecucode(secid);
  if (!mapped) {
    cache.set(key, { expires: Date.now() + 60_000, data: null });
    return null;
  }

  try {
    let data: Fundamentals | null = null;
    if (mapped.market === "A") data = await fetchA(secid, mapped.secucode);
    else if (mapped.market === "HK") data = await fetchHk(secid, mapped.secucode);
    else data = await fetchUs(secid, mapped.secucode);

    cache.set(key, { expires: Date.now() + (data ? TTL_MS : 60_000), data });
    return data;
  } catch {
    cache.set(key, { expires: Date.now() + 60_000, data: null });
    return null;
  }
}

/** 优先 A > 港 > 美，取一家公司的财报口径上市地 */
export function pickFinanceSecid(
  listings: Array<{ secid: string; board?: string }>,
  primarySecid: string,
): string {
  const score = (secid: string, board?: string) => {
    const b = (board || "").toUpperCase();
    const m = secid.split(".")[0];
    if (b === "A" || m === "0" || m === "1") return 3;
    if (b === "HK" || b === "H" || m === "116") return 2;
    if (b === "US" || m === "105" || m === "106" || m === "107") return 1;
    return 0;
  };
  let best = primarySecid;
  let bestScore = -1;
  for (const l of listings) {
    const s = score(l.secid, l.board);
    if (s > bestScore) {
      bestScore = s;
      best = l.secid;
    }
  }
  return best;
}
