"use client";

import { useId, useState } from "react";
import { BarChart3, LineChart, ExternalLink, Table2 } from "lucide-react";
import { getChartLayout, parseChart, type ChartSpec } from "@/lib/charts";

const COLORS = ["var(--qp-1-icon)", "var(--qp-2-icon)", "var(--qp-3-icon)", "var(--qp-4-icon)"];
const format = (value: number) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 4 }).format(value);
const axisFormat = (value: number) => new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const KINDS = { user: "用户数据", example: "示例数据", reference: "参考数据" };

function ChartView({ chart }: { chart: ChartSpec }) {
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();
  const layout = getChartLayout(chart);
  const values = chart.data.map((point) => point.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const left = 68;
  const right = layout.svgWidth - 24;
  const top = 24;
  const bottom = layout.svgHeight - 40;
  const y = (value: number) => bottom - ((value - min) / span) * (bottom - top);
  const step = (right - left) / chart.data.length;
  const x = (index: number) => left + step * (index + 0.5);
  const barWidth = Math.min(42, step * 0.56);
  const maxLabelChars = Math.max(5, Math.min(8, Math.floor((step - 10) / 12)));
  const total = values.reduce((sum, value) => sum + value, 0);
  const selected = active === null ? null : chart.data[active];

  return (
    <>
      <div className={chart.type === "donut" ? "mx-auto w-full" : "overflow-x-auto"} style={chart.type === "donut" ? { maxWidth: layout.svgMaxWidth } : undefined} tabIndex={0} aria-label={chart.type === "donut" ? "环形图；使用 Tab 选择分类" : "图表，可横向滚动；使用 Tab 选择数据点"}>
        <svg role="group" aria-labelledby={titleId} viewBox={`0 0 ${layout.svgWidth} ${layout.svgHeight}`} className="mx-auto block h-auto w-full" style={{ maxWidth: layout.svgMaxWidth, minWidth: layout.svgMinWidth }}>
          <title id={titleId}>{chart.title}</title>
          {chart.type === "donut" ? (
            <>
              <circle cx="190" cy="118" r="74" fill="none" stroke="var(--surface-subtle)" strokeWidth="28" />
              {chart.data.map((point, index) => {
                const fraction = point.value / total;
                const offset = values.slice(0, index).reduce((sum, value) => sum + value, 0) / total;
                return <circle key={point.label} cx="190" cy="118" r="74" fill="none" stroke={COLORS[index % COLORS.length]} strokeWidth={active === index ? 34 : 28} pathLength="1" strokeDasharray={`${fraction} ${1 - fraction}`} strokeDashoffset={-offset} transform="rotate(-90 190 118)" tabIndex={0} role="img" aria-label={`${point.label}：${format(point.value)}${chart.unit}，${format(fraction * 100)}%`} onFocus={() => setActive(index)} onBlur={() => setActive(null)} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} onClick={() => setActive(index)} className="cursor-pointer transition-[stroke-width] duration-150 focus-visible:outline-2">
                  <title>{`${point.label}：${format(point.value)}${chart.unit}（${format(fraction * 100)}%）`}</title>
                </circle>;
              })}
              <text x="190" y="114" textAnchor="middle" fill="var(--header-subtitle)" fontSize="12">合计{chart.unit ? ` · ${chart.unit}` : ""}</text>
              <text x="190" y="138" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="700">{axisFormat(total)}</text>
            </>
          ) : (
            <>
              {[0, 1, 2, 3, 4].map((tick) => {
                const value = min + (span * tick) / 4;
                return <g key={tick}>
                  <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="var(--divider)" strokeDasharray="4 4" />
                  <text x={left - 10} y={y(value) + 4} textAnchor="end" fontSize="11" fill="var(--header-subtitle)">{axisFormat(value)}</text>
                </g>;
              })}
              <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="var(--border-color)" />
              {chart.type === "line" && <polyline points={chart.data.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")} fill="none" stroke="var(--qp-1-icon)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
              {chart.data.map((point, index) => {
                const handlers = { tabIndex: 0, role: "img", "aria-label": `${point.label}：${format(point.value)}${chart.unit}`, onFocus: () => setActive(index), onBlur: () => setActive(null), onMouseEnter: () => setActive(index), onMouseLeave: () => setActive(null), onClick: () => setActive(index) };
                return <g key={point.label}>
                  {chart.type === "bar" ? <rect {...handlers} x={x(index) - barWidth / 2} y={Math.min(y(0), y(point.value))} width={barWidth} height={Math.max(2, Math.abs(y(point.value) - y(0)))} rx="6" fill={COLORS[index % COLORS.length]} opacity={active === null || active === index ? 1 : 0.55} className="cursor-pointer transition-opacity duration-150 focus-visible:outline-2"><title>{`${point.label}：${format(point.value)}${chart.unit}`}</title></rect> : <circle {...handlers} cx={x(index)} cy={y(point.value)} r={active === index ? 6.5 : 4.5} fill="var(--qp-1-icon)" stroke="var(--surface-elevated)" strokeWidth="2" className="cursor-pointer transition-[r] duration-150 focus-visible:outline-2"><title>{`${point.label}：${format(point.value)}${chart.unit}`}</title></circle>}
                  <text x={x(index)} y={bottom + 24} textAnchor="middle" fontSize="12" fill="var(--header-subtitle)"><title>{point.label}</title>{point.label.length > maxLabelChars ? `${point.label.slice(0, maxLabelChars - 1)}…` : point.label}</text>
                </g>;
              })}
            </>
          )}
        </svg>
      </div>
      <div className={`min-h-8 text-center text-xs font-semibold ${selected ? "text-[var(--ai-bubble-text)]" : "text-[var(--header-subtitle)]"}`} aria-live="polite">
        {selected ? `${selected.label}：${format(selected.value)}${chart.unit}${chart.type === "donut" ? ` · ${format(selected.value / total * 100)}%` : ""}` : "点击或悬停图形查看数值"}
      </div>
      {chart.type === "donut" && <ul className="m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-2 p-0 text-xs text-[var(--header-subtitle)]">
        {chart.data.map((point, index) => <li key={point.label} className="m-0 flex min-w-0 items-center gap-1.5 p-0"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[index % COLORS.length] }} /><span className="break-all">{point.label} · {format(point.value)}{chart.unit} · {format(point.value / total * 100)}%</span></li>)}
      </ul>}
    </>
  );
}

