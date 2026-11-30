<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useSubjectsStore } from "../../stores/subjects";
import { usePlanDraft } from "./usePlanDraft";
import { usePlansForm } from "./usePlans";
import { usePlanTiming } from "./usePlanTiming";
import ProjectFilter from "../../shared/ProjectFilter.vue";
import StackedNumberInput from "../../shared/StackedNumberInput.vue";
import StudyTimePicker from "../../shared/StudyTimePicker.vue";
import {
  colorPalette,
  weekNames,
} from "../../shared/constants";
const titleId = useId();
const noticeId = useId();
const breakHintId = useId();
const timeErrorId = useId();
const weekdayTriggerId = useId();
const showWeekdays = ref(false);
const weekdays = [1, 2, 3, 4, 5, 6, 0];

function confirmWeekdays() {
  showWeekdays.value = false;
  document.getElementById(weekdayTriggerId)?.focus({ preventScroll: true });
}
const { page } = storeToRefs(useAppStore());
const { scheduledSubjects } = storeToRefs(useSubjectsStore());
const {
  planEditId,
  planSubject,
  planHour,
  planMinute,
  planDuration,
  planBreakEnabled,
  planBreakMinutes,
  planColor,
  planNote,
  repeatMode,
  selectedWeekdays,
  showPlanColors,
  showPlan,
  savingPlan,
} = usePlanDraft();
const { toggleWeekday, addPlan, planDisplayColor } = usePlansForm();
const planPickerColor = computed({
  get: () => planDisplayColor.value,
  set: (value: string) => {
    if (planColor.value || value.toLowerCase() !== planDisplayColor.value.toLowerCase()) {
      planColor.value = value;
    }
  },
});
const { startHour, startMinute, endHour, endMinute, timeError } = usePlanTiming(
  planHour,
  planMinute,
  planDuration,
);
const planDurationNumber = computed({
  get: () => Number(planDuration.value) || null,
  set: (value: number | null) => {
    planDuration.value = value == null ? "" : String(value);
  },
});
const planBreakMinutesNumber = computed({
  get: () => planBreakEnabled.value ? Number(planBreakMinutes.value) || null : 0,
  set: (value: number | null) => {
    planBreakMinutes.value = value == null ? "" : String(value);
  },
});
</script>

