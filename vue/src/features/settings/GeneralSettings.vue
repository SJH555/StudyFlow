<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useSettingsStore } from "../../stores/settings";
import SimpleOptionMenu from "../../shared/SimpleOptionMenu.vue";
import packageInfo from "../../../package.json";

const appVersion = packageInfo.version;
const settingsStore = useSettingsStore();
const {
  autostartEnabled,
  autostartBusy,
  ringtoneVolume,
  startupWindow,
  closeBehavior,
} = storeToRefs(settingsStore);
const { toggleAutostart, setRingtoneVolume } = settingsStore;

const startupOptions = [
  { title: "显示窗口", value: "show" },
  { title: "驻留托盘", value: "tray" },
];
const closeOptions = [
  { title: "最小化到托盘", value: "tray" },
  { title: "退出应用", value: "quit" },
];
</script>

<template>
  <section class="settings-section" aria-labelledby="settings-startup-title">
    <h2 id="settings-startup-title" class="settings-outside-title">启动与窗口</h2>
    <div class="settings-card">
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>开机后自动启动</strong>
          <small>开机后自动运行 StudyFlow。</small>
        </div>
        <div class="settings-row-actions">
          <VSwitch
            :model-value="autostartEnabled"
            class="study-form-switch"
            inset
            hide-details
            :loading="autostartBusy"
            :disabled="autostartBusy"
            aria-label="开机后自动启动"
            @update:model-value="toggleAutostart"
          />
        </div>
      </div>
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>启动时</strong>
          <small>选择 StudyFlow 启动后的窗口状态。</small>
        </div>
        <div class="settings-row-actions">
          <SimpleOptionMenu
            v-model="startupWindow"
            :options="startupOptions"
            label="启动时窗口状态"
          />
        </div>
      </div>
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>点击窗口 × 时</strong>
          <small>设置关闭按钮的行为。</small>
        </div>
        <div class="settings-row-actions">
          <SimpleOptionMenu
            v-model="closeBehavior"
            :options="closeOptions"
            label="点击窗口关闭按钮时的行为"
          />
        </div>
      </div>
    </div>
  </section>

  <section class="settings-section" aria-labelledby="settings-sound-title">
    <h2 id="settings-sound-title" class="settings-outside-title">提醒声音</h2>
    <div class="settings-card">
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>铃声大小</strong>
          <small>拖动立即生效，0 为静音。</small>
        </div>
        <div class="settings-volume-control">
          <VIcon
            :icon="
              ringtoneVolume === 0
                ? 'mdi-volume-off'
                : ringtoneVolume < 50
                  ? 'mdi-volume-low'
                  : 'mdi-volume-high'
            "
            size="small"
            aria-hidden="true"
          />
          <VSlider
            :model-value="ringtoneVolume"
            :min="0"
            :max="100"
            :step="1"
            color="#4982CB"
            hide-details
            aria-label="铃声大小"
            @update:model-value="setRingtoneVolume"
          />
          <span class="settings-volume-value">{{ ringtoneVolume }}</span>
        </div>
      </div>
    </div>
  </section>

  <section class="settings-section" aria-labelledby="settings-app-title">
    <h2 id="settings-app-title" class="settings-outside-title">应用信息</h2>
    <div class="settings-card">
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>学习时区</strong>
          <small>计划、提醒和统计使用北京时间</small>
        </div>
        <span class="settings-readonly-value">北京时间（UTC+08:00）</span>
      </div>
      <div class="settings-row">
        <div class="settings-row-copy">
          <strong>版本信息</strong>
          <small>当前安装的 StudyFlow 版本</small>
        </div>
        <span class="settings-readonly-value">v{{ appVersion }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.settings-volume-control {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-3);
  inline-size: 280px;
  color: var(--color-today-muted);
}

.settings-volume-control :deep(.v-slider) {
  flex: 1 1 auto;
  min-inline-size: 0;
}

.settings-volume-value {
  flex: none;
  min-inline-size: 28px;
  color: var(--ink);
  font-size: var(--text-setting);
  font-variant-numeric: tabular-nums;
  text-align: end;
}

@media (max-width: 1000px) {
  .settings-volume-control {
    inline-size: 200px;
  }
}
</style>
