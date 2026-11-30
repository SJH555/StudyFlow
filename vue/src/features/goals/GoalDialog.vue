<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import type { Goal } from "./types";
import { dateKey, formatDateChinese, parseDateKey } from "../../shared/format";
import { useGoalsStore } from "../../stores/goals";
import { useAppStore } from "../../stores/app";

const props = defineProps<{
  modelValue: boolean;
  goal: Goal | null;
}>();
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  saved: [];
}>();

const goalsStore = useGoalsStore();
const appStore = useAppStore();
const panelId = useId();
const titleId = useId();
const nameId = useId();
const noteId = useId();
const deadlineHintId = useId();
const title = ref("");
const deadline = ref(dateKey(new Date()));
const note = ref("");
const saving = ref(false);
const dateMenuOpen = ref(false);
const dialogOpen = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit("update:modelValue", value),
});

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    dateMenuOpen.value = false;
    title.value = props.goal?.title || "";
    deadline.value = props.goal?.deadline || dateKey(new Date());
    note.value = props.goal?.note || "";
  },
);

function pickDeadline(value: unknown) {
  const day = parseDateKey(value);
  if (!day) return;
  deadline.value = day;
  dateMenuOpen.value = false;
}

async function save() {
  if (saving.value) return;
  const trimmedTitle = title.value.trim();
  if (!trimmedTitle || Array.from(trimmedTitle).length > 50) {
    appStore.notifyTop("目标名称需为 1 到 50 字");
    return;
  }
  if (!deadline.value) {
    appStore.notifyTop("请选择有效的截止日期");
    return;
  }
  if (Array.from(note.value.trim()).length > 500) {
    appStore.notifyTop("详情不能超过 500 字");
    return;
  }
  saving.value = true;
  try {
    await goalsStore.save({
      id: props.goal?.id,
      title: trimmedTitle,
      deadline: deadline.value,
      note: note.value,
    });
    emit("saved");
    dialogOpen.value = false;
  } catch (error) {
    appStore.notifyTop(error instanceof Error ? error.message : String(error), "error");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <VDialog v-model="dialogOpen" max-width="520" :persistent="saving" :aria-labelledby="titleId">
    <VCard :id="panelId" class="goal-dialog plan-dialog-card study-form" rounded="xl" tag="form" @submit.prevent="save">
      <VCardTitle :id="titleId" class="plan-dialog-title">
        {{ goal ? "编辑阶段目标" : "新建阶段目标" }}
      </VCardTitle>
      <VCardText class="plan-dialog-content goal-dialog-content">
        <div class="plan-dialog-field goal-name-field">
          <label :for="nameId">目标名称</label>
          <VTextField
            :id="nameId"
            v-model="title"
            name="title"
            placeholder="请输入目标"
            variant="outlined"
            density="comfortable"
            persistent-placeholder
            maxlength="50"
            hide-details="auto"
            :disabled="saving"
            autofocus
          />
        </div>
        <div class="plan-dialog-field">
          <span>截止日期 <small :id="deadlineHintId" class="goal-deadline-hint">（截止时间为所选日期的 24:00，即次日 00:00）</small></span>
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
                class="goal-date-trigger"
                type="button"
                variant="outlined"
                rounded="lg"
                prepend-icon="mdi-calendar-month-outline"
                append-icon="mdi-chevron-down"
                :aria-label="`截止日期，${formatDateChinese(deadline)}`"
                :aria-describedby="deadlineHintId"
                :disabled="saving"
              >{{ formatDateChinese(deadline) }}</VBtn>
            </template>
            <VDatePicker
              :model-value="deadline"
              color="var(--color-today-progress)"
              width="360"
              hide-title
              hide-header
              @update:model-value="pickDeadline"
            />
          </VMenu>
        </div>
        <div class="plan-dialog-field goal-note-field">
          <label :for="noteId">详情 <small>（最多 500 字）</small></label>
          <VTextarea
            :id="noteId"
            v-model="note"
            name="note"
            placeholder="补充目标范围或完成标准（选填）"
            variant="outlined"
            density="comfortable"
            rows="5"
            maxlength="500"
            hide-details="auto"
            :disabled="saving"
          />
          <small class="goal-note-count">{{ Array.from(note).length }} / 500</small>
        </div>
      </VCardText>
      <div class="subject-form-actions">
        <VBtn class="study-form-secondary" type="button" variant="outlined" rounded="lg" :disabled="saving" @click="dialogOpen = false">取消</VBtn>
        <VBtn
          class="study-form-primary"
          type="submit"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-content-save-outline"
          :disabled="saving"
          :loading="saving"
        >
          {{ goal ? "保存修改" : "保存目标" }}
        </VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.goal-dialog.v-card {
  border: 1px solid var(--outline-today);
}

.goal-dialog-content {
  gap: var(--space-5);
  padding: var(--space-3) var(--space-6) var(--space-2);
  scrollbar-width: none;
}

.goal-dialog-content :deep(input::placeholder),
.goal-dialog-content :deep(textarea::placeholder),
.goal-note-field small,
.goal-deadline-hint {
  color: var(--color-today-muted);
  opacity: 1;
}

.goal-name-field :deep(.v-field) {
  --v-input-control-height: var(--size-field);
}

.goal-date-trigger.v-btn {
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
  text-transform: none;
  letter-spacing: normal;
}

.goal-date-trigger :deep(.v-btn__content) {
  justify-content: center;
}

.goal-date-trigger :deep(.v-btn__prepend) {
  justify-self: start;
}

.goal-date-trigger :deep(.v-btn__append) {
  justify-self: end;
}

.goal-deadline-hint {
  font-size: var(--text-small);
  font-weight: 400;
}

.goal-note-field small {
  font-size: var(--text-small);
  font-weight: 400;
}

.goal-note-count {
  text-align: end;
}

</style>
