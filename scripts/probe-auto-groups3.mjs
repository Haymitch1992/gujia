import { searchStocks } from "../server/search.ts";

const queries = [
  "TM",
  "HMC",
  "GM",
  "F",
  "STLA",
  "RACE",
  "BMWYY",
  "MBGYY",
  "VWAGY",
  "POAHY",
  "NSANY",
  "HYMTF",
  "MZDAY",
  "FUJHY",
  "SZKMY",
  "PSNY",
  "VFS",
  "00489",
  "09973",
  "02338",
  "03808",
  "000338",
  "000951",
  "000550",
  "600066",
  "600166",
  "600006",
  "000800",
  "00175",
  "0175",
  "Zeekr",
  "ZEKR",
  "索尼",
  "本田技研",
  "日产",
  "现代摩比斯",
  "起亚",
  "大众集团",
  "保时捷",
  "戴姆勒卡车",
];

for (const q of queries) {
  const hits = await searchStocks(q, 8);
  const useful = hits.filter(
    (h) =>
      /汽车|车|Motor|Auto|BMW|Benz|Volkswagen|Porsche|Nissan|Hyundai|Kia|Mazda|Subaru|Toyota|Honda|Ford|General|Stellantis|Ferrari|Zeek|吉利|东风|重汽|潍柴|宇通|福田|江铃|一汽|奇瑞/i.test(
        h.name,
      ) || ["TM", "HMC", "GM", "F", "STLA", "RACE", "PSNY", "VFS", "BMWYY", "MBGYY", "VWAGY", "POAHY", "NSANY"].includes(h.code),
  );
  if (useful.length) console.log(q, "=>", useful.map((h) => `${h.name}:${h.secid}`).join(" | "));
  else if (hits[0]) console.log(q, "top", hits.slice(0, 3).map((h) => `${h.name}:${h.secid}`).join(" | "));
}
