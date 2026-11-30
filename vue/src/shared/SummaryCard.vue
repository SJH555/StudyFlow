<script setup lang="ts">
defineProps<{
  label: string;
  icon: string;
  tone: "primary" | "warning" | "success" | "danger";
  tall?: boolean;
}>();
</script>

<template>
  <VCard
    tag="article"
    variant="flat"
    class="summary-card"
    :class="[`summary-card--${tone}`, { 'summary-card--tall': tall }]"
  >
    <div class="summary-card-content">
      <span>{{ label }}</span>
      <strong><slot /></strong>
      <small v-if="$slots.detail"><slot name="detail" /></small>
    </div>
    <span class="summary-card-icon" aria-hidden="true"><VIcon :icon="icon" /></span>
  </VCard>
</template>

<style scoped>
.summary-card.v-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-block-size: 88px;
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
}

.summary-card-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-self: stretch;
  gap: var(--space-3);
  min-inline-size: 0;
}

.summary-card-content > span,
.summary-card-content > small {
  color: var(--color-today-muted);
  font-size: var(--text-body);
}

.summary-card-content strong {
  color: var(--ink);
  font-size: var(--text-metric);
  font-weight: var(--weight-strong);
  line-height: 1;
}

.summary-card-icon {
  display: grid;
  place-items: center;
  flex: none;
  inline-size: 40px;
  block-size: 40px;
  border-radius: var(--shape-small);
  color: var(--summary-accent);
  background: var(--summary-icon-surface, color-mix(in srgb, var(--summary-accent) 12%, var(--surface-app)));
}

.summary-card-icon .v-icon {
  font-size: var(--text-heading);
}

.summary-card--primary {
  --summary-accent: var(--color-today-accent);
  --summary-icon-surface: var(--surface-today-button);
}

.summary-card--warning {
  --summary-accent: rgb(var(--v-theme-on-directory-status));
  --summary-icon-surface: var(--surface-subject-stop);
}

.summary-card--success {
  --summary-accent: rgb(var(--v-theme-success));
}

.summary-card--danger {
  --summary-accent: var(--color-finish-confirm);
  --summary-icon-surface: var(--surface-finish-confirm);
}
</style>
