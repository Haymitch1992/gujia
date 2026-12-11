const UA = "Mozilla/5.0";

async function get(report, filter, extra = {}) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter,
    pageNumber: "1",
    pageSize: "10",
    source: "WEB",
    client: "WEB",
    ...extra,
  });
  const r = await fetch(`https://datacenter-web.eastmoney.com/api/data/v1/get?${p}`, {
    headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" },
  });
  const j = await r.json();
  console.log(report, "ok=" + j.success, j.message || "", "n=" + (j.result?.data?.length ?? 0));
  if (j.result?.data?.[0]) {
    console.log("keys", Object.keys(j.result.data[0]).join("|"));
    console.log(JSON.stringify(j.result.data[0], null, 0).slice(0, 600));
  }
}

await get("RPT_LICO_FN_CPD", '(SECURITY_CODE="002594")');
await get("RPT_LICO_FN_CPD", '(SECURITY_CODE="002594")', { sortColumns: "NOTICE_DATE", sortTypes: "-1" });
await get("RPT_LICO_FN_CPD", '(SECURITY_CODE="002594")', { sortColumns: "REPORT_PERIOD", sortTypes: "-1" });
await get("RPT_LICO_FN_CPD", '(SECUCODE="002594.SZ")');

for (const report of ["RPT_LICO_FN_CPD", "RPT_LICO_FN_CPDNEW", "RPT_PUBLIC_BS_CPD", "RPTA_APP_PRODUCTIONSALES"]) {
  await get(report, '(SECURITY_CODE="002594")', { sortColumns: "NOTICE_DATE", sortTypes: "-1" });
}
