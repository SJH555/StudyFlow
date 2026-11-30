<script setup lang="ts">
import { storeToRefs } from "pinia";
import { usePlansStore } from "../../stores/plans";
import PlanScheduleDialog from "../../shared/PlanScheduleDialog.vue";

const open = defineModel<boolean>({ default: false });
const { todayPlans, currentPlan } = storeToRefs(usePlansStore());
</script>

<template>
  <PlanScheduleDialog
    v-model="open"
    title="今日具体安排"
    :subtitle="`${todayPlans.length} 个计划时段 · 按开始时间排列`"
    :plans="todayPlans"
    :current-plan-id="currentPlan?.id"
    empty-text="今天没有安排学习计划"
  />
</template>
