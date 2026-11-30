<script setup lang="ts">
import { useId } from "vue";
import WarningConfirmPanel from "./WarningConfirmPanel.vue";

defineProps<{
  open: boolean;
  title: string;
  busy?: boolean;
}>();

const emit = defineEmits<{ cancel: []; confirm: [] }>();
const titleId = useId();
const noticeId = useId();
const cancelId = useId();

function focusCancel() {
  document.getElementById(cancelId)?.focus({ preventScroll: true });
}

function confirm(event: MouseEvent) {
  if (event.detail < 2) emit("confirm");
}
</script>

<template>
  <VDialog
    :model-value="open"
    max-width="430"
    :persistent="busy"
    :aria-labelledby="titleId"
    :aria-describedby="noticeId"
    scrim="#24232c"
    :opacity="0.44"
    @after-enter="focusCancel"
    @update:model-value="!$event && $emit('cancel')"
  >
    <WarningConfirmPanel
      class="delete-confirm-dialog"
      :title="title"
      :title-id="titleId"
      :notice-id="noticeId"
      :cancel-id="cancelId"
      :busy="busy"
      cancel-label="取消"
      confirm-label="确认删除"
      @cancel="$emit('cancel')"
      @confirm="confirm"
    >
      <slot />
    </WarningConfirmPanel>
  </VDialog>
</template>

<style scoped>
.delete-confirm-dialog :deep(.dialog-action-footer > .v-btn) {
  font-weight: 400;
}
</style>
