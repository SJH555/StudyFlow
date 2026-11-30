import { computed, ref, watch, type Ref } from "vue";
import type { DailyReview } from "../../api";
import { dateKey } from "../../shared/format";

const weekdayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function parseDay(day: string) {
  return new Date(day + "T12:00:00");
}

// 月/日都补零，范围标签在周/月切换时长度恒定，控件不会往里缩。
export function shortDay(day: string) {
  const date = parseDay(day);
  return `${String(date.getMonth() + 1).padStart(2, "0")}月${String(date.getDate()).padStart(2, "0")}日`;
}

export function dayWithWeekday(day: string) {
  return `${shortDay(day)} ${weekdayNames[parseDay(day).getDay()]}`;
}

function startOfWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

// 每日检查结果视图：周/月范围与选中日期均派生自现有检查历史，不改动数据本身。
export function useReviewResults(history: Ref<DailyReview[]>) {
  const latest = history.value[0]?.day ?? dateKey(new Date());
  const periodMode = ref<"week" | "month">("week");
  const anchor = ref(parseDay(latest));
  const selectedDay = ref<string | null>(latest);

  const range = computed(() => {
    if (periodMode.value === "week") {
      const start = startOfWeek(anchor.value);
      return { start: dateKey(start), end: dateKey(addDays(start, 6)) };
    }
    const year = anchor.value.getFullYear();
    const month = anchor.value.getMonth();
    return {
      start: dateKey(new Date(year, month, 1, 12)),
      end: dateKey(new Date(year, month + 1, 0, 12)),
    };
  });

  // 周、月都用同一格式，切换时按钮宽度不变。
  const rangeLabel = computed(
    () => `${shortDay(range.value.start)}–${shortDay(range.value.end)}`,
  );

  const visibleReviews = computed(() =>
    history.value.filter(
      (review) => review.day >= range.value.start && review.day <= range.value.end,
    ),
  );

  // 月视图按周分组，周视图保持单组。
  const groups = computed(() => {
    if (periodMode.value !== "month")
      return [{ label: "", reviews: visibleReviews.value }];
    const weeks = new Map<string, DailyReview[]>();
    for (const review of visibleReviews.value) {
      const week = dateKey(startOfWeek(parseDay(review.day)));
      weeks.set(week, [...(weeks.get(week) ?? []), review]);
    }
    return [...weeks].map(([start, reviews]) => ({
      label: `${shortDay(start)} 起`,
      reviews,
    }));
  });

  const selectedReview = computed(
    () =>
      visibleReviews.value.find((review) => review.day === selectedDay.value) ??
      null,
  );

  const hasVisibleResults = computed(() => visibleReviews.value.length > 0);

  function keepSelection() {
    if (!visibleReviews.value.some((review) => review.day === selectedDay.value))
      selectedDay.value = visibleReviews.value[0]?.day ?? null;
  }

  watch(visibleReviews, keepSelection);

  // 历史记录刷新后默认定位到最近一次已完成的检查。
  watch(
    () => history.value[0]?.day ?? null,
    (day) => {
      if (!day || !selectedDay.value) return;
      if (!history.value.some((review) => review.day === selectedDay.value)) {
        selectedDay.value = day;
        anchor.value = parseDay(day);
      }
    },
  );

  function setPeriod(mode: "week" | "month") {
    periodMode.value = mode;
    keepSelection();
  }

  function shiftRange(delta: number) {
    anchor.value =
      periodMode.value === "week"
        ? addDays(anchor.value, delta * 7)
        : new Date(
            anchor.value.getFullYear(),
            anchor.value.getMonth() + delta,
            1,
            12,
          );
    keepSelection();
  }

  function jumpToDate(day: string) {
    anchor.value = parseDay(day);
    keepSelection();
  }

  function selectDay(day: string) {
    selectedDay.value = day;
  }

  return {
    periodMode,
    anchor,
    selectedDay,
    range,
    rangeLabel,
    visibleReviews,
    groups,
    selectedReview,
    hasVisibleResults,
    setPeriod,
    shiftRange,
    jumpToDate,
    selectDay,
  };
}
