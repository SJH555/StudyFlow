<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { VTab, VTabs } from "vuetify/components";
import { storeToRefs } from "pinia";
import type { Session } from "../../api";
import { useAppStore } from "../../stores/app";
import { usePlansStore } from "../../stores/plans";
import { useSessionsStore } from "../../stores/sessions";
import TimelineRow from "../../shared/TimelineRow.vue";
import {
  fmt,
  planEnd,
  time,
} from "../../shared/format";
import SessionSourceBadge from "../sessions/SessionSourceBadge.vue";
import PlanListCopy from "../../shared/PlanListCopy.vue";
import { planCardAttrs } from "../../shared/planCardAttrs";
import TodayScheduleDialog from "./TodayScheduleDialog.vue";
import type { TodayLearningState } from "./useTodayView";

const props = defineProps<{
  visibleSessions: Session[];
  currentLearning: {
    planId: number | null | undefined;
    state: TodayLearningState;
  };
}>();
const emit = defineEmits<{
  openPlan: [id: number, opener: HTMLElement];
}>();

const learningLabels: Record<Exclude<TodayLearningState, "ready">, string> = {
  running: "进行中",
  paused: "已暂停",
};
const selectedTab = ref<"schedule" | "records">("schedule");
const plansStore = usePlansStore();
const { todayPlans, nextTodayPlan } = storeToRefs(plansStore);
const { hasPlanEnded } = plansStore;
const sessionsStore = useSessionsStore();
const { deleteSessionTarget, startingPlanId, todayPaused } =
  storeToRefs(sessionsStore);
const { sessionSeconds, openManual, start } = sessionsStore;
const appStore = useAppStore();

const todayPlanListEl = ref<HTMLElement | null>(null);
const recordsListEl = ref<HTMLElement | null>(null);
const showTodaySchedule = ref(false);

const scheduleRows = computed(() =>
  todayPlans.value.map((plan) => ({
    plan,
    current: props.currentLearning.planId === plan.id,
    ended: hasPlanEnded(plan),
    starting: startingPlanId.value === plan.id,
  })),
);

function openPlan(id: number, opener: HTMLElement) {
  emit("openPlan", id, opener);
}

const recordRows = computed(() =>
  props.visibleSessions.map((session) => {
    const startedAt = Date.parse(session.startAt);
    const plannedEnd = session.plannedEndAt ? Date.parse(session.plannedEndAt) : Infinity;
    const end = session.endAt
      ? Date.parse(session.endAt)
      : Math.min(appStore.now, plannedEnd);
    const studySeconds = sessionSeconds(session, end);
    const elapsedSeconds = Math.floor((end - startedAt) / 1000);
    // 按本条记录的时间跨度计算，避免混入同一计划的休息额度累计。
    const pauseSeconds = session.source === "timer"
      ? Math.max(0, elapsedSeconds - studySeconds)
      : 0;
    return { session, studySeconds, pauseSeconds };
  }),
);

function recordDuration(seconds: number) {
  return seconds < 60 ? `${seconds} 秒` : fmt(seconds);
}

// 时段空档定位到下一段计划，让列表中暂时不可见的计划也能找到。
async function locateCurrentPlan() {
  const current = todayPlans.value.find(
    (plan) => plan.id === props.currentLearning.planId,
  );
  const target = current ?? nextTodayPlan.value;
  if (!target) {
    appStore.notifyTop("今天没有待进行的计划时段");
    return;
  }
  await nextTick();
  const list = todayPlanListEl.value;
  const row = list?.querySelector(`[data-plan-id="${target.id}"]`);
  if (!list || !row) return;
  const listBounds = list.getBoundingClientRect();
  const rowBounds = row.getBoundingClientRect();
  const rowTop = rowBounds.top - listBounds.top;
  if (rowTop < 0 || rowTop + rowBounds.height > list.clientHeight) {
    const centerOffset = Math.max(0, (list.clientHeight - rowBounds.height) / 2);
    list.scrollTo({ top: list.scrollTop + rowTop - centerOffset, behavior: "smooth" });
  }
  if (!current) appStore.notifyTop("当前处于计划空档，已定位到下一段计划");
}
function focusSelectedList() {
  const list = selectedTab.value === "schedule" ? todayPlanListEl : recordsListEl;
  list.value?.focus({ preventScroll: true });
}
</script>

