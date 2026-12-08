const UA = "Mozilla/5.0";
const tests = [
  ["push2", "https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&fields=f2,f12,f13,f14,f20&secids=0.002594&np=1&pz=1"],
  ["tencent", "https://qt.gtimg.cn/q=sz002594"],
  ["sina", "https://hq.sinajs.cn/list=sz002594"],
  ["em_hist", "https://push2his.eastmoney.com/api/qt/stock/get?secid=0.002594&fields=f43,f57,f58,f169,f170,f46,f44,f45,f168,f47,f48,f60,f116"],
];

for (const [name, url] of tests) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://finance.sina.com.cn/" },
      signal: AbortSignal.timeout(8000),
    });
    const t = await r.text();
    console.log(name, r.status, t.slice(0, 160).replace(/\s+/g, " "));
  } catch (e) {
    console.log(name, "ERR", e.message);
  }
}
