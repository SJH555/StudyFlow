<script setup lang="ts">
import { computed, useId } from "vue";
import { storeToRefs } from "pinia";
import { useSubjectDraft } from "./useSubjectDraft";
import { useSubjectsStore } from "../../stores/subjects";
import StackedNumberInput from "../../shared/StackedNumberInput.vue";
import { colorPalette } from "../../shared/constants";
const titleId = useId();
const noticeId = useId();
const nameId = useId();
const sortHintId = useId();
const {
  subjectEditId,
  subjectName,
  subjectColor,
  subjectSortEnabled,
  subjectSortInput,
  showSubjectColors,
  showSubject,
} = useSubjectDraft();
const subjectsStore = useSubjectsStore();
const { nextSubjectSortOrder, savingSubject } = storeToRefs(subjectsStore);
const { addSubject } = subjectsStore;
const subjectSortNumber = computed({
  get: () => Number(subjectSortInput.value) || null,
  set: (value: number | null) => {
    subjectSortInput.value = value == null ? "" : String(value);
  },
});
</script>

<template>
  <VDialog
    v-model="showSubject"
    max-width="480"
    :retain-focus="true"
    :aria-labelledby="titleId"
    :aria-describedby="noticeId"
    :persistent="savingSubject"
  >
    <VCard
      class="subject-form-dialog study-form"
      rounded="xl"
    >
      <VCardTitle :id="titleId" class="plan-dialog-title">{{
        subjectEditId ? "编辑学习项目" : "添加学习项目"
      }}</VCardTitle>
      <p :id="noticeId" class="form-effective-notice">
        {{ subjectEditId
          ? "修改从明天起生效，今天的安排和历史记录保留。"
          : "添加后今天就能选这个项目补充学习记录。为它新建的循环计划从明天起生效。" }}
      </p>
      <VCardText class="subject-form-content">
        <div class="subject-name-field">
          <label :for="nameId" class="subject-form-label">项目名称</label>
          <VTextField
            :id="nameId"
            v-model="subjectName"
            placeholder="请输入项目名称"
            variant="outlined"
            density="comfortable"
            persistent-placeholder
            maxlength="50"
            autofocus
            hide-details="auto"
          />
        </div>
        <div class="subject-color-field">
          <div class="subject-form-label">
            项目颜色 <small class="study-form-color-hint">（新项目将自动使用预设颜色）</small>
          </div>
          <div class="subject-color-controls">
            <span
              class="subject-color-preview"
              :style="{ background: subjectColor }"
            ></span
            ><span class="subject-color-value">{{ subjectColor }}</span
            ><VMenu
              v-model="showSubjectColors"
              :close-on-content-click="false"
              location="bottom end"
              ><template #activator="{ props }"
                ><VBtn
                  v-bind="props"
                  variant="flat"
                  class="study-form-primary"
                  rounded="lg"
                  prepend-icon="mdi-palette-outline"
                  >选择颜色</VBtn
                ></template
              ><VCard class="subject-color-menu" rounded="lg"
                ><div class="subject-palette">
                  <VBtn
                    v-for="(preset, index) in colorPalette"
                    :key="preset"
                    icon
                    variant="text"
                    rounded="lg"
                    :aria-label="`预设颜色 ${index + 1}`"
                    :title="preset"
                    @click="subjectColor = preset"
                    ><span
                      class="subject-palette-swatch"
                      :style="{ background: preset }"
                      ><VIcon
                        v-if="
                          subjectColor.toLowerCase() === preset.toLowerCase()
                        "
                        icon="mdi-check"
                        size="small"
                        color="white" /></span
                  ></VBtn>
                </div>
                <VDivider class="my-2" /><VColorPicker
                  v-model="subjectColor"
                  mode="hex"
                  hide-inputs
                  show-swatches
                  :swatches="[colorPalette]"
                  width="280" /></VCard
            ></VMenu>
          </div>
        </div>
        <div class="subject-sort-setting">
          <div class="subject-sort-copy">
            <strong class="subject-form-label">自定义排序</strong>
            <small :id="sortHintId">设置序号的项目优先显示</small>
          </div>
          <StackedNumberInput
            v-if="subjectSortEnabled"
            v-model="subjectSortNumber"
            class="subject-sort-input"
            aria-label="排序号"
            :step="1"
          />
          <VSwitch
            v-model="subjectSortEnabled"
            class="study-form-switch subject-sort-toggle"
            inset
            hide-details
            aria-label="自定义排序"
            :aria-describedby="sortHintId"
            @update:model-value="
              subjectSortEnabled &&
              (subjectSortInput = String(nextSubjectSortOrder))
            "
          />
        </div>
      </VCardText>
      <div class="subject-form-actions">
        <VBtn class="study-form-secondary" type="button" variant="outlined" rounded="lg" :disabled="savingSubject" @click="showSubject = false"
          >取消</VBtn
        ><VBtn
          class="study-form-primary"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-content-save-outline"
          :loading="savingSubject"
          :disabled="savingSubject"
          @click="addSubject"
          >保存</VBtn
        >
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.subject-form-dialog.study-form.v-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
  box-shadow: var(--elevation-notice);
}

.subject-form-dialog .form-effective-notice,
.subject-sort-copy small,
.subject-form-content :deep(input::placeholder) {
  color: var(--color-today-muted);
  opacity: 1;
}

.subject-form-content {
  display: grid;
  gap: var(--space-6);
  padding: var(--space-3) var(--space-6) var(--space-2);
}

.subject-name-field,
.subject-sort-copy {
  display: grid;
  gap: var(--space-1);
  min-inline-size: 0;
}

.subject-name-field {
  gap: var(--space-2);
}

.subject-name-field :deep(.v-field) {
  --v-input-control-height: var(--size-field);
}

.subject-color-value {
  color: var(--ink);
}

.subject-color-menu.v-card {
  border: 1px solid var(--outline-today);
  background: var(--surface-app);
}

.subject-sort-setting {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(68px, 28%) auto;
  align-items: center;
  gap: var(--space-2);
  min-block-size: calc(var(--size-field) + var(--space-1));
}

.subject-sort-copy small {
  font-size: var(--text-small);
}

.subject-sort-input {
  --stacked-number-height: 38px;
  grid-column: 2;
}

.subject-sort-input :deep(.v-field__input) {
  --v-field-input-padding-top: max(0px, (var(--stacked-number-height) - 1.5rem) / 2);
  --v-field-input-padding-bottom: var(--v-field-input-padding-top);
}

.subject-sort-toggle {
  grid-column: 3;
}

.subject-form-dialog > .subject-form-actions {
  flex: none;
  align-self: stretch;
}

</style>
