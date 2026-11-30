<script setup lang="ts">
import DeleteConfirmDialog from "../../shared/DeleteConfirmDialog.vue";
import WarningConfirmPanel from "../../shared/WarningConfirmPanel.vue";
import { computed, watch } from "vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useSessionsStore } from "../../stores/sessions";
import { useReviewStore } from "../../stores/review";
import { useStatsStore } from "../../stores/stats";
import { useActiveLearning } from "./useActiveLearning";
import { clockLabel, time } from "../../shared/format";
const appStore = useAppStore();
const { focusMode } = storeToRefs(appStore);
const { exitFocus } = appStore;
const sessionsStore = useSessionsStore();
const {
  showFinishConfirm,
  deleteSessionTarget,
  deletingSession,
  pendingStartPlan,
  active,
} = storeToRefs(sessionsStore);
const { sessionSeconds, startPlanNow, stop, deleteSession } = sessionsStore;
const { countdownLeft, countdownPercent } = useActiveLearning();
const finishSeconds = computed(() =>
  active.value ? sessionSeconds(active.value) : 0,
);

watch(active, (session) => {
  if (!session && focusMode.value) exitFocus();
});

async function confirmFinish() {
  if (!(await stop())) return;
  void useReviewStore().checkDailyReview();
  if (appStore.page === "stats") {
    await useStatsStore().refreshStatsPage().catch(appStore.setError);
  }
}
</script>

<template>
  <div v-if="pendingStartPlan" class="modal-backdrop">
    <div class="modal plan-confirm">
      <h2>跳过前面的计划？</h2>
      <p>
        前面有计划时段尚未完成。仍要先学习“{{ pendingStartPlan.subject }}”吗？
      </p>
      <div class="confirm-actions">
        <button class="btn secondary" @click="pendingStartPlan = null">
          取消</button
        ><button
          class="btn primary"
          @click="pendingStartPlan && startPlanNow(pendingStartPlan)"
        >
          确认开始
        </button>
      </div>
    </div>
  </div>
  <div v-if="showFinishConfirm" class="modal-backdrop">
    <WarningConfirmPanel
      title="结束本次学习？"
      cancel-label="继续学习"
      confirm-label="确认结束"
      autofocus-confirm
      @cancel="showFinishConfirm = false"
      @confirm="confirmFinish"
    >
      <p class="finish-confirm-time">你已学习 {{ clockLabel(finishSeconds) }}</p>
      <p v-if="finishSeconds < 600">不足 10 分钟，结束后不计入学习记录。</p>
      <p v-else>结束后会保存本次学习记录。</p>
    </WarningConfirmPanel>
  </div>
  <div v-if="focusMode && active" class="focus-overlay" @keydown.esc.stop="exitFocus">
    <div class="focus-content">
      <div
        class="focus-ring"
        :style="{
          '--countdown-elapsed': countdownPercent + '%',
        }"
      >
        <div class="focus-ring-inner">
          <small>剩余时间</small
          ><strong>{{ clockLabel(countdownLeft) }}</strong>
        </div>
      </div>
      <button @click="exitFocus">退出倒计时</button>
    </div>
  </div>
  <DeleteConfirmDialog
    :open="!!deleteSessionTarget"
    title="删除学习记录？"
    :busy="deletingSession"
    @cancel="deleteSessionTarget = null"
    @confirm="deleteSession"
  >
    <p v-if="deleteSessionTarget?.endAt">
      {{ time(deleteSessionTarget.startAt) }}–{{ time(deleteSessionTarget.endAt) }} ·
      <strong>{{ deleteSessionTarget.subject }}</strong>
    </p>
  </DeleteConfirmDialog>
</template>

<style scoped>
.finish-confirm-time {
  color: var(--color-today-muted);
  font-variant-numeric: tabular-nums;
}

.focus-overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: var(--surface-app);
  color: var(--ink);
  display: grid;
  place-items: center;
  overflow: auto;
  padding: var(--space-4);
}
.focus-content {
  display: grid;
  justify-items: center;
  gap: 28px;
}
.focus-ring {
  width: min(62vw, 70vh, 440px);
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: conic-gradient(
    var(--surface-today-progress-track) var(--countdown-elapsed),
    var(--color-today-progress) 0
  );
  box-shadow: var(--elevation-today-ring);
}
.focus-ring-inner {
  width: 90%;
  height: 90%;
  background: var(--surface-app);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.focus-ring-inner small {
  font-size: 17px;
  color: var(--color-today-muted);
}
.focus-ring-inner strong {
  font-size: clamp(24px, min(8vw, 13vh), 90px);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.focus-content > button {
  border: 1px solid var(--outline-today);
  background: var(--surface-today-button);
  color: var(--color-today-accent);
  border-radius: var(--shape-small);
  padding: var(--space-3) var(--space-5);
  font-size: var(--text-setting);
  cursor: pointer;
}
</style>
