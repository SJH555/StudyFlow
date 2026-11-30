<script setup lang="ts">
import { onMounted, ref, useId } from "vue";
import type { Plan } from "../api";
import { formatPlanWeekdays, planEnd, plannedStudyMinutes } from "./format";

defineProps<{ plan: Plan; hideHeader?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const heading = ref<HTMLElement | null>(null);
const titleId = useId();
const noteId = useId();
const body = ref<HTMLElement | null>(null);

onMounted(() => (heading.value ?? body.value)?.focus({ preventScroll: true }));
</script>

<template>
  <section class="today-card today-plan-details" :aria-labelledby="hideHeader ? undefined : titleId">
    <header v-if="!hideHeader" class="plan-details-header">
      <h2 :id="titleId" ref="heading" tabindex="-1">时段详情</h2>
      <slot name="actions" />
      <VBtn
        icon="mdi-close"
        variant="text"
        size="small"
        aria-label="关闭时段详情"
        @click="emit('close')"
      />
    </header>
    <div ref="body" class="plan-details-body" tabindex="0" role="region" aria-label="时段详情正文">
      <h3>{{ plan.subject }}</h3>
      <p class="plan-details-meta">{{ plan.startTime }} – {{ planEnd(plan) }}</p>
      <p class="plan-details-meta plan-details-durations">
        <span v-if="hideHeader">时段 {{ plan.duration }} 分钟</span>
        <span>学习 {{ plannedStudyMinutes(plan) }} 分钟</span>
        <span>休息 {{ plan.breakMinutes }} 分钟</span>
      </p>
      <p class="plan-details-meta plan-details-weekdays">{{ formatPlanWeekdays(plan.weekdays) }}</p>
      <section class="plan-details-note" :aria-labelledby="noteId">
        <h4 :id="noteId">
          <VIcon icon="mdi-file-document-outline" size="16" aria-hidden="true" />
          备注
        </h4>
        <p>{{ plan.note.trim() ? plan.note : "暂无备注" }}</p>
      </section>
    </div>
  </section>
</template>

<style scoped>
.today-plan-details {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-block-size: 0;
  color: var(--ink);
}

.plan-details-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-block-end: var(--space-3);
}

.plan-details-header h2 {
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  font-weight: 500;
}

.plan-details-header .v-btn {
  color: var(--color-today-muted);
}

.plan-details-body {
  flex: 1;
  min-block-size: 0;
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
  user-select: text;
  font-size: var(--text-setting);
}

.plan-details-body h3 {
  margin: 0 0 var(--space-2);
  font-size: inherit;
  font-weight: var(--weight-medium);
  line-height: 1.4;
}

.plan-details-meta {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.plan-details-durations {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-3);
  margin-block-start: var(--space-1);
  color: var(--color-today-muted);
}

.plan-details-weekdays {
  margin-block-start: var(--space-1);
  color: var(--color-today-muted);
}

.plan-details-note {
  margin-block-start: var(--space-4);
  padding-block-start: var(--space-3);
  border-block-start: 1px solid var(--outline-today);
}

.plan-details-note h4 {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0 0 var(--space-2);
  font-size: inherit;
  font-weight: var(--weight-medium);
}

.plan-details-note p {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
}
</style>