export function ChatChart({ raw, pending }: { raw: string; pending: boolean }) {
  const chart = pending ? null : parseChart(raw);
  if (!chart) return <div className="not-prose my-4 w-full max-w-[752px] rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] p-4 text-sm text-[var(--header-subtitle)]" role="status">
    {pending ? "图表生成中…" : "这张图的数据格式不完整或不支持，请让助手重新生成图表。"}
  </div>;

  return <ChartCard key={raw} chart={chart} />;
}

function ChartCard({ chart }: { chart: ChartSpec }) {
  const [type, setType] = useState(chart.type);
  const displayedChart = { ...chart, type };
  const layout = getChartLayout(displayedChart);

  return <section className="classic-surface not-prose my-4 w-full min-w-0 overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" aria-label={chart.title} style={{ maxWidth: layout.cardMaxWidth, boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider)] px-4 py-3">
      <div className="flex min-w-0 flex-1 items-start gap-2"><BarChart3 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" /><span className="break-words text-sm font-semibold">{chart.title}</span></div>
      {chart.type !== "donut" ? <div role="group" aria-label="图表类型" className="flex shrink-0 items-center gap-0.5 rounded-xl bg-[var(--surface-subtle)] p-0.5">
        {(["line", "bar"] as const).map((option) => {
          const selected = type === option;
          const Icon = option === "line" ? LineChart : BarChart3;
          return <button key={option} type="button" aria-label={option === "line" ? "折线图" : "柱状图"} aria-pressed={selected} onClick={() => setType(option)} className={`inline-flex min-h-7 items-center justify-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${selected ? "bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)] shadow-[0_1px_3px_rgba(var(--shadow-color),0.08)]" : "text-[var(--header-subtitle)] hover:text-[var(--ai-bubble-text)]"}`}>
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />{option === "line" ? "折线" : "柱状"}
          </button>;
        })}
      </div> : null}
    </div>
    <div className="p-4">
      {chart.unit && chart.type !== "donut" && <div className="text-xs text-[var(--header-subtitle)]">单位：{chart.unit}</div>}
      <ChartView chart={displayedChart} />
      {chart.source && <a href={chart.source.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 break-all text-xs font-medium text-[var(--source-text)] hover:underline">来源：{chart.source.title}<ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" /></a>}
      <details className="mt-3 border-t border-[var(--divider)] pt-3">
        <summary className="cursor-pointer text-xs font-semibold text-[var(--header-subtitle)] transition-colors duration-150 hover:text-[var(--ai-bubble-text)]"><Table2 aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />查看数据</summary>
        <p className="mb-0 mt-2 text-xs text-[var(--header-subtitle)]">数据类型：{KINDS[chart.dataKind]}</p>
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-xs"><caption className="sr-only">{chart.title}的数据</caption><thead><tr className="text-[var(--header-subtitle)]"><th scope="col" className="p-2 font-semibold">项目</th><th scope="col" className="p-2 text-right font-semibold">数值{chart.unit ? `（${chart.unit}）` : ""}</th></tr></thead><tbody>{chart.data.map((point) => <tr key={point.label} className="border-t border-[var(--divider)]"><th scope="row" className="break-all p-2 font-medium">{point.label}</th><td className="p-2 text-right tabular-nums">{format(point.value)}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  </section>;
}
