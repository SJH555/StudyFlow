<script setup lang="ts">
withDefaults(
  defineProps<{
    min?: number;
    suffix?: string;
    density?: "default" | "comfortable" | "compact";
  }>(),
  { min: 1, density: "comfortable" },
);
const value = defineModel<number | null>({ required: true });
</script>

<template>
  <VNumberInput
    v-model="value"
    class="stacked-number-input"
    :suffix="suffix"
    variant="outlined"
    :density="density"
    control-variant="stacked"
    :min="min"
    hide-details="auto"
  />
</template>

<style scoped>
.stacked-number-input {
  min-width: 0;
  font-weight: 400;
}

.stacked-number-input :deep(.v-field) {
  --v-input-control-height: var(--stacked-number-height, var(--size-field));
}

.stacked-number-input.v-input--disabled :deep(.v-field) {
  background: var(--surface-learning-action-neutral);
  color: var(--color-today-muted);
}

.stacked-number-input :deep(.v-text-field__suffix) {
  color: var(--color-today-muted);
}

@supports (field-sizing: content) {
  .stacked-number-input :deep(input) {
    field-sizing: content;
    flex: 0 1 auto;
    min-width: calc(var(--v-field-padding-start) + 1ch);
  }
}
</style>
