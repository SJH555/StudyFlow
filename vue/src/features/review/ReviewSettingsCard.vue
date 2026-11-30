<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useReviewStore } from "../../stores/review";
import StudyTimePicker from "../../shared/StudyTimePicker.vue";
import StackedNumberInput from "../../shared/StackedNumberInput.vue";

const reviewStore = useReviewStore();
const {
  reviewEnabledDraft,
  reviewMode,
  reviewThreshold,
  reviewCheckHour,
  reviewCheckMinute,
  reviewSettingsDirty,
  reviewSettingsSaving,
} = storeToRefs(reviewStore);
const { saveReviewSettings } = reviewStore;

// 时间选择器使用字符串，存储层使用 0–23 / 0–59 的整数。
const hourModel = computed({
  get: () => String(reviewCheckHour.value ?? 6).padStart(2, "0"),
  set: (value: string) => {
    reviewCheckHour.value = Number(value);
  },
});
const minuteModel = computed({
  get: () => String(reviewCheckMinute.value ?? 0).padStart(2, "0"),
  set: (value: string) => {
    reviewCheckMinute.value = Number(value);
  },
});

const canSave = computed(() => reviewSettingsDirty.value && !reviewSettingsSaving.value);
</script>

<template>
  <section class="review-settings-card" aria-labelledby="review-settings-title">
    <header class="review-settings-header">
      <h2 id="review-settings-title">检查设置</h2>
      <VBtn
        class="review-save-button"
        variant="flat"
        rounded="lg"
        prepend-icon="mdi-content-save-outline"
        :disabled="!canSave"
        :loading="reviewSettingsSaving"
        @click="saveReviewSettings"
      >保存设置</VBtn>
    </header>

    <div class="review-settings-grid">
      <div class="review-setting-item">
        <div class="review-setting-copy">
          <strong>启用自动检查</strong>
          <small>开启后从当天开始计算；关闭期间不计算。</small>
        </div>
        <VSwitch
          v-model="reviewEnabledDraft"
          class="study-form-switch"
          inset
          hide-details
          aria-label="启用进度追因自动检查"
        />
      </div>

      <div class="review-setting-item">
        <div class="review-setting-copy">
          <strong>检查时间</strong>
          <small>每天到达该时间后开始检查前一天的学习完成情况。</small>
        </div>
        <div class="review-setting-time">
          <StudyTimePicker
            v-model:hour="hourModel"
            v-model:minute="minuteModel"
            label="每日检查时间"
            menu-location="bottom center"
          />
        </div>
      </div>

      <div class="review-setting-item">
        <div class="review-setting-copy">
          <strong>检查范围</strong>
          <small>汇总全天时长，或分别检查每个学习项目。</small>
        </div>
        <VBtnToggle
          v-model="reviewMode"
          class="review-mode-toggle"
          mandatory
          density="compact"
          variant="tonal"
          aria-label="检查范围"
        >
          <VBtn value="total">总时长</VBtn>
          <VBtn value="project">分项目</VBtn>
        </VBtnToggle>
      </div>

      <div class="review-setting-item">
        <div class="review-setting-copy">
          <strong>最低完成比例</strong>
          <small>实际时长达到计划时长的设定比例即视为达标。</small>
        </div>
        <div class="review-setting-number">
          <StackedNumberInput
            v-model="reviewThreshold"
            suffix="%"
            density="compact"
            :min="1"
            :max="100"
            aria-label="最低完成比例"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.review-settings-card {
  overflow: hidden;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.review-settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
}

.review-settings-header h2 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.review-save-button.v-btn {
  min-inline-size: 112px;
  block-size: var(--size-list-action);
  padding-inline: var(--space-4);
  border-radius: var(--shape-small);
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

.review-save-button.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.review-save-button.v-btn:enabled:hover :deep(.v-btn__overlay) {
  opacity: 0;
}

.review-save-button.v-btn:disabled {
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
  opacity: 0.72;
}

.review-save-button.v-btn:disabled :deep(.v-btn__overlay) {
  background: var(--surface-app);
  opacity: 0.25;
}

.review-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.review-setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-block-size: 76px;
  min-inline-size: 0;
  padding: var(--space-3) var(--space-5);
  border-block-start: 1px solid var(--outline-today);
}

.review-setting-item:nth-child(odd) {
  border-inline-end: 1px solid var(--outline-today);
}

.review-setting-copy {
  display: grid;
  gap: 2px;
  min-inline-size: 0;
}

.review-setting-copy strong {
  color: var(--ink);
  font-size: var(--text-setting);
  font-weight: var(--weight-strong);
}

.review-setting-copy small {
  color: var(--color-today-muted);
  font-size: var(--text-small);
  line-height: 1.5;
}

.review-setting-item > :last-child {
  flex: none;
}

.review-setting-time {
  inline-size: 96px;
}

/* 与活动提醒的「开始时间」保持一致：等高、同色、时间文字居中。 */
.review-setting-time :deep(.plan-time-trigger.v-btn) {
  block-size: var(--size-list-action);
  justify-content: center;
  padding-inline: var(--space-3);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
}

.review-setting-time :deep(.plan-time-trigger .v-btn__append) {
  color: var(--color-today-accent);
}

.review-mode-toggle.v-btn-toggle {
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
}

.review-mode-toggle :deep(.v-btn) {
  color: var(--color-today-muted);
  font-size: var(--text-small);
  text-transform: none;
  letter-spacing: 0;
}

.review-mode-toggle :deep(.v-btn--active) {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.review-setting-number {
  inline-size: 108px;
}

/* density=compact 仍会被 Vuetify 的 min-height 顶高，显式压到与其余控件一致的 36px。 */
.review-setting-number :deep(.v-field) {
  --v-input-control-height: var(--size-list-action);
  --v-input-padding-top: 0px;
  --v-field-padding-top: 0px;
  --v-field-padding-bottom: 0px;
  min-height: var(--size-list-action);
  block-size: var(--size-list-action);
  padding-top: 0;
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
}

.review-setting-number :deep(.v-field__outline) {
  --v-field-border-opacity: 1;
  color: var(--outline-today);
}

.review-setting-number :deep(.v-field__input) {
  min-height: var(--size-list-action);
  padding-block: 0;
  align-items: center;
  font-size: var(--text-setting);
}

.review-setting-number :deep(.stacked-number-input .v-text-field__suffix) {
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

.review-setting-number :deep(.v-number-input__control .v-btn) {
  color: var(--color-today-muted);
}

@media (max-width: 1000px) {
  .review-settings-grid {
    grid-template-columns: 1fr;
  }

  .review-setting-item:nth-child(odd) {
    border-inline-end: 0;
  }
}
</style>
