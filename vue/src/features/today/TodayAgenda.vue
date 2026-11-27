<script setup lang="ts">
import { nextTick, ref } from "vue";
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
  plannedStudyMinutes,
  previewPlanNote,
  time,
} from "../../shared/format";
import { usePlanDraft } from "../plans/usePlanDraft";
import SessionSourceBadge from "../sessions/SessionSourceBadge.vue";
import TodayScheduleDialog from "./TodayScheduleDialog.vue";

defineProps<{ visibleSessions: Session[] }>();

const selectedTab = ref<"schedule" | "records">("schedule");
const { openPlanNoteId, togglePlanNote } = usePlanDraft();
const plansStore = usePlansStore();
const { todayPlans, currentPlan } = storeToRefs(plansStore);
const { hasPlanEnded } = plansStore;
const sessionsStore = useSessionsStore();
const { deleteSessionTarget, startingPlanId, todayPaused, active } =
  storeToRefs(sessionsStore);
const { sessionSeconds, openManual, start } = sessionsStore;
const appStore = useAppStore();

const todayPlanListEl = ref<HTMLElement | null>(null);
const recordsListEl = ref<HTMLElement | null>(null);
const showTodaySchedule = ref(false);

// 时段空档定位到下一段计划，让列表中暂时不可见的计划也能找到。
async function locateCurrentPlan() {
  const current = todayPlans.value.find(
    (plan) => plan.id === currentPlan.value?.id,
  );
  const now = new Date(appStore.now);
  const currentClock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const next = todayPlans.value.find(
    (plan) => plan.startTime > currentClock,
  );
  const target = current || next;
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
        >今日安排 <span class="tab-count">{{ todayPlans.length }}</span></VTab>
        <VTab
          id="today-records-tab"
          value="records"
          aria-controls="today-records-panel"
        >学习记录 <span class="tab-count">{{ visibleSessions.length }}</span></VTab>
      </VTabs>
      <div v-if="selectedTab === 'schedule'" class="agenda-actions">
        <VBtn
          class="today-link"
          variant="text"
          size="small"
          prepend-icon="mdi-crosshairs-gps"
          @click="locateCurrentPlan"
        >定位当前</VBtn>
        <VBtn
          class="today-link"
          variant="text"
          size="small"
          prepend-icon="mdi-format-list-bulleted"
          @click="showTodaySchedule = true"
        >查看全部</VBtn>
      </div>
      <VBtn
        v-else
        class="today-link"
        variant="text"
        size="small"
        prepend-icon="mdi-plus"
        @click="openManual"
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
        v-for="p in todayPlans"
        :key="p.id"
        :color="p.color"
        :data-plan-id="p.id"
        class="agenda-row"
        :class="{ 'current-plan-row': currentPlan?.id === p.id }"
      >
        <template #time>
          <b>{{ p.startTime }} –</b><span>{{ planEnd(p) }}</span>
        </template>
        <div class="agenda-item-title">
          <b>{{ p.subject }}</b>
          <VBtn
            v-if="p.note"
            class="agenda-note"
            variant="outlined"
            size="x-small"
            :aria-expanded="openPlanNoteId === p.id"
            @click.stop="togglePlanNote(p.id)"
          >
            备注 · {{ previewPlanNote(p.note, 24) }}
            <VTooltip
              activator="parent"
              :model-value="openPlanNoteId === p.id"
              :open-on-hover="false"
              :open-on-focus="false"
              :open-on-click="false"
              location="top"
              content-class="subject-tooltip today-note-tooltip"
            ><p>{{ p.note }}</p></VTooltip>
          </VBtn>
        </div>
        <small class="agenda-meta">
          <span>时段 {{ p.duration }} 分钟</span>
          <span>学习 {{ plannedStudyMinutes(p) }} 分钟</span>
          <span v-if="p.breakMinutes">休息 {{ p.breakMinutes }} 分钟</span>
        </small>
        <template #trailing>
          <div class="plan-trailing">
            <VChip
              v-if="currentPlan?.id === p.id || active?.planId === p.id"
              class="plan-status"
              size="small"
              variant="flat"
            >{{ todayPaused || (active?.planId === p.id && active.pausedAt) ? "已暂停" : "进行中" }}</VChip>
            <span v-if="hasPlanEnded(p) && active?.planId !== p.id" class="plan-ended">已结束</span>
            <VBtn
              v-else-if="active?.planId !== p.id"
              class="plan-action"
              variant="outlined"
              size="small"
              :disabled="todayPaused || startingPlanId === p.id"
              :title="todayPaused ? '今日计划已暂停' : undefined"
              @click="start(p)"
            >{{ startingPlanId === p.id ? "正在开始…" : "开始学习" }}</VBtn>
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
      <div v-for="s in visibleSessions" :key="s.id" class="record-row">
        <VIcon icon="mdi-clock-outline" size="20" :color="s.color" aria-hidden="true" />
        <div class="record-name">
          <div class="record-title">
            <b>{{ s.subject }}</b>
            <SessionSourceBadge :source="s.source" />
          </div>
          <small>{{ time(s.startAt) }} – {{ s.endAt ? time(s.endAt) : "进行中" }}</small>
        </div>
        <strong>{{ fmt(sessionSeconds(s)) }}</strong>
        <VBtn
          class="record-delete"
          icon="mdi-trash-can-outline"
          variant="text"
          size="small"
          aria-label="删除学习记录"
          :style="{ visibility: s.endAt ? 'visible' : 'hidden' }"
          :disabled="!s.endAt"
          @click="deleteSessionTarget = s"
        />
      </div>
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
  font-weight: var(--weight-medium);
}

