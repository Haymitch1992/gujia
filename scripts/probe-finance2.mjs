const UA = "Mozilla/5.0";

async function rows(report, filter, pageSize = 80) {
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
  const url = `https://datacenter.eastmoney.com/securities/api/data/v1/get?${p}`;
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Referer: "https://emweb.securities.eastmoney.com/" },
  });
  const j = await r.json();
  return j?.result?.data ?? [];
}

function showItems(label, data) {
  console.log("\n==", label, "n=" + data.length);
  if (!data[0]) return;
  console.log("sample keys", Object.keys(data[0]).join("|"));
  const date = data[0].REPORT_DATE || data[0].STD_REPORT_DATE;
  const same = data.filter((d) => (d.REPORT_DATE || d.STD_REPORT_DATE) === date);
  for (const row of same.slice(0, 40)) {
    const name = row.STD_ITEM_NAME || row.ITEM_NAME || row.ACCOUNT_NAME || row.REPORT;
    const amt = row.AMOUNT ?? row.ITEM_AMOUNT ?? row.VALUE;
    if (name && /营收|收入|现金|经营|Revenue|Cash|Operat/i.test(String(name))) {
      console.log(" ", name, amt, row.CURRENCY || row.CURRENCY_ABBR || "");
    }
  }
  // also print first few item names
  console.log(
    " first items:",
    same
      .slice(0, 15)
      .map((r) => r.STD_ITEM_NAME || r.ITEM_NAME || r.ACCOUNT_NAME || r.REPORT)
      .join(" / "),
  );
}

const aMain = await rows("RPT_F10_FINANCE_MAINFINADATA", '(SECUCODE="002594.SZ")', 1);
console.log("A MAIN", {
  TOTALOPERATEREVE: aMain[0]?.TOTALOPERATEREVE,
  PARENTNETPROFIT: aMain[0]?.PARENTNETPROFIT,
  NETCASH_OPERATE_PK: aMain[0]?.NETCASH_OPERATE_PK,
  REPORT_DATE_NAME: aMain[0]?.REPORT_DATE_NAME,
  CURRENCY: aMain[0]?.CURRENCY,
});

const hkMain = await rows("RPT_HKF10_FN_GMAININDICATOR", '(SECUCODE="02015.HK")', 1);
console.log("HK MAIN", {
  OPERATE_INCOME: hkMain[0]?.OPERATE_INCOME,
  HOLDER_PROFIT: hkMain[0]?.HOLDER_PROFIT,
  PER_NETCASH_OPERATE: hkMain[0]?.PER_NETCASH_OPERATE,
  REPORT_TYPE: hkMain[0]?.REPORT_TYPE,
  CURRENCY: hkMain[0]?.CURRENCY,
});

showItems("HK income", await rows("RPT_HKF10_FN_INCOME", '(SECUCODE="02015.HK")', 100));
showItems("US income", await rows("RPT_USF10_FN_INCOME", '(SECUCODE="TSLA.O")', 100));
showItems("US cashflow", await rows("RPT_USSK_FN_CASHFLOW", '(SECUCODE="TSLA.O")', 100));

for (const report of [
  "RPT_HKF10_FN_CASHFLOW",
  "RPT_HKSK_FN_CASHFLOW",
  "RPT_HKF10_FN_GCASHFLOW",
  "RPT_HKF10_FINANCE_CASHFLOW",
]) {
  const d = await rows(report, '(SECUCODE="02015.HK")', 5);
  console.log(report, d.length ? "ok " + Object.keys(d[0]).slice(0, 8).join(",") : "empty");
}

for (const report of [
  "RPT_USF10_FN_GMAININDICATOR",
  "RPT_USF10_FN_MAININDICATOR",
  "RPT_USF10_FINANCE_MAININDICATOR",
  "RPT_USF10_FN_MAINFINADATA",
]) {
  const d = await rows(report, '(SECUCODE="TSLA.O")', 1);
  console.log(report, d.length ? JSON.stringify(d[0]).slice(0, 200) : "empty");
}
