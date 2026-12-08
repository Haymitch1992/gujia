import { searchStocks } from "../server/search.ts";

for (const q of ["理想", "NIO", "比亚迪", "TSLA", "赛力斯"]) {
  const hits = await searchStocks(q, 5);
  console.log(
    q,
    "=>",
    hits.map((h) => `${h.name}(${h.secid}/${h.type})`).join(" | ") || "(empty)",
  );
}