<template>
  <section class="today-card agenda-card" aria-label="今日安排与学习记录">
    <header class="agenda-header">
      <VTabs
        v-model="selectedTab"
        aria-label="今日安排与学习记录"
        density="compact"
        @keydown.down.prevent="focusSelectedList"
      >
        <VTab
          id="today-schedule-tab"
          value="schedule"
          aria-controls="today-schedule-panel"
          :ripple="false"
        >
          <span class="agenda-tab-title">今日安排</span>
          <span class="tab-count">{{ todayPlans.length }}</span>
        </VTab>
        <VTab
          id="today-records-tab"
          value="records"
          aria-controls="today-records-panel"
          :ripple="false"
        >
          <span class="agenda-tab-title">学习记录</span>
          <span class="tab-count">{{ visibleSessions.length }}</span>
        </VTab>
      </VTabs>
      <div v-if="selectedTab === 'schedule'" class="agenda-actions">
        <VBtn
          class="today-link today-accent-link"
          variant="text"
          :ripple="false"
          size="small"
          prepend-icon="mdi-crosshairs-gps"
          @click="locateCurrentPlan"
        >定位当前</VBtn>
        <VBtn
          class="today-link today-accent-link"
          variant="text"
          :ripple="false"
          size="small"
          prepend-icon="mdi-format-list-bulleted"
          @click="showTodaySchedule = true"
        >查看全部</VBtn>
      </div>
      <VBtn
        v-else
        class="today-link today-accent-link"
        variant="text"
        :ripple="false"
        size="small"
        prepend-icon="mdi-plus"
        @click="openManual()"
      >补充记录</VBtn>
    </header>

    <div
      v-show="selectedTab === 'schedule'"
      id="today-schedule-panel"
      ref="todayPlanListEl"
      class="schedule-list agenda-scroll"
      tabindex="0"
      role="tabpanel"
      aria-labelledby="today-schedule-tab"
    >
      <TimelineRow
        v-for="{ plan: p, current, ended, starting } in scheduleRows"
        :key="p.id"
        :color="p.color"
        :data-plan-id="p.id"
        class="agenda-row"
        :card-attrs="planCardAttrs(p, openPlan)"
        :class="{ 'current-plan-row': current }"
      >
        <template #time>
          <b>{{ p.startTime }} –</b><span>{{ planEnd(p) }}</span>
        </template>
        <PlanListCopy :plan="p" />
        <template #trailing>
          <div class="agenda-row-trailing">
            <span
              v-if="current && currentLearning.state !== 'ready'"
              class="agenda-row-status"
              :class="{ 'running-label': currentLearning.state === 'running' }"
            >{{ learningLabels[currentLearning.state] }}</span>
            <small v-else-if="ended" class="agenda-row-ended">已结束</small>
            <VBtn
              v-else
              class="plan-action"
              variant="flat"
              size="small"
              :disabled="todayPaused || starting"
              @click.stop="start(p)"
              @dblclick.stop
            >{{ starting ? "正在开始…" : "开始学习" }}</VBtn>
          </div>
        </template>
      </TimelineRow>
      <p v-if="!todayPlans.length" class="agenda-empty">今天没有安排学习计划</p>
    </div>

    <div
      v-show="selectedTab === 'records'"
      id="today-records-panel"
      ref="recordsListEl"
      class="records-list agenda-scroll"
      tabindex="0"
      role="tabpanel"
      aria-labelledby="today-records-tab"
    >
      <TimelineRow
        v-for="{ session, studySeconds, pauseSeconds } in recordRows"
        :key="session.id"
        :color="session.source === 'timer' && session.planColor ? session.planColor : session.color"
        class="agenda-row"
      >
        <template #time>
          <b>{{ time(session.startAt) }}</b>
        </template>
        <div class="record-title">
          <b>{{ session.subject }}</b>
          <SessionSourceBadge :source="session.source" />
        </div>
        <small class="agenda-meta">
          <span>
            {{ time(session.startAt) }} –
            <template v-if="session.endAt">{{ time(session.endAt) }}</template>
            <strong v-else-if="!session.pausedAt" class="running-label">进行中</strong>
            <template v-else>已暂停</template>
          </span>
          <span>学习 {{ recordDuration(studySeconds) }}</span>
          <span v-if="pauseSeconds">暂停 {{ recordDuration(pauseSeconds) }}</span>
        </small>
        <template #trailing>
          <VBtn
            v-if="session.endAt"
            class="record-delete"
            icon="mdi-trash-can-outline"
            variant="text"
            size="small"
            aria-label="删除学习记录"
            @click="deleteSessionTarget = session"
          />
        </template>
      </TimelineRow>
      <p v-if="!visibleSessions.length" class="agenda-empty">暂无学习记录</p>
    </div>
  </section>
  <TodayScheduleDialog v-model="showTodaySchedule" />
</template>

<style scoped>
.agenda-card {
  --today-card-padding: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

.agenda-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-inline: var(--card-inset);
  border-bottom: 1px solid var(--outline-today);
}

.agenda-header :deep(.v-tabs) {
  --v-tabs-height: var(--size-today-tabs);
}

.agenda-header :deep(.v-tab.v-btn) {
  min-width: 0;
  padding-inline: var(--space-2);
  color: var(--color-today-muted);
  font-size: var(--text-body);
  font-weight: 500;
}

