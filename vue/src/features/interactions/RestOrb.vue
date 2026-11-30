<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useRestOrb } from "./useRestOrb";
import { useActiveLearning } from "../sessions/useActiveLearning";

const orb = ref<HTMLElement | null>(null);
const { page } = storeToRefs(useAppStore());
const { position, beginRestDrag, moveRestDrag, endRestDrag } = useRestOrb(orb, page);
const { activeBreakPlan, breakLeftSeconds } = useActiveLearning();
const remaining = computed(() => {
  const seconds = breakLeftSeconds.value;
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secondsText = String(seconds % 60).padStart(2, "0");
  return `${minutesText}:${secondsText}`;
});
</script>

<template>
  <div
    v-if="activeBreakPlan"
    ref="orb"
    class="rest-orb"
    :style="{ left: position.x + 'px', top: position.y + 'px' }"
    role="status"
    title="拖动调整位置"
    @pointerdown="beginRestDrag"
    @pointermove="moveRestDrag"
    @pointerup="endRestDrag"
    @pointercancel="endRestDrag"
    @lostpointercapture="endRestDrag"
    @dragstart.prevent
  >
    <VIcon class="rest-orb-icon" icon="mdi-coffee-outline" :size="22" aria-hidden="true" />
    <span>{{ breakLeftSeconds === 0 ? "休息结束" : "休息中" }}</span>
    <strong>{{ remaining }}</strong>
  </div>
</template>

<style scoped>
.rest-orb {
  position: fixed;
  z-index: 15;
  width: var(--size-rest-orb);
  height: var(--size-rest-orb);
  border-radius: 50%;
  border: 1px solid var(--outline-rest-orb);
  background: var(--surface-rest-orb);
  color: var(--color-today-muted);
  box-shadow: var(--elevation-rest-orb);
  display: grid;
  align-content: center;
  justify-items: center;
  gap: var(--space-1);
  font-size: var(--text-small);
  line-height: 1;
  cursor: grab;
  touch-action: none;
  user-select: none;
  --wails-draggable: no-drag;
}

.rest-orb:active {
  cursor: grabbing;
}

.rest-orb-icon {
  color: var(--color-today-accent);
}

.rest-orb strong {
  margin-block-start: var(--space-1);
  color: var(--ink);
  font-size: var(--text-heading);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
</style>
