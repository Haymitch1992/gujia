const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function equity(secucode) {
  const params = new URLSearchParams({
    reportName: "RPT_F10_EH_EQUITY",
    columns:
      "SECUCODE,SECURITY_CODE,END_DATE,TOTAL_SHARES,LISTED_A_SHARES,H_FREE_SHARE,LIMITED_H_SHARES,FREE_SHARES,LIMITED_A_SHARES",
    filter: `(SECUCODE="${secucode}")`,
    pageNumber: "1",
    pageSize: "1",
    sortTypes: "-1",
    sortColumns: "END_DATE",
    source: "HSF10",
    client: "PC",
  });
  const url = `https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`;
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Referer: "https://emweb.securities.eastmoney.com/" },
  });
  const json = await res.json();
  console.log(secucode, JSON.stringify(json?.result?.data?.[0] ?? json, null, 2));
}

await equity("002594.SZ");
await equity("601633.SH");
await equity("601238.SH");
