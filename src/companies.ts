export type MarketCurrency = "CNY" | "HKD" | "USD";
export type Board = "A" | "H" | "US" | "HK";
/** primary: 主上市地（同股多地不重复加）；ah: A/H 股本拆分累计；sum: 各地总市值直接相加（一般不用于同股 ADR） */
export type AggregateMode = "primary" | "ah" | "sum";

export interface Listing {
  secid: string;
  code: string;
  market: string;
  currency: MarketCurrency;
  board: Board;
}

export interface Company {
  id: string;
  name: string;
  listings: Listing[];
  primarySecid: string;
  aggregate: AggregateMode;
}

/** 市场前缀 → 上市地货币；行情 f20 按该货币计 */
export function currencyOfSecid(secid: string): MarketCurrency {
  const market = secid.split(".")[0];
  if (market === "116") return "HKD";
  if (market === "105" || market === "106" || market === "107") return "USD";
  return "CNY";
}

export function marketLabel(secid: string): string {
  const market = secid.split(".")[0];
  switch (market) {
    case "0":
      return "深";
    case "1":
      return "沪";
    case "116":
      return "港";
    case "105":
      return "纳斯达克";
    case "106":
      return "纽交所";
    case "107":
      return "美交所";
    default:
      return market;
  }
}

export function boardOfSecid(secid: string): Board {
  const market = secid.split(".")[0];
  if (market === "116") return "HK";
  if (market === "105" || market === "106" || market === "107") return "US";
  return "A";
}

export function listingFromSecid(secid: string, code?: string): Listing {
  return {
    secid,
    code: code || secid.split(".")[1] || secid,
    market: marketLabel(secid),
    currency: currencyOfSecid(secid),
    board: boardOfSecid(secid),
  };
}

/** A 股 secid → 东财 SECUCODE，用于查股本 */
export function toSecucode(secid: string): string | null {
  const [m, code] = secid.split(".");
  if (!code) return null;
  if (m === "0") return `${code}.SZ`;
  if (m === "1") return `${code}.SH`;
  return null;
}

function L(secid: string, board: Board, code?: string): Listing {
  return {
    ...listingFromSecid(secid, code),
    board,
  };
}

