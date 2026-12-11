import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { PDFParse } from "pdf-parse";

async function full(art) {
  const r = await fetch(`https://pdf.dfcfw.com/pdf/H2_${art}_1.pdf`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  const buf = Buffer.from(await r.arrayBuffer());
  const p = new PDFParse({ data: buf });
  const t = await p.getText();
  await p.destroy();
  return t.text || "";
}

console.log("==== YUTONG ====");
console.log(await full("AN202612021832298386"));
console.log("==== JAC ====");
console.log(await full("AN202612041832385196"));
console.log("==== CHERY ====");
console.log(await full("AN202612011832269205"));
