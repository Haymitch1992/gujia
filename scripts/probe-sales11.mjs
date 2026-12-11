import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function tryGet(url, label) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
      signal: AbortSignal.timeout(15000),
    });
    const t = await r.text();
    console.log(label, r.status, t.slice(0, 300).replace(/\s+/g, " "));
    return t;
  } catch (e) {
    console.log(label, "FAIL", e.cause?.code || e.message);
    return null;
  }
}

// datacenter search for 产销
const reports = [
  "RPT_SHAREF10_YDSCYX",
  "RPTA_APP_SALESVOLUME",
  "RPT_CUSTOM_CAR_SALES",
  "RPT_F10_MAIN_BUSINESSINDICATOR",
  "RPT_F10_MAINFORMINFO",
];

for (const reportName of reports) {
  const params = new URLSearchParams({
    reportName,
    columns: "ALL",
    filter: `(SECUCODE="002594.SZ")`,
    pageNumber: "1",
    pageSize: "5",
    source: "HSF10",
    client: "PC",
  });
  await tryGet(
    `https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`,
    reportName,
  );
}

// PDF text? just check size
await tryGet(
  "https://pdf.dfcfw.com/pdf/H2_AN202612011832265516_1.pdf",
  "pdf",
);

// another content host
const art = "AN202612011832265516";
await tryGet(
  `https://np-listapi.eastmoney.com/comm/web/getDetail?art_code=${art}`,
  "listapi",
);
await tryGet(
  `https://emweb.securities.eastmoney.com/PC_HSF10/NewsBulletin/PageAjax?code=SZ002594`,
  "hsf10-news",
);
