const ids = [
  "106.TM",
  "106.HMC",
  "105.GM",
  "106.F",
  "106.STLA",
  "106.RACE",
  "105.PSNY",
  "105.VFS",
  "116.00489",
  "116.09973",
  "0.000800",
  "1.600006",
  "0.000550",
  "0.000951",
  "116.03808",
  "0.000338",
  "116.02338",
  "1.600066",
  "1.600166",
  "0.000572",
  "0.000980",
  "1.601777",
  "105.LCID",
];
const url =
  `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&invt=2&fields=f2,f12,f13,f14,f20` +
  `&secids=${ids.join(",")}&np=1&pi=0&pz=${ids.length}`;
const j = await (
  await fetch(url, {
    headers: { Referer: "https://quote.eastmoney.com/", "User-Agent": "Mozilla/5.0" },
  })
).json();
const rows = Array.isArray(j.data?.diff) ? j.data.diff : Object.values(j.data?.diff || {});
for (const r of rows) {
  console.log(`${r.f13}.${r.f12}`, r.f14, "f20=", r.f20, "price=", r.f2);
}
