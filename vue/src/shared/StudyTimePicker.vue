<script setup lang="ts">
import { hourOptions, minuteOptions } from "./constants";

withDefaults(
  defineProps<{
    label: string;
    disabled?: boolean;
    menuLocation?: "bottom start" | "bottom center";
  }>(),
  { menuLocation: "bottom start" },
);
const hour = defineModel<string>("hour", { required: true });
const minute = defineModel<string>("minute", { required: true });
const columns = [
  { label: "小时", value: hour, options: hourOptions },
  { label: "分钟", value: minute, options: minuteOptions },
];
const offsets = [-2, -1, 0, 1, 2];

function optionAt(column: typeof columns[number], offset: number) {
  const count = column.options.length;
  return column.options[(Number(column.value.value) + offset + count) % count];
}

function shift(column: typeof columns[number], offset: number) {
  column.value.value = optionAt(column, offset).value;
}

function wheel(column: typeof columns[number], event: WheelEvent) {
  if (event.deltaY) shift(column, Math.sign(event.deltaY));
}
</script>

<template>
  <VMenu :location="menuLocation" :offset="6" :close-on-content-click="false">
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        class="plan-time-trigger"
        :disabled="disabled"
        variant="outlined"
        :aria-label="`${label} ${hour}:${minute}`"
        append-icon="mdi-menu-down"
      >{{ hour }}:{{ minute }}</VBtn>
    </template>
    <div class="plan-time-wheel" role="group" :aria-label="label">
      <div
        v-for="column in columns"
        :key="column.label"
        class="plan-time-column"
        tabindex="0"
        role="spinbutton"
        :aria-label="label + column.label"
        :aria-valuemin="0"
        :aria-valuemax="column.options.length - 1"
        :aria-valuenow="Number(column.value.value)"
        @wheel.prevent.stop="wheel(column, $event)"
        @keydown.up.prevent="shift(column, -1)"
        @keydown.down.prevent="shift(column, 1)"
      >
        <button
          v-for="offset in offsets"
          :key="offset"
          type="button"
          tabindex="-1"
          :class="{ 'wheel-current': offset === 0 }"
          @click="shift(column, offset)"
        >{{ optionAt(column, offset).title }}</button>
      </div>
    </div>
  </VMenu>
</template>

<style scoped>
.plan-time-trigger.v-btn {
  inline-size: 100%;
  min-inline-size: 0;
  block-size: var(--size-field);
  display: flex;
  justify-content: space-between;
  padding-inline: var(--space-3);
  border-color: var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
  font-size: var(--text-title);
  font-weight: 400;
  letter-spacing: 0.06em;
  padding-inline-start: clamp(16px, 2vw, 26px);
}

.plan-time-trigger :deep(.v-btn__content) {
  justify-content: flex-start;
}

.plan-time-trigger :deep(.v-btn__append) {
  margin-inline: 0;
  color: var(--color-today-muted);
}

.plan-time-wheel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  min-inline-size: 184px;
  padding: var(--space-2);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-notice);
  font-variant-numeric: tabular-nums;
}

.plan-time-column {
  display: grid;
}

.plan-time-column:focus-visible {
  outline: 2px solid var(--color-today-accent);
  border-radius: var(--shape-small);
}

.plan-time-column button {
  block-size: calc(2 * var(--space-4));
  border-radius: var(--shape-small);
  color: var(--color-today-muted);
  font-size: var(--text-setting);
}

.plan-time-column .wheel-current {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}
</style>
