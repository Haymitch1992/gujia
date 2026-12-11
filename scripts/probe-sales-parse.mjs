import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { PDFParse } from "pdf-parse";
import { parseSalesText } from "../server/sales.ts";

async function pdfText(art) {
  const r = await fetch(`https://pdf.dfcfw.com/pdf/H2_${art}_1.pdf`, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(20000),
  });
  const buf = Buffer.from(await r.arrayBuffer());
  const p = new PDFParse({ data: buf });
  const t = await p.getText();
  await p.destroy();
  return t.text || "";
}

const cases = [
  ["BYD", "AN202612011832265516", "比亚迪:2026年11月产销快报"],
  ["Seres", "AN202612011832257619", "赛力斯:2026年11月份产销快报"],
  ["GWM", "AN202612011832264240", "长城汽车:2026年11月产销快报"],
  ["SAIC", "AN202612011832255428", "上汽集团:2026年11月份产销快报"],
  ["GAC", "AN202612041832388020", "广汽集团:2026年11月产销快报"],
  ["BAIC", "AN202612011832253530", "北汽蓝谷:子公司2026年11月份产销快报"],
  ["Geely", "AN202612011832256630", "未经审核之二零二六年十一月销量"],
  ["LI", "AN202612011832245320", "自愿公告 2026年11月交付更新资料"],
  ["XPEV", "AN202612011832235454", "自愿公告 2026年11月智能车交付数据"],
  ["NIO", "AN202612011832245588", "自愿公告 - 2026年11月交付更新资料"],
];

for (const [name, art, title] of cases) {
  const text = await pdfText(art);
  console.log(name, parseSalesText(text, title));
}
