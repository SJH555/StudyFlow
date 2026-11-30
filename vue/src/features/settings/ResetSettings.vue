<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useSettingsStore } from "../../stores/settings";

const settingsStore = useSettingsStore();
const { resetTableList, resetTarget } = storeToRefs(settingsStore);
</script>

<template>
  <section class="settings-section" aria-label="重置数据">
    <div class="settings-reset-warning">
      <VIcon icon="mdi-alert-outline" size="small" aria-hidden="true" />
      <strong>永久删除后无法撤销</strong>
      <span>学习项目仍关联计划或学习记录时，需先处理对应关联数据。</span>
    </div>

    <div class="settings-card">
      <div
        v-for="table in resetTableList"
        :key="table.name"
        class="settings-row settings-reset-row"
      >
        <div class="settings-row-copy">
          <strong>{{ table.label }}</strong>
          <small class="settings-mono">{{ table.name }}</small>
        </div>
        <div class="settings-row-actions">
          <span class="settings-reset-count">{{ table.count }} 条</span>
          <button
            type="button"
            class="settings-reset-delete"
            :disabled="table.count === 0"
            :aria-label="`永久删除${table.label}`"
            @click="resetTarget = table"
          >永久删除</button>
        </div>
      </div>
      <p v-if="!resetTableList.length" class="settings-reset-empty">没有可重置的数据表</p>
    </div>
  </section>
</template>

<style scoped>
.settings-reset-warning {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-inline-start: var(--space-2);
  color: var(--color-finish-confirm);
}

.settings-reset-warning strong {
  color: var(--ink);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
}

.settings-reset-warning span {
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.settings-reset-row {
  min-block-size: 58px;
}

.settings-reset-count {
  min-inline-size: 48px;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.settings-reset-delete {
  min-inline-size: 88px;
  padding: 0 var(--space-3);
  border: 0;
  background: transparent;
  color: var(--color-finish-confirm);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  text-align: end;
}

.settings-reset-delete:enabled:hover {
  text-decoration: underline;
}

.settings-reset-delete:disabled {
  color: var(--color-today-muted);
  opacity: 1;
  cursor: not-allowed;
}

.settings-reset-empty {
  margin: 0;
  padding: var(--space-5);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  text-align: center;
}
</style>
