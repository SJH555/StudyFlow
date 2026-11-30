<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useSettingsStore } from "../../stores/settings";
import WarningConfirmPanel from "../../shared/WarningConfirmPanel.vue";

const settingsStore = useSettingsStore();
const { resetTarget, pendingDataDirectory } = storeToRefs(settingsStore);
const { confirmResetTable, saveDataDirectory } = settingsStore;

// 全局快捷键会阻止按钮的回车默认点击，这里显式接管确认操作。
function handleConfirmKeydown(event: KeyboardEvent) {
  if (event.key !== "Enter" || event.repeat || event.isComposing) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest(".warning-confirm-cancel")) return;
  event.preventDefault();
  void confirmResetTable();
}
</script>

<template>
  <div v-if="pendingDataDirectory" class="modal-backdrop">
    <div class="modal settings-migration-dialog" role="dialog" aria-modal="true">
      <h2>迁移学习数据？</h2>
      <p>
        将数据库和备份迁移到
        <span class="settings-mono">{{ pendingDataDirectory }}</span>。确认后立即执行迁移。
      </p>
      <div class="settings-migration-actions">
        <VBtn
          class="settings-ghost"
          variant="outlined"
          rounded="lg"
          @click="pendingDataDirectory = ''"
        >取消</VBtn>
        <VBtn
          class="settings-primary"
          variant="flat"
          rounded="lg"
          prepend-icon="mdi-folder-move-outline"
          @click="saveDataDirectory"
        >确认迁移</VBtn>
      </div>
    </div>
  </div>

  <div v-if="resetTarget" class="modal-backdrop">
    <WarningConfirmPanel
      class="settings-confirm-panel"
      title="永久删除数据？"
      cancel-label="取消"
      confirm-label="确认永久删除"
      autofocus-confirm
      @cancel="resetTarget = null"
      @confirm="confirmResetTable"
      @keydown="handleConfirmKeydown"
    >
      <p>将清空「{{ resetTarget.label }}」（{{ resetTarget.name }}）中的 {{ resetTarget.count }} 条数据。</p>
      <p>此操作无法撤销。学习项目仍关联计划或学习记录时，需先处理对应关联数据。</p>
    </WarningConfirmPanel>
  </div>
</template>

<style scoped>
.settings-migration-dialog {
  inline-size: min(430px, 100%);
  padding: var(--space-5);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  color: var(--ink);
}

.settings-migration-dialog h2 {
  color: var(--ink);
  font-size: var(--text-heading);
  font-weight: var(--weight-strong);
}

.settings-migration-dialog > p {
  margin: var(--space-3) 0 var(--space-5);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  line-height: 1.6;
}

.settings-migration-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

.settings-confirm-panel {
  inline-size: min(430px, 100%);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
}
</style>