<template>
  <VDialog v-model="showPlan" max-width="670" :persistent="savingPlan" :aria-labelledby="titleId" :aria-describedby="noticeId">
    <VCard id="plan-editor-panel" class="plan-dialog-card plan-editor study-form" rounded="xl">
      <VCardTitle :id="titleId" class="plan-dialog-title">{{
        planEditId ? "编辑学习计划" : "添加学习计划"
      }}</VCardTitle>
      <p :id="noticeId" class="form-effective-notice">
        {{ planEditId ? "修改从明天起生效，今天的安排保留。" : "新计划从明天起生效。" }}
      </p>
      <VCardText class="plan-dialog-content">
        <div class="plan-dialog-field">
          <span>学习项目</span>
          <ProjectFilter
            v-model="planSubject"
            :options="scheduledSubjects.map((subject) => ({ title: subject.name, value: subject.id, color: subject.color }))"
            field
            compact-menu
            expanded-menu
            attach="#plan-editor-panel"
          />
        </div>
        <VBtn
          v-if="!scheduledSubjects.length"
          variant="text"
          color="primary"
          @click="
            showPlan = false;
            page = 'subjects';
          "
          >明天没有可用项目，前往管理 ↗</VBtn
        >
        <div class="plan-time-settings">
          <div class="plan-dialog-time-row">
            <div class="plan-dialog-field">
              <span>开始时间</span>
              <StudyTimePicker v-model:hour="startHour" v-model:minute="startMinute" label="开始时间" />
            </div>
            <div class="plan-dialog-field">
              <span>结束时间</span>
              <StudyTimePicker v-model:hour="endHour" v-model:minute="endMinute" label="结束时间" />
            </div>
            <div class="plan-dialog-field plan-duration-field">
              <span>计划时长</span>
              <StackedNumberInput
                suffix="分钟"
                v-model="planDurationNumber"
                aria-label="计划时长（分钟）"
                :max="1440"
                hide-details
                :error="Boolean(timeError)"
                :aria-invalid="timeError ? true : undefined"
                :aria-describedby="timeError ? timeErrorId : undefined"
              />
            </div>
          </div>
          <p :id="timeErrorId" class="plan-time-feedback" aria-live="polite">{{ timeError }}</p>
        </div>
        <div class="plan-options-row">
          <div class="plan-dialog-field">
            <span class="plan-option-heading">重复方式</span>
            <VBtnToggle
              v-model="repeatMode"
              mandatory
              color="primary"
              variant="tonal"
              rounded="lg"
              class="plan-repeat-toggle"
              aria-label="重复方式"
            >
              <VBtn value="daily">每天</VBtn>
              <VBtn value="weekdays">周一至周五</VBtn>
              <VBtn :id="weekdayTriggerId" value="custom">自选星期</VBtn>
            </VBtnToggle>
            <VMenu
              v-model="showWeekdays"
              :activator="`#${weekdayTriggerId}`"
              :activator-props="{ 'aria-haspopup': 'dialog' }"
              location="bottom end"
              :offset="6"
              :close-on-content-click="false"
            >
              <VCard class="plan-weekday-menu" role="dialog" aria-label="自选星期">
                <div class="plan-weekday-buttons">
                  <VBtn
                    v-for="day in weekdays"
                    :key="day"
                    size="small"
                    rounded="lg"
                    :variant="selectedWeekdays.includes(day) ? 'tonal' : 'text'"
                    :aria-pressed="selectedWeekdays.includes(day)"
                    @click="toggleWeekday(day)"
                  >{{ weekNames[day] }}</VBtn>
                </div>
                <VBtn
                  variant="outlined"
                  class="plan-weekday-confirm plan-secondary"
                  size="small"
                  rounded="lg"
                  @click="confirmWeekdays"
                >确定</VBtn>
              </VCard>
            </VMenu>
          </div>
          <div class="plan-dialog-field plan-dialog-break">
            <div class="plan-option-heading plan-break-heading">
              <span>安排休息 <small :id="breakHintId">（暂停共用时长）</small></span>
              <VSwitch
                v-model="planBreakEnabled"
                class="study-form-switch"
                inset
                hide-details
                aria-label="安排休息"
                :aria-describedby="breakHintId"
              />
            </div>
            <StackedNumberInput
              suffix="分钟"
              v-model="planBreakMinutesNumber"
              :disabled="!planBreakEnabled"
              :min="planBreakEnabled ? 1 : 0"
              :max="1439"
              aria-label="休息时长（分钟）"
            />
          </div>
        </div>
        <div class="subject-color-field plan-task-color">
          <div class="subject-form-label">
            任务颜色 <small class="study-form-color-hint">（新计划将自动使用预设颜色）</small>
          </div>
          <div class="subject-color-controls">
            <span
              class="subject-color-preview"
              :style="{ background: planDisplayColor }"
            ></span
            ><span class="subject-color-value">{{ planDisplayColor }}</span>
          </div>
          <VMenu
            v-model="showPlanColors"
            :close-on-content-click="false"
            location="bottom end"
            ><template #activator="{ props }"
              ><VBtn
                v-bind="props"
                variant="flat"
                class="study-form-primary plan-color-trigger"
                rounded="lg"
                prepend-icon="mdi-palette-outline"
                >选择颜色</VBtn
              ></template
            ><VCard class="subject-color-menu plan-color-menu" rounded="lg"
              ><div class="subject-palette">
                <VBtn
                  v-for="(preset, index) in colorPalette"
                  :key="preset"
                  icon
                  variant="text"
                  rounded="lg"
                  :aria-label="`预设颜色 ${index + 1}`"
                  :title="preset"
                  @click="planColor = preset"
                  ><span
                    class="subject-palette-swatch"
                    :style="{ background: preset }"
                    ><VIcon
                      v-if="planColor.toLowerCase() === preset.toLowerCase()"
                      icon="mdi-check"
                      size="small"
                      color="white" /></span
                ></VBtn>
              </div>
              <VDivider class="my-2" /><VColorPicker
                v-model="planPickerColor"
                mode="hex"
                hide-inputs
                show-swatches
                :swatches="[colorPalette]"
                width="280" /></VCard
          ></VMenu>
        </div>

        <div class="plan-dialog-field plan-note-field">
          <span>备注 <small>（最多 100 字）</small></span>
          <VTextarea
            v-model="planNote"
            aria-label="备注（最多 100 字）"
            placeholder="例如：第 3 章导数定义与例题 1–5"
            variant="outlined"
            density="comfortable"
            rows="4"
            maxlength="100"
            hide-details="auto"
          />
          <small class="plan-note-count">{{ Array.from(planNote).length }} / 100</small>
        </div>
      </VCardText>
      <div class="subject-form-actions">
        <VBtn class="study-form-secondary" type="button" variant="outlined" rounded="lg" :disabled="savingPlan" @click="showPlan = false">取消</VBtn
        ><VBtn
          variant="flat"
          color="primary"
          rounded="lg"
          prepend-icon="mdi-content-save-outline"
          class="study-form-primary"
          :disabled="savingPlan"
          :loading="savingPlan"
          @click="addPlan"
          >{{ planEditId ? "保存修改" : "保存计划" }}</VBtn
        >
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.plan-editor {
  border: 1px solid var(--outline-today);
}

