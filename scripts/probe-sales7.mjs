const UA = "Mozilla/5.0";

async function annList(code) {
  const url =
    `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=30&page_index=1` +
    `&ann_type=A&client_source=web&stock_list=${code}`;
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
  });
  const j = await r.json();
  const list = j?.data?.list ?? [];
  return list.filter((x) => /产销|交付|销量/.test(x.title || ""));
}

async function annContent(artCode) {
  const urls = [
    `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${artCode}&client_source=web&page_index=1`,
    `https://np-anotice-stock.eastmoney.com/api/security/ann/content?art_code=${artCode}`,
  ];
  for (const url of urls) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
        signal: AbortSignal.timeout(10000),
      });
      const t = await r.text();
      console.log("content", artCode, url.includes("cnotice") ? "cnotice" : "anotice", r.status, t.slice(0, 500).replace(/\s+/g, " "));
      return t;
    } catch (e) {
      console.log("fail", e.message);
    }
  }
}

const hits = await annList("002594");
console.log(
  "hits",
  hits.slice(0, 5).map((h) => `${h.notice_date?.slice?.(0, 10)} ${h.title} ${h.art_code}`),
);
if (hits[0]) await annContent(hits[0].art_code);

// try LI 理想 via HK?
const hits2 = await annList("601127");
console.log(
  "seres",
  hits2.slice(0, 5).map((h) => `${h.notice_date?.slice?.(0, 10)} ${h.title}`),
);
