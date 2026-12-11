const UA = "Mozilla/5.0";

async function tryGet(label, url) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
      signal: AbortSignal.timeout(10000),
    });
    const t = await r.text();
    console.log(label, r.status, t.slice(0, 280).replace(/\s+/g, " "));
  } catch (e) {
    console.log(label, "ERR", e.message);
  }
}

const reports = [
  "RPT_F10_PUBLIC_OPINION",
  "RPT_PUBLIC_OPINION_LIST",
  "RPT_DMSK_TS_PRODSALE",
  "RPT_F10_PRODSALE",
  "RPT_CUSTOM_PRODSALE",
  "RPTA_APP_PRODUCTIONSALE",
  "RPT_SHAREF10_PRODSALE",
  "RPT_F10_EH_PRODSALE",
];

for (const report of reports) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter: '(SECURITY_CODE="002594")',
    pageNumber: "1",
    pageSize: "3",
    sortTypes: "-1",
    sortColumns: "REPORT_DATE",
    source: "WEB",
    client: "WEB",
  });
  await tryGet(report, `https://datacenter-web.eastmoney.com/api/data/v1/get?${p}`);
}

// notice search for 产销快报
await tryGet(
  "notice",
  "https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=5&page_index=1&ann_type=A&stock_list=002594&f_node=0&s_node=0",
);

await tryGet(
  "guba_search",
  "https://search-api-web.eastmoney.com/search/jsonp?cb=jQuery&param=%7B%22uid%22%3A%22%22%2C%22keyword%22%3A%22%E6%AF%94%E4%BA%9A%E8%BF%AA%20%E4%BA%A7%E9%94%80%E5%BF%AB%E6%8A%A5%22%2C%22type%22%3A%5B%22notice%22%5D%2C%22client%22%3A%22web%22%2C%22clientType%22%3A%22web%22%2C%22clientVersion%22%3A%22curr%22%2C%22param%22%3A%7B%22notice%22%3A%7B%22pageIndex%22%3A1%2C%22pageSize%22%3A5%7D%7D%7D",
);

// try pc f10 operation data endpoint patterns
for (const report of [
  "RPT_F10_ORG_INDICATOR",
  "RPT_F10_MAIN_INDICATOR",
  "RPT_PCF10_ORG_INDICATOR",
  "RPT_F10_EH_IMPORTANT",
]) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter: '(SECUCODE="002594.SZ")',
    pageNumber: "1",
    pageSize: "5",
    source: "HSF10",
    client: "PC",
  });
  await tryGet(report, `https://datacenter.eastmoney.com/securities/api/data/v1/get?${p}`);
}
