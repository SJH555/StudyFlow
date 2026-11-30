<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { api, type DailyPlanHistory } from "../../api";
import { dateKey } from "../../shared/format";
import { useAppStore } from "../../stores/app";
import { usePlansStore } from "../../stores/plans";
import { useSessionsStore } from "../../stores/sessions";
const appStore = useAppStore();
const plansStore = usePlansStore();
const sessionsStore = useSessionsStore();
const {
  showTaskReminder,
  taskReminderEnded,
  showBreakReminder,
  showBreakExhausted,
  breakReminderSubject,
  todayPaused,
} = storeToRefs(sessionsStore);
const { dismissTaskReminder, finishBreakReminder } = sessionsStore;

// 提醒用的当前计划与下一次计划（未暂停时取当前计划；向后找最近一次开始）。
const reminderCurrentPlan = computed(() =>
  todayPaused.value ? undefined : plansStore.currentPlan,
);

const futurePlans = ref<Record<string, DailyPlanHistory>>({});
watch(showTaskReminder, async (open, _, onCleanup) => {
  if (!open) return;
  let cancelled = false;
  onCleanup(() => { cancelled = true; });
  futurePlans.value = {};
  const now = new Date(appStore.now);
  const days = Array.from({ length: 7 }, (_, index) =>
    dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + index + 1, 12)),
  );
  try {
    const result = await api.planDays(days);
    if (!cancelled) futurePlans.value = result;
  } catch (error) {
    if (!cancelled) appStore.setError(error);
  }
});

const nextReminderPlan = computed(() => {
  const current = new Date(appStore.now);
  // 向后最多找 7 天（含今天共 8 天），足以覆盖任意每周重复计划的下一次开始。
  for (let offset = 0; offset < 8; offset++) {
    if (offset === 0 && todayPaused.value) continue;
    const day = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + offset,
    );
    const weekday = day.getDay();
    const candidates = (offset === 0 ? plansStore.plans : futurePlans.value[dateKey(day)]?.plans ?? [])
      .filter(
        (p) => p.active && p.weekdays.split(",").map(Number).includes(weekday),
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (const p of candidates) {
      const [hour, minute] = p.startTime.split(":").map(Number);
      const start = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hour,
        minute,
      );
      if (start.getTime() > appStore.now) return { plan: p, start };
    }
  }
  return null;
});

const nextReminderTime = computed(() => {
  const next = nextReminderPlan.value;
  if (!next) return "";
  const sameDay = dateKey(next.start) === dateKey(new Date(appStore.now));
  const time = next.start.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (sameDay) return `${time} 开始`;
  const day = next.start.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
  });
  return `${day} ${time} 开始`;
});
</script>

<template>
  <div v-if="showBreakExhausted" class="modal-backdrop">
    <div class="modal plan-confirm">
      <h2>休息时间已用完</h2>
      <p>本次学习计划的休息额度已经用完，请继续学习或结束本次学习。</p>
      <button
        class="btn primary modal-submit"
        @click="showBreakExhausted = false"
      >
        知道了
      </button>
    </div>
  </div>
  <div v-if="showBreakReminder" class="modal-backdrop">
    <div
      class="modal reminder-dialog dialog-action-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-reminder-title"
    >
      <div class="dialog-action-layout">
        <div class="dialog-action-body">
          <h2 id="break-reminder-title" class="reminder-title">休息时间结束</h2>
          <p class="reminder-note break-reminder-copy">
            {{ breakReminderSubject }} 可以继续学习了
          </p>
        </div>
        <div class="dialog-action-footer">
          <VBtn class="dialog-action-secondary" variant="outlined" rounded="lg" @click="finishBreakReminder(false)">
            稍后继续
          </VBtn>
          <VBtn class="dialog-action-primary" variant="flat" rounded="lg" @click="finishBreakReminder(true)">
            继续学习
          </VBtn>
        </div>
      </div>
    </div>
  </div>
  <VDialog
    :model-value="showTaskReminder"
    max-width="430"
    :z-index="2300"
    aria-labelledby="task-reminder-title"
    @update:model-value="!$event && dismissTaskReminder()"
  >
    <VCard v-if="showTaskReminder" class="reminder-dialog dialog-action-panel" rounded="xl">
      <div class="dialog-action-layout">
        <div class="dialog-action-body">
          <h2 id="task-reminder-title" class="reminder-title">
            {{ taskReminderEnded ? "学习时段已结束" : "学习计划提醒" }}
          </h2>
          <template v-if="taskReminderEnded">
            <h3 class="reminder-task-name reminder-ended-name">{{ taskReminderEnded.name }}</h3>
            <p class="reminder-note">
              {{ taskReminderEnded.saved ? "本次学习已计入学习记录。" : "本次不足 10 分钟，未计入学习记录。" }}
            </p>
            <VDivider class="reminder-divider" />
          </template>
          <template v-if="reminderCurrentPlan">
            <div class="reminder-plan">
              <h3 class="reminder-task-name">{{ reminderCurrentPlan.subject }}</h3>
              <span class="reminder-note reminder-plan-time">现在可开始</span>
            </div>
          </template>
          <template v-else-if="nextReminderPlan">
            <p class="reminder-note">下一项</p>
            <div class="reminder-plan">
              <h3 class="reminder-task-name">{{ nextReminderPlan.plan.subject }}</h3>
              <time class="reminder-note reminder-plan-time" :datetime="nextReminderPlan.start.toISOString()">
                {{ nextReminderTime }}
              </time>
            </div>
          </template>
          <p v-else class="reminder-note">当前没有正在进行的学习计划。</p>
        </div>
        <div class="dialog-action-footer">
          <VBtn class="dialog-action-primary" variant="flat" rounded="lg" @click="dismissTaskReminder">
            知道了
          </VBtn>
        </div>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.modal-submit {
  width: 100%;
  margin-top: 24px;
}

.reminder-dialog {
  background: var(--surface-app);
  color: var(--ink);
}

.reminder-title,
.modal .reminder-title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-heading);
  font-weight: var(--weight-strong);
}

.reminder-note.break-reminder-copy {
  color: var(--ink);
  overflow-wrap: anywhere;
}

.reminder-task-name {
  margin: 0;
  font-size: var(--text-setting);
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.reminder-ended-name {
  margin-block-end: var(--space-1);
}

.reminder-note {
  margin: 0;
  color: var(--color-today-muted);
  font-size: var(--text-setting);
  line-height: 1.6;
}

.reminder-divider {
  margin-block: var(--space-4);
  border-color: var(--outline-today);
  opacity: 1;
}

.reminder-plan {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.reminder-plan-time {
  font-size: var(--text-setting);
  font-variant-numeric: tabular-nums;
}
</style>
