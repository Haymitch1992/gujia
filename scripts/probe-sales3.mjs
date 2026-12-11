const UA = "Mozilla/5.0";

async function tryGet(label, url) {
  try {
    const r = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Referer: "https://data.eastmoney.com/report/",
      },
      signal: AbortSignal.timeout(12000),
    });
    const t = await r.text();
    console.log(label, r.status, t.slice(0, 350).replace(/\s+/g, " "));
  } catch (e) {
    console.log(label, "ERR", e.message);
  }
}

const names = [
  "RPT_ORGA_BASICINFO",
  "RPT_F10_INFO_ORGPROFILE",
  "RPT_F10_ORG_PROFILE",
  "RPTA_APP_COMPREHENSIVE",
  "RPT_CUSTOM_STOCK_CELL",
  "RPT_STOCK_CELL_DATA",
  "RPT_VALUEANALYSIS_DET",
  "RPT_DMSK_TS_CAR",
  "RPT_INDUSTRY_CAR",
  "RPT_AUTO_SALES",
  "RPT_AUTOMOBILE_SALES",
  "RPT_BRAND_CAR_SALES",
  "RPT_PASSENGER_CAR_SALES",
];

for (const report of names) {
  const p = new URLSearchParams({
    reportName: report,
    columns: "ALL",
    filter: '(SECURITY_CODE="002594")',
    pageNumber: "1",
    pageSize: "3",
    source: "WEB",
    client: "WEB",
  });
  await tryGet(report, `https://datacenter-web.eastmoney.com/api/data/v1/get?${p}`);
}

// 特色数据 / 核心题材 related
await tryGet(
  "core",
  "https://emweb.securities.eastmoney.com/PC_HSF10/CoreConception/PageAjax?code=SZ002594",
);
await tryGet(
  "ops",
  "https://emweb.securities.eastmoney.com/PC_HSF10/OperationsRequired/PageAjax?code=SZ002594",
);
await tryGet(
  "business",
  "https://emweb.securities.eastmoney.com/PC_HSF10/BusinessAnalysis/PageAjax?code=SZ002594",
);
