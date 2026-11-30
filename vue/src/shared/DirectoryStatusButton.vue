<script setup lang="ts">
defineProps<{ enabled: boolean; undo?: boolean }>();
</script>

<template>
  <VBtn
    class="directory-status-button"
    :class="{ 'directory-stop': enabled && !undo }"
    :prepend-icon="undo ? 'mdi-undo' : enabled ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
    variant="flat"
    size="small"
    rounded="lg"
  >
    {{ undo ? "撤销" : enabled ? "停用" : "启用" }}
  </VBtn>
</template>

<style scoped>
.directory-status-button.v-btn {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  font-size: var(--text-small);
  font-weight: var(--weight-medium);
}
.directory-status-button.directory-stop {
  background: var(--surface-subject-stop);
  color: rgb(var(--v-theme-on-directory-status));
}
.directory-status-button:enabled:not(.directory-stop):hover {
  background: var(--surface-action-hover);
}
.directory-status-button:enabled:hover:not(:active):not(:focus-visible) :deep(.v-btn__overlay) {
  opacity: 0;
}
</style>