.agenda-header :deep(.v-tab + .v-tab) {
  margin-inline-start: var(--space-2);
}

.agenda-header :deep(.v-tab.v-tab--selected) {
  color: var(--color-today-accent);
  font-weight: 500;
}

.agenda-header :deep(.v-tab .v-btn__overlay) {
  opacity: 0;
}

.agenda-tab-title {
  text-align: start;
  text-indent: 0;
  text-rendering: optimizeLegibility;
  text-transform: none;
}

.tab-count {
  margin-inline-start: var(--space-1);
  font-size: var(--text-caption);
  font-variant-numeric: tabular-nums;
}

.agenda-scroll {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.agenda-scroll:focus-visible {
  outline: 2px solid var(--color-today-action);
  outline-offset: -2px;
}

.schedule-list,
.records-list {
  padding: var(--space-2) var(--card-inset);
}

.agenda-scroll .agenda-row {
  height: auto;
  min-height: 0;
  grid-template-columns: max-content var(--space-5) minmax(0, 1fr);
  padding: 0;
}

.agenda-row :deep(.plan-time) {
  justify-content: center;
  padding: 0;
  gap: 0;
  font-variant-numeric: tabular-nums;
}

.agenda-row :deep(.plan-time b),
.agenda-row :deep(.plan-time span) {
  color: var(--color-today-muted);
  font-size: var(--text-small);
  font-weight: 400;
}

.agenda-row :deep(.plan-time b) {
  color: var(--ink);
}

.agenda-row :deep(.timeline-line) {
  background: var(--outline-today);
}

.agenda-row:first-child :deep(.timeline-line) {
  top: 50% !important;
}

.agenda-row:last-child :deep(.timeline-line) {
  bottom: 50% !important;
}

.agenda-row :deep(.timeline-dot) {
  top: 50%;
  transform: translateY(-50%);
  outline-color: var(--surface-app);
}

.agenda-row :deep(.plan-card) {
  margin-block: var(--space-2);
  min-height: 0;
  padding: var(--space-2);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-item);
  line-height: 1.45;
}

.agenda-row.current-plan-row :deep(.plan-card) {
  background: var(--surface-today-button);
}

.agenda-row[data-plan-id] :deep(.plan-card) {
  cursor: pointer;
}

.agenda-row[data-plan-id] :deep(.plan-card:focus-visible) {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}

.agenda-row :deep(.plan-card-main) {
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: var(--space-2);
}

.agenda-row :deep(.subject-dot) {
  width: var(--space-2);
  height: var(--space-2);
  margin-inline-start: var(--space-1);
}

.agenda-meta,
.record-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  overflow-wrap: anywhere;
}

.record-title b {
  font-size: var(--text-setting);
  line-height: 1.35;
}

.agenda-row :deep(.plan-card-copy .agenda-meta) {
  display: flex;
  margin-top: var(--space-2);
  font-size: var(--text-setting);
  font-weight: 400;
}

.agenda-meta span {
  white-space: nowrap;
}

.agenda-meta span + span::before {
  content: "·";
  margin-inline-end: var(--space-2);
}

.agenda-empty {
  padding-block: var(--space-4);
  text-align: center;
}

.record-delete {
  color: var(--color-today-muted);
}

.agenda-meta,
.agenda-empty {
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.agenda-actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.agenda-row-trailing {
  flex: 0 0 var(--size-list-action-width);
  display: flex;
  justify-content: center;
}

.agenda-row-status,
.agenda-row-ended {
  display: grid;
  place-items: center;
  width: 100%;
  height: calc(var(--space-6) + var(--space-1));
  border-radius: var(--shape-small);
  background: color-mix(in srgb, var(--ink) 9%, var(--surface-app));
  color: var(--color-today-muted);
  font-size: var(--text-small);
  white-space: nowrap;
}

.agenda-row-status {
  background: color-mix(in srgb, var(--ink) 4%, var(--surface-app));
}

.running-label {
  font-weight: var(--weight-strong);
}

.plan-action.v-btn {
  width: 100%;
  min-width: var(--size-list-action-width);
  height: calc(var(--space-6) + var(--space-1));
  padding-inline: var(--space-1);
  border-radius: var(--shape-small);
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-size: var(--text-small);
}

.current-plan-row .plan-action.v-btn:enabled {
  border: 1px solid var(--outline-today);
}

.plan-action.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.plan-action.v-btn:enabled:hover:not(:active):not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.plan-action.v-btn.v-btn--disabled {
  pointer-events: auto;
  background: color-mix(in srgb, var(--ink) 9%, var(--surface-app));
  color: var(--color-today-muted);
  opacity: 1;
}

.plan-action.v-btn--disabled :deep(.v-btn__overlay) {
  opacity: 0;
}

@media (max-width: 1100px) {
  .agenda-actions :deep(.v-btn__prepend) {
    display: none;
  }
}
</style>
