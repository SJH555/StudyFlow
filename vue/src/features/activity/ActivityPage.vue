<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useSettingsStore } from "../../stores/settings";
import { useActivityStore } from "../../stores/activity";
import { exportHtml } from "../export/exportHtml";
import { time, formatDateChinese } from "../../shared/format";
import StudyTimePicker from "../../shared/StudyTimePicker.vue";
import StackedNumberInput from "../../shared/StackedNumberInput.vue";

const { selectedDate, todayKey } = storeToRefs(useAppStore());
const { settings } = storeToRefs(useSettingsStore());

const activityStore = useActivityStore();
const {
  activityDateMenu,
  activitySettingsSaving,
  activities,
  activityEnabled,
  activityStartHour,
  activityStartMinute,
  activitySkipRest,
  activityAutoHide,
  activityIntervalNumber,
  activitySettingsDirty,
  nextActivityReminder,
} = storeToRefs(activityStore);
const {
  openActivity,
  saveActivitySchedule,
  toggleActivityReminder,
  pickActivityDate,
} = activityStore;

// 摘要反映当前已生效的调度设置，未保存的草稿不改变它。
const scheduleSummary = computed(() => {
  const start = settings.value.activityStartTime || "09:00";
  const interval = settings.value.activityInterval || "30";
  return `${start} 开始 · 每 ${interval} 分钟`;
});

const canSave = computed(() => activitySettingsDirty.value && !activitySettingsSaving.value);

// 顶部卡片默认展开；收起后只留状态行，下面的活动记录顺势上移。
const settingsExpanded = ref(true);
</script>

<template>
  <div class="activity-page">
    <section class="activity-card activity-status-card" aria-label="提醒状态与设置">
      <div class="activity-status-row">
        <button
          type="button"
          class="activity-status-toggle"
          :aria-expanded="settingsExpanded"
          aria-controls="activity-settings-body"
          aria-label="切换提醒设置"
          @click="settingsExpanded = !settingsExpanded"
        >
          <VIcon class="activity-status-icon" icon="mdi-bell-outline" aria-hidden="true" />
          <span class="activity-status-copy">
            <span class="activity-status-title">
              {{ activityEnabled ? "提醒已开启" : "提醒未开启" }}
            </span>
            <span class="activity-status-summary">{{ scheduleSummary }}</span>
            <span class="activity-status-hint">单击此框可展开收起提示</span>
          </span>
        </button>
        <div class="activity-status-actions">
          <span v-if="activityEnabled && nextActivityReminder" class="activity-next-reminder">
            下次提醒 <strong>{{ nextActivityReminder }}</strong>
          </span>
          <VBtn
            class="activity-button activity-start-button"
            :class="activityEnabled ? 'activity-secondary' : 'activity-primary'"
            variant="flat"
            :prepend-icon="activityEnabled ? 'mdi-stop' : 'mdi-play'"
            @click="toggleActivityReminder"
          >{{ activityEnabled ? "停止提醒" : "开始提醒" }}</VBtn>
        </div>
      </div>

      <Transition name="activity-settings">
        <div v-if="settingsExpanded" id="activity-settings-body" class="activity-settings-body">
          <div class="activity-settings-divider" role="separator"></div>

          <div class="activity-settings-row">
        <div class="activity-settings-grid">
          <div class="activity-setting-group">
            <div class="activity-setting-line">
              <span class="activity-setting-label">开始时间</span>
              <div class="activity-time-field">
                <StudyTimePicker
                  v-model:hour="activityStartHour"
                  v-model:minute="activityStartMinute"
                  label="活动提醒开始时间"
                  menu-location="bottom center"
                />
              </div>
            </div>
          </div>
          <div class="activity-setting-group">
            <div class="activity-setting-line">
              <span class="activity-setting-label">提醒间隔</span>
              <div class="activity-interval-field">
                <StackedNumberInput
                  v-model="activityIntervalNumber"
                  suffix="分钟"
                  density="compact"
                  :min="1"
                  :max="1440"
                  aria-label="提醒间隔（分钟）"
                />
              </div>
            </div>
          </div>
          <div class="activity-setting-group">
            <div class="activity-setting-line">
              <span class="activity-setting-label">跳过休息与计划间空档</span>
              <VSwitch
                v-model="activitySkipRest"
                class="study-form-switch"
                inset
                hide-details
                aria-label="跳过休息与计划间空档"
              />
            </div>
          </div>
          <div class="activity-setting-group">
            <div class="activity-setting-line">
              <span class="activity-setting-label">提交后自动收起窗口</span>
              <VSwitch
                v-model="activityAutoHide"
                class="study-form-switch"
                inset
                hide-details
                aria-label="提交后自动收起窗口"
              />
            </div>
          </div>
        </div>
        <VBtn
          class="activity-button activity-save-button"
          :class="canSave ? 'activity-primary' : 'activity-secondary'"
          variant="flat"
          prepend-icon="mdi-content-save-outline"
          :loading="activitySettingsSaving"
          :disabled="!canSave"
          @click="saveActivitySchedule()"
        >保存设置</VBtn>
          </div>
        </div>
      </Transition>
    </section>

    <section class="activity-card activity-records-card" aria-label="活动记录">
      <header class="activity-records-header">
        <div class="activity-records-title">
          <h2>活动记录</h2>
          <span class="activity-records-count">· {{ activities.length }} 条</span>
        </div>
        <div class="heading-actions activity-records-actions">
          <VMenu
            v-model="activityDateMenu"
            location="bottom end"
            :offset="6"
            :close-on-content-click="false"
          >
            <template #activator="{ props }">
              <VBtn
                v-bind="props"
                class="activity-date-trigger"
                variant="outlined"
                prepend-icon="mdi-calendar-month-outline"
                append-icon="mdi-chevron-down"
                aria-label="日期选择"
              >{{ formatDateChinese(selectedDate) }}</VBtn>
            </template>
            <VDatePicker
              :key="todayKey"
              :model-value="selectedDate"
              color="var(--color-today-accent)"
              hide-title
              hide-header
              @update:model-value="pickActivityDate"
            />
          </VMenu>
          <VBtn
            class="activity-button activity-secondary activity-export-button"
            variant="flat"
            prepend-icon="mdi-export-variant"
            @click="exportHtml('activity')"
          >导出 HTML</VBtn>
          <VBtn
            class="activity-button activity-primary activity-record-button"
            variant="flat"
            prepend-icon="mdi-plus"
            @click="openActivity"
          >记录此刻</VBtn>
        </div>
      </header>

      <div
        class="activity-records-list"
        role="region"
        :aria-label="`${formatDateChinese(selectedDate)}活动记录`"
        tabindex="0"
      >
        <div v-for="a in activities" :key="a.id" class="activity-record-row">
          <time class="activity-record-time" :datetime="a.happenedAt">{{ time(a.happenedAt) }}</time>
          <div class="activity-record-timeline" aria-hidden="true">
            <span class="activity-record-dot"></span>
          </div>
          <div class="activity-record-content">{{ a.content }}</div>
        </div>
        <p v-if="!activities.length" class="activity-record-empty">当天暂无活动记录</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.activity-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  height: 100%;
  min-height: 0;
  color: var(--ink);
}

