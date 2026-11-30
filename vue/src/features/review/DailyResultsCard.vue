<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { useReviewStore } from "../../stores/review";
import { useAppStore } from "../../stores/app";
import { dateKey, parseDateKey, previewPlanNote } from "../../shared/format";
import {
  useReviewResults,
  dayWithWeekday,
  shortDay,
} from "./useReviewResults";
import type { DailyReview } from "../../api";

const reviewStore = useReviewStore();
const { reviewHistory } = storeToRefs(reviewStore);
const { checkDailyReview } = reviewStore;
const appStore = useAppStore();

const {
  periodMode,
  anchor,
  selectedDay,
  rangeLabel,
  groups,
  selectedReview,
  hasVisibleResults,
  setPeriod,
  shiftRange,
  jumpToDate,
  selectDay,
} = useReviewResults(reviewHistory);

const dateMenu = ref(false);

function pickRangeDate(value: unknown) {
  const day = parseDateKey(value);
  if (!day) return;
  jumpToDate(day);
  dateMenu.value = false;
}

function minutes(seconds: number) {
  return `${Math.round(seconds / 60)} 分`;
}

function percent(planned: number, actual: number) {
  return planned ? `${((actual / planned) * 100).toFixed(1)}%` : "—";
}

// 与后端 forDay 相同的达标判定：实际时长 × 100 ≥ 计划时长 × 当次比例。
function isPassed(review: DailyReview, planned: number, actual: number) {
  return actual * 100 >= planned * review.threshold;
}

function summary(review: DailyReview) {
  if (review.status === "passed") return "全部达标";
  if (!review.items.length) return "未达标";
  const filled = review.items.filter((item) => item.reason.trim()).length;
  return `${review.items.length} 项未达标 · 已填 ${filled}/${review.items.length}`;
}

const conditionLabel = computed(() => {
  const review = selectedReview.value;
  if (!review) return "";
  return `${review.mode === "project" ? "分项目" : "总时长"} · 最低完成比例 ${review.threshold}%`;
});

type DetailRow = {
  subjectId: number;
  name: string;
  planned: number;
  actual: number;
  reason: string;
};

// 历史明细只保存未达标项目；全部达标时用全天汇总行呈现。
const detailRows = computed<DetailRow[]>(() => {
  const review = selectedReview.value;
  if (!review) return [];
  const rows = review.items.map((item) => ({
    subjectId: item.subjectId,
    name: review.mode === "total" ? "全天学习" : item.subjectName,
    planned: item.plannedSeconds,
    actual: item.actualSeconds,
    reason: item.reason,
  }));
  if (!rows.length) {
    rows.push({
      subjectId: -1,
      name: "全天学习",
      planned: review.plannedSeconds,
      actual: review.actualSeconds,
      reason: "",
    });
  }
  return rows;
});

// 追因填写沿用现有待填弹窗流程：刷新待检查项后由全局 ReviewDialog 接管。
async function openReasonDialog() {
  await checkDailyReview();
  if (!reviewStore.reviewPending && !reviewStore.reviewBulkOffer)
    appStore.notifyTop("当前没有待填写的追因");
}
</script>

