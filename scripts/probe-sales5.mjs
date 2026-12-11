const UA = "Mozilla/5.0";

async function tryGet(label, url) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
      signal: AbortSignal.timeout(12000),
    });
    const t = await r.text();
    console.log(label, r.status, t.slice(0, 400).replace(/\s+/g, " "));
  } catch (e) {
    console.log(label, "ERR", e.message);
  }
}

// common prod/sale report tables
const candidates = [
  "RPT_PRODUCE_SALE_DETAIL",
  "RPT_F10_PRODUCE_SALE",
  "RPTA_WEB_PRODUCESALE",
  "RPT_PUBLIC_BS_PRODSALE",
  "RPT_LICO_FN_CPD",
  "RPT_LICO_FN_CPDM",
  "RPT_DMSK_TS_CPD",
  "RPT_F10_FN_CPD",
];

for (const report of candidates) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter: '(SECURITY_CODE="002594")',
    pageNumber: "1",
    pageSize: "5",
    sortTypes: "-1",
    sortColumns: "REPORT_DATE",
    source: "WEB",
    client: "WEB",
  });
  await tryGet(report, `https://datacenter-web.eastmoney.com/api/data/v1/get?${p}`);
}

// CNINFO / eastmoney notice detail with stats
await tryGet(
  "ann_list",
  "https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=20&page_index=1&ann_type=A&client_source=web&stock_list=002594&f_node=1&s_node=0",
);

// search announcements containing 产销
await tryGet(
  "cx",
  "https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=10&page_index=1&ann_type=A&client_source=web&stock_list=002594&keyword=%E4%BA%A7%E9%94%80",
);
