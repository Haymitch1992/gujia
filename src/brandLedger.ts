export type BrandFate = "dead" | "alive";

/** 0–100：自我造血能力 / 资金链韧性（定性对照，非财务审计） */
export interface BrandEntry {
  id: string;
  name: string;
  fate: BrandFate;
  year: string | null;
  note: string;
  region: "CN" | "JP" | "US" | "EU" | "KR" | "OTHER";
  /** 自我造血能力：经营造血、规模与盈利可持续性 */
  hematopoiesis: number;
  /** 资金链韧性：股东背景、融资能力、现金缓冲 */
  resilience: number;
}

export type LedgerQuadrant = "west" | "alms" | "nether" | "band";

export const QUADRANT_META: Record<
  LedgerQuadrant,
  { title: string; subtitle: string; hint: string }
> = {
  west: {
    title: "西天正果",
    subtitle: "高造血 · 高韧性",
    hint: "经营能回血，背后又撑得住——修成正果之位",
  },
  alms: {
    title: "化缘求生",
    subtitle: "低造血 · 高韧性",
    hint: "自身造血尚弱，但尚能化缘续命",
  },
  nether: {
    title: "幽冥名录",
    subtitle: "低造血 · 低韧性",
    hint: "两头皆弱，易入轮回；已故多落此间",
  },
  band: {
    title: "紧箍难耐",
    subtitle: "高造血 · 低韧性",
    hint: "有本事赚钱，资金链却如紧箍——一念成危",
  },
};

export function brandQuadrant(b: Pick<BrandEntry, "hematopoiesis" | "resilience">): LedgerQuadrant {
  const highH = b.hematopoiesis >= 50;
  const highR = b.resilience >= 50;
  if (highH && highR) return "west";
  if (!highH && highR) return "alms";
  if (!highH && !highR) return "nether";
  return "band";
}

/**
 * 汽车品牌「生死簿」——西游四象限对照。
 * 横轴自我造血，纵轴资金链韧性；口径为消费品牌叙事，非投资建议。
 */
