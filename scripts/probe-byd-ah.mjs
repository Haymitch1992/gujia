import { getCompanyQuotes } from "../server/quotes.ts";
import { fetchEquityShares } from "../server/equity.ts";

const data = await getCompanyQuotes([
  {
    id: "byd",
    name: "比亚迪",
    primarySecid: "0.002594",
    aggregate: "ah",
    listings: [
      { secid: "0.002594", code: "002594", market: "深", board: "A" },
      { secid: "116.01211", code: "01211", market: "港", board: "H" },
    ],
  },
]);

const item = data.items[0];
const a = item.listings.find((l) => l.board === "A" || l.secid.startsWith("0."));
const h = item.listings.find((l) => l.board === "H" || l.secid.startsWith("116."));
const equity = await fetchEquityShares("002594.SZ");
const hkd = data.rates.hkdCny;

const hShares = equity.hShares;
const aShares = equity.aShares;
const aCap = aShares * a.price;
const hCapCny = hShares * h.price * hkd;

console.log(
  JSON.stringify(
    {
      note: item.note,
      resultYi: (item.marketCapCny / 1e8).toFixed(1),
      equityAsOf: equity.asOf,
      totalSharesYi: (equity.totalShares / 1e8).toFixed(2),
      aSharesYi: (aShares / 1e8).toFixed(2),
      hSharesYi: (hShares / 1e8).toFixed(2),
      aPrice: a.price,
      hPrice: h.price,
      hkdCny: hkd,
      aPartYi: (aCap / 1e8).toFixed(1),
      hPartYi: (hCapCny / 1e8).toFixed(1),
      sumYi: ((aCap + hCapCny) / 1e8).toFixed(1),
      aReportedMvYi: (a.marketCapCny / 1e8).toFixed(1),
      hReportedMvYi: (h.marketCapCny / 1e8).toFixed(1),
      whyNotAReported:
        "A股行情总市值通常按「总股本×A股价」，把H股也按A价算进去了，会偏大",
    },
    null,
    2,
  ),
);
