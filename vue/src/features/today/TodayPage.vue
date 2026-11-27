<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { usePlansStore } from "../../stores/plans";
import { useGoalsStore } from "../../stores/goals";
import { useReviewStore } from "../../stores/review";
import { useSessionsStore } from "../../stores/sessions";
import TodayAgenda from "./TodayAgenda.vue";
import { useTodayView } from "./useTodayView";
import { useActiveLearning } from "../sessions/useActiveLearning";
import {
  plannedStudyMinutes,
  clockLabel,
  fmt,
  planEnd,
  formatDateChinese,
  formatRemainingDays,
} from "../../shared/format";

const appStore = useAppStore();
const { page } = storeToRefs(appStore);
const { enterFocus } = appStore;
const { currentPlan } = storeToRefs(usePlansStore());
const goalsStore = useGoalsStore();
const { activeGoals } = storeToRefs(goalsStore);
const { summaryTab } = storeToRefs(useReviewStore());

const sessionsStore = useSessionsStore();
const { showFinishConfirm, todayPaused, active } = storeToRefs(sessionsStore);
const { startCurrent, toggleTodayPause, pause, resume } = sessionsStore;

const nearestGoal = computed(() => activeGoals.value[0]);
const nearestGoalDays = computed(() =>
  nearestGoal.value
    ? goalsStore.daysRemaining(nearestGoal.value.deadline)
    : null,
);

const {
  activePlan,
  actualSeconds,
  heroBreakMinutes,
  countdownLeft,
  visibleSessions,
} = useActiveLearning();

const { plannedMinutes, unstartedPlanRemainingSeconds } = useTodayView();

const heroPlan = computed(() => activePlan.value || currentPlan.value);
const heroClockSeconds = computed(() => {
  if (active.value) return countdownLeft.value;
  return heroPlan.value ? plannedStudyMinutes(heroPlan.value) * 60 : null;
});
const completionPercent = computed(() => {
  if (!plannedMinutes.value) return 0;
  const plannedSeconds = plannedMinutes.value * 60;
  return Math.min(100, Math.round((actualSeconds.value / plannedSeconds) * 100));
});
</script>

<template>
  <div class="today-grid">
    <section class="today-card learning-card" aria-labelledby="today-learning-title">
      <div class="learning-copy">
        <h2 id="today-learning-title">正在学习</h2>
        <span v-if="todayPaused" class="learning-status">今日计划已暂停</span>
        <span v-else-if="active?.pausedAt" class="learning-status">已暂停</span>
        <h3 v-if="active || heroPlan" class="learning-subject">
          {{ active?.subject ?? heroPlan?.subject }}
        </h3>
        <p v-if="heroPlan" class="learning-meta">
          <span>{{ heroPlan.startTime }} – {{ planEnd(heroPlan) }}</span>
          <span>休息 {{ heroBreakMinutes }} 分钟</span>
        </p>
        <p v-else class="learning-meta">当前没有正在进行的学习计划</p>
      </div>

      <div class="learning-clock">
        <span>{{ active ? "剩余时间" : "计划学习" }}</span>
        <strong>{{ heroClockSeconds === null ? "—" : clockLabel(heroClockSeconds) }}</strong>
        <small v-if="unstartedPlanRemainingSeconds !== null">
          剩余 {{ clockLabel(unstartedPlanRemainingSeconds) }}
        </small>
      </div>

      <VBtn
        class="today-link focus-entry"
        variant="text"
        size="small"
        append-icon="mdi-arrow-top-right"
        :disabled="!active"
        @click="enterFocus"
      >进入专注模式</VBtn>

      <div class="learning-actions">
        <VBtn
          class="learning-button pause-day"
          variant="flat"
          size="small"
          :prepend-icon="todayPaused ? 'mdi-play-outline' : 'mdi-pause'"
          @click="toggleTodayPause"
        >{{ todayPaused ? "恢复今日计划" : "暂停今日计划" }}</VBtn>
        <VBtn
          v-if="active"
          class="learning-button"
          variant="outlined"
          size="small"
          @click="active.pausedAt ? resume() : pause()"
        >{{ active.pausedAt ? "继续学习" : "暂停本次" }}</VBtn>
        <VBtn
          v-else
          class="learning-button"
          variant="outlined"
          size="small"
          :disabled="todayPaused"
          @click="startCurrent"
        >开始学习</VBtn>
        <VBtn
          class="learning-button"
          variant="outlined"
          size="small"
          :disabled="!active"
          @click="showFinishConfirm = true"
        >结束本次学习</VBtn>
      </div>
    </section>

    <section class="today-card completion-card" aria-labelledby="today-completion-title">
      <header class="card-heading">
        <h2 id="today-completion-title">计划完成度</h2>
        <VBtn
          class="today-link"
          variant="text"
          size="small"
          append-icon="mdi-arrow-top-right"
          @click="page = 'plans'"
        >管理计划</VBtn>
      </header>
      <div class="completion-total">
        <strong>{{ completionPercent }}%</strong>
        <span>实际 / 计划</span>
      </div>
      <div
        class="completion-track"
        role="progressbar"
        aria-labelledby="today-completion-title"
        :aria-valuenow="completionPercent"
      >
        <div :style="{ width: completionPercent + '%' }"></div>
      </div>
      <p class="completion-plan">计划总时长 {{ fmt(plannedMinutes * 60) }}</p>
    </section>

    <TodayAgenda :visible-sessions="visibleSessions" />

    <section class="today-card goal-card" aria-labelledby="today-goal-title">
      <header class="card-heading">
        <h2 id="today-goal-title">阶段目标倒计时</h2>
        <VBtn
          class="today-link"
          variant="text"
          size="small"
          append-icon="mdi-arrow-top-right"
          @click="summaryTab = 'goals'; page = 'summary'"
        >管理目标</VBtn>
      </header>
      <template v-if="nearestGoal && nearestGoalDays !== null">
        <h3>{{ nearestGoal.title }}</h3>
        <div class="goal-timing">
          <div class="goal-dates">
            <span>{{ formatDateChinese(goalsStore.createdDate(nearestGoal)) }} 制定</span>
            <span>{{ formatDateChinese(nearestGoal.deadline) }} 截止</span>
          </div>
          <strong>{{ formatRemainingDays(nearestGoalDays) }}</strong>
        </div>
        <div v-if="nearestGoal.note" class="goal-note">
          <h4><VIcon icon="mdi-file-document-outline" size="16" aria-hidden="true" />备注</h4>
          <p>{{ nearestGoal.note }}</p>
        </div>
      </template>
      <p v-else class="goal-empty">暂无进行中的阶段目标</p>
    </section>
  </div>
