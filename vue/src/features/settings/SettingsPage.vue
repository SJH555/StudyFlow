<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useSettingsStore } from "../../stores/settings";
import SectionTabs from "../../shared/SectionTabs.vue";
import GeneralSettings from "./GeneralSettings.vue";
import StorageSettings from "./StorageSettings.vue";
import LogSettings from "./LogSettings.vue";
import ResetSettings from "./ResetSettings.vue";

const settingsStore = useSettingsStore();
const { settingsTab } = storeToRefs(settingsStore);
const {
  showGeneral,
  showLogs,
  showResetTables,
} = settingsStore;

const navigationItems = [
  { key: "general", title: "常规" },
  { key: "storage", title: "数据与备份" },
  { key: "logs", title: "日志" },
  { key: "reset", title: "重置数据" },
] as const;

// 四页共用同一组件实例；切换时沿用各自原有的加载逻辑。
const activeTab = computed({
  get: () => settingsTab.value,
  set: (key: string) => {
    if (key === "general") void showGeneral();
    else if (key === "logs") void showLogs();
    else if (key === "reset") void showResetTables();
    else settingsTab.value = "storage";
  },
});
</script>

<template>
  <VApp class="settings-app section-app">
    <div class="settings-page">
      <div class="settings-tabs-bar">
        <SectionTabs
          v-model="activeTab"
          :items="navigationItems"
          label="设置分类"
        />
      </div>
      <div class="settings-page-body">
        <GeneralSettings v-if="settingsTab === 'general'" />
        <StorageSettings v-else-if="settingsTab === 'storage'" />
        <LogSettings v-else-if="settingsTab === 'logs'" />
        <ResetSettings v-else />
      </div>
    </div>
  </VApp>
</template>

<style scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-inline-size: 0;
}

.settings-tabs-bar {
  border-block-end: 1px solid var(--outline-today);
}

.settings-page-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-inline-size: 0;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-inline-size: 0;
}
</style>
