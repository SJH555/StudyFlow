<script setup lang="ts">
import { useId } from "vue";
import { storeToRefs } from "pinia";
import { useActivityStore } from "../../stores/activity";

const manualTitleId = useId();
const reminderTitleId = useId();

const activityStore = useActivityStore();
const { showActivity, activityText, activitySaving, reminderActive } =
  storeToRefs(activityStore);
const { dismissActivityReminder, addActivity } = activityStore;
</script>

<template>
  <VDialog
    v-if="!reminderActive"
    v-model="showActivity"
    :persistent="activitySaving"
    max-width="430"
    :aria-labelledby="manualTitleId"
  ><VCard class="activity-entry-dialog dialog-action-panel" rounded="xl"
    ><div class="dialog-action-layout">
      <div class="dialog-action-body">
        <h2 :id="manualTitleId" class="activity-entry-title">记录当前活动</h2>
        <VTextarea
          v-model="activityText"
          :readonly="activitySaving"
          placeholder="填写正在进行的活动"
          variant="outlined"
          density="comfortable"
          rows="6"
          hide-details="auto"
          aria-label="当前活动"
          autofocus
        />
      </div>
      <div class="dialog-action-footer">
        <VBtn
          class="dialog-action-secondary"
          variant="outlined"
          rounded="lg"
          :disabled="activitySaving"
          @click="showActivity = false"
        >取消</VBtn>
        <VBtn
          class="dialog-action-primary"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-content-save-outline"
          :loading="activitySaving"
          :disabled="activitySaving"
          @click="addActivity"
        >保存记录</VBtn>
      </div>
    </div></VCard
  ></VDialog>
  <VDialog
    :model-value="reminderActive"
    :persistent="activitySaving"
    max-width="430"
    :z-index="2400"
    :aria-labelledby="reminderTitleId"
    @update:model-value="!$event && dismissActivityReminder()"
  ><VCard v-if="reminderActive" class="activity-entry-dialog dialog-action-panel" rounded="xl"
    ><div class="dialog-action-layout">
      <div class="dialog-action-body">
        <h2 :id="reminderTitleId" class="activity-entry-title">活动提醒 · 记录当前活动</h2>
        <VTextarea
          v-model="activityText"
          :readonly="activitySaving"
          placeholder="填写正在进行的活动"
          variant="outlined"
          density="comfortable"
          rows="6"
          hide-details="auto"
          aria-label="当前活动"
          autofocus
        />
      </div>
      <div class="dialog-action-footer">
        <VBtn
          class="dialog-action-secondary"
          variant="outlined"
          rounded="lg"
          :disabled="activitySaving"
          @click="dismissActivityReminder"
        >关闭</VBtn>
        <VBtn
          class="dialog-action-primary"
          variant="flat"
          rounded="lg"
          :loading="activitySaving"
          :disabled="activitySaving"
          @click="addActivity"
        >提交记录并停止铃声</VBtn>
      </div>
    </div></VCard
  ></VDialog>
</template>

<style scoped>
.activity-entry-dialog {
  border: 1px solid var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
}

.activity-entry-title {
  margin: 0 0 var(--space-4);
  color: var(--ink);
  font-size: var(--text-heading);
  font-weight: var(--weight-strong);
}

/* 文本域沿用学习计划表单备注的边框与底色，聚焦时只加深描边。 */
.activity-entry-dialog :deep(.v-field) {
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
}

.activity-entry-dialog :deep(.v-field__outline) {
  --v-field-border-opacity: 1;
  color: var(--outline-today);
}

.activity-entry-dialog :deep(.v-field--focused .v-field__outline) {
  color: var(--color-today-accent);
}

.activity-entry-dialog :deep(textarea::placeholder) {
  color: var(--color-today-muted);
  opacity: 1;
}
</style>
