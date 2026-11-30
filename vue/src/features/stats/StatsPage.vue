<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { VTab, VTabs } from "vuetify/components";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useSessionsStore } from "../../stores/sessions";
import { useStatsStore } from "../../stores/stats";
import { useCharts } from "./useCharts";
import { exportHtml } from "../export/exportHtml";
import ProjectFilter from "../../shared/ProjectFilter.vue";
import DirectorySwitch from "../../shared/DirectorySwitch.vue";
import StatsRecords from "./StatsRecords.vue";
import { fmt, formatDateChinese } from "../../shared/format";
const appStore = useAppStore();
const { selectedDate, todayKey } = storeToRefs(appStore);
const sessionsStore = useSessionsStore();
const projectFilter = ref(0);
const statsStore = useStatsStore();
const {
  selectedSessions: sessions,
  pageTab,
  chartTab,
  overviewScrollTop,
  overviewHistoryKind,
  statsLoading,
  statsReady,
  statsDateMenu,
  statsPeriod,
  overviewPeriod,
  periodDates,
  overviewPlannedMinutes,
  overviewActualSeconds,
  overviewPlanCount,
  overviewSessionCount,
  comparisonSubjects,
} = storeToRefs(statsStore);
const {
  pickStatsDate,
  historyKind,
  plannedForDate,
  dailyActualSeconds,
  dailyActualTrend,
  completionLabel,
  plannedForPeriod,
  actualForPeriod,
} = statsStore;

// 图表实例属于本页面生命周期：创建后注入 stats store 供加载流程渲染，
// 离开统计页时由 store 的 leaveStatsPage 释放。
const charts = useCharts({
  periodDates,
  statsPeriod,
  chartTab,
  comparisonSubjects,
  plannedForDate,
  dailyActualSeconds,
  dailyActualTrend,
  completionLabel,
  plannedForPeriod,
  actualForPeriod,
  historyKind,
  overviewHistoryKind,
});
statsStore.attachCharts(charts);
// 统计概览随页面正文滚动；在页面卸载前持续记录位置，避免切页重排清零。
function rememberOverviewScroll() {
  if (appStore.page === "stats" && pageTab.value === "overview")
    overviewScrollTop.value = document.scrollingElement?.scrollTop ?? 0;
}
onMounted(() => window.addEventListener("scroll", rememberOverviewScroll));
onUnmounted(() => {
  window.removeEventListener("scroll", rememberOverviewScroll);
  statsStore.leaveStatsPage();
});
watch([statsReady, pageTab], async ([ready, tab]) => {
  if (!ready || tab !== "overview") return;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  document.scrollingElement?.scrollTo({ top: overviewScrollTop.value });
}, { flush: "post" });
const { chartEl, projectChartEl } = charts;
const projectOptions = computed(() => {
  const projects = new Map(sessions.value.map((session) => [session.subjectId, session]));
  return [
    { value: 0, title: "全部项目" },
    ...Array.from(projects.values(), (session) => ({
      value: session.subjectId,
      title: session.subject,
      color: session.color,
    })),
  ];
});
const filteredSessions = computed(() => sessions.value.filter((session) =>
  !projectFilter.value || session.subjectId === projectFilter.value,
));
watch(sessions, (list) => {
  if (statsReady.value && projectFilter.value && !list.some((item) => item.subjectId === projectFilter.value)) {
    projectFilter.value = 0;
  }
});

watch(() => sessionsStore.recordRevision, () => {
  void statsStore.refreshStatsPage().catch(useAppStore().setError);
});
</script>