.agenda-header :deep(.v-tab.v-tab--selected) {
  color: var(--color-today-action);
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

.schedule-list {
  padding: var(--space-2) var(--card-inset);
}

.schedule-list .agenda-row {
  height: auto;
  min-height: 0;
  grid-template-columns: max-content var(--space-5) minmax(0, 1fr);
  padding: 0;
}

.record-row + .record-row {
  border-top: 1px solid var(--outline-today);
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
  padding: var(--space-2) var(--space-3);
  border: 1px solid color-mix(in srgb, var(--timeline-plan-color) 36%, var(--surface-app));
  border-inline-start: var(--space-1) solid var(--timeline-plan-color);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  line-height: 1.45;
}

.agenda-row.current-plan-row :deep(.plan-card) {
  padding-block: var(--space-3);
  background: var(--surface-today-selected);
  border-block-color: var(--color-today-action);
  border-inline-end-color: var(--color-today-action);
}

.agenda-row :deep(.plan-card-main) {
  flex: 1;
}

.agenda-row :deep(.subject-dot) {
  display: none;
}

.agenda-item-title,
.agenda-meta,
.record-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  overflow-wrap: anywhere;
}

.agenda-item-title,
.record-title {
  font-size: var(--text-body);
}

.agenda-row :deep(.plan-card-copy small) {
  display: flex;
  font-size: var(--text-caption);
}

.agenda-note.v-btn {
  min-width: 0;
  max-width: 100%;
  padding-inline: var(--space-2);
  border-radius: var(--shape-small);
  font-size: var(--text-caption);
  color: var(--color-today-action);
  border-color: var(--outline-today);
}

.agenda-note :deep(.v-btn__content) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agenda-empty {
  padding-block: var(--space-4);
  text-align: center;
}

.record-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto var(--size-list-action);
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--card-inset);
  background: var(--surface-app);
}

.record-row strong {
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
}

.record-delete {
  color: var(--color-today-muted);
}

.agenda-meta,
.agenda-empty,
.record-name small {
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.agenda-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.plan-trailing {
  flex: none;
  display: grid;
  justify-items: end;
  gap: var(--space-1);
}

.plan-status {
  background: var(--surface-app-soft);
  color: var(--color-today-action);
}

.plan-ended {
  color: var(--color-today-muted);
  font-size: var(--text-caption);
}

.plan-action.v-btn {
  flex: none;
  height: calc(var(--space-6) + var(--space-1));
  min-width: 0;
  padding-inline: var(--space-2);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-action);
  font-size: var(--text-small);
}

@media (max-width: 1100px) {
  .agenda-actions :deep(.v-btn__prepend) {
    display: none;
  }
}
</style>
