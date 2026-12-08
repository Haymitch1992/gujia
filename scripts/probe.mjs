import { probeMarketCaps, getQuotes } from "../server/quotes.ts";

await probeMarketCaps();
const q = await getQuotes([
  "105.LI",
  "106.NIO",
  "106.XPEV",
  "105.TSLA",
  "0.002594",
  "116.01810",
]);
console.log(
  JSON.stringify(
    q.items.map((i) => ({
      name: i.name,
      secid: i.secid,
      price: i.price,
      native: i.marketCapNative,
      capCny: i.marketCapCny,
      capUsd: i.marketCapUsd,
      pct: i.changePct,
    })),
    null,
    2,
  ),
);
console.log("missing", q.missing);
console.log("rates", q.rates);
