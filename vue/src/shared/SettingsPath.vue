<script setup lang="ts">
import { Clipboard } from "@wailsio/runtime";
import { computed } from "vue";
import { useAppStore } from "../stores/app";
import ReadOnlyTextPreview from "./ReadOnlyTextPreview.vue";
import { activePreviewId } from "./readOnlyPreviewState";

const props = defineProps<{ value: string; label: string }>();
const appStore = useAppStore();
const previewOpen = computed(() => activePreviewId.value !== null);

// 复制当前行的原始路径，不使用截断后的显示文本。
async function copyPath() {
  if (!props.value) return;
  try {
    await Clipboard.SetText(props.value);
    appStore.notifyTop("已复制路径");
  } catch {
    try {
      await navigator.clipboard.writeText(props.value);
      appStore.notifyTop("已复制路径");
    } catch (error) {
      appStore.setError(error);
    }
  }
}
</script>

<template>
  <span class="settings-path">
    <ReadOnlyTextPreview
      class="settings-path-text"
      :text="value || '—'"
      kind="path"
      :label="label"
      placement="top"
      open-on="hover"
    />
    <span class="settings-path-copy-wrap" :class="{ 'is-preview-open': previewOpen }">
      <VBtn
        class="settings-path-copy"
        icon="mdi-content-copy"
        variant="text"
        size="small"
        :aria-label="`复制${label}路径`"
        @click="copyPath"
      />
      <span class="settings-path-popover" aria-hidden="true">
        <span>复制路径</span>
      </span>
    </span>
  </span>
</template>

<style scoped>
.settings-path {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
}

.settings-path-text {
  flex: 1 1 auto;
  min-inline-size: 0;
}

.settings-path-copy-wrap {
  position: relative;
  display: inline-flex;
  flex: none;
}

.settings-path-copy.v-btn {
  color: var(--color-today-muted);
}

.settings-path-popover {
  position: absolute;
  inset-block-end: calc(100% + 6px);
  inset-inline-end: 0;
  z-index: 20;
  inline-size: max-content;
  max-inline-size: min(420px, calc(100vw - 24px));
  padding: 8px 12px;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-notice);
  color: var(--color-today-muted);
  font-size: var(--text-small);
  opacity: 0;
  pointer-events: none;
  transform: translateY(4px);
  transition:
    opacity 150ms ease,
    transform 150ms ease;
}

.settings-path-copy-wrap:hover .settings-path-popover {
  opacity: 1;
  transform: translateY(0);
}

/* 全文浮层展开时不叠加悬停框。 */
.settings-path-copy-wrap.is-preview-open .settings-path-popover {
  opacity: 0;
}
</style>