export const BRAND_LEDGER: BrandEntry[] = [
  // —— 已故（多在幽冥）——
  { id: "hiphi", name: "高合 HiPhi", fate: "dead", year: "2024", note: "华人运通破产重整，品牌停摆", region: "CN", hematopoiesis: 28, resilience: 18 },
  { id: "wm", name: "威马", fate: "dead", year: "2023", note: "破产重整，门店与交付基本停摆", region: "CN", hematopoiesis: 22, resilience: 14 },
  { id: "byton", name: "拜腾 Byton", fate: "dead", year: "2021", note: "量产夭折，品牌退出市场", region: "CN", hematopoiesis: 12, resilience: 10 },
  { id: "hengchi", name: "恒驰", fate: "dead", year: "2023", note: "恒大汽车停产停售，品牌名存实亡", region: "CN", hematopoiesis: 8, resilience: 6 },
  { id: "enovate", name: "天际", fate: "dead", year: "2023", note: "经营停滞，渠道退场", region: "CN", hematopoiesis: 16, resilience: 12 },
  { id: "aiways", name: "爱驰", fate: "dead", year: "2023", note: "海外受挫后国内停摆", region: "CN", hematopoiesis: 18, resilience: 15 },
  { id: "borgward", name: "宝沃", fate: "dead", year: "2021", note: "福田宝沃破产，品牌停售", region: "CN", hematopoiesis: 20, resilience: 16 },
  { id: "qoros", name: "观致", fate: "dead", year: "2021", note: "长期停产，品牌休眠", region: "CN", hematopoiesis: 14, resilience: 20 },
  { id: "zotye", name: "众泰", fate: "dead", year: "2019", note: "暴雷后品牌近乎消失", region: "CN", hematopoiesis: 10, resilience: 8 },
  { id: "lifan", name: "力帆", fate: "dead", year: "2020", note: "破产重整后乘用车品牌退场", region: "CN", hematopoiesis: 15, resilience: 12 },
  { id: "yema", name: "野马汽车", fate: "dead", year: "2019", note: "乘用车停产，品牌退出", region: "CN", hematopoiesis: 12, resilience: 10 },
  { id: "hanteng", name: "汉腾", fate: "dead", year: "2020", note: "经营困难后停售", region: "CN", hematopoiesis: 14, resilience: 11 },
  { id: "sitech", name: "电咖", fate: "dead", year: "2019", note: "造车新势力早期出局", region: "CN", hematopoiesis: 10, resilience: 8 },
  { id: "nexttev", name: "新特", fate: "dead", year: "2019", note: "DESTINY 未能量产即停", region: "CN", hematopoiesis: 6, resilience: 5 },
  { id: "saleen", name: "赛麟", fate: "dead", year: "2020", note: "纠纷与停摆后消失", region: "CN", hematopoiesis: 8, resilience: 7 },
  { id: "yudo", name: "云度", fate: "dead", year: "2021", note: "新能源乘用车停运", region: "CN", hematopoiesis: 12, resilience: 10 },
  { id: "luxgen", name: "裕隆纳智捷", fate: "dead", year: "2020", note: "大陆市场退出，品牌收缩", region: "CN", hematopoiesis: 18, resilience: 22 },
  { id: "pontiac", name: "Pontiac 庞蒂亚克", fate: "dead", year: "2010", note: "通用关闭品牌", region: "US", hematopoiesis: 35, resilience: 25 },
  { id: "saturn", name: "Saturn 土星", fate: "dead", year: "2010", note: "通用重组中关停", region: "US", hematopoiesis: 30, resilience: 22 },
  { id: "oldsmobile", name: "Oldsmobile", fate: "dead", year: "2004", note: "通用历史品牌停用", region: "US", hematopoiesis: 28, resilience: 20 },
  { id: "saab", name: "Saab 萨博", fate: "dead", year: "2011", note: "破产后量产终止", region: "EU", hematopoiesis: 32, resilience: 12 },
  { id: "rover", name: "Rover 罗孚", fate: "dead", year: "2005", note: "MG 罗孚破产，罗孚牌休眠", region: "EU", hematopoiesis: 25, resilience: 10 },
  { id: "hummer", name: "Hummer 悍马（旧）", fate: "dead", year: "2010", note: "原燃油悍马停产；后为 EV 子品牌重生", region: "US", hematopoiesis: 38, resilience: 18 },

  // —— 仍在 ——
  { id: "byd", name: "比亚迪", fate: "alive", year: null, note: "王朝 / 海洋 / 仰望 / 腾势", region: "CN", hematopoiesis: 92, resilience: 88 },
  { id: "tesla", name: "特斯拉", fate: "alive", year: null, note: "全球纯电主力品牌", region: "US", hematopoiesis: 90, resilience: 86 },
  { id: "toyota", name: "丰田", fate: "alive", year: null, note: "混动与电动并行", region: "JP", hematopoiesis: 94, resilience: 95 },
  { id: "vw", name: "大众", fate: "alive", year: null, note: "ID. 系列与燃油并行", region: "EU", hematopoiesis: 86, resilience: 90 },
  { id: "benz", name: "奔驰", fate: "alive", year: null, note: "豪华品牌，电动化推进中", region: "EU", hematopoiesis: 88, resilience: 92 },
  { id: "bmw", name: "宝马", fate: "alive", year: null, note: "i 系列与燃油并行", region: "EU", hematopoiesis: 87, resilience: 91 },
  { id: "geely", name: "吉利", fate: "alive", year: null, note: "吉利银河 / 几何等", region: "CN", hematopoiesis: 82, resilience: 84 },
  { id: "lynk", name: "领克", fate: "alive", year: null, note: "吉利与沃尔沃合资品牌", region: "CN", hematopoiesis: 72, resilience: 80 },
  { id: "zeekr", name: "极氪", fate: "alive", year: null, note: "吉利高端纯电", region: "CN", hematopoiesis: 68, resilience: 78 },
  { id: "gwm", name: "长城", fate: "alive", year: null, note: "哈弗 / 魏牌 / 坦克 / 欧拉", region: "CN", hematopoiesis: 78, resilience: 80 },
  { id: "li", name: "理想", fate: "alive", year: null, note: "增程与纯电并行", region: "CN", hematopoiesis: 80, resilience: 76 },
  { id: "xpeng", name: "小鹏", fate: "alive", year: null, note: "智能纯电", region: "CN", hematopoiesis: 62, resilience: 58 },
  { id: "nio", name: "蔚来", fate: "alive", year: null, note: "换电与高端纯电", region: "CN", hematopoiesis: 55, resilience: 52 },
  { id: "xiaomi", name: "小米汽车", fate: "alive", year: null, note: "SU7 / YU7 等", region: "CN", hematopoiesis: 70, resilience: 90 },
  { id: "aito", name: "问界", fate: "alive", year: null, note: "赛力斯与华为智选", region: "CN", hematopoiesis: 74, resilience: 82 },
  { id: "leap", name: "零跑", fate: "alive", year: null, note: "全球车企合作加深", region: "CN", hematopoiesis: 60, resilience: 62 },
  { id: "aion", name: "埃安", fate: "alive", year: null, note: "广汽新能源主力", region: "CN", hematopoiesis: 58, resilience: 70 },
  { id: "trumpchi", name: "传祺", fate: "alive", year: null, note: "广汽自主品牌", region: "CN", hematopoiesis: 52, resilience: 68 },
  { id: "changan", name: "长安", fate: "alive", year: null, note: "启源 / 深蓝 / 阿维塔协同", region: "CN", hematopoiesis: 76, resilience: 78 },
  { id: "deepal", name: "深蓝", fate: "alive", year: null, note: "长安新能源子品牌", region: "CN", hematopoiesis: 64, resilience: 72 },
  { id: "avatr", name: "阿维塔", fate: "alive", year: null, note: "长安 / 华为 / 宁德合作", region: "CN", hematopoiesis: 48, resilience: 74 },
  { id: "hongqi", name: "红旗", fate: "alive", year: null, note: "一汽高端自主", region: "CN", hematopoiesis: 70, resilience: 85 },
  { id: "wuling", name: "五菱", fate: "alive", year: null, note: "神车与新能源双线", region: "CN", hematopoiesis: 75, resilience: 80 },
  { id: "mg", name: "名爵 MG", fate: "alive", year: null, note: "上汽海外主力之一", region: "CN", hematopoiesis: 72, resilience: 76 },
  { id: "roewe", name: "荣威", fate: "alive", year: null, note: "上汽自主品牌", region: "CN", hematopoiesis: 55, resilience: 72 },
  { id: "chery", name: "奇瑞", fate: "alive", year: null, note: "出口强势，多品牌矩阵", region: "CN", hematopoiesis: 84, resilience: 80 },
  { id: "exeed", name: "星途", fate: "alive", year: null, note: "奇瑞高端", region: "CN", hematopoiesis: 58, resilience: 70 },
  { id: "neta", name: "哪吒", fate: "alive", year: null, note: "仍在运营，承压中", region: "CN", hematopoiesis: 35, resilience: 28 },
  { id: "polestar", name: "极星 Polestar", fate: "alive", year: null, note: "沃尔沃体系纯电", region: "EU", hematopoiesis: 45, resilience: 72 },
  { id: "volvo", name: "沃尔沃", fate: "alive", year: null, note: "吉利旗下豪华品牌", region: "EU", hematopoiesis: 78, resilience: 86 },
  { id: "porsche", name: "保时捷", fate: "alive", year: null, note: "性能与电动化并行", region: "EU", hematopoiesis: 90, resilience: 93 },
  { id: "honda", name: "本田", fate: "alive", year: null, note: "日系主流，电动布局中", region: "JP", hematopoiesis: 82, resilience: 88 },
  { id: "nissan", name: "日产", fate: "alive", year: null, note: "日系主流", region: "JP", hematopoiesis: 68, resilience: 74 },
  { id: "hyundai", name: "现代", fate: "alive", year: null, note: "韩系，IONIQ 等", region: "KR", hematopoiesis: 80, resilience: 84 },
  { id: "kia", name: "起亚", fate: "alive", year: null, note: "韩系，电动产品线扩张", region: "KR", hematopoiesis: 78, resilience: 82 },
  { id: "rivian", name: "Rivian", fate: "alive", year: null, note: "美系电动皮卡 / SUV", region: "US", hematopoiesis: 42, resilience: 48 },
  { id: "lucid", name: "Lucid", fate: "alive", year: null, note: "美系高端纯电", region: "US", hematopoiesis: 38, resilience: 55 },
  { id: "ford", name: "Ford 福特", fate: "alive", year: null, note: "燃油与电马并行", region: "US", hematopoiesis: 74, resilience: 80 },
  { id: "gm", name: "GM 通用", fate: "alive", year: null, note: "多品牌矩阵仍在", region: "US", hematopoiesis: 76, resilience: 82 },
];

export function ledgerStats(entries: BrandEntry[] = BRAND_LEDGER) {
  let dead = 0;
  let alive = 0;
  for (const e of entries) {
    if (e.fate === "dead") dead += 1;
    else alive += 1;
  }
  return { dead, alive, total: entries.length };
}

/** 轻微错位，减轻同坐标重叠 */
export function brandPlotPos(b: BrandEntry): { x: number; y: number } {
  const hash = [...b.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const jx = ((hash % 7) - 3) * 0.6;
  const jy = (((hash >> 3) % 7) - 3) * 0.6;
  return {
    x: Math.min(96, Math.max(4, b.hematopoiesis + jx)),
    y: Math.min(96, Math.max(4, b.resilience + jy)),
  };
}