<template>
  <section class="review-results-card" aria-labelledby="review-results-title">
    <header class="review-results-header">
      <h2 id="review-results-title">
        <VIcon icon="mdi-calendar-check-outline" aria-hidden="true" />每日检查结果
      </h2>
      <div class="review-results-controls">
        <div class="review-period-switch" role="group" aria-label="结果范围">
          <button
            type="button"
            :class="{ selected: periodMode === 'week' }"
            :aria-pressed="periodMode === 'week'"
            @click="setPeriod('week')"
          >周</button>
          <button
            type="button"
            :class="{ selected: periodMode === 'month' }"
            :aria-pressed="periodMode === 'month'"
            @click="setPeriod('month')"
          >月</button>
        </div>

        <div class="review-range-control">
          <VBtn
            class="review-range-arrow"
            icon="mdi-chevron-left"
            variant="text"
            size="small"
            :aria-label="periodMode === 'week' ? '上一周' : '上一月'"
            @click="shiftRange(-1)"
          />
          <VMenu v-model="dateMenu" location="bottom end" :offset="6" :close-on-content-click="false">
            <template #activator="{ props }">
              <VBtn
                v-bind="props"
                class="review-range-button"
                variant="outlined"
                rounded="lg"
                :aria-label="`当前范围 ${rangeLabel}，点击跳转`"
              >{{ rangeLabel }}</VBtn>
            </template>
            <VDatePicker
              :model-value="dateKey(anchor)"
              color="var(--color-today-accent)"
              hide-header
              hide-title
              @update:model-value="pickRangeDate"
            />
          </VMenu>
          <VBtn
            class="review-range-arrow"
            icon="mdi-chevron-right"
            variant="text"
            size="small"
            :aria-label="periodMode === 'week' ? '下一周' : '下一月'"
            @click="shiftRange(1)"
          />
        </div>

      </div>
    </header>

    <div v-if="!hasVisibleResults" class="review-empty-state">
      <p>该日期范围暂无检查结果</p>
    </div>

    <div v-else class="review-results-body">
      <div class="review-date-column" role="region" aria-label="检查日期" tabindex="0">
        <template v-for="group in groups" :key="group.label || 'all'">
          <div v-if="group.label" class="review-week-label">{{ group.label }}</div>
          <button
            v-for="review in group.reviews"
            :key="review.day"
            type="button"
            class="review-date-item"
            :class="{ 'is-selected': review.day === selectedDay }"
            :aria-pressed="review.day === selectedDay"
            @click="selectDay(review.day)"
          >
            <strong>{{ dayWithWeekday(review.day) }}</strong>
            <small>{{ summary(review) }}</small>
          </button>
        </template>
      </div>

      <div class="review-detail-column" v-if="selectedReview">
        <header class="review-detail-header">
          <h3 v-if="selectedReview.mode !== 'project'">{{ dayWithWeekday(selectedReview.day) }}</h3>
          <p>{{ conditionLabel }}</p>
        </header>

        <div class="review-detail-table" role="table" :aria-label="`${shortDay(selectedReview.day)} 检查明细`">
          <div class="review-detail-row review-detail-head" role="row">
            <span role="columnheader">{{ selectedReview.mode === "project" ? "学习项目" : "检查范围" }}</span>
            <span role="columnheader">计划时长</span>
            <span role="columnheader">实际时长</span>
            <span role="columnheader">完成比例</span>
            <span role="columnheader">结果 / 追因</span>
          </div>
          <div
            v-for="row in detailRows"
            :key="row.subjectId"
            class="review-detail-row"
            role="row"
          >
            <span class="review-detail-name" role="cell">{{ row.name }}</span>
            <span role="cell">{{ minutes(row.planned) }}</span>
            <span role="cell">{{ minutes(row.actual) }}</span>
            <span role="cell">{{ percent(row.planned, row.actual) }}</span>
            <span class="review-detail-result" role="cell">
              <strong :class="isPassed(selectedReview, row.planned, row.actual) ? 'is-passed' : 'is-failed'">
                {{ isPassed(selectedReview, row.planned, row.actual) ? "达标" : "未达标" }}
              </strong>
              <template v-if="!isPassed(selectedReview, row.planned, row.actual)">
                <span v-if="row.reason.trim()" class="review-detail-reason" :title="row.reason">
                  {{ previewPlanNote(row.reason, 12) }}
                </span>
                <button v-else type="button" class="review-fill-reason" @click="openReasonDialog">填写追因</button>
              </template>
            </span>
          </div>
          <div
            v-if="selectedReview.mode === 'project' && selectedReview.items.length"
            class="review-detail-row review-detail-summary-row"
            role="row"
          >
            <span class="review-detail-name" role="cell">全天合计</span>
            <span role="cell">{{ minutes(selectedReview.plannedSeconds) }}</span>
            <span role="cell">{{ minutes(selectedReview.actualSeconds) }}</span>
            <span role="cell">{{ percent(selectedReview.plannedSeconds, selectedReview.actualSeconds) }}</span>
            <span role="cell">—</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.review-results-card {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-block-size: 420px;
  overflow: hidden;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.review-results-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
  border-block-end: 1px solid var(--outline-today);
}

