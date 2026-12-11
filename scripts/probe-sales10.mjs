const UA = "Mozilla/5.0";

async function content(art) {
  const r = await fetch(
    `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${art}&client_source=web&page_index=1`,
    { headers: { "User-Agent": UA, Referer: "https://data.eastmoney.com/" } },
  );
  const j = await r.json();
  return (j?.data?.notice_content || "").replace(/,/g, "").replace(/\u00a0/g, " ");
}

function parseNum(s) {
  const n = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** 从产销/交付公告正文解析本月销量与本年累计 */
function parseSales(text, title = "") {
  const t = text.replace(/,/g, "").replace(/\u00a0/g, " ");
  const compact = t.replace(/[ \t]+/g, " ");

  // 理想/蔚来等：交付新车 X 辆；截至…累计交付 Y
  const deliverMonth =
    compact.match(/(?:交付(?:新车|新車)?|交付量達|交付量达|共交付(?:新车|新車)?)\s*(\d{2,7})\s*(?:辆|輛|台|部)/i) ||
    compact.match(/(\d{2,7})\s*(?:辆|輛|台|部)(?:新车|新車)?(?:，|,|。|\.|；|;)/);
  const deliverYtd =
    compact.match(/(?:累计|累計|本年|今年)[^\d]{0,24}(?:交付|销量|銷量)[^\d]{0,12}(\d{3,8})\s*(?:辆|輛|台|部)?/i) ||
    compact.match(/截至\s*20\d{2}\s*年\s*\d{1,2}\s*月[^\d]{0,40}?(\d{4,8})\s*(?:辆|輛)/);

  // 表格行：标签 + 若干数字/%；销量侧通常在产量侧之后
  // Seres: 新能源汽车 24784 -55.00% 307555 -26.38% 24093 -56.36% 305535 -25.71%
  // BYD:   新能源汽车 500229 474175 4127279 4117552 0.24% 500170 480186 4121914 4182038 -1.44%
  const rowPatterns = [
    /新能源汽车\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
    /北京新能源汽车\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
    /上汽集团\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
    /汽车合计\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
    /整车\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
    /吉利\s+((?:-?\d+(?:\.\d+)?%?\s+){4,12})/,
  ];

  for (const re of rowPatterns) {
    const m = compact.match(re);
    if (!m) continue;
    const toks = m[1].trim().split(/\s+/).filter(Boolean);
    const vals = toks.map((x) => ({ raw: x, isPct: /%/.test(x), n: parseNum(x.replace("%", "")) }));
    const nums = vals.filter((v) => !v.isPct && v.n !== null).map((v) => v.n);
    // 判断格式：若第2个 token 是 %，则为 本月/%/累计/% ×2（产+销）
    if (vals.length >= 6 && vals[1]?.isPct) {
      // 产量本月、产量累计、销量本月、销量累计
      const month = vals[4]?.isPct ? null : vals[4]?.n;
      const ytd = vals[6]?.n ?? null;
      // actually: idx 0 month prod, 1 pct, 2 ytd prod, 3 pct, 4 month sales, 5 pct, 6 ytd sales, 7 pct
      return {
        monthSales: vals[4]?.n ?? null,
        ytdSales: vals[6]?.n ?? null,
        monthYoY: vals[5]?.isPct ? vals[5].n : null,
        source: "row-pct",
        label: re.source.slice(0, 12),
      };
    }
    // BYD-like: 5 prod fields (4 nums + pct) then 5 sales
    if (nums.length >= 8 && vals.some((v) => v.isPct)) {
      // find first pct index
      const firstPct = vals.findIndex((v) => v.isPct);
      if (firstPct === 4) {
        // 本月 去年同期 本年累计 去年累计 累计同比 | 本月 去年同期 本年累计 ...
        return {
          monthSales: vals[5]?.n ?? null,
          ytdSales: vals[7]?.n ?? null,
          source: "row-byd",
          label: re.source.slice(0, 12),
        };
      }
    }
    // SAIC-like: 本月 去年同期 同比% 本年累计 去年累计 累计同比% ×2
    if (vals.length >= 10 && vals[2]?.isPct) {
      return {
        monthSales: vals[6]?.n ?? null,
        ytdSales: vals[9]?.n ?? null,
        monthYoY: vals[8]?.isPct ? vals[8].n : vals[7]?.isPct ? vals[7].n : null,
        source: "row-saic",
        label: re.source.slice(0, 12),
      };
    }
    // BAIC: 本月 去年同期 同比 本年累计 去年同期 同比 ×2 — 同比可能无%
    if (nums.length >= 10 && !vals.some((v) => v.isPct)) {
      return {
        monthSales: nums[6] ?? null,
        ytdSales: nums[8] ?? null,
        source: "row-baic",
        label: re.source.slice(0, 12),
      };
    }
    // Geely: 本月 去年同期 同比(无%) 本年累计 去年累计 同比 × maybe only sales half in 吉利 row
    // 吉利 257385 246526 4 2264087 2277140 -1
    if (nums.length >= 4 && nums.length <= 6 && /吉利|销量/.test(title + re.source)) {
      return {
        monthSales: nums[0],
        ytdSales: nums[3] ?? nums[2] ?? null,
        source: "row-geely",
        label: re.source.slice(0, 12),
      };
    }
  }

  if (deliverMonth || deliverYtd) {
    return {
      monthSales: deliverMonth ? parseNum(deliverMonth[1]) : null,
      ytdSales: deliverYtd ? parseNum(deliverYtd[1]) : null,
      source: "prose",
    };
  }

  // GWM-style narrative often has 销量 XXX 辆
  const gwm = compact.match(/本月(?:汽车)?销量\s*(\d{3,7})\s*辆/);
  const gwmY = compact.match(/本年累计(?:汽车)?销量\s*(\d{4,8})\s*辆/);
  if (gwm || gwmY) {
    return {
      monthSales: gwm ? parseNum(gwm[1]) : null,
      ytdSales: gwmY ? parseNum(gwmY[1]) : null,
      source: "gwm-prose",
    };
  }

  return null;
}

const arts = [
  ["BYD", "AN202612011832265516"],
  ["Seres", "AN202612011832257619"],
  ["GWM", "AN202612011832264240"],
  ["SAIC", "AN202612011832255428"],
  ["GAC", "AN202612041832388020"],
  ["BAIC", "AN202612011832253530"],
  ["Geely", "AN202612011832256630"],
  ["LI", "AN202612011832245320"],
  ["XPEV", "AN202612011832235454"],
  ["NIO", "AN202612011832245588"],
];

for (const [name, art] of arts) {
  const t = await content(art);
  const p = parseSales(t, name);
  console.log(name, p);
  if (!p || p.monthSales == null) {
    console.log("  ", t.replace(/\s+/g, " ").slice(0, 500));
  }
}