.plan-editor .plan-dialog-content {
  gap: calc(var(--space-4) * 1.65);
  scrollbar-width: none;
}

.plan-color-menu.v-card,
.plan-color-menu :deep(.v-color-picker) {
  background: var(--surface-app);
  color: var(--ink);
}

.plan-color-menu.v-card {
  border: 1px solid var(--outline-today);
}

.plan-color-menu :deep(.v-divider) {
  border-color: var(--outline-today);
  opacity: 1;
}

.plan-editor :deep(.v-label) {
  color: var(--ink);
  opacity: 1;
}

.plan-editor :deep(input::placeholder),
.plan-editor :deep(textarea::placeholder),
.plan-editor .form-effective-notice,
.plan-editor .plan-note-count,
.plan-editor .plan-dialog-break small {
  color: var(--color-today-muted);
  opacity: 1;
}

.plan-repeat-toggle {
  width: 100%;
  height: var(--size-field);
}

.plan-repeat-toggle .v-btn {
  flex: 1;
  min-width: 0;
  padding-inline: var(--space-2);
  text-transform: none;
  letter-spacing: 0;
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
}

.plan-editor .plan-repeat-toggle .v-btn--active,
.plan-weekday-buttons .v-btn--variant-tonal {
  background: var(--surface-today-button);
  color: var(--color-today-accent) !important;
}

.plan-editor .plan-repeat-toggle .v-btn:enabled:hover,
.plan-weekday-buttons .v-btn--variant-tonal:enabled:hover {
  background: var(--surface-action-hover);
}

.plan-weekday-confirm.v-btn {
  min-inline-size: 52px;
}

.plan-secondary.v-btn {
  border-color: var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
}

.plan-repeat-toggle :deep(.v-btn__underlay),
.plan-repeat-toggle :deep(.v-btn__overlay),
.plan-weekday-buttons :deep(.v-btn--variant-tonal .v-btn__underlay) {
  opacity: 0;
}

.plan-weekday-buttons .v-btn--variant-text {
  color: var(--color-today-muted) !important;
}

.plan-weekday-buttons {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-1);
  width: 100%;
}

.plan-weekday-buttons .v-btn {
  min-width: 0;
  padding-inline: var(--space-2);
  text-transform: none;
}

.plan-weekday-menu.v-card {
  display: grid;
  justify-items: end;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-notice);
}

.plan-options-row {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: calc(var(--space-4) * 1.85);
  align-items: start;
}

.plan-options-row > .plan-dialog-field {
  min-width: 0;
}

.plan-option-heading {
  display: flex;
  align-items: center;
  height: 32px;
}

.plan-break-heading {
  justify-content: space-between;
  gap: var(--space-1);
}

.plan-dialog-break small {
  font-size: var(--text-small);
  font-weight: 400;
}

.plan-note-field small {
  color: var(--color-today-muted);
  font-size: var(--text-small);
  font-weight: 400;
}

.plan-note-field .plan-note-count {
  text-align: end;
}

.plan-task-color {
  grid-template-columns: minmax(0, 1fr) auto;
}

.plan-task-color .plan-color-trigger {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: center;
}

.plan-time-feedback {
  min-block-size: 1lh;
  /* 校验提示借用组间距的一行空间，显示与清除提示时都不移动下一组。 */
  margin-block-end: -1lh;
  color: var(--color-finish-confirm);
  font-size: var(--text-small);
  line-height: 1.4;
}

.plan-dialog-time-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(var(--space-3) * 1.15);
  align-items: start;
}

.plan-duration-field>.v-input {
  margin: 0;
  min-width: 0;
}

@media (max-width:560px) {
  .plan-dialog-time-row,
  .plan-options-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 360px) {
  .plan-time-feedback {
    min-block-size: 2lh;
  }
}

</style>
