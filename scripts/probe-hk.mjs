import { searchStocks } from "../server/search.ts";
import { getQuotes } from "../server/quotes.ts";

for (const q of ["理想汽车", "蔚来", "小鹏汽车", "小鹏"]) {
  const hits = await searchStocks(q, 8);
  console.log(
    q,
    "=>",
    hits.map((h) => `${h.name} ${h.secid} ${h.type}`).join(" | "),
  );
}

const q = await getQuotes(["116.02015", "116.09866", "116.09868"]);
console.log(
  JSON.stringify(
    q.items.map((i) => ({
      name: i.name,
      secid: i.secid,
      native: i.marketCapNative,
      capCny: i.marketCapCny,
    })),
    null,
    2,
  ),
);
console.log("missing", q.missing);
