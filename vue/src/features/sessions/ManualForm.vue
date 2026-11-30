<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { formatDateChinese } from "../../shared/format";
import { useSessionsStore } from "../../stores/sessions";
import { useManualDraft } from "./useManualDraft";
import { useAppStore } from "../../stores/app";
import ProjectFilter from "../../shared/ProjectFilter.vue";
import StudyTimePicker from "../../shared/StudyTimePicker.vue";

const {
  manualDate,
  manualSubjects,
  manualSubjectsLoading,
  manualSaving,
  manualPlanConflict,
  manualSubject,
  manualStartHour,
  manualStartMinute,
  manualEndHour,
  manualEndMinute,
  showManual,
  manualNote,
  editingRecord,
} = useManualDraft();

const panelId = useId();
const titleId = useId();
const warningId = useId();
const dateMenuOpen = ref(false);
watch(showManual, (open) => {
  if (!open) dateMenuOpen.value = false;
});
const fixedTimer = computed(() => editingRecord.value?.source === "timer");
const { addManual, confirmManualPlanConflict, chooseManualDate } = useSessionsStore();
const appStore = useAppStore();

async function pickManualDate(value: unknown) {
  await chooseManualDate(value);
  dateMenuOpen.value = false;
  if (!manualSubjectsLoading.value && !manualSubjects.value.length) {
    appStore.notifyTop("这天没有可用的学习项目");
  }
}
</script>

<template>
  <VDialog
    v-model="showManual"
    max-width="510"
    :persistent="manualSaving"
    :aria-labelledby="titleId"
    :aria-describedby="manualPlanConflict ? warningId : undefined"
  >
    <VCard :id="panelId" class="manual-dialog-card study-form" rounded="xl">
      <VCardTitle :id="titleId" class="plan-dialog-title">{{ editingRecord ? "编辑学习记录" : "补充学习记录" }}</VCardTitle>
      <p v-if="manualPlanConflict" :id="warningId" class="form-effective-notice" role="status">
        {{ manualPlanConflict.message }}
      </p>
      <VCardText class="manual-dialog-content">
        <div class="plan-dialog-field">
          <span>学习项目</span>
          <ProjectFilter
            class="manual-project-filter"
            v-model="manualSubject"
            :options="manualSubjects.map((s) => ({ title: s.name, value: s.id, color: s.color }))"
            :disabled="manualSubjectsLoading || manualSaving || fixedTimer"
            :attach="`#${panelId}`"
            field
            compact-menu
          />
        </div>
        <div class="plan-dialog-field">
          <span>学习日期</span>
          <VMenu
            v-model="dateMenuOpen"
            :attach="`#${panelId}`"
            location="bottom start"
            :offset="6"
            :close-on-content-click="false"
          >
            <template #activator="{ props: menuProps }">
              <VBtn
                v-bind="menuProps"
                class="manual-date-trigger"
                :aria-label="`学习日期，${formatDateChinese(manualDate)}`"
                :disabled="manualSaving || fixedTimer"
                variant="outlined"
                prepend-icon="mdi-calendar-month-outline"
                append-icon="mdi-chevron-down"
              >{{ formatDateChinese(manualDate) }}</VBtn>
            </template>
            <VDatePicker
              :model-value="manualDate"
              color="var(--color-today-progress)"
              width="360"
              hide-title
              hide-header
              @update:model-value="pickManualDate"
            />
          </VMenu>
        </div>
        <div class="manual-time-row">
          <div class="plan-dialog-field">
            <span>开始时间</span>
            <StudyTimePicker v-model:hour="manualStartHour" v-model:minute="manualStartMinute" label="开始时间" :disabled="manualSaving" />
          </div>
          <div class="plan-dialog-field">
            <span>结束时间</span>
            <StudyTimePicker v-model:hour="manualEndHour" v-model:minute="manualEndMinute" label="结束时间" :disabled="manualSaving" />
          </div>
        </div>
        <div class="plan-dialog-field manual-note-field">
          <span>备注 <small>（最多 100 字）</small></span>
          <VTextarea
            v-model="manualNote"
            aria-label="备注（最多 100 字）"
            placeholder="记录这次学习的内容"
            variant="outlined"
            density="comfortable"
            rows="5"
            maxlength="100"
            hide-details
            :disabled="manualSaving"
          />
          <small class="manual-note-count">{{ Array.from(manualNote).length }} / 100</small>
        </div>
      </VCardText>
      <div class="subject-form-actions">
        <VBtn class="manual-cancel dialog-action-secondary" variant="outlined" rounded="lg" :disabled="manualSaving" @click="showManual = false">
          取消
        </VBtn>
        <VBtn
          v-if="manualPlanConflict"
          class="study-form-primary"
          variant="flat"
          rounded="lg"
          :disabled="manualSaving"
          :loading="manualSaving"
          @click="confirmManualPlanConflict"
        >{{ editingRecord ? "仍然保存" : "仍然补录" }}</VBtn>
        <VBtn
          v-else
          class="study-form-primary"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-content-save-outline"
          :loading="manualSaving"
          :disabled="manualSaving"
          @click="addManual"
          >保存记录</VBtn
        >
      </div></VCard
    ></VDialog
  >
</template>

<style scoped>
.manual-dialog-card.v-card {
  background: var(--surface-app);
  color: var(--ink);
  border: 1px solid var(--outline-today);
}

.manual-dialog-content {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-6) var(--space-2);
}

.manual-time-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.manual-date-trigger.v-btn {
  inline-size: min(360px, 100%);
  block-size: var(--size-field);
  grid-template-columns: 1fr auto 1fr;
  padding-inline: var(--space-4);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
  font-weight: 400;
  letter-spacing: normal;
}

.manual-date-trigger :deep(.v-btn__content) {
  justify-content: center;
}

.manual-date-trigger :deep(.v-btn__prepend) {
  justify-self: start;
}

.manual-date-trigger :deep(.v-btn__append) {
  justify-self: end;
}

.manual-project-filter :deep(.plan-project-field.v-btn) {
  inline-size: min(360px, 100%);
  font-size: var(--text-setting);
}

.manual-note-count {
  text-align: end;
}

.manual-note-field small,
.manual-note-field :deep(textarea::placeholder) {
  color: var(--color-today-muted);
  font-size: var(--text-small);
  font-weight: 400;
  opacity: 1;
}

.manual-dialog-card > .subject-form-actions {
  flex: none;
}

.manual-cancel.v-btn {
  border-color: var(--outline-today);
  color: var(--ink);
}
</style>
