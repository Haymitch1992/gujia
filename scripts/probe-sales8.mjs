const art = "AN202612011832265516";
const r = await fetch(
  `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${art}&client_source=web&page_index=1`,
  { headers: { "User-Agent": "Mozilla/5.0", Referer: "https://data.eastmoney.com/" } },
);
const j = await r.json();
const d = j.data || {};
console.log(Object.keys(d));
for (const k of ["notice_content", "content", "title", "notice_date", "eitime"]) {
  if (d[k]) console.log(k, String(d[k]).slice(0, 800));
}

// try pdf text via eastmoney html version
const htmlUrl = `https://data.eastmoney.com/notices/detail/${art}.html`;
const h = await fetch(htmlUrl, {
  headers: { "User-Agent": "Mozilla/5.0", Referer: "https://data.eastmoney.com/" },
});
const ht = await h.text();
console.log("html status", h.status, "len", ht.length);
const m = ht.match(/销量[\s\S]{0,80}\d[\d,.]{0,12}/g);
console.log("matches", m?.slice(0, 10));

// another endpoint used by mobile
const r2 = await fetch(
  `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${art}&page_index=1&client_source=app`,
  { headers: { "User-Agent": "Mozilla/5.0" } },
);
const j2 = await r2.json();
console.log("app keys", Object.keys(j2.data || {}));
console.log("app content", String(j2.data?.notice_content || j2.data?.content || "").slice(0, 1000));