.review-results-header h2 {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.review-results-header h2 .v-icon {
  color: var(--color-today-accent);
  font-size: 20px;
}

.review-results-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-period-switch {
  display: inline-flex;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  overflow: hidden;
}

.review-period-switch button {
  min-inline-size: 44px;
  padding: 6px var(--space-3);
  background: var(--surface-app);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

.review-period-switch button.selected {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-weight: var(--weight-medium);
}

.review-period-switch button:hover {
  background: var(--surface-action-hover);
}

.review-range-control {
  display: flex;
  align-items: center;
  gap: 2px;
}

.review-range-arrow.v-btn {
  color: var(--color-today-muted);
}

/* 固定宽度，周/月切换或单号日期都不会让工具栏向里缩。 */
.review-range-button.v-btn {
  inline-size: 208px;
  min-inline-size: 208px;
  block-size: var(--size-list-action);
  justify-content: center;
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

.review-range-button.v-btn:hover {
  background: var(--surface-action-hover);
}

.review-range-button :deep(.v-btn__overlay) {
  opacity: 0;
}

.review-empty-state {
  display: grid;
  flex: 1 1 auto;
  place-content: center;
  justify-items: center;
  gap: var(--space-2);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

.review-results-body {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: 240px minmax(0, 1fr);
  min-block-size: 0;
}

.review-date-column {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  border-inline-end: 1px solid var(--outline-today);
}

.review-date-column::-webkit-scrollbar {
  display: none;
}

.review-week-label {
  margin-block-start: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-block-end: 1px solid var(--outline-today);
  color: var(--color-today-muted);
  font-size: var(--text-small);
  background: var(--surface-app);
}

.review-date-item {
  display: grid;
  gap: 2px;
  inline-size: 100%;
  padding: var(--space-3) var(--space-4);
  border-block-end: 1px solid var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
  text-align: start;
}

.review-date-item:hover {
  background: var(--surface-action-hover);
}

.review-date-item.is-selected {
  background: var(--surface-today-button);
}

.review-date-item strong {
  font-size: var(--text-setting);
  font-weight: var(--weight-strong);
}

.review-date-item small {
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.review-detail-column {
  min-inline-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.review-detail-column::-webkit-scrollbar {
  display: none;
}

.review-detail-header {
  padding: var(--space-4) var(--space-5) var(--space-3);
}

.review-detail-header h3 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.review-detail-header p {
  margin: var(--space-1) 0 0;
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.review-detail-table {
  padding: 0 var(--space-5) var(--space-5);
}

.review-detail-row {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(3, minmax(0, 0.8fr)) minmax(0, 1.3fr);
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-2);
  border-block-end: 1px solid var(--outline-today);
  color: var(--ink);
  font-size: var(--text-setting);
  font-variant-numeric: tabular-nums;
}

.review-detail-head {
  border-block-end: 1px solid var(--outline-today);
  background: var(--surface-today-button);
  color: var(--color-today-muted);
  font-size: var(--text-small);
  font-weight: var(--weight-medium);
}

.review-detail-name {
  min-inline-size: 0;
  overflow-wrap: anywhere;
  font-weight: var(--weight-medium);
}

.review-detail-result {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-inline-size: 0;
}

.review-detail-result strong.is-passed {
  color: rgb(var(--v-theme-success));
}

.review-detail-result strong.is-failed {
  color: var(--color-finish-confirm);
}

.review-detail-reason {
  min-inline-size: 0;
  color: var(--color-today-muted);
  font-size: var(--text-small);
  overflow-wrap: anywhere;
}

.review-fill-reason {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-today-accent);
  font-size: var(--text-small);
  text-decoration: underline;
}

.review-fill-reason:hover {
  color: var(--color-today-progress);
}

.review-detail-summary-row {
  color: var(--color-today-muted);
}

@media (max-width: 1000px) {
  .review-results-body {
    grid-template-columns: 200px minmax(0, 1fr);
  }

  .review-detail-row {
    grid-template-columns: minmax(0, 1.2fr) repeat(3, minmax(0, 0.8fr));
  }

  .review-detail-row > :last-child {
    grid-column: 1 / -1;
  }
}
</style>