</template>

<style scoped>
.today-grid {
  --card-inset: var(--space-4);
  display: grid;
  grid-template-columns: minmax(0, 64fr) minmax(0, 36fr);
  gap: var(--space-4);
}

.today-grid :deep(.today-card) {
  min-width: 0;
  padding: var(--today-card-padding, var(--card-inset));
  background: var(--surface-app);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  color: var(--ink);
}

.today-card h2,
.today-card h3,
.today-card h4,
.today-card p {
  margin: 0;
}

.today-card h2 {
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.today-card h3 {
  font-weight: var(--weight-strong);
  overflow-wrap: anywhere;
}

.learning-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: var(--space-2) var(--space-3);
}

.learning-copy .learning-subject {
  margin-top: var(--space-1);
  font-size: var(--text-heading);
}

.learning-status {
  display: inline-block;
  padding-inline: var(--space-2);
  border-radius: var(--shape-small);
  background: var(--surface-today-selected);
  color: var(--color-today-action);
  font-size: var(--text-caption);
}

.learning-meta,
.learning-clock,
.completion-total span,
.completion-plan,
.goal-dates,
.goal-empty,
.goal-note {
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.learning-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-2);
  padding-top: var(--space-1);
  overflow-wrap: anywhere;
}

.learning-clock {
  align-self: center;
  /* 补偿卡片上内边距和按钮上方间距的差值，让倒计时在两者之间居中。 */
  margin-block-end: calc(var(--card-inset) - var(--space-2));
  display: grid;
  justify-items: center;
  line-height: 1.3;
}

.learning-clock strong,
.completion-total strong,
.goal-timing strong {
  color: var(--ink);
  font-size: var(--text-metric);
  font-weight: var(--weight-strong);
  font-variant-numeric: tabular-nums;
}

.learning-clock strong {
  font-size: var(--text-countdown);
}

.today-grid :deep(.v-btn) {
  letter-spacing: normal;
}

.today-grid :deep(.today-link.v-btn) {
  min-width: 0;
  padding-inline: 0;
  color: var(--color-today-action);
  font-size: var(--text-small);
}

.today-grid :deep(.today-link .v-btn__prepend),
.today-grid :deep(.today-link .v-btn__append) {
  margin-inline: var(--space-1);
}

.today-grid :deep(.today-link .v-btn__prepend:first-child) {
  margin-inline-start: 0;
}

.today-grid :deep(.today-link .v-btn__append:last-child) {
  margin-inline-end: 0;
}

.focus-entry {
  justify-self: start;
  align-self: end;
}

.learning-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.learning-actions {
  justify-content: center;
}

.learning-button.v-btn {
  min-width: 0;
  height: var(--size-list-action);
  padding-inline: var(--space-2);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-action);
  font-size: var(--text-small);
}

.learning-button.pause-day {
  background: var(--surface-today-selected);
}

.learning-button :deep(.v-btn__prepend) {
  margin-inline: 0 var(--space-1);
}

.card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.completion-card {
  display: grid;
  grid-template-rows: auto 1fr auto auto;
  gap: var(--space-2);
}

.completion-total {
  align-self: end;
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
}

.completion-track {
  height: var(--space-2);
  overflow: hidden;
  border-radius: var(--shape-small);
  background: var(--surface-today-selected);
}

.completion-track > div {
  height: 100%;
  border-radius: inherit;
  background: var(--color-today-progress);
}

.goal-card {
  align-self: start;
}

.goal-empty {
  padding-block: var(--space-4);
}

.goal-card h3 {
  margin-top: var(--space-2);
  font-size: var(--text-title);
}

.goal-timing {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  margin-top: var(--space-2);
}

.goal-dates {
  display: grid;
  gap: var(--space-1);
}

.goal-note {
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--outline-today);
}

.goal-note h4 {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-weight: var(--weight-medium);
}

.goal-note p {
  margin-top: var(--space-1);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

@media (max-width: 1100px) {
  .today-grid {
    --card-inset: var(--space-3);
  }

  .learning-card,
  .learning-actions {
    column-gap: var(--space-1);
  }

  .focus-entry :deep(.v-btn__append) {
    display: none;
  }
}
</style>
