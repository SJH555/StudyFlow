<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useSubjectDraft } from "./useSubjectDraft";
import { usePlansStore } from "../../stores/plans";
import PlanScheduleDialog from "../../shared/PlanScheduleDialog.vue";
import RecordBadge from "../../shared/RecordBadge.vue";

const { subjectPlanTarget, showSubjectPlans } = useSubjectDraft();
const { managedPlansBySubject } = storeToRefs(usePlansStore());
const relatedPlans = computed(() => {
  if (!subjectPlanTarget.value) return [];
  return (managedPlansBySubject.value.get(subjectPlanTarget.value.id) ?? [])
    .slice()
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
});
</script>

<template>
  <PlanScheduleDialog
    v-model="showSubjectPlans"
    :title="`${subjectPlanTarget?.name ?? '学习项目'} · 关联计划`"
    :subtitle="`${relatedPlans.length} 个计划时段 · 按开始时间排列`"
    :plans="relatedPlans"
    :single-plan-min-height="420"
    empty-text="暂无关联计划"
  >
    <template #trailing="{ plan }">
      <RecordBadge
        v-if="plan.pendingLabel || plan.managedActive === false"
        :icon="plan.pendingLabel ? 'mdi-clock-outline' : 'mdi-eye-off-outline'"
      >
        {{ plan.pendingLabel || "已停用" }}<template v-if="plan.pendingDay"> · {{ plan.pendingDay }}</template>
      </RecordBadge>
    </template>
  </PlanScheduleDialog>
</template>