<template>
  <div class="stats-page" :class="{ 'stats-page--records': pageTab === 'records' }">
    <header class="stats-toolbar">
      <VTabs v-model="pageTab" class="stats-tabs" aria-label="学习统计" density="compact">
        <VTab id="stats-overview-tab" value="overview" :ripple="false">统计概览</VTab>
        <VTab id="stats-records-tab" value="records" :ripple="false">学习记录</VTab>
      </VTabs>
      <div class="heading-actions stats-actions">
        <VMenu v-model="statsDateMenu" location="bottom end" :offset="6" :close-on-content-click="false">
          <template #activator="{ props }">
            <VBtn
              v-bind="props"
              class="stats-date-trigger"
              variant="outlined"
              rounded="lg"
              prepend-icon="mdi-calendar-month-outline"
              append-icon="mdi-chevron-down"
              aria-label="日期选择"
            >{{ formatDateChinese(selectedDate) }}</VBtn>
          </template>
          <VDatePicker
            :key="todayKey"
            :model-value="selectedDate"
            color="var(--color-today-progress)"
            hide-title
            hide-header
            @update:model-value="pickStatsDate"
          />
        </VMenu>
        <VBtn
          v-if="pageTab === 'overview'"
          class="stats-export-button"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-export-variant"
          :disabled="!statsReady || statsLoading"
          @click="exportHtml('study', 'overview')"
        >导出 HTML</VBtn>
        <VBtn
          v-else
          class="stats-export-button"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-export-variant"
          :disabled="!statsReady || statsLoading"
          @click="exportHtml('study', 'records')"
        >导出 HTML</VBtn>
      </div>
    </header>

    <p v-if="!statsReady" class="stats-status" role="status">
      {{ statsLoading ? "正在载入统计数据…" : "统计加载失败，请切换页面重试" }}
    </p>
    <template v-else>
      <div
        class="stats-overview"
        :class="{ 'stats-hidden': pageTab !== 'overview' }"
        :inert="pageTab !== 'overview'"
        role="tabpanel"
        aria-labelledby="stats-overview-tab"
      >
        <section class="stats-card overview-panel">
          <div class="stats-card-header">
            <h2>学习概览</h2>
            <div class="period-switch stats-segments" role="group" aria-label="概览范围">
              <button type="button" :class="{ selected: overviewPeriod === 'day' }" :aria-pressed="overviewPeriod === 'day'" @click="overviewPeriod = 'day'">单日</button>
              <button type="button" :class="{ selected: overviewPeriod === 'week' }" :aria-pressed="overviewPeriod === 'week'" @click="overviewPeriod = 'week'">所在周</button>
              <button type="button" :class="{ selected: overviewPeriod === 'month' }" :aria-pressed="overviewPeriod === 'month'" @click="overviewPeriod = 'month'">所在月</button>
            </div>
          </div>
          <dl class="stats-metrics">
            <div>
              <dt>计划学习</dt>
              <dd>{{ overviewHistoryKind === "unknown" ? "—" : fmt(overviewPlannedMinutes * 60) }}</dd>
              <small>{{ overviewHistoryKind === 'unknown' ? '历史计划未知' : overviewHistoryKind === 'legacy' ? '含旧复盘目标' : `来自 ${overviewPlanCount} 个计划时段` }}</small>
            </div>
            <div>
              <dt>实际学习</dt>
              <dd>{{ fmt(overviewActualSeconds) }}</dd>
              <small>共 {{ overviewSessionCount }} 条学习记录</small>
            </div>
            <div>
              <dt>计划完成率</dt>
              <dd>{{ overviewHistoryKind === 'complete' && overviewPlannedMinutes ? `${Math.round(overviewActualSeconds / (overviewPlannedMinutes * 60) * 1000) / 10}%` : "—" }}</dd>
              <small>{{ overviewHistoryKind !== "complete" ? "缺少完整的历史计划" : overviewPlannedMinutes ? "实际时长 ÷ 计划时长" : "该范围没有学习计划" }}</small>
            </div>
          </dl>
        </section>
        <section class="stats-card stats-chart-card">
          <div class="stats-card-header stats-chart-toolbar">
            <DirectorySwitch
              v-model="chartTab"
              class="stats-chart-switch"
              label="图表类型"
              :options="[
                { value: 'projects', label: '项目对比' },
                { value: 'trend', label: '学习趋势' },
              ]"
            />
            <div v-if="chartTab === 'trend'" class="period-switch stats-segments" role="group" aria-label="趋势范围">
              <button type="button" :class="{ selected: statsPeriod === 'week' }" :aria-pressed="statsPeriod === 'week'" @click="statsPeriod = 'week'">周视图</button>
              <button type="button" :class="{ selected: statsPeriod === 'month' }" :aria-pressed="statsPeriod === 'month'" @click="statsPeriod = 'month'">月视图</button>
            </div>
          </div>
          <div class="stats-chart-panels">
            <section class="project-compare-panel" :class="{ 'stats-hidden': chartTab !== 'projects' }" :inert="chartTab !== 'projects'" role="tabpanel" aria-label="项目对比">
              <div
                v-if="comparisonSubjects.length"
                ref="projectChartEl"
                class="project-chart"
                :style="{ minHeight: Math.max(240, comparisonSubjects.length * 58 + 65) + 'px' }"
              ></div>
              <p v-else class="stats-status">所选范围暂无学习项目数据</p>
            </section>
            <section class="trend-wide" :class="{ 'stats-hidden': chartTab !== 'trend' }" :inert="chartTab !== 'trend'" role="tabpanel" aria-label="学习趋势">
              <div
                ref="chartEl"
                class="chart"
                :style="{ minHeight: Math.max(240, comparisonSubjects.length * 58 + 65) + 'px' }"
              ></div>
            </section>
          </div>
        </section>
      </div>
      <StatsRecords
        v-if="pageTab === 'records'"
        :sessions="filteredSessions"
        :total="sessions.length"
        :date="selectedDate"
      >
        <template #filter>
          <ProjectFilter v-model="projectFilter" :options="projectOptions" narrow-menu />
        </template>
      </StatsRecords>
    </template>
  </div>
