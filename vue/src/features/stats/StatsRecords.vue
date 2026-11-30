<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import type { Session } from "../../api";
import { time } from "../../shared/format";
import { useAppStore } from "../../stores/app";
import { useSessionsStore } from "../../stores/sessions";
import ListActionButton from "../../shared/ListActionButton.vue";
import SessionSourceBadge from "../sessions/SessionSourceBadge.vue";
import TimelineRow from "../../shared/TimelineRow.vue";

const props = defineProps<{ sessions: Session[]; total: number; date: string }>();
const app = useAppStore();
const store = useSessionsStore();
const { deleteSessionTarget } = storeToRefs(store);
const rows = computed(() => [...props.sessions]
  .sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt) || left.id - right.id)
  .map((session) => {
    const started = Date.parse(session.startAt);
    const plannedEnd = session.plannedEndAt ? Date.parse(session.plannedEndAt) : Infinity;
    const end = session.endAt ? Date.parse(session.endAt) : Math.min(app.now, plannedEnd);
    const study = store.sessionSeconds(session, end);
    // 按单条记录计算暂停时间，避免把该计划其他记录的休息累计算进来。
    const elapsed = Math.floor((end - started) / 1000);
    const paused = session.source === "timer" ? Math.max(0, elapsed - study) : 0;
    return { session, study: Math.floor(study / 60), paused: Math.floor(paused / 60) };
  }));

</script>

<template>
  <section class="stats-records" role="tabpanel" aria-labelledby="stats-records-tab">
    <header class="stats-records-header">
      <h2>当日记录</h2>
      <span>{{ sessions.length }}<template v-if="sessions.length !== total"> / {{ total }}</template> 条</span>
      <div class="stats-record-toolbar">
        <slot name="filter" />
        <VBtn
          class="stats-record-add"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-plus"
          @click="store.openManual(date)"
        >补充记录</VBtn>
      </div>
    </header>
    <div class="stats-record-scroll" role="region" aria-label="当日学习记录" tabindex="0">
      <ol v-if="rows.length" class="stats-record-list">
        <TimelineRow
          v-for="{ session, study, paused } in rows"
          :key="session.id"
          as="li"
          class="stats-record-row"
          :color="session.source === 'timer' && session.planColor ? session.planColor : session.color"
        >
          <template #time>
            <span>{{ time(session.startAt) }}–{{ session.endAt ? time(session.endAt) : session.pausedAt ? "已暂停" : "进行中" }}</span>
          </template>
          <div class="stats-record-title">
            <strong>{{ session.subject }}</strong>
            <SessionSourceBadge :source="session.source" />
          </div>
          <p class="stats-record-duration">学习 {{ study }} 分钟 · 暂停 {{ paused }} 分钟</p>
          <template #trailing>
            <div class="stats-record-actions">
              <ListActionButton action="edit" class="stats-record-edit" flat :disabled="!session.endAt" @click="store.openRecordEdit(session)" />
              <ListActionButton action="delete" warning :disabled="!session.endAt" @click="deleteSessionTarget = session" />
            </div>
          </template>
        </TimelineRow>
      </ol>
      <p v-else class="directory-empty-state"><span>{{ total ? "没有符合条件的学习记录" : "当天暂无学习记录" }}</span></p>
    </div>
  </section>
</template>

<style scoped>
.stats-records {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-block-size: 0;
  padding: var(--space-4) var(--space-5) var(--space-3);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.stats-records-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-4);
  margin-block-end: var(--space-4);
  color: var(--color-today-muted);
}

.stats-records-header h2 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-heading);
}

.stats-record-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-inline-start: auto;
}

.stats-record-add.v-btn {
  font-weight: var(--weight-medium);
}

.stats-record-add.v-btn,
.stats-record-edit.v-btn {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.stats-record-add.v-btn:enabled:hover,
.stats-record-edit.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.stats-record-add.v-btn:enabled:hover:not(:focus-visible) :deep(.v-btn__overlay),
.stats-record-edit.v-btn:enabled:hover:not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.stats-record-scroll {
  flex: 1 1 auto;
  min-block-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.stats-record-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.stats-record-row.plan-row {
  grid-template-columns: minmax(98px, max-content) 20px minmax(0, 1fr);
  min-block-size: 70px;
  align-items: stretch;
  padding: 0;
}

.stats-record-row :deep(.plan-time) {
  justify-content: center;
  padding-block-start: 0;
  color: var(--ink);
  font-size: var(--text-setting);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.stats-record-row :deep(.plan-time span) {
  color: inherit;
  font-size: inherit;
}

.stats-record-row :deep(.timeline-line) {
  background: var(--outline-today);
}

.stats-record-row :deep(.timeline-dot) {
  top: 50%;
  inset-inline-start: 50%;
  transform: translate(-50%, -50%);
}

.stats-record-row :deep(.plan-card) {
  gap: var(--space-3);
  align-self: stretch;
  margin: 0;
  padding: var(--space-3) var(--space-2);
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.stats-record-row:not(:last-child) :deep(.plan-card) {
  border-block-end: 1px solid var(--outline-today);
}

.stats-record-row :deep(.plan-card-main) {
  min-inline-size: 0;
}

.stats-record-row :deep(.plan-card-main > .subject-dot) {
  display: none;
}

.stats-record-title,
.stats-record-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.stats-record-title {
  min-inline-size: 0;
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.stats-record-title strong {
  overflow: hidden;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stats-record-title :deep(.record-badge),
.stats-record-actions {
  flex: none;
}

.stats-record-actions .list-action-button.v-btn {
  font-size: var(--text-small);
}

.stats-record-duration {
  margin: var(--space-1) 0 0;
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

</style>
