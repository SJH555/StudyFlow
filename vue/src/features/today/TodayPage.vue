<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useGoalsStore } from "../../stores/goals";
import { usePlansStore } from "../../stores/plans";
import { useReviewStore } from "../../stores/review";
import { useSessionsStore } from "../../stores/sessions";
import TodayAgenda from "./TodayAgenda.vue";
import TodayPlanDetails from "../../shared/PlanDetails.vue";
import { usePlanDetailsDismiss } from "../../shared/usePlanDetailsDismiss";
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
const { page, todayKey } = storeToRefs(appStore);
const { enterFocus } = appStore;
const goalsStore = useGoalsStore();
const { activeGoals } = storeToRefs(goalsStore);
const { summaryTab } = storeToRefs(useReviewStore());

const sessionsStore = useSessionsStore();
const { showFinishConfirm, todayPaused, active } = storeToRefs(sessionsStore);
const { start, toggleTodayPause, pause, resume } = sessionsStore;
const { todayPlans } = storeToRefs(usePlansStore());
const detailPlanId = ref<number | null>(null);
const detailDrawer = ref<HTMLElement | null>(null);
const detailPlan = computed(() =>
  todayPlans.value.find((plan) => plan.id === detailPlanId.value),
);
let detailOpener: HTMLElement | null = null;

function openPlanDetails(id: number, opener: HTMLElement) {
  detailOpener = opener;
  detailPlanId.value = id;
}

function closePlanDetails() {
  detailPlanId.value = null;
  detailOpener?.focus({ preventScroll: true });
  detailOpener = null;
}

usePlanDetailsDismiss(detailPlanId, detailDrawer, () => {
  detailPlanId.value = null;
  detailOpener = null;
});

watch(todayKey, () => {
  detailPlanId.value = null;
  detailOpener = null;
});

const nearestGoal = computed(() => activeGoals.value[0]);
const nearestGoalTitle = computed(() => {
  const title = nearestGoal.value?.title ?? "";
  return title.replace(/^阶段目标\s*[:：]\s*/u, "").trim() || title;
});
const nearestGoalDays = computed(() =>
  nearestGoal.value
    ? goalsStore.daysRemaining(nearestGoal.value.deadline)
    : null,
);

const {
  activePlan,
  actualSeconds,
  heroBreakMinutes: activeBreakMinutes,
  countdownLeft,
  countdownPercent,
  visibleSessions,
} = useActiveLearning();

const { plannedMinutes, displayPlan, currentLearning, scheduledSecondsLeft } = useTodayView();
const learningState = computed(() => currentLearning.value.state);
const heroPlan = computed(() => active.value ? activePlan.value : displayPlan.value);
const heroBreakMinutes = computed(() =>
  active.value ? activeBreakMinutes.value : heroPlan.value?.breakMinutes ?? 0,
);
const heroPlannedMinutes = computed(() =>
  heroPlan.value
    ? Math.max(0, heroPlan.value.duration - heroBreakMinutes.value)
    : null,
);
const plannedClock = computed(() =>
  heroPlannedMinutes.value === null ? "—" : clockLabel(heroPlannedMinutes.value * 60),
);
const scheduledClock = computed(() =>
  scheduledSecondsLeft.value === null ? "—" : clockLabel(scheduledSecondsLeft.value),
);
const completionPercent = computed(() => {
  if (!plannedMinutes.value) return 0;
  const plannedSeconds = plannedMinutes.value * 60;
  return Math.min(100, Math.round((actualSeconds.value / plannedSeconds) * 100));
});

function startDisplayedPlan() {
  const plan = heroPlan.value;
  if (!plan) {
    appStore.notifyTop("今天没有安排学习计划");
    return;
  }
  return start(plan);
}
</script>

