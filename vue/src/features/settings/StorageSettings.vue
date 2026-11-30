<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useSettingsStore } from "../../stores/settings";
import SettingsPath from "../../shared/SettingsPath.vue";
import BackupFiles from "./BackupFiles.vue";

const settingsStore = useSettingsStore();
const { dataDirectory, backupDirectory, backupEnabled } = storeToRefs(settingsStore);
const { chooseDataDirectory, toggleAutoBackup } = settingsStore;
</script>

<template>
  <section class="settings-section" aria-labelledby="settings-storage-title">
    <h2 id="settings-storage-title" class="settings-outside-title">
      存储位置 <small>数据库与备份会一起迁移。</small>
    </h2>
    <div class="settings-card">
      <div class="settings-row settings-storage-row">
        <div class="settings-row-copy"><strong>数据目录</strong></div>
        <SettingsPath class="settings-storage-path" :value="dataDirectory" label="数据目录" />
        <VBtn
          class="settings-primary"
          variant="flat"
          rounded="lg"
          @click="chooseDataDirectory"
        >选择目录</VBtn>
      </div>
      <div class="settings-row settings-storage-row">
        <div class="settings-row-copy"><strong>备份目录</strong></div>
        <SettingsPath class="settings-storage-path" :value="backupDirectory" label="备份目录" />
        <span class="settings-storage-spacer" aria-hidden="true"></span>
      </div>
    </div>
  </section>

  <section class="settings-card" aria-labelledby="settings-backup-title">
    <div class="settings-row">
      <div class="settings-row-copy">
        <strong id="settings-backup-title">自动备份</strong>
        <small>开启后立即备份一次，此后每隔 2 天备份；每份保留 2 天。</small>
      </div>
      <div class="settings-row-actions">
        <VSwitch
          :model-value="backupEnabled"
          class="study-form-switch"
          inset
          hide-details
          aria-label="自动备份"
          @update:model-value="toggleAutoBackup"
        />
      </div>
    </div>
  </section>

  <BackupFiles />
</template>

<style scoped>
.settings-storage-row {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr) auto;
  gap: var(--space-4);
  min-block-size: 56px;
}

.settings-storage-path {
  min-inline-size: 0;
}

.settings-storage-spacer {
  inline-size: 88px;
}

@media (max-width: 1000px) {
  .settings-storage-row {
    grid-template-columns: 96px minmax(0, 1fr) auto;
  }
}
</style>