export const DEFAULT_COMPANIES: Company[] = [
  // —— 全球整车 ——
  {
    id: "tsla",
    name: "特斯拉",
    listings: [L("105.TSLA", "US", "TSLA")],
    primarySecid: "105.TSLA",
    aggregate: "primary",
  },
  {
    id: "tm",
    name: "丰田汽车",
    listings: [L("106.TM", "US", "TM")],
    primarySecid: "106.TM",
    aggregate: "primary",
  },
  {
    id: "hmc",
    name: "本田汽车",
    listings: [L("106.HMC", "US", "HMC")],
    primarySecid: "106.HMC",
    aggregate: "primary",
  },
  {
    id: "gm",
    name: "通用汽车",
    listings: [L("105.GM", "US", "GM")],
    primarySecid: "105.GM",
    aggregate: "primary",
  },
  {
    id: "f",
    name: "福特汽车",
    listings: [L("106.F", "US", "F")],
    primarySecid: "106.F",
    aggregate: "primary",
  },
  {
    id: "stla",
    name: "Stellantis",
    listings: [L("106.STLA", "US", "STLA")],
    primarySecid: "106.STLA",
    aggregate: "primary",
  },
  {
    id: "race",
    name: "法拉利",
    listings: [L("106.RACE", "US", "RACE")],
    primarySecid: "106.RACE",
    aggregate: "primary",
  },

  // —— 中国整车集团 / 新势力 ——
  {
    id: "byd",
    name: "比亚迪",
    listings: [L("0.002594", "A", "002594"), L("116.01211", "H", "01211")],
    primarySecid: "0.002594",
    aggregate: "ah",
  },
  {
    id: "xiaomi",
    name: "小米集团",
    listings: [L("116.01810", "HK", "01810")],
    primarySecid: "116.01810",
    aggregate: "primary",
  },
  {
    id: "geely",
    name: "吉利汽车",
    listings: [L("116.00175", "HK", "00175")],
    primarySecid: "116.00175",
    aggregate: "primary",
  },
  {
    id: "chery",
    name: "奇瑞汽车",
    listings: [L("116.09973", "HK", "09973")],
    primarySecid: "116.09973",
    aggregate: "primary",
  },
  {
    id: "gwm",
    name: "长城汽车",
    listings: [L("1.601633", "A", "601633"), L("116.02333", "H", "02333")],
    primarySecid: "1.601633",
    aggregate: "ah",
  },
  {
    id: "li",
    name: "理想",
    listings: [L("116.02015", "HK", "02015"), L("105.LI", "US", "LI")],
    primarySecid: "116.02015",
    aggregate: "primary",
  },
  {
    id: "saic",
    name: "上汽集团",
    listings: [L("1.600104", "A", "600104")],
    primarySecid: "1.600104",
    aggregate: "primary",
  },
  {
    id: "changan",
    name: "长安汽车",
    listings: [L("0.000625", "A", "000625")],
    primarySecid: "0.000625",
    aggregate: "primary",
  },
  {
    id: "seres",
    name: "赛力斯",
    listings: [L("1.601127", "A", "601127"), L("116.09927", "H", "09927")],
    primarySecid: "1.601127",
    aggregate: "ah",
  },
  {
    id: "xpev",
    name: "小鹏",
    listings: [L("116.09868", "HK", "09868"), L("106.XPEV", "US", "XPEV")],
    primarySecid: "116.09868",
    aggregate: "primary",
  },
  {
    id: "nio",
    name: "蔚来",
    listings: [L("116.09866", "HK", "09866"), L("106.NIO", "US", "NIO")],
    primarySecid: "116.09866",
    aggregate: "primary",
  },
  {
    id: "gac",
    name: "广汽集团",
    listings: [L("1.601238", "A", "601238"), L("116.02238", "H", "02238")],
    primarySecid: "1.601238",
    aggregate: "ah",
  },
  {
    id: "leapmotor",
    name: "零跑",
    listings: [L("116.09863", "HK", "09863")],
    primarySecid: "116.09863",
    aggregate: "primary",
  },
  {
    id: "faw-jiefang",
    name: "一汽解放",
    listings: [L("0.000800", "A", "000800")],
    primarySecid: "0.000800",
    aggregate: "primary",
  },
  {
    id: "df-motor",
    name: "东风股份",
    listings: [L("1.600006", "A", "600006")],
    primarySecid: "1.600006",
    aggregate: "primary",
  },
  {
    id: "baic",
    name: "北汽蓝谷",
    listings: [L("1.600733", "A", "600733")],
    primarySecid: "1.600733",
    aggregate: "primary",
  },
  {
    id: "jac",
    name: "江淮汽车",
    listings: [L("1.600418", "A", "600418")],
    primarySecid: "1.600418",
    aggregate: "primary",
  },
  {
    id: "jmc",
    name: "江铃汽车",
    listings: [L("0.000550", "A", "000550")],
    primarySecid: "0.000550",
    aggregate: "primary",
  },
  {
    id: "foton",
    name: "福田汽车",
    listings: [L("1.600166", "A", "600166")],
    primarySecid: "1.600166",
    aggregate: "primary",
  },
  {
    id: "yutong",
    name: "宇通客车",
    listings: [L("1.600066", "A", "600066")],
    primarySecid: "1.600066",
    aggregate: "primary",
  },
  {
    id: "sinotruk",
    name: "中国重汽",
    listings: [L("0.000951", "A", "000951"), L("116.03808", "H", "03808")],
    primarySecid: "0.000951",
    aggregate: "ah",
  },
  {
    id: "weichai",
    name: "潍柴动力",
    listings: [L("0.000338", "A", "000338"), L("116.02338", "H", "02338")],
    primarySecid: "0.000338",
    aggregate: "ah",
  },
  {
    id: "haima",
    name: "海马汽车",
    listings: [L("0.000572", "A", "000572")],
    primarySecid: "0.000572",
    aggregate: "primary",
  },
  {
    id: "zotye",
    name: "众泰汽车",
    listings: [L("0.000980", "A", "000980")],
    primarySecid: "0.000980",
    aggregate: "primary",
  },
  {
    id: "qianli",
    name: "千里科技",
    listings: [L("1.601777", "A", "601777")],
    primarySecid: "1.601777",
    aggregate: "primary",
  },

  // —— 其他上市新势力 / EV ——
  {
    id: "rivn",
    name: "Rivian",
    listings: [L("105.RIVN", "US", "RIVN")],
    primarySecid: "105.RIVN",
    aggregate: "primary",
  },
  {
    id: "lcid",
    name: "Lucid",
    listings: [L("105.LCID", "US", "LCID")],
    primarySecid: "105.LCID",
    aggregate: "primary",
  },
  {
    id: "psny",
    name: "极星汽车",
    listings: [L("105.PSNY", "US", "PSNY")],
    primarySecid: "105.PSNY",
    aggregate: "primary",
  },
  {
    id: "vfs",
    name: "VinFast",
    listings: [L("105.VFS", "US", "VFS")],
    primarySecid: "105.VFS",
    aggregate: "primary",
  },
];

/** secid → 已知公司模板，用于搜索合并多地上市 */
export const COMPANY_BY_SECID = new Map<string, Company>();
for (const c of DEFAULT_COMPANIES) {
  for (const l of c.listings) {
    COMPANY_BY_SECID.set(l.secid.toUpperCase(), c);
  }
}

export const ALLOWED_MARKETS = new Set(["0", "1", "105", "106", "107", "116"]);
export const MAX_WATCHLIST = 80;
export const MAX_LISTINGS = 160;
