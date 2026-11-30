<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { formatPlanClock, formatPlanMinutes } from "../../shared/format";

type Project = { id: number; name: string; color: string; minutes: number };
type Segment = Project & { length: number; offset: number };
const props = defineProps<{
  summary: { firstStart: number; lastEnd: number; studyMinutes: number; totalRestMinutes: number } | null;
  totalMinutes: number;
  items: Project[];
  segments: Segment[];
}>();

const expanded = ref(false);
const id = useId();
const radius = 40;
const innerRadius = 30;
const circumference = 2 * Math.PI * radius;
const visibleSegments = computed(() => props.segments.filter((segment) => segment.length > 0));
const separators = computed(() => {
  const segments = visibleSegments.value;
  if (segments.length < 2) return [];
  return segments.map((segment, index) => {
    const previous = segments[(index + segments.length - 1) % segments.length];
    const angle = segment.offset / radius - Math.PI / 2;
    // 最窄相邻扇区在内圈的弧长决定缝宽上限，保留小扇区的颜色。
    const limit = Math.min(previous.length, segment.length) * innerRadius / radius / 2;
    return {
      id: segment.id,
      x: 50 + 52 * Math.cos(angle),
      y: 50 + 52 * Math.sin(angle),
      gap: `min(2px, ${limit}cqi)`,
    };
  });
});

const metrics = computed(() => {
  const summary = props.summary;
  if (!summary) return [];
  return [
    { label: "开始时间", value: formatPlanClock(summary.firstStart) },
    { label: "结束时间", value: formatPlanClock(summary.lastEnd) },
    { label: "计划学习", value: formatPlanMinutes(summary.studyMinutes) },
    { label: "非学习时间", value: formatPlanMinutes(summary.totalRestMinutes) },
  ];
});
</script>

<template>
  <section class="plan-distribution" :aria-labelledby="`${id}-title`">
    <header class="distribution-heading">
      <h2 :id="`${id}-title`"><VIcon icon="mdi-chart-pie" size="20" />今日学习分配</h2>
      <p v-if="expanded" class="distribution-description">
        按今天启用的计划统计，非学习时间包含计划间空档与休息。
      </p>
      <p v-else-if="summary" class="distribution-description distribution-summary">
        <span>{{ formatPlanClock(summary.firstStart) }}–{{ formatPlanClock(summary.lastEnd) }}</span>
        <span>计划学习 {{ formatPlanMinutes(summary.studyMinutes) }}</span>
        <span>非学习时间 {{ formatPlanMinutes(summary.totalRestMinutes) }}</span>
      </p>
      <p v-else class="distribution-description">今天没有计划</p>
      <VBtn
        class="distribution-toggle"
        variant="text"
        :append-icon="expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        :aria-expanded="expanded"
        :aria-controls="`${id}-body`"
        @click="expanded = !expanded"
      >{{ expanded ? "收起分配" : "展开分配" }}</VBtn>
    </header>
    <div v-if="expanded" :id="`${id}-body`" class="distribution-body">
      <template v-if="summary">
        <dl class="distribution-metrics">
          <div v-for="metric in metrics" :key="metric.label" class="distribution-metric">
            <dt>{{ metric.label }}</dt>
            <dd>{{ metric.value }}</dd>
          </div>
        </dl>
        <div class="distribution-content">
          <div class="distribution-pie">
            <svg viewBox="0 0 100 100" role="img" aria-label="今日计划学习时长分布">
              <defs>
                <clipPath :id="`${id}-ring`">
                  <path
                    clip-rule="evenodd"
                    d="M50 0a50 50 0 1 1 0 100a50 50 0 1 1 0-100Z
                       M50 20a30 30 0 1 1 0 60a30 30 0 1 1 0-60Z"
                  />
                </clipPath>
              </defs>
              <circle cx="50" cy="50" :r="radius" fill="none" stroke="var(--outline-today)" stroke-width="20" />
              <circle
                v-for="segment in visibleSegments"
                :key="segment.id"
                cx="50"
                cy="50"
                :r="radius"
                fill="none"
                :stroke="segment.color"
                stroke-width="20"
                :stroke-dasharray="visibleSegments.length > 1 ? `${segment.length} ${circumference - segment.length}` : undefined"
                :stroke-dashoffset="-segment.offset"
                transform="rotate(-90 50 50)"
              ><title>{{ segment.name }} · {{ formatPlanMinutes(segment.minutes) }}</title></circle>
              <g :clip-path="`url(#${id}-ring)`" aria-hidden="true" pointer-events="none">
                <line
                  v-for="separator in separators"
                  :key="separator.id"
                  x1="50"
                  y1="50"
                  :x2="separator.x"
                  :y2="separator.y"
                  stroke="var(--surface-app)"
                  :style="{ strokeWidth: separator.gap }"
                  vector-effect="non-scaling-stroke"
                />
              </g>
            </svg>
            <div class="distribution-center">
              <small>计划学习</small>
              <strong>{{ formatPlanMinutes(totalMinutes) }}</strong>
            </div>
          </div>
          <ul class="distribution-details">
            <li v-for="item in items" :key="item.id" class="distribution-row">
              <span class="subject-dot" :style="{ background: item.color }" aria-hidden="true"></span>
              <b>{{ item.name }}</b>
              <span>{{ formatPlanMinutes(item.minutes) }}</span>
              <span>{{ Math.round(item.minutes / (totalMinutes || 1) * 100) }}%</span>
            </li>
          </ul>
        </div>
      </template>
      <p v-else class="distribution-description">今天没有计划</p>
    </div>
  </section>
