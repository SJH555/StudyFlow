<script setup lang="ts">
defineProps<{ note: string }>();
</script>

<template>
  <span v-if="note.trim()" class="plan-note-preview" @dblclick.stop>
    <svg class="plan-note-outline" aria-hidden="true" focusable="false">
      <rect />
    </svg>
    {{ note }}
  </span>
</template>

<style scoped>
.plan-note-preview {
  position: relative;
  flex: 0 1 auto;
  min-inline-size: 0;
  block-size: var(--space-6);
  padding-inline: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--shape-small);
  color: var(--ink);
  font-size: var(--text-small);
  font-weight: 400;
  line-height: calc(var(--space-6) - 2px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plan-note-outline {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
}

.plan-note-outline rect {
  x: 0.5px;
  y: 0.5px;
  width: calc(100% - 1px);
  height: calc(100% - 1px);
  rx: calc(var(--shape-small) - 1px);
  fill: none;
  stroke: currentColor;
  stroke-width: 1px;
  /* 让圆点沿整条圆角路径等距排列。 */
  stroke-linecap: round;
  stroke-dasharray: 0 2.5px;
}
</style>
