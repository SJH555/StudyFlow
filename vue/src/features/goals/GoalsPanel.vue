<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import type { Goal } from "./types";
import { formatDateChinese, formatRemainingDays } from "../../shared/format";
import { useAppStore } from "../../stores/app";
import { useGoalsStore } from "../../stores/goals";
import SummaryCard from "../../shared/SummaryCard.vue";
import RowActionsMenu from "../../shared/RowActionsMenu.vue";
import DirectorySwitch from "../../shared/DirectorySwitch.vue";
import GoalDialog from "./GoalDialog.vue";

const appStore = useAppStore();
const goalsStore = useGoalsStore();
const { activeGoals, acceptedGoals, dueSoonCount, overdueCount } = storeToRefs(goalsStore);
const showAccepted = ref(false);
// 复用学习项目/学习计划的目录切换；布尔状态映射为字符串，不传 count 就不显示数字。
const goalTab = computed<"active" | "accepted">({
  get: () => (showAccepted.value ? "accepted" : "active"),
  set: (value) => {
    showAccepted.value = value === "accepted";
  },
});
const sortOrder = ref<"deadline" | "created">("deadline");
const editorOpen = ref(false);
const selectedGoal = ref<Goal | null>(null);
const deleteTarget = ref<Goal | null>(null);
const acceptTarget = ref<Goal | null>(null);
const detailGoal = ref<Goal | null>(null);
const showDetail = ref(false);
const acceptDialogOpen = computed({
  get: () => acceptTarget.value !== null,
  set: (open: boolean) => {
    if (!open) acceptTarget.value = null;
  },
});
const deleteDialogOpen = computed({
  get: () => deleteTarget.value !== null,
  set: (open: boolean) => {
    if (!open) deleteTarget.value = null;
  },
});
const visibleGoals = computed(() => {
  const goals = showAccepted.value ? acceptedGoals.value : activeGoals.value;
  if (sortOrder.value === "deadline") return goals;
  return [...goals].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id - b.id,
  );
});

function openEditor(goal: Goal | null = null) {
  selectedGoal.value = goal;
  editorOpen.value = true;
}
defineExpose({ openEditor });

// 双击查看长标题与完整备注，避免卡片列宽截断内容；按钮上的双击交给按钮自己。
function onCardDblClick(goal: Goal, event: MouseEvent) {
  if (event.target instanceof HTMLElement && event.target.closest("button")) return;
  openDetail(goal);
}

function openDetail(goal: Goal) {
  detailGoal.value = goal;
  showDetail.value = true;
}

// 卡片日期列只显示月日，补零后单号日期也能保持对齐。
function shortDay(day: string) {
  const [, month, date] = day.split("-");
  return `${month}月${date}日`;
}

function goalStateClass(goal: Goal) {
  if (goal.accepted) return "goal-state-accepted";
  const tone = goalsStore.countdownTone(goal);
  if (tone === "overdue") return "goal-state-overdue";
  if (tone === "soon") return "goal-state-soon";
  return "goal-state-active";
}

function statusText(goal: Goal) {
  if (goal.accepted) return goal.completed ? "已完成" : "未完成";
  return formatRemainingDays(goalsStore.daysRemaining(goal.deadline));
}

async function setCompleted(goal: Goal, completed: boolean) {
  try {
    await goalsStore.setCompleted(goal.id, completed);
  } catch (error) {
    appStore.setError(error);
  }
}

async function acceptResult(completed: boolean) {
  if (!acceptTarget.value) return;
  try {
    await goalsStore.accept(acceptTarget.value.id, completed);
    acceptTarget.value = null;
  } catch (error) {
    appStore.setError(error);
  }
}

async function removeGoal() {
  if (!deleteTarget.value) return;
  try {
    await goalsStore.remove(deleteTarget.value.id);
    deleteTarget.value = null;
  } catch (error) {
    appStore.setError(error);
  }
}
</script>

