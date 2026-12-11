import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { fetchSalesVolume } from "../server/sales.ts";

for (const secid of ["0.002594", "1.601127", "116.02015", "116.00175", "105.TSLA"]) {
  const s = await fetchSalesVolume(secid);
  console.log(secid, s);
}
