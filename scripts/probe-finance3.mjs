const UA = "Mozilla/5.0";

async function rows(report, filter, pageSize = 50) {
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
  return j?.result?.data ?? [];
}

const us = (await rows("RPT_USF10_FN_GMAININDICATOR", '(SECUCODE="TSLA.O")', 1))[0];
console.log(
  "US MAIN keys",
  Object.keys(us || {})
    .filter((k) => /REV|INCOME|CASH|OPERAT|PROFIT|REPORT|CURRENCY|EPS/i.test(k))
    .join("|"),
);
for (const [k, v] of Object.entries(us || {})) {
  if (/OPERATE_INCOME|TOTAL|NETCASH|HOLDER|REPORT|CURRENCY|REVENUE/i.test(k) && v != null) {
    console.log(k, v);
  }
}

const hkCf = await rows("RPT_HKSK_FN_CASHFLOW", '(SECUCODE="02015.HK")', 120);
const date = hkCf[0]?.REPORT_DATE;
console.log("\nHK CF date", date);
for (const row of hkCf.filter((d) => d.REPORT_DATE === date)) {
  const name = row.ITEM_NAME || "";
  if (/经营|现金|营运/.test(name)) console.log(name, row.AMOUNT);
}

const usLi = await rows("RPT_USF10_FN_GMAININDICATOR", '(SECUCODE="LI.O")', 1);
console.log("\nLI.O", usLi[0] ? "ok" : "empty", usLi[0]?.SECURITY_NAME_ABBR);
const nio = await rows("RPT_USF10_FN_GMAININDICATOR", '(SECUCODE="NIO.N")', 1);
console.log("NIO.N", nio[0] ? "ok" : "empty", nio[0]?.SECURITY_NAME_ABBR);
const xpev = await rows("RPT_USF10_FN_GMAININDICATOR", '(SECUCODE="XPEV.N")', 1);
console.log("XPEV.N", xpev[0] ? "ok" : "empty", xpev[0]?.SECURITY_NAME_ABBR);
