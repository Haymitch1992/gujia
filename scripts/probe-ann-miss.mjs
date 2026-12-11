import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

const codes = [
  ["000625", "A", "长安"],
  ["09973", "H", "奇瑞"],
  ["09863", "H", "零跑"],
  ["01810", "H", "小米"],
  ["000800", "A", "解放"],
  ["600418", "A", "江淮"],
  ["600066", "A", "宇通"],
];

for (const [code, t, name] of codes) {
  const url =
    `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=40&page_index=1` +
    `&ann_type=${t}&client_source=web&stock_list=${code}`;
  const r = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0", Referer: "https://data.eastmoney.com/" },
  });
  const j = await r.json();
  const list = j?.data?.list || [];
  const hits = list.filter((x) =>
    /产销|交付|销量|銷量|Delivery|Sales|经营数据|产销量|銷售/.test(x.title || ""),
  );
  console.log(
    name,
    "hits",
    hits.slice(0, 4).map((h) => h.title),
  );
  if (hits.length === 0) {
    console.log(
      "  recent",
      list.slice(0, 5).map((h) => h.title),
    );
  }
}
