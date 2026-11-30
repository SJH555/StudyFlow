<script setup lang="ts">
defineProps<{ icon: string; tone?: "primary" | "amber" | "warning" }>();
</script>

<template>
  <span class="record-badge" :class="tone && `record-badge--${tone}`">
    <VIcon :icon="icon" size="12" />
    <slot />
  </span>
</template>

<style scoped>
.record-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgb(var(--v-theme-directory-status));
  color: rgb(var(--v-theme-on-directory-status));
  font-size: 11px;
  font-weight: 400;
  line-height: 1.6;
  white-space: nowrap;
  vertical-align: middle;
}

.record-badge--primary {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.record-badge--amber {
  background: var(--surface-subject-stop);
}

.record-badge--warning {
  background: var(--surface-finish-confirm);
  color: var(--color-finish-confirm);
}
</style>