.activity-card {
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.activity-status-card {
  flex: none;
  padding: var(--space-5) var(--space-6);
}

.activity-status-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-height: 64px;
}

/* 左侧状态区整体是可点击的折叠开关，不占用右侧按钮区。 */
.activity-status-toggle {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-4);
  min-inline-size: 0;
  min-height: 64px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ink);
  text-align: start;
}

.activity-status-toggle:focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: 4px;
}

html[data-pointer-focus] .activity-status-toggle:focus-visible {
  outline: none;
}

.activity-status-icon {
  flex: none;
  color: var(--ink);
  font-size: 32px;
}

.activity-status-copy {
  display: grid;
  min-width: 0;
}

.activity-status-title {
  color: var(--ink);
  font-size: calc(var(--text-heading) + 4px);
  font-weight: var(--weight-strong);
  line-height: 1.3;
}

.activity-status-summary {
  margin-top: var(--space-1);
  color: var(--color-today-muted);
  font-size: var(--text-title);
}

.activity-status-hint {
  margin-top: var(--space-3);
  color: var(--color-today-muted);
  font-size: var(--text-small);
}

.activity-status-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-5);
  margin-inline-start: auto;
}

.activity-next-reminder {
  color: var(--color-today-muted);
  font-size: var(--text-title);
  white-space: nowrap;
}

.activity-next-reminder strong {
  color: var(--color-today-accent);
  font-size: var(--text-heading);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
}

.activity-settings-divider {
  height: 1px;
  margin: var(--space-4) 0;
  background: var(--outline-today);
}

/* 设置区展开/收起：高度与淡入淡出同步，下面的活动记录顺势上移。 */
.activity-settings-enter-active,
.activity-settings-leave-active {
  overflow: hidden;
  transition:
    opacity 160ms ease,
    max-block-size 220ms cubic-bezier(0.22, 1, 0.36, 1);
  max-block-size: 320px;
}

.activity-settings-enter-from,
.activity-settings-leave-to {
  opacity: 0;
  max-block-size: 0;
}

.activity-settings-row {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}

/* 固定两行两列：右列不再贴到最右，中间空白压到约原来的 1/4；保存按钮在右侧跨两行垂直居中。 */
.activity-settings-grid {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: max-content max-content;
  justify-content: start;
  row-gap: var(--space-3);
  column-gap: clamp(48px, 12%, 128px);
  min-width: 0;
}

.activity-setting-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.activity-setting-line {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  block-size: var(--size-list-action);
}

.activity-setting-label {
  color: var(--ink);
  font-size: var(--text-setting);
  white-space: nowrap;
}

.activity-time-field {
  flex: none;
  inline-size: 96px;
}

.activity-time-field :deep(.plan-time-trigger.v-btn) {
  block-size: var(--size-list-action);
  padding-inline: var(--space-3);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
}

