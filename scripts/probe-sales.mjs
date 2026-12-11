const UA = "Mozilla/5.0";

async function get(report, filter, pageSize = 5) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter,
    pageNumber: "1",
    pageSize: String(pageSize),
    sortTypes: "-1",
    sortColumns: "REPORT_DATE",
    source: "HSF10",
    client: "PC",
  });
  const r = await fetch(`https://datacenter.eastmoney.com/securities/api/data/v1/get?${p}`, {
    headers: { "User-Agent": UA, Referer: "https://emweb.securities.eastmoney.com/" },
  });
  const j = await r.json();
  const rows = j?.result?.data ?? [];
  console.log("\n==", report, filter, "ok=" + j.success, "n=" + rows.length, j.message || "");
  if (rows[0]) {
    const keys = Object.keys(rows[0]).filter((k) =>
      /SALE|DELIV|VOLUME|汽车|销量|交付|VEHICLE|CAR|UNIT|PROD|REPORT/i.test(k),
    );
    console.log("keys", keys.slice(0, 40).join("|") || Object.keys(rows[0]).slice(0, 25).join("|"));
    console.log(JSON.stringify(rows[0], null, 0).slice(0, 500));
  }
}

const reports = [
  "RPT_F10_MAIN_BUSINESSCOMPOSITION",
  "RPT_F10_FN_MAINOP",
  "RPT_F10_MAIN_PRODUCT",
  "RPT_CUSTOM_BASICDATA",
  "RPT_F10_ORG_BUSINESS",
  "RPT_F10_EH_OPERATION",
  "RPT_F10_EH_SALES",
];

for (const r of reports) {
  await get(r, '(SECUCODE="002594.SZ")');
}

// try industry delivery tables
const extra = [
  ["RPTA_WEB_IMPORTANTINDICATOR", '(SECURITY_CODE="002594")'],
  ["RPT_CUSTOM_STOCK_KPI", '(SECUCODE="002594.SZ")'],
];
for (const [r, f] of extra) await get(r, f);
