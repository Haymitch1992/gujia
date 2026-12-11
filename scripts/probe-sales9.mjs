const UA = "Mozilla/5.0";

const codes = [
  ["002594", "A"], // BYD
  ["601127", "A"], // Seres
  ["601633", "A"], // GWM
  ["600104", "A"], // SAIC
  ["000625", "A"], // Changan
  ["601238", "A"], // GAC
  ["600733", "A"], // BAIC
  ["000800", "A"], // FAW
  ["00175", "HK"],
  ["01810", "HK"],
  ["02015", "HK"],
  ["09868", "HK"],
  ["09866", "HK"],
  ["09863", "HK"],
];

async function annList(code, annType) {
  const url =
    `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=40&page_index=1` +
    `&ann_type=${annType}&client_source=web&stock_list=${code}`;
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
  });
  const j = await r.json();
  const list = j?.data?.list ?? [];
  return list.filter((x) => /产销|交付|销量|Delivery|Sales/.test(x.title || ""));
}

async function content(art) {
  const r = await fetch(
    `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${art}&client_source=web&page_index=1`,
    { headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" } },
  );
  const j = await r.json();
  return j?.data?.notice_content || "";
}

function parseSales(text) {
  const clean = text.replace(/\u00a0/g, " ").replace(/,/g, "");
  // Prefer NEV row: 新能源汽车 ... 本月产量... 本月销量
  const nev = clean.match(
    /新能源汽车\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([-+\d.]+%?)\s+(\d+)\s+(\d+)\s+(\d+)/,
  );
  if (nev) {
    return {
      kind: "nev",
      monthSales: Number(nev[6]),
      ytdSales: Number(nev[8]),
      monthYoY: null,
    };
  }
  // 汽车 / 整车 行
  const car = clean.match(
    /(?:汽车合计|整车|汽车)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([-+\d.]+%?)\s+(\d+)\s+(\d+)\s+(\d+)/,
  );
  if (car) {
    return {
      kind: "auto",
      monthSales: Number(car[6]),
      ytdSales: Number(car[8]),
    };
  }
  // 交付 prose: 交付了? X 辆 / 交付 X 台
  const deliver = clean.match(
    /(?:交付|销量|销售)[^\d]{0,12}(\d{3,7})\s*(?:辆|台|部|辆汽车)/,
  );
  const ytd = clean.match(
    /(?:累计|本年|今年)[^\d]{0,20}(?:交付|销量|销售)[^\d]{0,12}(\d{3,8})\s*(?:辆|台)?/,
  );
  if (deliver || ytd) {
    return {
      kind: "prose",
      monthSales: deliver ? Number(deliver[1]) : null,
      ytdSales: ytd ? Number(ytd[1]) : null,
    };
  }
  return null;
}

for (const [code, type] of codes) {
  const hits = await annList(code, type === "A" ? "A" : "H");
  console.log("\n==", code, type, "hits", hits.length);
  for (const h of hits.slice(0, 2)) {
    console.log(" ", h.notice_date?.slice?.(0, 10), h.title, h.art_code);
    const t = await content(h.art_code);
    const p = parseSales(t);
    console.log("  parsed", p);
    if (!p) console.log("  snippet", t.replace(/\s+/g, " ").slice(0, 280));
  }
}
