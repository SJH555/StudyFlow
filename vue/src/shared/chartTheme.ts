// ECharts 的序列、刻度和网格使用全局主题色。
export function statsChartColors() {
  const tokens = getComputedStyle(document.documentElement);
  const read = (name: string) => tokens.getPropertyValue(name).trim();
  return {
    plan: read("--surface-today-button"),
    actual: read("--color-today-progress"),
    trend: read("--color-today-accent"),
    grid: read("--outline-today"),
    text: read("--color-today-muted"),
    ink: read("--ink"),
    paper: read("--surface-app"),
    font: read("--font-family"),
  };
}
