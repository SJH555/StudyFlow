<script setup lang="ts">
import PlanNotePreview from "./PlanNotePreview.vue";
import type { Plan } from "../api";
import { planEnd, plannedStudyMinutes } from "./format";

defineProps<{ plan: Plan; timeInTimeline?: boolean }>();
</script>

<template>
  <div class="today-plan-copy">
    <div class="plan-card-title agenda-item-title">
      <b>{{ plan.subject }}</b>
      <PlanNotePreview :note="plan.note" />
    </div>
    <small class="today-plan-meta">
      <span>时段 {{ plan.duration }} 分钟</span>
      <span>学习 {{ plannedStudyMinutes(plan) }} 分钟</span>
      <span>休息 {{ plan.breakMinutes }} 分钟</span>
      <span v-if="!timeInTimeline">{{ plan.startTime }} – {{ planEnd(plan) }}</span>
    </small>
  </div>
</template>

<style scoped>
.today-plan-copy {
  inline-size: fit-content;
  max-inline-size: 100%;
}

.agenda-item-title {
  /* 用下方时段说明的宽度约束标题行，给右侧操作区留白。 */
  contain: inline-size;
  flex-wrap: nowrap;
  gap: var(--space-2);
}

.agenda-item-title b {
  max-inline-size: 15em;
  font-size: var(--text-setting);
  font-weight: 700;
  line-height: 1.35;
}

.agenda-item-title:has(:deep(.plan-note-preview)) b {
  flex-shrink: 0;
  max-inline-size: min(15em, max(50%, calc(100% - 4em - var(--space-2))));
}

small.today-plan-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  margin-top: var(--space-2);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  font-weight: 400;
  line-height: 1.45;
}

.today-plan-meta span {
  white-space: nowrap;
}

.today-plan-meta span + span::before {
  content: "·";
  margin-inline-end: var(--space-2);
}

</style>
