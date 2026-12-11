const r = await fetch(
  "https://emweb.securities.eastmoney.com/PC_HSF10/OperationsRequired/PageAjax?code=SZ002594",
  {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Referer: "https://emweb.securities.eastmoney.com/",
    },
  },
);
const j = await r.json();
console.log("top keys", Object.keys(j));
for (const [k, v] of Object.entries(j)) {
  const s = JSON.stringify(v);
  if (/销量|交付|产销|辆|SALE|DELIV/i.test(s)) {
    console.log("\nHIT", k, s.slice(0, 800));
  }
}

// also try LI / NIO codes
for (const code of ["HK02015", "USLI", "SZ000625"]) {
  const rr = await fetch(
    `https://emweb.securities.eastmoney.com/PC_HSF10/OperationsRequired/PageAjax?code=${code}`,
    { headers: { "User-Agent": "Mozilla/5.0", Referer: "https://emweb.securities.eastmoney.com/" } },
  );
  const jj = await rr.json();
  const s = JSON.stringify(jj);
  console.log("\n", code, "keys", Object.keys(jj), "sales?", /销量|交付|产销/.test(s), s.slice(0, 200));
}