<template>
  <div class="today-grid">
    <section class="today-card learning-card" aria-label="学习控制">
      <div class="learning-copy">
        <div class="learning-info">
          <h2 v-if="active || heroPlan" class="learning-subject">
            {{ active?.subject ?? heroPlan?.subject }}
          </h2>
          <p v-if="heroPlan" class="learning-meta">
            <span>{{ heroPlan.startTime }} – {{ planEnd(heroPlan) }}</span>
            <span>· 休息 {{ heroBreakMinutes }} 分钟</span>
          </p>
          <p v-else-if="!active" class="learning-meta">今天没有安排学习计划</p>
        </div>

        <div class="learning-actions">
          <VBtn
            v-if="active"
            class="learning-button learning-session-action"
            :class="{ 'today-accent-button': learningState === 'paused' }"
            variant="flat"
            :prepend-icon="learningState === 'paused' ? 'mdi-play-outline' : 'mdi-pause'"
            :disabled="todayPaused"
            @click="learningState === 'paused' ? resume() : pause()"
          >{{ learningState === "paused" ? "继续学习" : "暂停本次" }}</VBtn>
          <VBtn
            v-else
            class="learning-button learning-start today-accent-button"
            variant="flat"
            prepend-icon="mdi-play-outline"
            @click="startDisplayedPlan"
          >开始学习</VBtn>
          <VBtn
            v-if="active"
            class="learning-button learning-session-action"
            variant="flat"
            @click="showFinishConfirm = true"
          >结束本次学习</VBtn>
        </div>
      </div>

      <div class="learning-controls">
        <div class="learning-timer">
          <div
            class="learning-ring"
            :class="{ 'learning-ring-active': active }"
            :style="{ '--countdown-elapsed': countdownPercent + '%' }"
          >
            <div class="learning-clock">
              <span>{{ active ? "剩余时间" : "计划时长" }}</span>
              <strong>{{ active ? clockLabel(countdownLeft) : plannedClock }}</strong>
              <small v-if="active">
                计划时长 {{ heroPlannedMinutes === null ? "—" : `${heroPlannedMinutes} 分钟` }}
              </small>
              <small v-else>剩余时间 {{ scheduledClock }}</small>
            </div>
          </div>
          <VBtn
            class="today-link today-accent-link focus-entry"
            variant="text"
            :ripple="false"
            size="small"
            append-icon="mdi-arrow-top-right"
            :disabled="!active"
            @click="enterFocus"
          >进入专注模式</VBtn>
        </div>
        <VBtn
          class="learning-button pause-day today-accent-button"
          variant="flat"
          :prepend-icon="todayPaused ? 'mdi-play-outline' : 'mdi-pause'"
          @click="toggleTodayPause"
        >{{ todayPaused ? "恢复今日计划" : "暂停今日计划" }}</VBtn>
      </div>
    </section>

    <TodayAgenda
      :visible-sessions="visibleSessions"
      :current-learning="currentLearning"
      @open-plan="openPlanDetails"
    />

    <aside class="today-overview" :aria-label="detailPlan ? '时段详情' : '计划概览'">
      <div class="plan-details-viewport">
        <Transition name="plan-details-slide">
          <div v-if="detailPlan" ref="detailDrawer" class="plan-details-drawer">
            <TodayPlanDetails
              :key="detailPlan.id"
              :plan="detailPlan"
              @close="closePlanDetails"
            />
          </div>
        </Transition>
      </div>
      <section :inert="!!detailPlan" class="today-card completion-card" aria-labelledby="today-completion-title">
        <header class="card-heading">
          <h2 id="today-completion-title">计划完成度</h2>
          <VBtn
            class="today-link today-accent-link"
            variant="text"
            :ripple="false"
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

      <section :inert="!!detailPlan" class="today-card goal-card" aria-labelledby="today-goal-title">
        <header class="card-heading">
          <h2 id="today-goal-title">阶段目标</h2>
          <VBtn
            class="today-link today-accent-link"
            variant="text"
            :ripple="false"
            size="small"
            append-icon="mdi-arrow-top-right"
            @click="summaryTab = 'goals'; page = 'summary'"
          >管理目标</VBtn>
        </header>
        <div class="goal-body" tabindex="0" role="region" aria-labelledby="today-goal-title">
          <template v-if="nearestGoal && nearestGoalDays !== null">
            <h3>{{ nearestGoalTitle }}</h3>
            <div class="goal-timing">
              <div class="goal-dates">
                <span>{{ formatDateChinese(goalsStore.createdDate(nearestGoal)) }}</span>
                <span>制定</span>
                <span>{{ formatDateChinese(nearestGoal.deadline) }}</span>
                <span>截止</span>
              </div>
              <strong class="goal-remaining" :data-tone="goalsStore.countdownTone(nearestGoal)">
                {{ formatRemainingDays(nearestGoalDays) }}
              </strong>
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
  font-size: var(--text-setting);
  font-weight: var(--weight-strong);
  line-height: 1.35;
}

.today-card h3 {
  font-weight: var(--weight-strong);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.learning-card {
  --today-card-padding: clamp(var(--space-4), 2vw, var(--space-6));
  --learning-countdown-size: clamp(var(--text-heading), 3.2vh, calc(var(--text-countdown) - var(--space-1)));
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.learning-copy {
  align-self: center;
}

.learning-info .learning-subject {
  font-size: calc((var(--learning-countdown-size) + 2px) * 0.85);
  font-weight: 700;
  overflow-wrap: anywhere;
  line-height: 1.2;
}

.learning-meta,
.learning-clock,
.completion-total span,
.completion-plan,
.goal-dates,
.goal-empty,
.goal-note {
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  font-weight: 400;
  line-height: 1.45;
}

.learning-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-2);
  padding-top: var(--space-5);
  font-size: var(--text-title);
}

.learning-info > .learning-meta:first-child {
  padding-top: 0;
}