.activity-time-field :deep(.plan-time-trigger .v-btn__append) {
  color: var(--color-today-accent);
}

.activity-time-field :deep(.plan-time-trigger.v-btn:hover) {
  background: var(--surface-action-hover);
}

.activity-time-field :deep(.plan-time-trigger.v-btn:hover .v-btn__overlay) {
  opacity: 0;
}

.activity-interval-field {
  flex: none;
  inline-size: 128px;
}

/* 统一到 36px：清掉 density 带来的上下留白，并让输入容器撑满高度。 */
.activity-interval-field :deep(.v-field) {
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

.activity-interval-field :deep(.v-field__outline) {
  --v-field-border-opacity: 1;
  color: var(--outline-today);
}

/* min-height 必须与控件等高，Vuetify 的 align-items:center 才能把数字和单位垂直居中。 */
.activity-interval-field :deep(.v-field__input) {
  min-height: var(--size-list-action);
  padding-block: 0;
  align-items: center;
  color: var(--ink);
  font-size: var(--text-setting);
}

/* 「分钟」沿用学习计划表单的淡灰辅助色，字号与输入数字一致。 */
.activity-interval-field :deep(.stacked-number-input .v-text-field__suffix) {
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  opacity: 1;
}

.activity-interval-field :deep(.v-number-input__control .v-btn) {
  color: var(--color-today-muted);
}

.activity-button.v-btn {
  flex: none;
  min-inline-size: 96px;
  block-size: var(--size-list-action);
  padding-inline: var(--space-4);
  border-radius: var(--shape-small);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

/* 启停是状态卡里的主动作，比列表内的小按钮略大一号。 */
.activity-button.activity-start-button.v-btn {
  min-inline-size: 120px;
  block-size: 44px;
  padding-inline: var(--space-5);
  font-size: var(--text-title);
}

.activity-primary.v-btn {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.activity-primary.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.activity-secondary.v-btn {
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
}

.activity-secondary.v-btn:enabled:hover {
  background: var(--surface-action-hover);
}

.activity-primary.v-btn:disabled,
.activity-secondary.v-btn:disabled {
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
  opacity: 0.72;
}

.activity-save-button.v-btn:disabled :deep(.v-btn__overlay) {
  background: var(--surface-app);
  opacity: 0.25;
}

.activity-button.v-btn:enabled:hover:not(:active):not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.activity-save-button.v-btn {
  flex: none;
  margin-inline-start: auto;
}

.activity-records-card {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 260px;
  padding: var(--space-4) var(--space-6) var(--space-5);
}

.activity-records-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.activity-records-title {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
}

.activity-records-title h2 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.activity-records-count {
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.activity-records-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: auto;
}

.activity-record-button.v-btn {
  margin-inline-start: var(--space-2);
}

.activity-date-trigger.v-btn {
  block-size: var(--size-list-action);
  padding-inline: var(--space-3);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-accent);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-transform: none;
  letter-spacing: 0;
}

.activity-date-trigger.v-btn:hover {
  background: var(--surface-action-hover);
}

.activity-date-trigger.v-btn:hover:not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}

.activity-records-list {
  flex: 1 1 auto;
  /* 无记录时列表仍保留一定高度，卡片不会塌成标题加一行。 */
  min-height: 160px;
  margin-top: var(--space-3);
  overflow-y: auto;
  scrollbar-width: none;
}

.activity-records-list::-webkit-scrollbar {
  display: none;
}

.activity-record-row {
  position: relative;
  display: grid;
  grid-template-columns: 52px 20px minmax(0, 1fr);
  align-items: stretch;
  padding-block: var(--space-3);
}

/* 分隔线只从正文列开始，左侧时间列与中间时间线保持连续不被切断。 */
.activity-record-row + .activity-record-row::before {
  content: "";
  position: absolute;
  top: 0;
  left: calc(52px + 20px + var(--space-2));
  right: 0;
  height: 1px;
  background: var(--outline-today);
}

.activity-record-time {
  color: var(--color-today-muted);
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
}

.activity-record-timeline {
  position: relative;
  display: flex;
  justify-content: center;
}

/* 上下各越过一行的内边距，使相邻行的时间线连成一条。 */
.activity-record-timeline::before {
  content: "";
  position: absolute;
  top: calc(-1 * var(--space-3) - 1px);
  bottom: calc(-1 * var(--space-3) - 1px);
  width: 1px;
  background: var(--outline-today);
}

.activity-record-row:first-child .activity-record-timeline::before {
  top: 10px;
}

.activity-record-row:last-child .activity-record-timeline::before {
  bottom: calc(100% - 10px);
}

.activity-record-dot {
  position: relative;
  z-index: 1;
  margin-top: 6px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-today-progress);
  outline: 3px solid var(--surface-app);
}

.activity-record-content {
  min-width: 0;
  padding-inline-start: var(--space-2);
  color: var(--ink);
  font-size: var(--text-setting);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.activity-record-empty {
  margin: var(--space-4) 0 var(--space-2);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

@media (max-width: 900px) {
  .activity-status-actions {
    gap: var(--space-3);
  }
}
</style>
