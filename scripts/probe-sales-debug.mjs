import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { PDFParse } from "pdf-parse";
import { parseSalesText } from "../server/sales.ts";

const TITLE_RE = /产销|产、销|交付|销量|銷量|Delivery|Sales|产销量/i;

async function list(code, annType) {
  const url =
    `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=40&page_index=1` +
    `&ann_type=${annType}&client_source=web&stock_list=${code}`;
  const r = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0", Referer: "https://data.eastmoney.com/" },
  });
  const j = await r.json();
  return (j?.data?.list || []).filter((x) => TITLE_RE.test(x.title || ""));
}

async function pdf(art) {
  const r = await fetch(`https://pdf.dfcfw.com/pdf/H2_${art}_1.pdf`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  console.log("pdf", art, r.status, r.headers.get("content-type"));
  if (!r.ok) return "";
  const buf = Buffer.from(await r.arrayBuffer());
  console.log("buf", buf.length, buf.subarray(0, 5).toString());
  if (buf.length < 1000) return "";
  const p = new PDFParse({ data: buf });
  try {
    const t = await p.getText();
    return t.text || "";
  } finally {
    await p.destroy();
  }
}

for (const [name, code, type] of [
  ["长安", "000625", "A"],
  ["奇瑞", "09973", "H"],
  ["宇通", "600066", "A"],
  ["江淮", "600418", "A"],
]) {
  const hits = await list(code, type);
  console.log("\n==", name, "hits", hits.slice(0, 2).map((h) => h.title));
  if (!hits[0]) continue;
  const text = await pdf(hits[0].art_code);
  console.log("textlen", text.length);
  console.log("parsed", parseSalesText(text, hits[0].title));
  if (text.length < 80) console.log(text);
  else console.log(text.replace(/\s+/g, " ").slice(0, 280));
}
