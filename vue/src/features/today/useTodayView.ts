import { computed } from "vue";
import { useAppStore } from "../../stores/app";
import { usePlansStore } from "../../stores/plans";
import { useSessionsStore } from "../../stores/sessions";
import { plannedStudyMinutes } from "../../shared/format";

// 今日页视图状态：计划时长与尚未开始的时段倒计时。
export function useTodayView() {
  const appStore = useAppStore();
  const plansStore = usePlansStore();
  const sessionsStore = useSessionsStore();

  // 计划总时长（所选日期当天，今日页上即今日）。
  const plannedMinutes = computed(() =>
    plansStore.currentPlans.reduce((n, p) => n + plannedStudyMinutes(p), 0),
  );

  // 尚未学习或已经结束本次学习时，都提示当前计划还剩多久。
  const unstartedPlanRemainingSeconds = computed(() => {
    const plan = plansStore.currentPlan;
    if (!plan || sessionsStore.active) {
      return null;
    }

    const scheduledStart = new Date(appStore.now);
    const [hour, minute] = plan.startTime.split(":").map(Number);
    scheduledStart.setHours(hour, minute, 0, 0);
    if (scheduledStart.getTime() > appStore.now) {
      scheduledStart.setDate(scheduledStart.getDate() - 1);
    }
    const scheduledEnd = scheduledStart.getTime() + plan.duration * 60_000;
    return Math.max(0, Math.floor((scheduledEnd - appStore.now) / 1000));
  });

  return { plannedMinutes, unstartedPlanRemainingSeconds };
}