.learning-controls {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.learning-timer {
  display: grid;
  flex: none;
  grid-template-rows: auto 1fr;
  justify-items: center;
  gap: var(--space-3);
}

.focus-entry {
  align-self: end;
  z-index: 1;
}

.learning-ring {
  display: grid;
  place-items: stretch;
  width: clamp(156px, 20.5vh, 188px);
  aspect-ratio: 1;
  padding: var(--space-2);
  border-radius: 50%;
  background-color: var(--surface-today-progress-track);
  box-shadow: var(--elevation-today-ring);
}

.learning-ring-active {
  background-image: conic-gradient(
    transparent var(--countdown-elapsed),
    var(--color-today-progress) 0
  );
}

.learning-clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc((var(--space-1) + var(--space-2)) / 2);
  border-radius: 50%;
  background: var(--surface-app);
  line-height: 1.2;
}

.learning-clock > span {
  font-weight: var(--weight-strong);
  line-height: 1.35;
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
  font-size: var(--learning-countdown-size);
  font-weight: var(--weight-medium);
}

.learning-clock small {
  padding-top: calc((var(--space-2) + var(--space-3)) / 2);
  border-top: 1px solid var(--outline-today);
  color: var(--ink);
  font-size: var(--text-setting);
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
}

.today-grid :deep(.v-btn) {
  font-weight: var(--weight-medium);
  letter-spacing: normal;
  text-rendering: optimizeLegibility;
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
  margin-top: calc(var(--space-6) * 1.68);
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

.learning-actions .learning-button {
  flex: 0 0 var(--size-today-learning-button);
  height: calc(var(--size-list-action) + var(--space-2));
  padding-inline: var(--space-4);
  font-size: var(--text-title);
}

.learning-actions .learning-session-action.v-btn:not(.today-accent-button) {
  background-color: var(--surface-learning-action-neutral);
  color: var(--learning-action-text);
}

.learning-actions .learning-session-action.v-btn:disabled :deep(.v-btn__overlay) {
  opacity: 0;
}

.learning-actions .learning-session-action.v-btn {
  --learning-action-text: var(--color-today-muted);
}

.today-grid .today-accent-button.v-btn {
  background-color: var(--surface-today-button);
  color: var(--learning-action-text, var(--color-today-accent));
}

.today-grid .today-accent-button.v-btn:enabled:hover {
  background-color: var(--surface-action-hover);
}

.today-grid .today-accent-button.v-btn:enabled:hover:not(:active):not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.today-grid :deep(.today-accent-link.v-btn) {
  background-color: transparent;
  color: var(--color-today-accent);
}

.today-grid :deep(.today-accent-link .v-btn__overlay) {
  opacity: 0;
}

.today-grid :deep(.today-accent-link.v-btn:enabled:hover .v-btn__content) {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.today-grid :deep(.today-accent-link.v-btn:focus-visible) {
  outline: 2px solid var(--color-today-accent);
  outline-offset: 2px;
}

.pause-day.v-btn {
  margin-inline-start: auto;
  font-weight: var(--weight-medium);
}

.learning-button :deep(.v-btn__prepend) {
  align-self: center;
  margin-inline: 0 var(--space-1);
}

.learning-button :deep(.v-btn__prepend .v-icon) {
  /* 图标字体的可见笔画略高于文字，向下补偿一个逻辑像素。 */
  translate: 0 1px;
}

.card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.today-overview {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  min-height: 0;
}

.plan-details-viewport {
  position: absolute;
  z-index: 1;
  inset: 0;
  overflow: clip;
  border-radius: var(--shape-medium);
  pointer-events: none;
}

.plan-details-drawer {
  position: absolute;
  inset: 0;
  display: flex;
  pointer-events: auto;
}

.plan-details-slide-enter-active,
.plan-details-slide-leave-active {
  transition: transform 180ms ease-out;
}

.plan-details-slide-leave-active {
  pointer-events: none;
}

.plan-details-slide-enter-from,
.plan-details-slide-leave-to {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .plan-details-slide-enter-active,
  .plan-details-slide-leave-active {
    transition: none;
  }

  .plan-details-slide-enter-from,
  .plan-details-slide-leave-to {
    transform: none;
  }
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
  background: var(--surface-today-progress-track);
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
  margin-top: var(--space-3);
  font-size: var(--text-setting);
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
  grid-template-columns: max-content auto;
  justify-items: start;
  gap: var(--space-1) var(--space-2);
  font-variant-numeric: tabular-nums;
}

.goal-remaining[data-tone="upcoming"] {
  color: var(--color-today-accent);
}

.goal-remaining[data-tone="soon"] {
  color: rgb(var(--v-theme-on-directory-status));
}

.goal-remaining[data-tone="overdue"] {
  color: var(--color-finish-confirm);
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
  /* 与上方目标标题（.goal-card h3）保持同字号、同字重、同近黑色。 */
  color: var(--ink);
  font-size: var(--text-setting);
  font-weight: var(--weight-strong);
}

.goal-note h4 .v-icon {
  color: var(--ink);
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
