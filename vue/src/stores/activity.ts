import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { Window } from "@wailsio/runtime";
import { api, type Activity } from "../api";
import { parseDateKey } from "../shared/format";
import { useAppStore } from "./app";
import { useSettingsStore } from "./settings";

// 学习活动：活动记录与提醒的所有者，负责活动记录、提醒弹窗交互与提醒时间/间隔设置。
export const useActivityStore = defineStore("activity", () => {
  const appStore = useAppStore();
  const settingsStore = useSettingsStore();

  const activities = ref<Activity[]>([]);
  let activityLoadSequence = 0;
  const activityModalWasOpen = ref(false);
  const activityDraftBeforeReminder = ref<string | null>(null);
  const activityText = ref("");
  const activitySaving = ref(false);
  const reminderActive = ref(false);
  const activityEnabled = ref(false);
  const activitySettingsSaving = ref(false);
  const activityIntervalInput = ref("30");
  const activityStartHour = ref("09");
  const activityStartMinute = ref("00");
  const activitySkipRest = ref(false);
  // 提醒提交后是否自动收起窗口，避免用户学习时被弹出的窗口抢走焦点。
  const activityAutoHide = ref(false);
  const activityDateMenu = ref(false);
  const showActivity = ref(false);

  const activityIntervalNumber = computed({
    get: () => Number(activityIntervalInput.value) || null,
    set: (value: number | null) => {
      activityIntervalInput.value = value == null ? "" : String(value);
    },
  });

  const activitySettingsDirty = computed(
    () =>
      `${activityStartHour.value}:${activityStartMinute.value}` !==
        (settingsStore.settings.activityStartTime || "09:00") ||
      activityIntervalInput.value.trim() !==
        (settingsStore.settings.activityInterval || "30") ||
      activitySkipRest.value !==
        (settingsStore.settings.activitySkipRest === "1") ||
      activityAutoHide.value !==
        (settingsStore.settings.activityAutoHideAfterRecord === "1"),
  );

  // 保存按钮的可用条件，校验规则与 saveActivitySchedule 保持一致。
  const activitySettingsValid = computed(() => {
    const raw = activityIntervalInput.value.trim();
    const interval = Number(raw);
    const start = `${activityStartHour.value}:${activityStartMinute.value}`;
    return (
      /^\d+$/.test(raw) &&
      Number.isSafeInteger(interval) &&
      interval >= 1 &&
      interval <= 1440 &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(start)
    );
  });

  // 与后端 ReminderDue 对齐：从已保存的开始时间起每 interval 分钟触发一次，
  // 当天触发点用尽后回到次日开始时间。跳过休息只影响是否弹窗，不改变触发序列。
  const nextActivityReminder = computed(() => {
    if (!activityEnabled.value) return "";
    const config = settingsStore.settings;
    const interval = Number(config.activityInterval || "30");
    const start = config.activityStartTime || "09:00";
    const parts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(start);
    if (!parts || !Number.isSafeInteger(interval) || interval < 1 || interval > 1440)
      return "";
    const startMinutes = Number(parts[1]) * 60 + Number(parts[2]);
    const now = new Date(appStore.now);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const clock = (minutes: number) =>
      `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    if (currentMinutes < startMinutes) return start;
    const steps = Math.floor((currentMinutes - startMinutes) / interval) + 1;
    const nextMinutes = startMinutes + steps * interval;
    return nextMinutes > 1439 ? `次日 ${clock(startMinutes)}` : clock(nextMinutes);
  });

  // 启动加载设置后回填表单与开关。
  function applySettings() {
    activityEnabled.value =
      settingsStore.settings.activityReminderEnabled === "1";
    activityIntervalInput.value =
      settingsStore.settings.activityInterval || "30";
    activitySkipRest.value = settingsStore.settings.activitySkipRest === "1";
    activityAutoHide.value =
      settingsStore.settings.activityAutoHideAfterRecord === "1";
    const reminderStart = settingsStore.settings.activityStartTime || "09:00";
    activityStartHour.value = reminderStart.slice(0, 2);
    activityStartMinute.value = reminderStart.slice(3, 5);
  }

  // 按日期拉取活动记录（启动加载/日期切换时由编排方调用）。
  async function fetchForDate(d: string) {
    const sequence = ++activityLoadSequence;
    const rows = await api.activities(d);
    // 日期切换和保存后的刷新共用顺序，避免迟到结果覆盖当前列表。
    if (sequence === activityLoadSequence && d === appStore.selectedDate) {
      activities.value = rows;
    }
    return rows;
  }

  // 提醒打断时暂存正在编辑的内容，结束后再恢复原状态。
  function beginActivityReminder() {
    if (reminderActive.value) return;
    activityModalWasOpen.value = showActivity.value;
    if (showActivity.value)
      activityDraftBeforeReminder.value = activityText.value;
    activityText.value = "";
    reminderActive.value = true;
  }

  function finishActivityReminder() {
    reminderActive.value = false;
    showActivity.value = activityModalWasOpen.value;
    activityText.value = activityDraftBeforeReminder.value || "";
    activityModalWasOpen.value = false;
    activityDraftBeforeReminder.value = null;
  }

  async function dismissActivityReminder() {
    await appStore.stopReminderSound();
    finishActivityReminder();
  }

  function openActivity() {
    reminderActive.value = false;
    activityText.value = "";
    showActivity.value = true;
  }

  async function addActivity() {
    if (activitySaving.value) return;
    const content = activityText.value.trim();
    if (!content) {
      appStore.notifyTop("请填写当前活动");
      return;
    }
    const fromReminder = reminderActive.value;
    activitySaving.value = true;
    try {
      if (fromReminder) await appStore.stopReminderSound();
      await api.addActivity(content);
      if (fromReminder) {
        finishActivityReminder();
      } else {
        showActivity.value = false;
        if (reminderActive.value) {
          activityModalWasOpen.value = false;
          activityDraftBeforeReminder.value = null;
        } else {
          activityText.value = "";
        }
      }
      await fetchForDate(appStore.selectedDate);
      // 行为由已保存的设置驱动，未点「保存设置」的草稿不生效；手动「记录此刻」不收起窗口。
      if (fromReminder && settingsStore.settings.activityAutoHideAfterRecord === "1")
        await Window.Hide();
    } catch (e) {
      appStore.setError(e);
    } finally {
      activitySaving.value = false;
    }
  }

  async function saveActivitySchedule(enable = activityEnabled.value, fromToggle = false) {
    if (activitySettingsSaving.value) return;
    const interval = Number(activityIntervalInput.value.trim());
    // 1440 为一天分钟数，作为提醒间隔上限。
    if (
      !/^\d+$/.test(activityIntervalInput.value.trim()) ||
      !Number.isSafeInteger(interval) ||
      interval < 1 ||
      interval > 1440
    ) {
      appStore.notifyTop("提醒间隔请输入 1 到 1440 之间的整数分钟");
      return;
    }
    const start = activityStartHour.value + ":" + activityStartMinute.value;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)) {
      appStore.notifyTop("请选择有效的提醒开始时间");
      return;
    }
    activitySettingsSaving.value = true;
    const saved = {
      activityStartTime: start,
      activityInterval: String(interval),
      activityReminderEnabled: enable ? "1" : "0",
      activitySkipRest: activitySkipRest.value ? "1" : "0",
      activityAutoHideAfterRecord: activityAutoHide.value ? "1" : "0",
    };
    try {
      await api.saveSettings(saved);
      Object.assign(settingsStore.settings, saved);
      activityEnabled.value = enable;
      activityIntervalInput.value = String(interval);
      appStore.notifyTop(fromToggle ? "活动提醒已开启" : "活动提醒设置已保存");
    } catch (e) {
      appStore.setError(e);
    } finally {
      activitySettingsSaving.value = false;
    }
  }

  async function toggleActivityReminder() {
    if (activitySettingsSaving.value) return;
    if (activityEnabled.value) {
      try {
        await api.saveSettings({ activityReminderEnabled: "0" });
        settingsStore.settings.activityReminderEnabled = "0";
        activityEnabled.value = false;
        appStore.notifyTop("活动提醒已关闭");
      } catch (e) {
        appStore.setError(e);
      }
    } else await saveActivitySchedule(true, true);
  }

  function pickActivityDate(value: unknown) {
    const day = parseDateKey(value);
    if (day) {
      appStore.selectedDate = day;
      activityDateMenu.value = false;
    }
  }

  return {
    activities,
    activityModalWasOpen,
    activityDraftBeforeReminder,
    activityText,
    activitySaving,
    reminderActive,
    activityEnabled,
    activitySettingsSaving,
    activityIntervalInput,
    activityStartHour,
    activityStartMinute,
    activitySkipRest,
    activityAutoHide,
    activityDateMenu,
    showActivity,
    activityIntervalNumber,
    activitySettingsDirty,
    activitySettingsValid,
    nextActivityReminder,
    applySettings,
    fetchForDate,
    beginActivityReminder,
    finishActivityReminder,
    dismissActivityReminder,
    openActivity,
    addActivity,
    saveActivitySchedule,
    toggleActivityReminder,
    pickActivityDate,
  };
});
