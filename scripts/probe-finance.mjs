const UA = "Mozilla/5.0";

async function get(report, filter) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter,
    pageNumber: "1",
    pageSize: "1",
    sortTypes: "-1",
    sortColumns: "REPORT_DATE",
    source: "HSF10",
    client: "PC",
  });
  const url = `https://datacenter.eastmoney.com/securities/api/data/v1/get?${p}`;
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Referer: "https://emweb.securities.eastmoney.com/" },
  });
  const j = await r.json();
  const d = j?.result?.data?.[0];
  console.log(report, filter, "ok=" + j.success, d ? "keys" : j.message || "nodata");
  if (!d) return;
  const interesting = Object.keys(d).filter((k) =>
    /REV|INCOME|CASH|OPERAT|PROFIT|REPORT|CURRENCY|EPS/i.test(k),
  );
  console.log(" ", interesting.slice(0, 40).join("|"));
  for (const k of [
    "TOTAL_OPERATE_INCOME",
    "OPERATE_INCOME",
    "TOTAL_REVENUE",
    "REVENUE",
    "NETCASH_OPERATE",
    "NET_OPERATE_CASH_FLOW",
    "OPERATE_CASHFLOW",
    "PARENT_NETPROFIT",
    "NETPROFIT",
    "BASIC_EPS",
    "REPORT_DATE",
    "REPORT_TYPE",
    "REPORT_DATE_NAME",
    "CURRENCY",
    "STD_CURRENCY",
  ]) {
    if (d[k] != null) console.log(" ", k, "=", d[k]);
  }
}

await get("RPT_F10_FINANCE_MAINFINADATA", '(SECUCODE="002594.SZ")');
await get("RPT_F10_FINANCE_GINCOME", '(SECUCODE="002594.SZ")');
await get("RPT_F10_FINANCE_GCASHFLOW", '(SECUCODE="002594.SZ")');
await get("RPT_HKF10_FN_GMAININDICATOR", '(SECUCODE="02015.HK")');
await get("RPT_HKF10_FN_INCOME", '(SECUCODE="02015.HK")');
await get("RPT_HKF10_FN_CASHFLOW", '(SECUCODE="02015.HK")');
await get("RPT_USF10_FN_MAININDICATOR", '(SECUCODE="TSLA.O")');
await get("RPT_USF10_FN_INCOME", '(SECUCODE="TSLA.O")');
await get("RPT_USSK_FN_CASHFLOW", '(SECUCODE="TSLA.O")');
