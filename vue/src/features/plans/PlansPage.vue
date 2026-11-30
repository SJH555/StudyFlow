<script setup lang="ts">
import DirectoryStatusButton from "../../shared/DirectoryStatusButton.vue";
import DirectorySwitch from "../../shared/DirectorySwitch.vue";
import PlanDistribution from "./PlanDistribution.vue";
import ProjectFilter from "../../shared/ProjectFilter.vue";
import PlanNotePreview from "../../shared/PlanNotePreview.vue";
import RowActionsMenu from "../../shared/RowActionsMenu.vue";
import RecordBadge from "../../shared/RecordBadge.vue";
import PlanDetails from "../../shared/PlanDetails.vue";
import PlanHistoryDialog from "./PlanHistoryDialog.vue";
import ListActionButton from "../../shared/ListActionButton.vue";

import { computed, nextTick, ref, watch } from "vue";
import { api, type Plan } from "../../api";
import { useAppStore } from "../../stores/app";
import { useSubjectsStore } from "../../stores/subjects";
import { usePlanDraft } from "./usePlanDraft";
import { usePlansForm } from "./usePlans";
import { usePlansView, type PlanTab } from "./usePlansView";
import {
  formatPlanWeekdays,
  plannedStudyMinutes,
  planEnd,
  formatDateChinese,
} from "../../shared/format";
const { planProjectFilter } = usePlanDraft();
const appStore = useAppStore();
const subjectsStore = useSubjectsStore();
const planTab = ref<PlanTab>("active");
const stopped = computed(() => planTab.value === "stopped");
const historyPlan = ref<Plan | null>(null);
const showHistory = ref(false);
let historyTrigger: HTMLElement | null = null;

const planList = ref<HTMLElement | null>(null);
let unfilteredScrollTop = 0;

watch(planTab, () => {
  planProjectFilter.value = 0;
  unfilteredScrollTop = 0;
});

async function applyProjectFilter(value: number) {
  const list = planList.value;
  const previous = planProjectFilter.value;
  if (!list || previous === value) return;
  const scrollTop = list.scrollTop;
  if (previous === 0) unfilteredScrollTop = scrollTop;
  planProjectFilter.value = value;
  await nextTick();
  list.scrollTop = value === 0 ? unfilteredScrollTop : scrollTop;
}

function openHistory(plan: Plan) {
  historyTrigger = document.getElementById(`plan-menu-${plan.id}`);
  historyPlan.value = plan;
  showHistory.value = true;
}

function restoreHistoryFocus() {
  if (showHistory.value) return;
  historyTrigger?.focus({ preventScroll: true });
  historyTrigger = null;
  historyPlan.value = null;
}

async function undoDelete(plan: Plan) {
  try {
    await api.changePlanStatus(plan.id, "undo-delete");
    await subjectsStore.refreshProjectAndPlan();
    appStore.notifyTop("已撤销删除");
  } catch (error) {
    appStore.setError(error);
  }
}

async function changeStatus(plan: Plan) {
  const status = plan.pendingStatus
    ? (plan.status === "active" ? "stopped" : "active")
    : (stopped.value ? "active" : "stopped");
  try {
    const { effectiveDay } = await api.changePlanStatus(plan.id, status);
    await subjectsStore.refreshProjectAndPlan();
    const cancelled = plan.pendingStatus && plan.pendingDay === effectiveDay;
    appStore.notifyTop(cancelled
      ? (status === "active" ? "已撤销停用" : "已撤销启用")
      : `计划于${formatDateChinese(effectiveDay)}${status === "active" ? "启用" : "停用"}`);
  } catch (error) {
    appStore.setError(error);
  }
}

const { beginAddPlan, beginEditPlan, deletePlan } = usePlansForm();
const {
  managedPlans,
  activePlans,
  stoppedPlans,
  planFilterOptions,
  todayPlannedMinutes,
  planBreakdown,
  planPieSegments,
  todayPlanSummary,
} = usePlansView(planTab);

const detail = ref<Plan | null>(null);
const showDetail = ref(false);
const projectColors = computed(() =>
  new Map(subjectsStore.managedSubjects.map((subject) => [subject.id, subject.color])),
);

function openDetail(plan: Plan) {
  detail.value = plan;
  showDetail.value = true;
}

</script>

