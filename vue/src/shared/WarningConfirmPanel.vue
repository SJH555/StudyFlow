<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";

const props = defineProps<{
  title: string;
  titleId?: string;
  noticeId?: string;
  cancelId?: string;
  cancelLabel: string;
  confirmLabel: string;
  busy?: boolean;
  autofocusConfirm?: boolean;
}>();

defineEmits<{ cancel: []; confirm: [event: MouseEvent] }>();

// 需要回车直接确认的弹窗，打开时把焦点交给确认按钮。
const submitButton = ref<{ $el?: HTMLElement } | null>(null);
onMounted(async () => {
  if (!props.autofocusConfirm) return;
  await nextTick();
  submitButton.value?.$el?.focus();
});
</script>

<template>
  <div class="modal warning-confirm-panel dialog-action-panel">
    <div class="dialog-action-layout">
      <div class="dialog-action-body">
        <h2 :id="titleId">{{ title }}</h2>
        <div
          :id="noticeId"
          class="warning-confirm-copy"
          :aria-live="noticeId ? 'polite' : undefined"
        >
          <slot />
        </div>
      </div>
      <div class="dialog-action-footer">
        <VBtn
          :id="cancelId"
          class="warning-confirm-cancel"
          variant="outlined"
          rounded="lg"
          :disabled="busy"
          @click="$emit('cancel')"
        >{{ cancelLabel }}</VBtn>
        <VBtn
          ref="submitButton"
          class="warning-confirm-submit"
          variant="flat"
          rounded="lg"
          :disabled="busy"
          :loading="busy"
          @click="$emit('confirm', $event)"
          @keydown.enter="$event.repeat && $event.preventDefault()"
        >{{ confirmLabel }}</VBtn>
      </div>
    </div>
  </div>
</template>

<style scoped>
.warning-confirm-panel {
  background: var(--surface-app);
}

.warning-confirm-copy {
  display: grid;
  gap: var(--space-2);
  margin-block-start: var(--space-3);
  color: var(--ink);
  font-size: var(--text-setting);
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.warning-confirm-copy :slotted(p) {
  margin: 0;
}

.warning-confirm-panel .warning-confirm-cancel.v-btn {
  border-color: var(--outline-today);
  background: var(--surface-app);
  color: var(--color-finish-continue);
}

.warning-confirm-panel .warning-confirm-submit.v-btn {
  background: var(--surface-finish-confirm);
  color: var(--color-finish-confirm);
}

.warning-confirm-panel .warning-confirm-submit.v-btn:enabled:hover {
  background: var(--surface-finish-confirm-hover);
}

.warning-confirm-panel .warning-confirm-submit.v-btn:enabled:hover:not(:active):not(:focus-visible) > :deep(.v-btn__overlay) {
  opacity: 0;
}
</style>
