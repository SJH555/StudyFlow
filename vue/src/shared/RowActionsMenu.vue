<script setup lang="ts">
defineProps<{
  triggerId: string;
  label: string;
  primaryIcon?: string;
  primaryLabel?: string;
  dangerIcon?: string;
  dangerLabel?: string;
  triggerText?: string;
  modelValue?: string;
  choices?: { value: string; title: string; icon: string }[];
}>();

defineEmits<{ primary: []; danger: []; select: [value: string] }>();
</script>

<template>
  <VMenu location="bottom end" :offset="6" content-class="row-actions-menu-overlay">
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        :id="triggerId"
        class="row-action-trigger"
        :class="{ 'row-action-trigger-choice': triggerText }"
        :icon="!triggerText"
        :append-icon="triggerText ? 'mdi-chevron-down' : undefined"
        variant="outlined"
        rounded="lg"
        :aria-label="label"
      >
        <VIcon v-if="!triggerText" icon="mdi-dots-horizontal" />
        <template v-else>{{ triggerText }}</template>
      </VBtn>
    </template>
    <VList
      class="row-actions-menu"
      :class="{ 'row-actions-menu-choice': choices?.length }"
      role="menu"
      :aria-labelledby="triggerId"
      density="compact"
      rounded="lg"
    >
      <template v-if="choices?.length">
        <VListItem
          v-for="choice in choices"
          :key="choice.value"
          role="menuitemradio"
          :aria-checked="modelValue === choice.value"
          :prepend-icon="choice.icon"
          :title="choice.title"
          :active="modelValue === choice.value"
          @click="$emit('select', choice.value)"
        />
      </template>
      <template v-else>
        <VListItem
          v-if="primaryLabel"
          role="menuitem"
          :prepend-icon="primaryIcon"
          :title="primaryLabel"
          @click="$emit('primary')"
        />
        <VListItem
          v-if="dangerLabel"
          class="row-action-danger"
          role="menuitem"
          :prepend-icon="dangerIcon"
          :title="dangerLabel"
          @click="$emit('danger')"
        />
      </template>
    </VList>
  </VMenu>
</template>

<style scoped>
.row-action-trigger.v-btn {
  inline-size: calc(var(--size-list-action) + var(--space-1));
  block-size: var(--size-list-action);
  border-color: var(--outline-today);
  color: var(--ink);
}

.row-action-trigger-choice.v-btn {
  inline-size: 148px;
  justify-content: space-between;
  padding-inline: var(--space-3);
  font-size: var(--text-setting);
  font-weight: var(--weight-medium);
  letter-spacing: normal;
  text-transform: none;
}

.row-actions-menu .row-action-danger {
  color: var(--color-finish-confirm);
}

.row-actions-menu.v-list[role="menu"] {
  --row-menu-arrow-size: var(--space-2);
  position: relative;
  inline-size: 128px;
  overflow: visible;
  padding: var(--space-1);
  border: 1px solid var(--outline-today);
  color: var(--ink);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: 0 4px 12px color-mix(in srgb, var(--ink) 14%, transparent);
}

.row-actions-menu-choice.v-list[role="menu"] {
  inline-size: 180px;
}

.row-actions-menu-choice .v-list-item--active {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.row-actions-menu::before {
  content: "";
  position: absolute;
  inset-block-start: 0;
  inset-inline-end: calc((var(--size-list-action) + var(--space-1) - var(--row-menu-arrow-size)) / 2 - 1px);
  inline-size: var(--row-menu-arrow-size);
  block-size: var(--row-menu-arrow-size);
  transform: translateY(-50%) rotate(45deg);
  border-block-start: 1px solid var(--outline-today);
  border-inline-start: 1px solid var(--outline-today);
  background: var(--surface-app);
  pointer-events: none;
}

.row-actions-menu-choice::before {
  inset-inline-end: calc((148px - var(--row-menu-arrow-size)) / 2 - 1px);
}

:global(.row-actions-menu-overlay[style*="--v-overlay-anchor-origin: top"] .row-actions-menu::before) {
  inset-block-start: 100%;
  transform: translateY(-50%) rotate(225deg);
}

.row-actions-menu .v-list-item {
  min-block-size: calc(2 * var(--space-4));
  padding-inline: calc((var(--space-2) + var(--space-3)) / 2);
  border-radius: 5px !important;
}

.row-actions-menu .v-list-item + .v-list-item {
  margin-block-start: calc(var(--space-1) / 2);
}

.row-actions-menu .v-list-item:first-child:hover:not(.v-list-item--disabled) {
  background: var(--surface-action-hover);
}

.row-actions-menu :deep(.v-list-item__prepend .v-icon) {
  font-size: var(--text-title);
  opacity: 1;
}

.row-actions-menu .row-action-danger :deep(.mdi-delete-outline) {
  scale: 1.15;
}

.row-actions-menu :deep(.v-list-item__prepend .v-list-item__spacer) {
  width: var(--space-2);
}

.row-actions-menu :deep(.v-list-item-title) {
  font-size: var(--text-setting);
}

.row-actions-menu .row-action-danger:hover:not(.v-list-item--disabled) {
  background: var(--surface-finish-confirm);
}

.row-actions-menu .v-list-item:hover :deep(.v-list-item__overlay) {
  opacity: 0;
}
</style>