<template>
  <div class="plans-page">
    <section class="plan-manager" aria-label="计划列表">
      <div class="plan-toolbar">
        <DirectorySwitch
          v-model="planTab"
          class="plan-switch"
          label="学习计划视图"
          :options="[
            { value: 'active', label: '循环计划', count: activePlans.length },
            { value: 'stopped', label: '停用计划', count: stoppedPlans.length },
          ]"
        />
        <div class="plan-toolbar-actions">
          <ProjectFilter
            :model-value="planProjectFilter"
            :options="planFilterOptions"
            @update:model-value="applyProjectFilter"
          />
          <VBtn class="plan-primary" variant="flat" rounded="lg" prepend-icon="mdi-plus" @click="beginAddPlan">
            新建计划
          </VBtn>
        </div>
      </div>
      <div
        ref="planList"
        class="managed-plan-list"
        role="region"
        :aria-label="stopped ? '停用计划列表' : '循环计划列表'"
        tabindex="0"
      >
        <div v-for="p in managedPlans" :key="p.id" class="managed-plan plan-columns">
          <div
            class="manager-main"
            tabindex="0"
            role="group"
            :aria-label="p.subject"
            aria-keyshortcuts="Enter"
            @dblclick="openDetail(p)"
            @keydown.enter.self.prevent="!$event.repeat && openDetail(p)"
          >
            <span class="manager-color" :style="{ background: projectColors.get(p.subjectId) ?? p.color }" aria-hidden="true"></span>
            <div class="manager-copy">
              <div class="manager-title-line">
                <span class="manager-name">{{ p.subject }}</span>
                <RecordBadge
                  v-if="p.status === 'deleted'"
                  class="plan-status-badge"
                  tone="warning"
                  icon="mdi-delete-outline"
                >
                  明日起删除
                </RecordBadge>
                <RecordBadge
                  v-else-if="p.pendingStatus"
                  class="plan-status-badge"
                  :tone="p.active ? 'primary' : 'amber'"
                  :icon="p.active ? 'mdi-undo' : 'mdi-eye-off-outline'"
                >
                  {{ p.active ? "明日起启用" : "明日起停用" }} · {{ p.pendingDay }}
                </RecordBadge>
                <RecordBadge
                  v-else-if="p.pendingLabel"
                  class="plan-status-badge"
                  tone="primary"
                  icon="mdi-clock-outline"
                >{{ p.pendingLabel }} · {{ p.pendingDay }}</RecordBadge>
                <PlanNotePreview v-if="!stopped" :note="p.note" />
              </div>
              <small class="manager-meta">
                {{ p.startTime }}–{{ planEnd(p) }} · 学习 {{ plannedStudyMinutes(p) }} 分钟<span v-if="p.breakMinutes"> · 休息 {{ p.breakMinutes }} 分钟</span> · {{ formatPlanWeekdays(p.weekdays) }}
              </small>
            </div>
          </div>
          <div class="managed-buttons">
            <ListActionButton
              v-if="!stopped"
              class="plan-primary"
              flat
              action="edit"
              :disabled="p.status === 'deleted'"
              :aria-label="`编辑 ${p.subject} ${p.startTime}`"
              @click="beginEditPlan(p)"
            />
            <DirectoryStatusButton
              :enabled="!stopped"
              :undo="p.pendingStatus"
              :disabled="p.status === 'deleted' || (!p.pendingStatus && (stopped ? p.active : p.pendingLabel === '明日起停用'))"
              :aria-label="`${p.pendingStatus ? '撤销' : stopped ? '启用' : '停用'} ${p.subject} ${p.startTime}`"
              @click="changeStatus(p)"
            />
            <RowActionsMenu
              :trigger-id="`plan-menu-${p.id}`"
              :label="`${p.subject} ${p.startTime} 的更多操作`"
              primary-icon="mdi-history"
              primary-label="版本记录"
              :danger-icon="p.status === 'deleted' ? 'mdi-undo' : 'mdi-delete-outline'"
              :danger-label="p.status === 'deleted' ? '撤销删除' : '删除'"
              @primary="openHistory(p)"
              @danger="p.status === 'deleted' ? undoDelete(p) : deletePlan(p)"
            />
          </div>
        </div>
        <p v-if="!stopped && !managedPlans.length" class="subtle-empty">
          没有循环计划
        </p>
        <p v-if="stopped && !managedPlans.length" class="directory-empty-state">
          <span>没有停用计划</span>
        </p>
      </div>
    </section>

    <PlanHistoryDialog v-model="showHistory" :plan="historyPlan" @after-leave="restoreHistoryFocus" />
    <VDialog v-model="showDetail" aria-label="时段详情" max-width="520">
      <VCard class="managed-plan-detail" rounded="xl">
        <PlanDetails v-if="detail" :plan="detail" @close="showDetail = false" />
      </VCard>
    </VDialog>
    <PlanDistribution
      :summary="todayPlanSummary"
      :total-minutes="todayPlannedMinutes"
      :items="planBreakdown"
      :segments="planPieSegments"
    />
  </div>
