<script setup lang="ts">
import { onUnmounted, watch } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useWindowFrame } from "../window/useWindowFrame";

const appStore = useAppStore();
const { topNotice, noticeId, noticeTone, focusMode } = storeToRefs(appStore);
const { windowsTitlebar, windowsMaximised } = useWindowFrame(appStore.setError);

const icons = {
  info: "mdi-information-outline",
  success: "mdi-check-circle-outline",
  error: "mdi-alert-circle-outline",
} as const;

let dismissTimer: ReturnType<typeof setTimeout> | undefined;
watch(noticeId, (id) => {
  clearTimeout(dismissTimer);
  if (topNotice.value) {
    dismissTimer = setTimeout(() => appStore.clearTopNotice(id), noticeTone.value === "error" ? 5000 : 4500);
  }
});
onUnmounted(() => clearTimeout(dismissTimer));
</script>

<template>
  <Teleport to="body">
  <div
    v-if="topNotice"
    :key="noticeId"
    :class="[
      'app-top-snackbar',
      windowsTitlebar && !focusMode ? 'windows-top-snackbar' : '',
      windowsMaximised ? 'windows-top-snackbar-maximised' : '',
    ]"
    role="status"
    aria-live="polite"
  >
    <div class="app-top-snackbar-wrapper">
      <VIcon :icon="icons[noticeTone]" size="small" class="app-top-snackbar-icon" aria-hidden="true" />
      <span>{{ topNotice }}</span>
    </div>
  </div>
  </Teleport>
</template>

<style scoped>
.app-top-snackbar {
  position: fixed;
  z-index: 9999;
  inset-block-start: 8px;
  inset-inline-start: 50%;
  transform: translateX(-50%);
  pointer-events: none;
}

.app-top-snackbar-wrapper {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  max-width: min(420px, calc(100vw - var(--space-4) * 2));
  padding: var(--space-3) var(--space-4);
  background: var(--surface-action-hover);
  color: var(--ink);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  box-shadow: var(--elevation-notice);
  font-weight: var(--weight-medium);
  overflow-wrap: anywhere;
}

.app-top-snackbar-icon {
  flex: none;
  color: var(--color-today-accent);
}

</style>
