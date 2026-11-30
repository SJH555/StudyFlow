import { computed, ref, watch } from "vue";
import type { ManualPlanConflict, Session, Subject } from "../../api";

// 手动记录草稿：表单字段，弹窗与页面共享，应用生命周期内保留，由业务模块封装。
const manualDate = ref("");
const manualSubjects = ref<Subject[]>([]);
const manualSubjectsLoading = ref(false);
const manualSaving = ref(false);
const manualSubject = ref(0);
const manualStartHour = ref("09");
const manualStartMinute = ref("00");
const manualEndHour = ref("10");
const manualEndMinute = ref("00");
const showManual = ref(false);
const manualNote = ref("");
const editingRecord = ref<Session | null>(null);
const recordDayMs = 86_400_000;

function parseStudyTimestamp(value: string) {
  return Date.parse(/[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}+08:00`);
}

function recordClock(timestamp: string) {
  // 学习记录按上海自然日归档，编辑值与保存时的 +08:00 使用同一时区。
  const millis = parseStudyTimestamp(timestamp);
  if (!Number.isFinite(millis)) return null;
  const local = new Date(millis + 8 * 3_600_000).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

const originalInterval = computed(() => {
  const record = editingRecord.value;
  if (!record?.endAt) return null;
  const start = recordClock(record.startAt);
  const end = recordClock(record.endAt);
  if (!start || !end) return null;
  return { start, end, days: (Date.parse(end.date) - Date.parse(start.date)) / recordDayMs };
});
const manualStartClock = computed(() => `${manualStartHour.value}:${manualStartMinute.value}`);
const manualEndClock = computed(() => `${manualEndHour.value}:${manualEndMinute.value}`);
const manualEndDate = computed(() => {
  if (!manualDate.value) return "";
  const days = originalInterval.value?.days ?? 0;
  return new Date(Date.parse(manualDate.value) + days * recordDayMs).toISOString().slice(0, 10);
});
function inputTimestamp(day: string, clock: string) {
  const millis = Date.parse(`${day}T${clock}:00+08:00`);
  return Number.isFinite(millis) ? new Date(millis).toISOString() : "";
}

const manualStartAt = computed(() => {
  const original = originalInterval.value?.start;
  if (original?.date === manualDate.value && original.time === manualStartClock.value) {
    return editingRecord.value?.startAt ?? "";
  }
  return inputTimestamp(manualDate.value, manualStartClock.value);
});
const manualEndAt = computed(() => {
  const original = originalInterval.value?.end;
  if (original?.date === manualEndDate.value && original.time === manualEndClock.value) {
    return editingRecord.value?.endAt ?? "";
  }
  return inputTimestamp(manualEndDate.value, manualEndClock.value);
});
const keepsOriginalTimes = computed(() => editingRecord.value &&
  manualStartAt.value === editingRecord.value.startAt && manualEndAt.value === editingRecord.value.endAt);
const originalPauseSeconds = computed(() => {
  const row = editingRecord.value;
  if (row?.source !== "timer" || !row.endAt) return 0;
  const elapsed = Math.floor((parseStudyTimestamp(row.endAt) - parseStudyTimestamp(row.startAt)) / 1000);
  return Math.max(0, elapsed - row.duration);
});

const manualPlanConflict = ref<ManualPlanConflict | null>(null);

watch([
  showManual, manualDate, manualSubject, manualStartHour, manualStartMinute,
  manualEndHour, manualEndMinute,
], () => { manualPlanConflict.value = null; }, { flush: "sync" });
const intervalSeconds = computed(() => Math.floor((parseStudyTimestamp(manualEndAt.value) - parseStudyTimestamp(manualStartAt.value)) / 1000));
const studySeconds = computed(() => keepsOriginalTimes.value
  ? editingRecord.value?.duration ?? 0
  : intervalSeconds.value - originalPauseSeconds.value);
const manualDurationMinutes = computed(() => Math.max(0, Math.floor(studySeconds.value / 60) || 0));
const manualTimeError = computed(() => {
  if (!manualDate.value || keepsOriginalTimes.value) return "";
  if (!Number.isFinite(intervalSeconds.value) || intervalSeconds.value <= 0) return "结束时间必须晚于开始时间";
  return studySeconds.value < 600 ? "学习记录不能少于 10 分钟，请调整时间" : "";
});

export function useManualDraft() {
  return {
    manualDate,
    manualSubjects,
    manualSubjectsLoading,
    manualSaving,
    manualPlanConflict,
    manualSubject,
    manualStartHour,
    manualStartMinute,
    manualEndHour,
    manualEndMinute,
    showManual,
    manualNote,
    editingRecord,
    originalInterval,
    manualEndDate,
    manualStartAt,
    manualEndAt,
    manualDurationMinutes,
    manualTimeError,
  };
}
