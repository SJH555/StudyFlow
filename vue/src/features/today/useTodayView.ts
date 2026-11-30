import { computed } from "vue";
import { useAppStore } from "../../stores/app";
import { usePlansStore } from "../../stores/plans";
import { useSessionsStore } from "../../stores/sessions";
import { plannedStudyMinutes } from "../../shared/format";

// 今日页视图状态：统一学习卡与安排列表的会话状态，并汇总计划学习时长。
export type TodayLearningState = "ready" | "running" | "paused";

export function useTodayView() {
  const appStore = useAppStore();
  const plansStore = usePlansStore();
  const sessionsStore = useSessionsStore();

  const plannedMinutes = computed(() =>
    plansStore.currentPlans.reduce((n, p) => n + plannedStudyMinutes(p), 0),
  );

  const displayPlan = computed(() => {
    const { currentPlan, nextTodayPlan, todayPlans } = plansStore;
    return currentPlan ?? nextTodayPlan ?? todayPlans[todayPlans.length - 1];
  });

  const scheduledSecondsLeft = computed(() => {
    const { currentPlanSlot, todayPlans } = plansStore;
    if (currentPlanSlot)
      return Math.max(0, Math.floor((currentPlanSlot.endAt - appStore.now) / 1000));
    const now = new Date(appStore.now);
    const nextPlanEnd = todayPlans
      .map((plan) => {
        const [hour, minute] = plan.startTime.split(":").map(Number);
        const start = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hour,
          minute,
        );
        return start.getTime() + plan.duration * 60_000;
      })
      .find((endAt) => endAt > appStore.now);
    return nextPlanEnd === undefined
      ? 0
      : Math.floor((nextPlanEnd - appStore.now) / 1000);
  });

  const currentLearning = computed(() => {
    const session = sessionsStore.active;
    const state: TodayLearningState = !session
      ? "ready"
      : session.pausedAt || sessionsStore.todayPaused
        ? "paused"
        : "running";
    // 提前开始或跨时段学习时，列表跟随会话绑定的计划。
    const planId = session ? session.planId : plansStore.currentPlan?.id;
    return { planId, state };
  });

  return { plannedMinutes, displayPlan, currentLearning, scheduledSecondsLeft };
}
