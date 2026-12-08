import { ALLOWED_MARKETS, marketLabel } from "../src/companies.ts";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ALLOWED_TYPES = new Set(["沪A", "深A", "京A", "港股", "美股"]);
const NOISE_NAME =
  /购[AB]|沽[AB]|ETF|做多|做空|期权|窝轮|牛熊|界内证|收益溢价|Wt\b|Warrant/i;

export interface SearchHit {
  secid: string;
  code: string;
  name: string;
  market: string;
  type: string;
}

export async function searchStocks(keyword: string, limit = 8): Promise<SearchHit[]> {
  const q = keyword.trim();
  if (!q) return [];

  const params = new URLSearchParams({
    client: "web",
    clientType: "webSuggest",
    clientVersion: "lastest",
    keyword: q,
    pageIndex: "1",
    pageSize: String(Math.max(limit * 3, 15)),
  });

  const url = `https://search-codetable.eastmoney.com/codetable/search/web?${params}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Referer: "https://www.eastmoney.com/",
    },
  });
  if (!res.ok) {
    throw new Error(`搜索上游 HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    result?: Array<{
      code?: string;
      shortName?: string;
      market?: number | string;
      securityTypeName?: string;
    }>;
  };

  const items = json.result ?? [];
  const out: SearchHit[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    const type = String(item.securityTypeName ?? "");
    if (!ALLOWED_TYPES.has(type)) continue;
    const market = String(item.market ?? "");
    if (!ALLOWED_MARKETS.has(market)) continue;
    const code = String(item.code ?? "");
    if (!code) continue;
    const name = String(item.shortName ?? code);
    if (NOISE_NAME.test(name) || NOISE_NAME.test(code)) continue;
    // 港股窝轮代码常见为 5 位且以 1/2/5/6 开头的衍生品较多，保留普通正股
    if (market === "116" && /^[1256]\d{4}$/.test(code) && /购|沽/.test(name)) continue;
    const secid = `${market}.${code}`;
    const key = secid.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      secid,
      code,
      name,
      market: marketLabel(secid),
      type,
    });
  }

  // 国内口径优先：A 股 > 港股 > 美股
  const rank: Record<string, number> = {
    沪A: 0,
    深A: 0,
    京A: 0,
    港股: 1,
    美股: 2,
  };
  out.sort((a, b) => (rank[a.type] ?? 9) - (rank[b.type] ?? 9));
  return out.slice(0, limit);
}
