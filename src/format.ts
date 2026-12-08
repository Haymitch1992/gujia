export type DisplayCurrency = "CNY" | "USD";

export function formatMarketCap(value: number | null, currency: DisplayCurrency): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (currency === "CNY") {
    const yi = value / 1e8;
    if (yi >= 10000) return `${(yi / 10000).toFixed(2)} 万亿`;
    if (yi >= 100) return `${yi.toFixed(0)} 亿`;
    if (yi >= 10) return `${yi.toFixed(1)} 亿`;
    return `${yi.toFixed(2)} 亿`;
  }
  const bil = value / 1e9;
  if (bil >= 1000) return `${(bil / 1000).toFixed(2)} T`;
  if (bil >= 100) return `${bil.toFixed(0)} B`;
  if (bil >= 10) return `${bil.toFixed(1)} B`;
  return `${bil.toFixed(2)} B`;
}

export function formatPrice(price: number | null, currency: string): string {
  if (price === null || !Number.isFinite(price)) return "—";
  const prefix = currency === "USD" ? "$" : currency === "HKD" ? "HK$" : "¥";
  if (price >= 1000) return `${prefix}${price.toFixed(0)}`;
  if (price >= 100) return `${prefix}${price.toFixed(1)}`;
  return `${prefix}${price.toFixed(2)}`;
}

export function formatPct(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct)) return "—";
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function formatRate(n: number): string {
  return n.toFixed(4);
}

/** 财报金额：按展示币种换算后格式化为亿 */
export function formatFinanceAmount(
  native: number | null,
  nativeCurrency: "CNY" | "HKD" | "USD",
  display: DisplayCurrency,
  rates: { usdCny: number; hkdCny: number } | null,
): string {
  if (native === null || !Number.isFinite(native)) return "—";
  let cny = native;
  if (nativeCurrency === "USD") cny = native * (rates?.usdCny ?? 7);
  else if (nativeCurrency === "HKD") cny = native * (rates?.hkdCny ?? 0.9);
  const value = display === "CNY" ? cny : cny / (rates?.usdCny ?? 7);
  if (display === "CNY") {
    const yi = value / 1e8;
    const sign = yi < 0 ? "-" : "";
    const abs = Math.abs(yi);
    if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(2)} 万亿`;
    if (abs >= 100) return `${sign}${abs.toFixed(0)} 亿`;
    if (abs >= 10) return `${sign}${abs.toFixed(1)} 亿`;
    return `${sign}${abs.toFixed(2)} 亿`;
  }
  const bil = value / 1e9;
  const sign = bil < 0 ? "-" : "";
  const abs = Math.abs(bil);
  if (abs >= 100) return `${sign}${abs.toFixed(0)} B`;
  if (abs >= 10) return `${sign}${abs.toFixed(1)} B`;
  return `${sign}${abs.toFixed(2)} B`;
}

/** 东财同比字段有时是小数（-0.17），有时是百分数（-17） */
export function formatYoy(raw: number | null): string {
  if (raw === null || !Number.isFinite(raw)) return "—";
  const pct = Math.abs(raw) <= 3 ? raw * 100 : raw;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}
