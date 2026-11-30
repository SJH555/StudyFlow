import { nextTick, ref, watch, type ComputedRef, type Ref } from "vue";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { Subject } from "../../api";
import { dateKey, fmt, formatDateChinese } from "../../shared/format";
import { statsChartColors } from "../../shared/chartTheme";

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
]);

// 图表渲染：用 ECharts 渲染学习趋势图与项目对比图，并提供导出所需的实例引用。
type ChartInputs = {
  periodDates: ComputedRef<Date[]>;
  statsPeriod: Ref<"week" | "month">;
  chartTab: Ref<"projects" | "trend">;
  comparisonSubjects: ComputedRef<Subject[]>;
  plannedForDate: (date: Date, subjectId?: number) => number;
  historyKind: (date: Date) => "complete" | "legacy" | "unknown";
  overviewHistoryKind: ComputedRef<"complete" | "legacy" | "unknown">;
  dailyActualSeconds: (date: Date) => number;
  dailyActualTrend: (date: Date) => number | null;
  completionLabel: (plannedSeconds: number, actualSeconds: number) => string;
  plannedForPeriod: (subjectId?: number) => number;
  actualForPeriod: (subjectId?: number) => number;
};

export function useCharts({
  periodDates,
  statsPeriod,
  chartTab,
  comparisonSubjects,
  plannedForDate,
  historyKind,
  overviewHistoryKind,
  dailyActualSeconds,
  dailyActualTrend,
  completionLabel,
  plannedForPeriod,
  actualForPeriod,
}: ChartInputs) {
  const chartEl = ref<HTMLElement | null>(null);
  const projectChartEl = ref<HTMLElement | null>(null);
  let chart: echarts.ECharts | null = null;
  let projectChart: echarts.ECharts | null = null;
  let chartObserver: ResizeObserver | null = null;
  let projectObserver: ResizeObserver | null = null;
  let resizeFrame = 0;

  // 容器尺寸一变就让画布跟着重排，避免拉高窗口后图例留在原位、下方空一大片。
  // 合并到同一帧，避免画布尺寸变化再次触发观察造成循环。
  function observeChartSizes() {
    if (typeof ResizeObserver === "undefined") return;
    chartObserver?.disconnect();
    projectObserver?.disconnect();
    const schedule = () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        chart?.resize();
        projectChart?.resize();
      });
    };
    if (chartEl.value) {
      chartObserver = new ResizeObserver(schedule);
      chartObserver.observe(chartEl.value);
    }
    if (projectChartEl.value) {
      projectObserver = new ResizeObserver(schedule);
      projectObserver.observe(projectChartEl.value);
    }
  }

  const trendGrid = { left: 40, right: 18, top: 24, bottom: 56 };
  const barGap = 0.25;
  let groupedTrendBars = true;

  function trendLayout(width: number) {
    const dates = periodDates.value;
    const band = Math.max(1, width - trendGrid.left - trendGrid.right) / Math.max(1, dates.length);
    const barWidth = Math.min(16, band * 0.28);
    // 实际柱在分组中央的右侧，折线使用同一个网格内的数值轴补偿这段偏移。
    const offset = groupedTrendBars ? (barWidth * (1 + barGap)) / (2 * band) : 0;
    const lineData = dates.map((date, index) => [index + offset, dailyActualTrend(date)]);
    return { barWidth, lineData };
  }

  function renderChart() {
    if (!chartEl.value) return;
    chart?.dispose();
    chart = echarts.init(chartEl.value);
    groupedTrendBars = true;
    const colors = statsChartColors();
    const { barWidth, lineData } = trendLayout(chart.getWidth());
    chart.setOption({
      animation: false,
      color: [colors.plan, colors.actual, colors.trend],
      textStyle: { color: colors.text, fontFamily: colors.font },
      tooltip: {
        trigger: "axis",
        backgroundColor: colors.paper,
        borderColor: colors.grid,
        textStyle: { color: colors.ink, fontFamily: colors.font },
        formatter: (items: any[]) => {
          const date = periodDates.value[items[0]?.dataIndex];
          if (!date) return "";
          const planned = plannedForDate(date),
            actual = dailyActualSeconds(date);
          const kind = historyKind(date);
          const target = kind === "unknown" ? "历史计划未知" : fmt(planned * 60);
          const label = kind === "legacy" ? "旧复盘目标" : "计划学习";
          const rate = kind === "complete" ? completionLabel(planned * 60, actual) : "—";
          return `<b>${formatDateChinese(dateKey(date))}</b><br>${label}：${target}<br>实际学习：${fmt(actual)}<br>完成度：${rate}`;
        },
      },
      legend: { bottom: 8, data: ["计划学习", "实际学习", "实际学习趋势"] },
      grid: trendGrid,
      xAxis: [{
        boundaryGap: true,
        type: "category",
        data: periodDates.value.map((d) =>
          statsPeriod.value === "week"
            ? d.toLocaleDateString("zh-CN", { weekday: "short" })
            : `${String(d.getDate()).padStart(2, "0")}日`,
        ),
        axisLine: { lineStyle: { color: colors.grid } },
        axisLabel: {
          color: colors.text,
          interval: statsPeriod.value === "week" ? 0 : (index: number) => {
            const day = index + 1;
            return day === 1 || day === periodDates.value.length ||
              (day % 5 === 0 && periodDates.value.length - day >= 3);
          },
        },
      }, {
        type: "value",
        min: -0.5,
        max: periodDates.value.length - 0.5,
        show: false,
        axisPointer: { show: false, triggerTooltip: false },
      }],
      yAxis: {
        type: "value",
        min: 0,
        // 拉高后按 30 分钟一格细化刻度，充分利用纵向空间。
        minInterval: 0.5,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: colors.grid } },
        axisLabel: {
          color: colors.text,
          formatter: (value: number) => `${value}h`,
        },
      },
      series: [
        {
          id: "trend-plan",
          name: "计划学习",
          type: "bar",
          barWidth,
          barGap: `${barGap * 100}%`,
          itemStyle: { borderRadius: [5, 5, 0, 0] },
          emphasis: {
            itemStyle: { color: colors.plan },
          },
          data: periodDates.value.map((d) => historyKind(d) === "complete" ? plannedForDate(d) / 60 : null),
        },
        {
          id: "trend-actual",
          name: "实际学习",
          type: "bar",
          barWidth,
          barGap: `${barGap * 100}%`,
          itemStyle: { borderRadius: [5, 5, 0, 0] },
          emphasis: {
            itemStyle: { color: colors.actual },
          },
          data: periodDates.value.map(dailyActualTrend),
        },
        {
          id: "trend-line",
          name: "实际学习趋势",
          type: "line",
          xAxisIndex: 1,
          tooltip: { show: false },
          connectNulls: false,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { width: 2 },
          data: lineData,
        },
      ],
    });
    chart.on("legendselectchanged", (event) => {
      const { selected } = event as { selected: Record<string, boolean> };
      groupedTrendBars = selected["计划学习"] && selected["实际学习"];
      updateTrendLayout();
    });
    observeChartSizes();
  }

  function updateTrendLayout() {
    if (!chart) return;
    const { barWidth, lineData } = trendLayout(chart.getWidth());
    chart.setOption({
      series: [
        { id: "trend-plan", type: "bar", barWidth },
        { id: "trend-actual", type: "bar", barWidth },
        { id: "trend-line", type: "line", data: lineData },
      ],
    });
  }

  function resizeCharts() {
    chart?.resize();
    updateTrendLayout();
    projectChart?.resize();
  }

  // 图表面板在切换时一方会被隐藏（尺寸归零），切回可见后需要重算画布尺寸。
  watch(chartTab, async () => {
    await nextTick();
    if (chartTab.value === "trend") chart?.resize();
    else projectChart?.resize();
  });

  function renderProjectChart() {
    if (!projectChartEl.value) {
      projectChart?.dispose();
      projectChart = null;
      return;
    }
    projectChart?.dispose();
    projectChart = echarts.init(projectChartEl.value);
    const rows = comparisonSubjects.value;
    const colors = statsChartColors();
    projectChart.setOption({
      animation: false,
      color: [colors.plan, colors.actual],
      textStyle: { color: colors.text, fontFamily: colors.font },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (items: any[]) => {
          const index = items[0]?.dataIndex,
            subject = rows[index];
          if (!subject) return "";
          const planned = plannedForPeriod(subject.id) * 60,
            actual = actualForPeriod(subject.id);
          const subjectName = echarts.format.encodeHTML(subject.name);
          return `<b>${subjectName}</b><br>${items.map((p) => `${p.marker}${p.seriesName}：${fmt(Math.round(Number(p.value) * 3600))}`).join("<br>")}<br>完成度：${overviewHistoryKind.value === "complete" ? completionLabel(planned, actual) : "—"}`;
        },
      },
      legend: { bottom: 8, data: ["计划时长", "实际时长"] },
      grid: { left: 125, right: 95, top: 18, bottom: 56 },
      xAxis: {
        type: "value",
        min: 0,
        axisLabel: {
          formatter: (value: number) => `${value}h`,
          color: colors.text,
        },
        splitLine: { lineStyle: { color: colors.grid } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: rows.map((s) => s.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: colors.text, fontSize: 13, width: 110, overflow: "truncate" },
      },
      series: [
        {
          name: "计划时长",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { borderRadius: [0, 5, 5, 0] },
          emphasis: {
            itemStyle: { color: colors.plan },
          },
          label: {
            show: true,
            position: "right",
            formatter: (p: any) => fmt(Math.round(Number(p.value) * 3600)),
            color: colors.text,
            fontSize: 12,
          },
          data: rows.map((s) => overviewHistoryKind.value === "unknown" ? null : plannedForPeriod(s.id) / 60),
        },
        {
          name: "实际时长",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { borderRadius: [0, 5, 5, 0] },
          emphasis: {
            itemStyle: { color: colors.actual },
          },
          label: {
            show: true,
            position: "right",
            formatter: (p: any) => fmt(Math.round(Number(p.value) * 3600)),
            color: colors.text,
            fontSize: 12,
          },
          data: rows.map((s) => actualForPeriod(s.id) / 3600),
        },
      ],
    });
    observeChartSizes();
  }

  function disposeCharts() {
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
    chartObserver?.disconnect();
    projectObserver?.disconnect();
    chartObserver = null;
    projectObserver = null;
    chart?.dispose();
    chart = null;
    projectChart?.dispose();
    projectChart = null;
  }
  function getChart() {
    return chart;
  }
  function getProjectChart() {
    return projectChart;
  }
  return {
    chartEl,
    projectChartEl,
    renderChart,
    renderProjectChart,
    resizeCharts,
    disposeCharts,
    getChart,
    getProjectChart,
  };
}