</template>
<style scoped>
.plans-page {
  display: flex;
  flex-direction: column;
  gap: calc(var(--space-6) * 1.5);
  height: 100%;
  min-height: 0;
  color: var(--ink);
}

.plan-manager {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.plan-toolbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-3);
}

.plan-switch {
  min-width: 0;
  margin: 0;
}

.plan-switch :deep(.v-btn) {
  inline-size: calc(110px + var(--space-3));
}

.plan-toolbar-actions {
  display: flex;
  align-items: center;
  min-inline-size: 0;
  gap: var(--space-3);
  margin-inline-start: auto;
}

.plan-toolbar-actions > .plan-primary {
  flex: none;
  font-weight: var(--weight-medium);
}


.plan-columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  padding-inline: var(--space-4);
  --plan-more-width: calc(var(--size-list-action) + var(--space-1));
}

.managed-plan-list {
  flex: 1 1 auto;
  min-height: 0;
  margin-inline: var(--space-4);
  border: 1px solid var(--outline-today);
  border-block-end: 0;
  border-start-start-radius: var(--shape-medium);
  border-start-end-radius: var(--shape-medium);
  overflow: auto;
  scrollbar-width: none;
}

.managed-plan {
  min-height: calc(var(--space-6) * 2 + var(--space-2));
  padding-block: var(--space-3);
}

.managed-plan + .managed-plan {
  border-top: 1px solid var(--outline-today);
}

.manager-main {
  display: grid;
  grid-template-columns: var(--space-2) minmax(0, 1fr);
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
}

.manager-color {
  block-size: var(--space-6);
  border-radius: var(--shape-small);
}

.manager-title-line {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding-inline-end: var(--space-4);
}

.manager-title-line :deep(.plan-note-preview) {
  max-inline-size: min(52%, 18em);
}

.manager-name,
.manager-meta {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manager-name {
  flex: 0 1 auto;
  max-inline-size: 100%;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-medium);
  text-align: start;
}

.manager-name:not(:only-child) {
  max-inline-size: 65%;
}

.manager-meta {
  margin-block-start: var(--space-1);
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.plan-status-badge {
  flex: none;
}

.managed-buttons {
  display: grid;
  grid-template-columns: repeat(2, var(--size-list-action-width)) var(--plan-more-width);
  gap: var(--space-2);
}

.managed-buttons .v-btn {
  min-inline-size: 0;
  inline-size: 100%;
  block-size: var(--size-list-action);
  letter-spacing: normal;
}

.plan-primary.v-btn {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.plan-primary.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.plan-primary.v-btn:enabled:hover:not(:active):not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.managed-buttons .directory-status-button {
  grid-column: 2;
}

.managed-buttons :deep(.row-action-trigger) {
  grid-column: 3;
}

.managed-buttons .v-btn:disabled {
  background: var(--surface-learning-action-neutral) !important;
  color: var(--color-today-muted) !important;
  opacity: 0.72;
}

.managed-buttons .v-btn:disabled :deep(.v-btn__overlay) {
  background: var(--surface-app);
  opacity: 0.25;
}

.managed-plan-detail {
  min-width: 0;
  max-block-size: min(60dvh, 520px);
  padding: var(--space-6);
  background: var(--surface-app);
  border: 1px solid var(--outline-today);
}

.managed-plan-detail :deep(.today-plan-details) {
  padding: 0;
  border: 0;
  box-shadow: none;
}

.plans-page :is(button, [tabindex]):focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}

@media (max-width: 1050px) {
  .plan-columns {
    --size-list-action-width: 60px;
  }

  .managed-buttons :deep(.v-btn__prepend) {
    display: none;
  }
}
</style>
