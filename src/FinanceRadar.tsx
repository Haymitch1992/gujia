import type { Fundamentals } from "./api";

type Axis = {
  key: string;
  label: string;
  caption: string;
  score: number;
};

function asPercent(v: number | null | undefined): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.abs(v) <= 3 ? v * 100 : v;
}

function scale(value: number, min: number, max: number): number {
  const t = (value - min) / (max - min);
  return Math.min(100, Math.max(0, t * 100));
}

function fmt(n: number | null): string {
  if (n === null) return "—";
  const digits = Math.abs(n) >= 10 ? 0 : 1;
  return `${n.toFixed(digits)}%`;
}

/** 六项都折成「越高越好」的 0–100，便于同一张图比较形状 */
export function financeAxes(fin: Fundamentals): Axis[] {
  const yoy = asPercent(fin.revenueYoy);
  const cash =
    typeof fin.operatingCashFlow === "number" &&
    typeof fin.revenue === "number" &&
    fin.revenue !== 0
      ? (fin.operatingCashFlow / fin.revenue) * 100
      : null;
  const debt = typeof fin.debtRatio === "number" ? fin.debtRatio : null;
  const safety = debt === null ? null : 100 - debt;
  const gross = typeof fin.grossMargin === "number" ? fin.grossMargin : null;
  const net = typeof fin.netMargin === "number" ? fin.netMargin : null;
  const roe = typeof fin.roe === "number" ? fin.roe : null;

  return [
    { key: "gm", label: "毛利率", caption: `毛利率 ${fmt(gross)}`, score: gross === null ? 0 : scale(gross, 0, 40) },
    { key: "nm", label: "净利率", caption: `净利率 ${fmt(net)}`, score: net === null ? 0 : scale(net, 0, 20) },
    { key: "roe", label: "ROE", caption: `ROE ${fmt(roe)}`, score: roe === null ? 0 : scale(roe, 0, 25) },
    { key: "cash", label: "收现", caption: `收现 ${fmt(cash)}`, score: cash === null ? 0 : scale(cash, 0, 25) },
    { key: "debt", label: "低负债", caption: `负债率 ${fmt(debt)}`, score: safety === null ? 0 : scale(safety, 15, 70) },
    { key: "yoy", label: "增速", caption: `增速 ${fmt(yoy)}`, score: yoy === null ? 0 : scale(yoy, -20, 30) },
  ];
}

export function FinanceRadar({ fin }: { fin: Fundamentals | null }) {
  if (!fin) {
    return <p className="card-radar-empty">暂无财报</p>;
  }
  const axes = financeAxes(fin);
  if (axes.filter((a) => !a.caption.endsWith("—")).length < 3) {
    return <p className="card-radar-empty">财报指标不足</p>;
  }

  const cx = 90;
  const cy = 74;
  const radius = 42;
  const point = (index: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };
  const ring = (ratio: number) => axes.map((_, i) => point(i, ratio).join(",")).join(" ");

  return (
    <figure className="card-radar">
      <svg viewBox="0 0 180 148" role="img" aria-label="财报雷达">
        {[0.34, 0.67, 1].map((ratio) => (
          <polygon key={ratio} points={ring(ratio)} className="radar-grid" />
        ))}
        {axes.map((axis, i) => {
          const [x, y] = point(i, 1);
          return <line key={axis.key} x1={cx} y1={cy} x2={x} y2={y} className="radar-axis" />;
        })}
        <polygon
          points={axes.map((axis, i) => point(i, axis.score / 100).join(",")).join(" ")}
          className="radar-shape"
        />
        {axes.map((axis, i) => {
          const [x, y] = point(i, 1.34);
          return (
            <text
              key={axis.key}
              x={x}
              y={y}
              className="radar-label"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              <title>{axis.caption}</title>
              {axis.label}
            </text>
          );
        })}
      </svg>
      <figcaption>{axes.map((axis) => axis.caption).join(" · ")}</figcaption>
    </figure>
  );
}