<template>
  <div class="goals-page">
    <div class="goals-summary" aria-label="目标概况">
      <SummaryCard label="进行中的目标" icon="mdi-check" tone="primary">{{
        activeGoals.length
      }}</SummaryCard>
      <SummaryCard label="7 天内截止" icon="mdi-clock-outline" tone="warning">{{
        dueSoonCount
      }}</SummaryCard>
      <SummaryCard label="已验收" icon="mdi-check" tone="success">{{
        acceptedGoals.length
      }}</SummaryCard>
      <SummaryCard label="已逾期" icon="mdi-alert-circle-outline" tone="danger">{{
        overdueCount
      }}</SummaryCard>
    </div>

    <section class="goals-current-panel" aria-label="目标列表">
      <div class="goals-list-heading">
        <DirectorySwitch
          v-model="goalTab"
          class="goals-state-switch"
          label="目标状态"
          :options="[
            { value: 'active', label: '进行中' },
            { value: 'accepted', label: '已验收' },
          ]"
        />
        <RowActionsMenu
          trigger-id="goals-sort-menu"
          :label="`目标排序：${sortOrder === 'deadline' ? '截止日期近到远' : '创建日期新到旧'}`"
          :trigger-text="sortOrder === 'deadline' ? '截止优先' : '新建优先'"
          :model-value="sortOrder"
          :choices="[
            { value: 'deadline', title: '截止日期：近到远', icon: 'mdi-calendar-clock-outline' },
            { value: 'created', title: '创建日期：新到旧', icon: 'mdi-clock-outline' },
          ]"
          @select="sortOrder = $event === 'created' ? 'created' : 'deadline'"
        />
      </div>

      <div v-if="visibleGoals.length" class="goals-list">
        <article
          v-for="goal in visibleGoals"
          :key="goal.id"
          class="goal-card"
          :class="goalStateClass(goal)"
          role="group"
          :aria-label="goal.title"
          aria-keyshortcuts="Enter"
          tabindex="0"
          @dblclick="onCardDblClick(goal, $event)"
          @keydown.enter.self.prevent="!$event.repeat && openDetail(goal)"
        >
          <div class="goal-date-column">
            <strong>{{ shortDay(goal.deadline) }}</strong>
            <span class="goal-status">{{ statusText(goal) }}</span>
          </div>
          <div class="goal-card-copy">
            <h4>{{ goal.title }}</h4>
            <p v-if="goal.note">{{ goal.note }}</p>
            <span class="goal-created">制定于 {{ shortDay(goalsStore.createdDate(goal)) }}</span>
          </div>
          <div class="goal-card-actions">
            <VBtn
              v-if="!goal.accepted"
              class="goal-accept"
              variant="flat"
              rounded="lg"
              :aria-label="`验收 ${goal.title}`"
              @click="acceptTarget = goal"
              @dblclick.stop
            >验收</VBtn>
            <VBtn
              class="goal-edit"
              variant="outlined"
              rounded="lg"
              :aria-label="`编辑 ${goal.title}`"
              @click="openEditor(goal)"
              @dblclick.stop
            >编辑</VBtn>
            <RowActionsMenu
              :trigger-id="`goal-menu-${goal.id}`"
              :label="`${goal.title} 的更多操作`"
              :primary-icon="goal.accepted ? 'mdi-undo' : undefined"
              :primary-label="goal.accepted ? '重新开启' : undefined"
              danger-icon="mdi-delete-outline"
              danger-label="删除"
              @primary="setCompleted(goal, false)"
              @danger="deleteTarget = goal"
            />
          </div>
        </article>
      </div>
      <div v-else class="goals-empty">
        <VIcon :icon="showAccepted ? 'mdi-check-circle-outline' : 'mdi-flag-outline'" />
        <strong>{{ showAccepted ? "还没有已验收的目标" : "还没有阶段目标" }}</strong>
        <span>{{
          showAccepted ? "验收目标后会收录在这里。" : "添加一个目标，给近期学习设定清晰方向。"
        }}</span>
        <VBtn v-if="!showAccepted" variant="tonal" color="primary" @click="openEditor()">
          新建目标
        </VBtn>
      </div>
    </section>
  </div>

  <GoalDialog v-model="editorOpen" :goal="selectedGoal" />

  <VDialog v-model="acceptDialogOpen" max-width="420">
    <VCard class="plan-confirm-dialog plan-dialog-card" rounded="xl">
      <VCardTitle class="plan-dialog-title">该目标是否完成？</VCardTitle>
      <VCardText class="plan-confirm-content"
        ><p>“{{ acceptTarget?.title }}”</p></VCardText
      >
      <div class="subject-form-actions plan-confirm-actions">
        <VBtn variant="tonal" color="error" rounded="lg" @click="acceptResult(false)"
          >否</VBtn
        >
        <VBtn variant="tonal" color="success" rounded="lg" @click="acceptResult(true)"
          >是</VBtn
        >
      </div>
    </VCard>
  </VDialog>

  <VDialog v-model="deleteDialogOpen" max-width="420">
    <VCard class="plan-confirm-dialog plan-dialog-card" rounded="xl">
      <VCardTitle class="plan-dialog-title">删除这个目标？</VCardTitle>
      <VCardText class="plan-confirm-content">
        <p>“{{ deleteTarget?.title }}”将从目标列表中移除。</p>
      </VCardText>
      <div class="subject-form-actions plan-confirm-actions">
        <VBtn variant="text" rounded="lg" @click="deleteDialogOpen = false"
          >取消</VBtn
        >
        <VBtn variant="tonal" color="error" rounded="lg" @click="removeGoal">
          删除目标
        </VBtn>
      </div>
    </VCard>
  </VDialog>

  <VDialog v-model="showDetail" max-width="520" aria-label="目标详情">
    <VCard class="goal-detail-dialog" rounded="xl">
      <VCardTitle class="goal-detail-title">目标详情</VCardTitle>
      <VCardText class="goal-detail-content">
        <h3>{{ detailGoal?.title }}</h3>
        <p v-if="detailGoal?.note" class="goal-detail-note">{{ detailGoal.note }}</p>
        <dl class="goal-detail-meta">
          <div>
            <dt>截止日期</dt>
            <dd>{{ detailGoal ? formatDateChinese(detailGoal.deadline) : "" }}</dd>
          </div>
          <div>
            <dt>制定于</dt>
            <dd>{{ detailGoal ? formatDateChinese(goalsStore.createdDate(detailGoal)) : "" }}</dd>
          </div>
          <div>
            <dt>状态</dt>
            <dd>{{ detailGoal ? statusText(detailGoal) : "" }}</dd>
          </div>
        </dl>
      </VCardText>
      <div class="goal-detail-actions">
        <VBtn
          class="goal-detail-close"
          variant="flat"
          rounded="lg"
          @click="showDetail = false"
        >关闭</VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.goals-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-5);
  min-inline-size: 0;
  min-block-size: 0;
  background: transparent;
}