</template>

<style scoped>
.plan-distribution {
  /* 额外高度不计入页面布局，卡片上沿保持原位。 */
  --distribution-extra-height: calc((var(--size-list-action) + 2 * var(--space-2) + 2px) * 0.2);
  flex: none;
  min-width: 0;
  padding-block: calc(var(--distribution-extra-height) / 2);
  margin-block-end: calc(-1 * var(--distribution-extra-height));
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
  container-type: inline-size;
}

.distribution-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-2) var(--space-4);
}

.distribution-heading h2 {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--text-title);
}

.distribution-heading h2 .v-icon,
.distribution-toggle.v-btn {
  color: var(--color-today-accent);
}

.distribution-description {
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.distribution-summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  color: var(--ink);
}

.distribution-summary span + span::before {
  content: "·";
  margin-inline-end: var(--space-2);
}

.distribution-toggle.v-btn {
  margin-inline-start: auto;
  background: transparent;
  letter-spacing: normal;
}

.distribution-toggle :deep(.v-btn__overlay) {
  opacity: 0;
}

.distribution-toggle:enabled:hover :deep(.v-btn__content) {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.distribution-body {
  max-block-size: 55dvh;
  overflow: auto;
  scrollbar-width: none;
  padding: var(--space-4);
}

.distribution-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
}

.distribution-metric {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-4);
}

.distribution-metric + .distribution-metric {
  border-inline-start: 1px solid var(--outline-today);
}

.distribution-metric dt,
.distribution-center small,
.distribution-row > span:not(.subject-dot) {
  color: var(--color-today-muted);
}

.distribution-metric dt {
  font-size: var(--text-setting);
}

.distribution-metric dd {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-heading);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
}

.distribution-content {
  margin-block-start: var(--space-6);
  display: grid;
  grid-template-columns: minmax(120px, 180px) minmax(0, 1fr);
  align-items: center;
  gap: var(--space-6);
}

.distribution-pie {
  display: grid;
  place-items: center;
  container-type: inline-size;
}

.distribution-pie svg,
.distribution-center {
  grid-area: 1 / 1;
  inline-size: 100%;
}

.distribution-center {
  display: grid;
  justify-items: center;
  pointer-events: none;
}

.distribution-center strong {
  color: var(--ink);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
}

.distribution-details {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  margin: 0;
  padding: 0;
  list-style: none;
}

.distribution-row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  column-gap: var(--space-3);
  padding-block: var(--space-2);
  font-size: var(--text-setting);
}

.distribution-row + .distribution-row {
  border-top: 1px solid var(--outline-today);
}

.distribution-row b {
  color: var(--ink);
  font-size: var(--text-body);
  font-weight: var(--weight-medium);
  overflow-wrap: anywhere;
}

.distribution-row > span:not(.subject-dot) {
  text-align: end;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

@container (width < 520px) {
  .distribution-content {
    grid-template-columns: minmax(0, 1fr);
  }

  .distribution-pie {
    justify-self: center;
    width: min(100%, 160px);
  }

  .distribution-metric {
    padding-inline: var(--space-2);
  }
}
</style>
