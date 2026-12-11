import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { PDFParse } from "pdf-parse";

const r = await fetch("https://pdf.dfcfw.com/pdf/H2_AN202612011832257619_1.pdf", {
  headers: { "User-Agent": "Mozilla/5.0" },
});
const buf = Buffer.from(await r.arrayBuffer());
const p = new PDFParse({ data: buf });
const t = await p.getText();
await p.destroy();
const raw = t.text || "";
console.log("len", raw.length);
const lines = raw
  .replace(/,/g, "")
  .split(/\n/)
  .map((l) => l.replace(/[ \t]+/g, " ").trim())
  .filter(Boolean);
console.log("lines", lines.length);
for (const l of lines) {
  if (/合计|总计|新能源|赛力斯|产品|本月/.test(l)) console.log(">", l);
}
console.log("--- all ---");
for (const l of lines) console.log(l);
