<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import TimelineDialog from "./TimelineDialog.vue";
import TimelineRow from "./TimelineRow.vue";
import type { Plan } from "../api";
import { planEnd } from "./format";
import PlanListCopy from "./PlanListCopy.vue";
import PlanDetails from "./PlanDetails.vue";
import { usePlanDetailsDismiss } from "./usePlanDetailsDismiss";
import { planCardAttrs } from "./planCardAttrs";

const props = defineProps<{
  title: string;
  subtitle: string;
  plans: Plan[];
  emptyText: string;
  currentPlanId?: number | null;
  singlePlanMinHeight?: number;
}>();
const open = defineModel<boolean>({ default: false });
const detailId = ref<number | null>(null);
const detailDrawer = ref<HTMLElement | null>(null);
const detailPlan = computed(() => props.plans.find((plan) => plan.id === detailId.value));
let detailOpener: HTMLElement | null = null;

function openDetails(id: number, opener: HTMLElement) {
  detailId.value = id;
  detailOpener = opener;
}

async function closeDetails() {
  const opener = detailOpener;
  detailId.value = null;
  detailOpener = null;
  await nextTick();
  opener?.focus({ preventScroll: true });
}

usePlanDetailsDismiss(detailId, detailDrawer, () => {
  detailId.value = null;
  detailOpener = null;
});

watch(open, (isOpen) => {
  if (isOpen) return;
  detailId.value = null;
  detailOpener = null;
});
</script>

<template>
  <TimelineDialog
    v-model="open"
    :title="title"
    :subtitle="subtitle"
    hide-divider
  >
    <div
      class="schedule-dialog-content"
      :class="{ 'has-details': !!detailPlan }"
      :style="{
        '--schedule-row-count': plans.length,
        '--schedule-min-height': plans.length === 1
          ? `${singlePlanMinHeight ?? 220}px`
          : '220px',
      }"
    >
      <div class="schedule-dialog-list">
        <TimelineRow
          v-for="item in plans"
          :key="item.id"
          :color="item.color"
          :card-attrs="planCardAttrs(item, openDetails)"
          class="plan-schedule-row"
          :class="{ 'current-plan-row': currentPlanId === item.id }"
        >
          <template #time>
            <b>{{ item.startTime }}</b><span>{{ planEnd(item) }}</span>
          </template>
          <PlanListCopy :plan="item" time-in-timeline />
          <template #trailing>
            <VChip
              v-if="currentPlanId === item.id"
              size="small"
              color="primary"
              variant="tonal"
            >当前时段</VChip>
            <slot name="trailing" :plan="item" />
          </template>
        </TimelineRow>
        <p v-if="!plans.length" class="today-schedule-empty">{{ emptyText }}</p>
      </div>
      <Transition name="schedule-details-slide">
        <div v-if="detailPlan" ref="detailDrawer" class="schedule-dialog-drawer">
          <PlanDetails
            :key="detailPlan.id"
            class="schedule-dialog-detail"
            :plan="detailPlan"
            @close="closeDetails"
          >
            <template #actions>
              <VBtn class="schedule-dialog-back" variant="text" size="small" @click="closeDetails">
                返回安排
              </VBtn>
            </template>
          </PlanDetails>
        </div>
      </Transition>
    </div>
  </TimelineDialog>
</template>

<style scoped>
.schedule-dialog-content {
  --schedule-frame-border: 1px solid var(--outline-today);
  --schedule-drawer-width: 38%;
  --schedule-drawer-transition: 180ms ease-out;
  container-type: inline-size;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0%);
  grid-template-rows: minmax(0, 1fr);
  /* 每行约 80px；少量计划时收紧面板，长列表仍受窗口高度限制。 */
  height: min(70dvh, 680px, max(var(--schedule-min-height), calc(var(--schedule-row-count) * 80px + 8px)));
  min-height: 0;
  margin: 0 var(--space-2) var(--space-2);
  overflow: clip;
  border: var(--schedule-frame-border);
  border-radius: var(--shape-medium);
  transition: grid-template-columns var(--schedule-drawer-transition);
}

.schedule-dialog-content:has(.schedule-dialog-drawer:not(.schedule-details-slide-enter-from, .schedule-details-slide-leave-to)) {
  grid-template-columns: minmax(0, 1fr) minmax(0, var(--schedule-drawer-width));
}

.schedule-dialog-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--space-2) var(--space-2);
}

@container (width >= 760px) {
  .has-details .plan-schedule-row {
    /* 卡片到详情边框的间距包含行内侧和列表边缘两段留白。 */
    padding-inline-end: calc((var(--space-5) + var(--space-2)) * 0.6 - var(--space-2));
  }
}

.schedule-dialog-list,
.schedule-dialog-detail :deep(.plan-details-body) {
  scrollbar-width: none;
}

.schedule-dialog-drawer {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  display: flex;
  width: var(--schedule-drawer-width);
  border-inline-start: var(--schedule-frame-border);
  background: var(--surface-app);
  box-shadow: var(--elevation-panel-raised);
}

.schedule-dialog-detail {
  min-width: 0;
  padding: var(--space-4);
}

.schedule-details-slide-enter-active,
.schedule-details-slide-leave-active {
  transition: transform var(--schedule-drawer-transition);
}

.schedule-details-slide-leave-active {
  pointer-events: none;
}

.schedule-details-slide-enter-from,
.schedule-details-slide-leave-to {
  transform: translateX(100%);
}

.schedule-dialog-back.v-btn {
  display: none;
  margin-inline-start: auto;
}

@container (width < 760px) {
  .has-details > .schedule-dialog-list {
    grid-column: 1 / -1;
    visibility: hidden;
  }

  .schedule-dialog-drawer {
    width: 100%;
    border-inline-start: 0;
    box-shadow: none;
  }

  .schedule-dialog-back.v-btn {
    display: inline-grid;
  }
}

@media (prefers-reduced-motion: reduce) {
  .schedule-dialog-content,
  .schedule-details-slide-enter-active,
  .schedule-details-slide-leave-active {
    transition: none;
  }

  .schedule-details-slide-enter-from,
  .schedule-details-slide-leave-to {
    transform: none;
  }
}

:global(.today-schedule-dialog .plan-schedule-row .plan-card) {
  border-color: var(--outline-today);
}

:global(.today-schedule-dialog .plan-schedule-row.current-plan-row .plan-card) {
  background: var(--surface-today-button);
}
:global(.today-schedule-dialog .plan-schedule-row.current-plan-row .plan-time b) {
  color: var(--color-today-accent);
}

.plan-schedule-row :deep(.timeline-dot) {
  top: 50%;
  transform: translateY(-50%);
}

.plan-schedule-row :deep(.plan-card-main) {
  min-width: 0;
}

.plan-schedule-row :deep(.plan-card) {
  cursor: pointer;
}

.plan-schedule-row :deep(.plan-card:focus-visible) {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}

.plan-schedule-row :deep(.today-plan-meta) {
  flex-wrap: nowrap;
  overflow: hidden;
}

</style>
