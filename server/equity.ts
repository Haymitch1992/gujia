const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export interface EquityShares {
  totalShares: number;
  aShares: number;
  hShares: number;
  asOf: string | null;
}

interface CacheEntry {
  expires: number;
  data: EquityShares | null;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 24 * 60 * 60 * 1000;

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "-" || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** 按 A 股 SECUCODE（如 002594.SZ）取最新股本结构 */
export async function fetchEquityShares(secucode: string): Promise<EquityShares | null> {
  const key = secucode.toUpperCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;

  const params = new URLSearchParams({
    reportName: "RPT_F10_EH_EQUITY",
    columns:
      "SECUCODE,END_DATE,TOTAL_SHARES,LISTED_A_SHARES,LIMITED_A_SHARES,H_FREE_SHARE,LIMITED_H_SHARES",
    filter: `(SECUCODE="${secucode}")`,
    pageNumber: "1",
    pageSize: "1",
    sortTypes: "-1",
    sortColumns: "END_DATE",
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
  if (!res.ok) {
    cache.set(key, { expires: Date.now() + 60_000, data: null });
    return null;
  }

  const json = (await res.json()) as {
    result?: {
      data?: Array<Record<string, unknown>>;
    };
  };
  const row = json.result?.data?.[0];
  if (!row) {
    cache.set(key, { expires: Date.now() + 60_000, data: null });
    return null;
  }

  const total = num(row.TOTAL_SHARES);
  const hFree = num(row.H_FREE_SHARE) ?? 0;
  const hLtd = num(row.LIMITED_H_SHARES) ?? 0;
  const hShares = hFree + hLtd;
  const listedA = num(row.LISTED_A_SHARES) ?? 0;
  const limitedA = num(row.LIMITED_A_SHARES) ?? 0;
  let aShares = listedA + limitedA;
  if (total !== null && total > 0) {
    if (aShares <= 0 && hShares > 0) aShares = Math.max(total - hShares, 0);
    if (hShares > 0 && aShares + hShares > total * 1.01) {
      aShares = Math.max(total - hShares, 0);
    }
  }

  if (aShares <= 0 && (total === null || total <= 0)) {
    cache.set(key, { expires: Date.now() + 60_000, data: null });
    return null;
  }

  const data: EquityShares = {
    totalShares: total ?? aShares + hShares,
    aShares,
    hShares,
    asOf: row.END_DATE ? String(row.END_DATE).slice(0, 10) : null,
  };
  cache.set(key, { expires: Date.now() + TTL_MS, data });
  return data;
}