.goals-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
}

.goals-current-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-4);
  min-inline-size: 0;
  min-block-size: 0;
  padding: var(--space-4) var(--space-5) var(--space-5);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.goals-list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

/* 复用学习项目的目录切换，只去掉组件自带的下外边距。 */
.goals-list-heading .goals-state-switch {
  margin-block-end: 0;
}

.goals-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-block-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.goals-list::-webkit-scrollbar {
  display: none;
}

.goal-card {
  --goal-accent: var(--color-today-accent);
  --goal-status-color: var(--color-today-accent);
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--outline-today);
  border-inline-start: 3px solid var(--goal-accent);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
}

.goal-card.goal-state-soon {
  --goal-accent: rgb(var(--v-theme-on-directory-status));
  --goal-status-color: rgb(var(--v-theme-on-directory-status));
}

.goal-card.goal-state-overdue {
  --goal-accent: var(--color-finish-confirm);
  --goal-status-color: var(--color-finish-confirm);
}

.goal-card.goal-state-accepted {
  --goal-accent: rgb(var(--v-theme-success));
  --goal-status-color: rgb(var(--v-theme-success));
}

.goal-date-column {
  display: grid;
  gap: var(--space-2);
}

.goal-date-column strong {
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
  white-space: nowrap;
}

.goal-status {
  color: var(--goal-status-color);
  font-size: var(--text-body);
  white-space: nowrap;
}

.goal-card-copy {
  display: grid;
  gap: var(--space-2);
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.goal-card-copy h4 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
  line-height: 1.45;
}

.goal-card-copy p {
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.goal-created {
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.goal-card-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.goal-accept.v-btn,
.goal-edit.v-btn {
  min-inline-size: 64px;
  block-size: var(--size-list-action);
  border-radius: var(--shape-small);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

.goal-accept.v-btn {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.goal-accept.v-btn:hover {
  background: var(--surface-action-hover);
}

.goal-edit.v-btn {
  border-color: var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
}

.goal-accept.v-btn:hover :deep(.v-btn__overlay),
.goal-edit.v-btn:hover :deep(.v-btn__overlay) {
  opacity: 0;
}

.goals-empty {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: var(--space-2);
  min-block-size: 200px;
  padding: var(--space-5);
  text-align: center;
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.goals-empty > .v-icon {
  font-size: var(--size-list-action);
}

.goals-empty strong {
  color: var(--ink);
  font-size: var(--text-title);
}

/* 双击详情：完整展示长标题与备注，避免列宽截断。 */
.goal-detail-dialog {
  border: 1px solid var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
}

.goal-detail-title {
  padding: var(--space-5) var(--space-6) var(--space-2);
  color: var(--ink);
  font-size: var(--text-heading);
  font-weight: var(--weight-strong);
}

.goal-detail-content {
  display: grid;
  gap: var(--space-3);
  padding: 0 var(--space-6) var(--space-4);
}

.goal-detail-content h3 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
  overflow-wrap: anywhere;
}

.goal-detail-note {
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.goal-detail-meta {
  display: grid;
  gap: var(--space-2);
  margin: 0;
}

.goal-detail-meta > div {
  display: flex;
  gap: var(--space-3);
}

.goal-detail-meta dt {
  flex: none;
  inline-size: 72px;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

.goal-detail-meta dd {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-setting);
}

.goal-detail-actions {
  display: flex;
  justify-content: flex-end;
  padding: 0 var(--space-6) var(--space-6);
}

.goal-detail-close.v-btn {
  min-inline-size: 96px;
  block-size: var(--size-list-action);
  padding-inline: var(--space-4);
  border-radius: var(--shape-small);
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

.goal-detail-close.v-btn:hover {
  background: var(--surface-action-hover);
}

@media (max-width: 1100px) {
  .goals-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }

  .goal-card {
    grid-template-columns: 84px minmax(0, 1fr);
  }

  .goal-card-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}
</style>
