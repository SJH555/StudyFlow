<script setup lang="ts">
import { watch } from "vue";
import { storeToRefs } from "pinia";
import { Clipboard } from "@wailsio/runtime";
import { useSettingsStore } from "../../stores/settings";
import { useAppStore } from "../../stores/app";
import SettingsPath from "../../shared/SettingsPath.vue";

const settingsStore = useSettingsStore();
const appStore = useAppStore();
const { logFiles, logDirectory, selectedLog, logContent } = storeToRefs(settingsStore);
const { showLogs, openLog } = settingsStore;

// 载入日志后默认查看最新一份，保证右栏直接展示正文。
watch(
  logFiles,
  (files) => {
    if (
      files.length &&
      (!selectedLog.value || !files.some((file) => file.name === selectedLog.value))
    )
      void openLog(files[0].name);
  },
  { immediate: true },
);

async function copyContent() {
  if (!logContent.value) return;
  try {
    await Clipboard.SetText(logContent.value);
    appStore.notifyTop("已复制当前日志内容");
  } catch {
    try {
      await navigator.clipboard.writeText(logContent.value);
      appStore.notifyTop("已复制当前日志内容");
    } catch (error) {
      appStore.setError(error);
    }
  }
}
</script>

<template>
  <section class="settings-section" aria-labelledby="settings-logs-title">
    <div class="settings-log-heading">
      <div class="settings-log-heading-copy">
        <h2 id="settings-logs-title">错误与崩溃日志</h2>
        <small>按日期保存，保留最近 7 天</small>
      </div>
      <div class="settings-log-heading-actions">
        <VIcon icon="mdi-folder-outline" size="small" aria-hidden="true" />
        <SettingsPath class="settings-log-path" :value="logDirectory" label="日志目录" />
        <VBtn
          class="settings-primary"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-refresh"
          @click="showLogs(true)"
        >刷新</VBtn>
      </div>
    </div>

    <div class="settings-card settings-log-frame">
      <template v-if="logFiles.length">
        <div class="settings-log-list" role="list" aria-label="日志文件">
          <button
            v-for="file in logFiles"
            :key="file.name"
            type="button"
            role="listitem"
            class="settings-log-file"
            :class="{ 'is-selected': file.name === selectedLog }"
            :aria-pressed="file.name === selectedLog"
            @click="openLog(file.name)"
          >{{ file.name }}</button>
        </div>
        <div class="settings-log-detail">
          <div class="settings-log-detail-bar">
            <VBtn
              class="settings-ghost settings-log-copy"
              variant="outlined"
              rounded="lg"
              icon="mdi-content-copy"
              :disabled="!logContent"
              aria-label="复制日志内容"
              @click="copyContent"
            />
          </div>
          <pre class="settings-log-content settings-mono" data-copyable>{{ logContent }}</pre>
        </div>
      </template>
      <p v-else class="settings-log-empty">最近没有错误日志</p>
    </div>
  </section>
</template>

<style scoped>
.settings-log-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding-inline-start: var(--space-2);
}

.settings-log-heading-copy {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.settings-log-heading-copy h2 {
  margin: 0;
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: var(--weight-strong);
}

.settings-log-heading-copy small {
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.settings-log-heading-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
  color: var(--color-today-muted);
}

.settings-log-path {
  max-inline-size: 320px;
}

.settings-log-frame {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  block-size: min(560px, calc(100dvh - 260px));
  min-block-size: 420px;
  overflow: hidden;
}

.settings-log-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  border-inline-end: 1px solid var(--outline-today);
}

.settings-log-list::-webkit-scrollbar {
  display: none;
}

.settings-log-file {
  display: block;
  inline-size: 100%;
  padding: var(--space-3) var(--space-4);
  border: 0;
  border-block-end: 1px solid var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
  font-size: var(--text-setting);
  text-align: start;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-log-file:hover {
  background: var(--surface-action-hover);
}

.settings-log-file.is-selected {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-weight: var(--weight-medium);
}

.settings-log-detail {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  min-block-size: 0;
}

.settings-log-detail-bar {
  display: flex;
  flex: none;
  justify-content: flex-end;
  padding: var(--space-3) var(--space-4);
}

.settings-log-content {
  flex: 1 1 auto;
  min-block-size: 0;
  margin: 0;
  padding: 0 var(--space-4) var(--space-4);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  color: var(--ink);
  font-size: var(--text-body);
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

.settings-log-content::-webkit-scrollbar {
  display: none;
}

.settings-log-empty {
  grid-column: 1 / -1;
  align-self: center;
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  text-align: center;
}

@media (max-width: 1000px) {
  .settings-log-frame {
    grid-template-columns: 170px minmax(0, 1fr);
  }

  .settings-log-path {
    max-inline-size: 200px;
  }
}
</style>