</template>

<style scoped>
.stats-page {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-block-size: calc(100dvh - var(--workspace-titlebar-height) - var(--space-3) - var(--space-4));
  color: var(--ink);
}

.stats-page--records {
  gap: var(--space-5);
  block-size: calc(100dvh - var(--workspace-titlebar-height) - var(--space-3) - var(--space-4));
  min-block-size: 0;
}

.stats-toolbar,
.stats-card-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
  border-block-end: 1px solid var(--outline-today);
}

.stats-card-header h2 {
  font-size: var(--text-heading);
  margin: 0;
}

.stats-toolbar {
  padding-block-end: var(--space-1);
}

.stats-actions {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  margin-inline-start: auto;
}

.stats-tabs {
  --v-tabs-height: var(--size-today-tabs);
}

.stats-tabs :deep(.v-tab) {
  background: transparent;
  color: var(--color-today-muted);
  font-size: var(--text-title);
  font-weight: var(--weight-medium);
  letter-spacing: normal;
}

.stats-tabs :deep(.v-tab--selected) {
  color: var(--color-today-accent);
}

.stats-tabs :deep(.v-tab__slider) {
  height: 2px;
  background: currentColor;
}

.stats-tabs :deep(.v-btn__overlay) {
  opacity: 0;
}

.stats-date-trigger.v-btn,
.stats-export-button.v-btn {
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: normal;
}

.stats-date-trigger.v-btn {
  border-color: var(--outline-today);
  background: var(--surface-app);
  color: var(--color-today-accent);
}

.stats-date-trigger.v-btn:hover {
  background: var(--surface-action-hover);
}

.stats-date-trigger.v-btn:hover:not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.stats-export-button.v-btn {
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
}

.stats-overview {
  display: grid;
  flex: 1 0 auto;
  /* 第二行按内容高度撑开并吸收多余空间，两个图表面板始终等高、图例贴底一致。 */
  grid-template-rows: auto minmax(min-content, 1fr);
  gap: var(--space-4);
  min-inline-size: 0;
}

.stats-card {
  min-inline-size: 0;
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.overview-panel > .stats-card-header {
  padding-block-end: var(--space-3);
}

.stats-segments {
  display: inline-flex;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  overflow: hidden;
}

.stats-segments button {
  padding: var(--space-2) var(--space-3);
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.stats-segments button:hover {
  background: var(--surface-action-hover);
}

.stats-segments button.selected {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.stats-segments button:focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}

.stats-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: var(--space-4) 0 var(--space-1);
}

.stats-metrics > div {
  padding: var(--space-1) var(--space-3);
}

.stats-metrics > div + div {
  border-inline-start: 1px solid var(--outline-today);
  padding-inline-start: var(--space-5);
}

.stats-metrics dt,
.stats-metrics small {
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.stats-metrics dd {
  margin: var(--space-1) 0;
  font-size: var(--text-metric);
  font-weight: var(--weight-strong);
}

.stats-chart-card {
  display: flex;
  flex-direction: column;
  padding-block-start: var(--space-2);
}

.stats-chart-toolbar {
  border-block-end: 0;
}

.stats-chart-switch {
  margin-block-end: 0;
}

.stats-chart-switch :deep(.v-btn[aria-pressed="false"]) {
  background: var(--surface-chart-switch-neutral) !important;
  color: var(--color-today-muted) !important;
}

.stats-chart-switch :deep(.v-btn[aria-pressed="true"]) {
  background: var(--surface-today-button) !important;
  color: var(--color-today-accent) !important;
}

.stats-chart-switch :deep(.v-btn__overlay) {
  opacity: 0 !important;
}

.stats-chart-switch :deep(.v-btn__underlay) {
  opacity: 0 !important;
}

.stats-chart-panels {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-inline-size: 0;
  min-block-size: 0;
}

.stats-chart-panels > .project-compare-panel,
.stats-chart-panels > .trend-wide {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-inline-size: 0;
  min-block-size: 0;
}

.stats-chart-panels .chart {
  flex: 1 1 auto;
  inline-size: 100%;
  /* 横向信息可随窗口压缩，但保底能看清柱子。 */
  min-block-size: 280px;
}

.project-chart {
  flex: 1 1 auto;
  inline-size: 100%;
  /* 纵向信息不压缩：内联 minHeight 决定最低高度，超出时页面滚动看全貌。 */
}

/* 保留图表的实际宽度，切换视图后仍可导出两个图表。 */
.stats-hidden {
  position: absolute;
  inset: 0 0 auto;
  block-size: 0;
  overflow: hidden;
  visibility: hidden;
}

.stats-status {
  padding: var(--space-5);
  text-align: center;
  color: var(--color-today-muted);
}
</style>
