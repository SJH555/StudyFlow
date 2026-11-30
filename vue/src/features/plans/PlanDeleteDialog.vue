<script setup lang="ts">
import { computed } from "vue";
import DeleteConfirmDialog from "../../shared/DeleteConfirmDialog.vue";
import { formatDateChinese, planEnd } from "../../shared/format";
import { usePlanDraft } from "./usePlanDraft";
import { usePlansForm } from "./usePlans";

const { deletePlanTarget, deletePlanDay, savingPlan } = usePlanDraft();
const { cancelDeletePlan, confirmDeletePlan } = usePlansForm();
const range = computed(() => {
  const plan = deletePlanTarget.value;
  if (!plan) return "";
  return `${plan.startTime}–${planEnd(plan)}`;
});
</script>

<template>
  <DeleteConfirmDialog
    class="plan-delete-confirm"
    :open="!!deletePlanTarget"
    title="删除计划"
    :busy="savingPlan"
    @cancel="cancelDeletePlan"
    @confirm="confirmDeletePlan"
  >
    <p><strong>{{ deletePlanTarget?.subject }}</strong> {{ range }} 将会被删除。</p>
    <p>{{ formatDateChinese(deletePlanDay) }}起停止排程。</p>
  </DeleteConfirmDialog>
</template>
