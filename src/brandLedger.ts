export type BrandFate = "dead" | "alive";

export interface BrandEntry {
  id: string;
  name: string;
  fate: BrandFate;
  /** 停运 / 破产 / 停售年份，或仍在时的备注年份 */
  year: string | null;
  note: string;
  region: "CN" | "JP" | "US" | "EU" | "KR" | "OTHER";
}

/**
 * 汽车品牌「生死簿」——面向消费品牌存续，非上市公司主体。
 * 口径：停产停售、破产清算、品牌长期休眠记为已故；仍在售/仍运营记为仍在。
 */
export const BRAND_LEDGER: BrandEntry[] = [
  // —— 已故 ——
  { id: "hiphi", name: "高合 HiPhi", fate: "dead", year: "2024", note: "华人运通破产重整，品牌停摆", region: "CN" },
  { id: "wm", name: "威马", fate: "dead", year: "2023", note: "破产重整，门店与交付基本停摆", region: "CN" },
  { id: "byton", name: "拜腾 Byton", fate: "dead", year: "2021", note: "量产夭折，品牌退出市场", region: "CN" },
  { id: "hengchi", name: "恒驰", fate: "dead", year: "2023", note: "恒大汽车停产停售，品牌名存实亡", region: "CN" },
  { id: "enovate", name: "天际", fate: "dead", year: "2023", note: "经营停滞，渠道退场", region: "CN" },
  { id: "aiways", name: "爱驰", fate: "dead", year: "2023", note: "海外受挫后国内停摆", region: "CN" },
  { id: "borgward", name: "宝沃", fate: "dead", year: "2021", note: "福田宝沃破产，品牌停售", region: "CN" },
  { id: "qoros", name: "观致", fate: "dead", year: "2021", note: "长期停产，品牌休眠", region: "CN" },
  { id: "zotye", name: "众泰", fate: "dead", year: "2019", note: "暴雷后品牌近乎消失", region: "CN" },
  { id: "lifan", name: "力帆", fate: "dead", year: "2020", note: "破产重整后乘用车品牌退场", region: "CN" },
  { id: "yema", name: "野马汽车", fate: "dead", year: "2019", note: "乘用车停产，品牌退出", region: "CN" },
  { id: "hanteng", name: "汉腾", fate: "dead", year: "2020", note: "经营困难后停售", region: "CN" },
  { id: "sitech", name: "电咖", fate: "dead", year: "2019", note: "造车新势力早期出局", region: "CN" },
  { id: "nexttev", name: "新特", fate: "dead", year: "2019", note: "DESTINY 未能量产即停", region: "CN" },
  { id: "saleen", name: "赛麟", fate: "dead", year: "2020", note: "纠纷与停摆后消失", region: "CN" },
  { id: "yudo", name: "云度", fate: "dead", year: "2021", note: "新能源乘用车停运", region: "CN" },
  { id: "luxgen", name: "裕隆纳智捷", fate: "dead", year: "2020", note: "大陆市场退出，品牌收缩", region: "CN" },
  { id: "pontiac", name: "Pontiac 庞蒂亚克", fate: "dead", year: "2010", note: "通用关闭品牌", region: "US" },
  { id: "saturn", name: "Saturn 土星", fate: "dead", year: "2010", note: "通用重组中关停", region: "US" },
  { id: "oldsmobile", name: "Oldsmobile", fate: "dead", year: "2004", note: "通用历史品牌停用", region: "US" },
  { id: "saab", name: "Saab 萨博", fate: "dead", year: "2011", note: "破产后量产终止", region: "EU" },
  { id: "rover", name: "Rover 罗孚", fate: "dead", year: "2005", note: "MG 罗孚破产，罗孚牌休眠", region: "EU" },
  { id: "hummer", name: "Hummer 悍马（旧）", fate: "dead", year: "2010", note: "原燃油悍马停产；后为 EV 子品牌重生", region: "US" },

  // —— 仍在 ——
  { id: "byd", name: "比亚迪", fate: "alive", year: null, note: "王朝 / 海洋 / 仰望 / 腾势", region: "CN" },
  { id: "tesla", name: "特斯拉", fate: "alive", year: null, note: "全球纯电主力品牌", region: "US" },
  { id: "toyota", name: "丰田", fate: "alive", year: null, note: "混动与电动并行", region: "JP" },
  { id: "vw", name: "大众", fate: "alive", year: null, note: "ID. 系列与燃油并行", region: "EU" },
  { id: "benz", name: "奔驰", fate: "alive", year: null, note: "豪华品牌，电动化推进中", region: "EU" },
  { id: "bmw", name: "宝马", fate: "alive", year: null, note: "i 系列与燃油并行", region: "EU" },
  { id: "geely", name: "吉利", fate: "alive", year: null, note: "吉利银河 / 几何等", region: "CN" },
  { id: "lynk", name: "领克", fate: "alive", year: null, note: "吉利与沃尔沃合资品牌", region: "CN" },
  { id: "zeekr", name: "极氪", fate: "alive", year: null, note: "吉利高端纯电", region: "CN" },
  { id: "gwm", name: "长城", fate: "alive", year: null, note: "哈弗 / 魏牌 / 坦克 / 欧拉", region: "CN" },
  { id: "li", name: "理想", fate: "alive", year: null, note: "增程与纯电并行", region: "CN" },
  { id: "xpeng", name: "小鹏", fate: "alive", year: null, note: "智能纯电", region: "CN" },
  { id: "nio", name: "蔚来", fate: "alive", year: null, note: "换电与高端纯电", region: "CN" },
  { id: "xiaomi", name: "小米汽车", fate: "alive", year: null, note: "SU7 / YU7 等", region: "CN" },
  { id: "aito", name: "问界", fate: "alive", year: null, note: "赛力斯与华为智选", region: "CN" },
  { id: "leap", name: "零跑", fate: "alive", year: null, note: "全球车企合作加深", region: "CN" },
  { id: "aion", name: "埃安", fate: "alive", year: null, note: "广汽新能源主力", region: "CN" },
  { id: "trumpchi", name: "传祺", fate: "alive", year: null, note: "广汽自主品牌", region: "CN" },
  { id: "changan", name: "长安", fate: "alive", year: null, note: "启源 / 深蓝 / 阿维塔协同", region: "CN" },
  { id: "deepal", name: "深蓝", fate: "alive", year: null, note: "长安新能源子品牌", region: "CN" },
  { id: "avatr", name: "阿维塔", fate: "alive", year: null, note: "长安 / 华为 / 宁德合作", region: "CN" },
  { id: "hongqi", name: "红旗", fate: "alive", year: null, note: "一汽高端自主", region: "CN" },
  { id: "wuling", name: "五菱", fate: "alive", year: null, note: "神车与新能源双线", region: "CN" },
  { id: "mg", name: "名爵 MG", fate: "alive", year: null, note: "上汽海外主力之一", region: "CN" },
  { id: "roewe", name: "荣威", fate: "alive", year: null, note: "上汽自主品牌", region: "CN" },
  { id: "chery", name: "奇瑞", fate: "alive", year: null, note: "出口强势，多品牌矩阵", region: "CN" },
  { id: "exeed", name: "星途", fate: "alive", year: null, note: "奇瑞高端", region: "CN" },
  { id: "neta", name: "哪吒", fate: "alive", year: null, note: "仍在运营，承压中", region: "CN" },
  { id: "polestar", name: "极星 Polestar", fate: "alive", year: null, note: "沃尔沃体系纯电", region: "EU" },
  { id: "volvo", name: "沃尔沃", fate: "alive", year: null, note: "吉利旗下豪华品牌", region: "EU" },
  { id: "porsche", name: "保时捷", fate: "alive", year: null, note: "性能与电动化并行", region: "EU" },
  { id: "honda", name: "本田", fate: "alive", year: null, note: "日系主流，电动布局中", region: "JP" },
  { id: "nissan", name: "日产", fate: "alive", year: null, note: "日系主流", region: "JP" },
  { id: "hyundai", name: "现代", fate: "alive", year: null, note: "韩系，IONIQ 等", region: "KR" },
  { id: "kia", name: "起亚", fate: "alive", year: null, note: "韩系，电动产品线扩张", region: "KR" },
  { id: "rivian", name: "Rivian", fate: "alive", year: null, note: "美系电动皮卡 / SUV", region: "US" },
  { id: "lucid", name: "Lucid", fate: "alive", year: null, note: "美系高端纯电", region: "US" },
  { id: "ford", name: "Ford 福特", fate: "alive", year: null, note: "燃油与电马并行", region: "US" },
  { id: "gm", name: "GM 通用", fate: "alive", year: null, note: "多品牌矩阵仍在", region: "US" },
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
