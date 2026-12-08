const UA = "Mozilla/5.0";
async function rows(report, filter, pageSize = 200) {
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
  return (await r.json())?.result?.data ?? [];
}

const income = await rows("RPT_USF10_FN_INCOME", '(SECUCODE="TSLA.O")', 200);
const rev = income.filter((r) => r.ITEM_NAME === "营业收入");
console.log(
  "TSLA revenue periods",
  rev.slice(0, 12).map((r) => `${r.REPORT_TYPE}|${String(r.REPORT_DATE).slice(0, 10)}|${r.AMOUNT}`),
);

const a = await rows("RPT_F10_FINANCE_MAINFINADATA", '(SECUCODE="002594.SZ")', 8);
console.log(
  "BYD main",
  a.map((r) => `${r.REPORT_DATE_NAME}|rev=${r.TOTALOPERATEREVE}|ocf=${r.NETCASH_OPERATE_PK}`),
);

const hk = await rows("RPT_HKF10_FN_GMAININDICATOR", '(SECUCODE="02015.HK")', 8);
console.log(
  "LI HK main",
  hk.map(
    (r) =>
      `${r.REPORT_TYPE}|${String(r.REPORT_DATE).slice(0, 10)}|inc=${r.OPERATE_INCOME}|perOcf=${r.PER_NETCASH_OPERATE}`,
  ),
);

const usm = await rows("RPT_USF10_FN_GMAININDICATOR", '(SECUCODE="TSLA.O")', 8);
console.log(
  "TSLA US main",
  usm.map(
    (r) =>
      `${r.REPORT_TYPE}|${r.REPORT_DATA_TYPE}|${String(r.REPORT_DATE).slice(0, 10)}|inc=${r.OPERATE_INCOME}`,
  ),
);
