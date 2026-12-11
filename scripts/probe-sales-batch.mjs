import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { DEFAULT_COMPANIES } from "../src/companies.ts";
import { getCompanyQuotes } from "../server/quotes.ts";

const t0 = Date.now();
const companies = DEFAULT_COMPANIES.map((c) => ({
  id: c.id,
  name: c.name,
  primarySecid: c.primarySecid,
  aggregate: c.aggregate,
  listings: c.listings,
}));
console.log("companies", companies.length);
const data = await getCompanyQuotes(companies);
console.log("elapsed_ms", Date.now() - t0);
let ok = 0;
let miss = 0;
for (const i of data.items) {
  if (i.sales?.monthSales != null || i.sales?.ytdSales != null) {
    ok += 1;
    console.log("OK", i.name, i.sales.monthSales, i.sales.ytdSales);
  } else {
    miss += 1;
    console.log("MISS", i.name);
  }
}
console.log({ ok, miss });
