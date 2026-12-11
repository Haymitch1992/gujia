import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { getCompanyQuotes } from "../server/quotes.ts";
import { fetchSalesVolume } from "../server/sales.ts";

console.log("direct byd", await fetchSalesVolume("0.002594"));

const data = await getCompanyQuotes([
  {
    id: "byd",
    name: "比亚迪",
    primarySecid: "0.002594",
    aggregate: "ah",
    listings: [
      { secid: "0.002594", code: "002594", board: "A" },
      { secid: "116.01211", board: "H" },
    ],
  },
  {
    id: "li",
    name: "理想",
    primarySecid: "116.02015",
    aggregate: "primary",
    listings: [{ secid: "116.02015", board: "HK" }],
  },
]);
for (const i of data.items) {
  console.log("quote", i.name, JSON.stringify(i.sales));
}
