import { getQuotes } from "../server/quotes.ts";

const pairs = [
  ["比亚迪A", "0.002594"],
  ["比亚迪H", "116.01211"],
  ["理想美", "105.LI"],
  ["理想港", "116.02015"],
  ["蔚来美", "106.NIO"],
  ["蔚来港", "116.09866"],
  ["小鹏美", "106.XPEV"],
  ["小鹏港", "116.09868"],
  ["长城A", "1.601633"],
  ["长城H", "116.02333"],
];

const secids = pairs.map(([, id]) => id);
const q = await getQuotes(secids);
for (const [label, secid] of pairs) {
  const i = q.items.find((x) => x.secid.toUpperCase() === secid.toUpperCase());
  console.log(
    label,
    i
      ? `price=${i.price} native=${i.marketCapNative} cny=${(i.marketCapCny / 1e8).toFixed(0)}亿`
      : "missing",
  );
}
