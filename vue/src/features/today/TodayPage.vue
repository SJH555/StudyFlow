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
  countdownPercent,
  visibleSessions,
} = useActiveLearning();

const { plannedMinutes, unstartedPlanRemainingSeconds } = useTodayView();

const heroPlan = computed(() => activePlan.value || currentPlan.value);
const heroClockSeconds = computed(() =>
  active.value ? countdownLeft.value : unstartedPlanRemainingSeconds.value,
);
const heroPlannedSeconds = computed(() =>
  heroPlan.value ? Math.max(0, heroPlan.value.duration - heroBreakMinutes.value) * 60 : null,
);
const learningStatus = computed(() => {
  if (todayPaused.value) return "今日计划已暂停";
  if (active.value) return active.value.pausedAt ? "本次学习已暂停" : "正在学习";
  return "准备开始学习";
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
        <h2 id="today-learning-title" class="learning-status">
          <span v-if="active && !active.pausedAt && !todayPaused" class="learning-live-dot" aria-hidden="true"></span>
          {{ learningStatus }}
        </h2>
        <h3 v-if="active || heroPlan" class="learning-subject">
          {{ active?.subject ?? heroPlan?.subject }}
        </h3>
        <p v-if="heroPlan" class="learning-meta">
          <span>{{ heroPlan.startTime }} – {{ planEnd(heroPlan) }}</span>
          <span>· 休息 {{ heroBreakMinutes }} 分钟</span>
        </p>
        <p v-else class="learning-meta">当前没有正在进行的学习计划</p>

        <div class="learning-actions">
          <VBtn
            v-if="active"
            class="learning-button learning-button--filled"
            variant="flat"
            :prepend-icon="active.pausedAt ? 'mdi-play-outline' : 'mdi-pause'"
            @click="active.pausedAt ? resume() : pause()"
          >{{ active.pausedAt ? "继续学习" : "暂停本次" }}</VBtn>
          <VBtn
            v-else
            class="learning-button learning-button--filled"
            variant="flat"
            prepend-icon="mdi-play-outline"
            :disabled="todayPaused"
            @click="startCurrent"
          >开始学习</VBtn>
          <VBtn
            class="learning-button"
            variant="outlined"
            :disabled="!active"
            @click="showFinishConfirm = true"
          >结束本次学习</VBtn>
        </div>
      </div>

      <div class="learning-timer">
        <div
          class="learning-ring"
          :style="{ '--countdown-progress': (active ? countdownPercent : 0) + '%' }"
        >
          <div class="learning-clock">
            <span>剩余时间</span>
            <strong>{{ heroClockSeconds === null ? "—" : clockLabel(heroClockSeconds) }}</strong>
            <small v-if="heroPlannedSeconds !== null">计划学习 {{ clockLabel(heroPlannedSeconds) }}</small>
          </div>
        </div>
        <VBtn
          class="today-link focus-entry"
          variant="text"
          size="small"
          append-icon="mdi-arrow-top-right"
          :disabled="!active"
          @click="enterFocus"
        >进入专注模式</VBtn>
      </div>
      <VBtn
        class="learning-button learning-button--filled pause-day"
        variant="flat"
        :prepend-icon="todayPaused ? 'mdi-play-outline' : 'mdi-pause'"
        @click="toggleTodayPause"
      >{{ todayPaused ? "恢复今日计划" : "暂停今日计划" }}</VBtn>
    </section>

    <TodayAgenda :visible-sessions="visibleSessions" />

    <aside class="today-overview" aria-label="计划概览">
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
        <div class="goal-body" tabindex="0" role="region" aria-labelledby="today-goal-title">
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
        </div>
      </section>
    </aside>
  </div>
</template>

<style scoped>
.today-grid {
  --card-inset: var(--space-4);
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 60fr) minmax(0, 40fr);
  grid-template-rows: auto minmax(0, 1fr);
  gap: var(--space-4);
}

.today-grid :deep(.today-card) {
  min-width: 0;
  padding: var(--today-card-padding, var(--card-inset));
  background: var(--surface-app);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  box-shadow: var(--elevation-today-card);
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
  --today-card-padding: clamp(var(--space-4), 2vw, var(--space-6));
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  column-gap: clamp(var(--space-3), 2vw, var(--space-6));
}

.learning-copy .learning-subject {
  margin-top: var(--space-2);
  font-size: clamp(var(--text-heading), 2.55vw, var(--text-countdown));
  line-height: 1.2;
}

.learning-card .learning-status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.learning-live-dot {
  width: var(--space-2);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--green);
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
  padding-top: var(--space-2);
  font-size: var(--text-title);
}

.learning-timer {
  display: grid;
  justify-items: center;
  gap: var(--space-1);
}

.learning-ring {
  display: grid;
  place-items: stretch;
  width: clamp(128px, 19.5vh, 176px);
  aspect-ratio: 1;
  padding: var(--space-2);
  border-radius: 50%;
  background: conic-gradient(
    var(--color-today-action) var(--countdown-progress),
    var(--surface-today-selected) 0
  );
  box-shadow: var(--elevation-today-ring);
}

.learning-clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  border-radius: 50%;
  background: var(--surface-app);
  line-height: 1.2;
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
  color: var(--color-today-action);
  font-size: clamp(var(--text-heading), 3.5vh, var(--text-countdown));
}

.learning-clock small {
  padding-top: var(--space-1);
  border-top: 1px solid var(--outline-today);
  font-size: var(--text-caption);
  font-variant-numeric: tabular-nums;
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

.learning-actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.learning-button.v-btn {
  min-width: 0;
  height: var(--size-list-action);
  padding-inline: var(--space-3);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-action);
  font-size: var(--text-body);
}

.learning-button--filled.v-btn {
  background: var(--surface-today-selected);
}

.pause-day {
  align-self: start;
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

.today-overview {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  min-height: 0;
}

.completion-card {
  flex: none;
  display: grid;
  gap: var(--space-2);
}

.completion-total {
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
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.goal-card .card-heading {
  flex: none;
}

.goal-body {
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.goal-body:focus-visible {
  outline: 2px solid var(--color-today-action);
  outline-offset: -2px;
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

  .learning-actions {
    gap: var(--space-2);
  }
}
</style>
