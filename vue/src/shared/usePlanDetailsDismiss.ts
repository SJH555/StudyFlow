// 在非模态时段详情外点击或移走键盘焦点时收起详情，并保留新焦点。
import { watch, type Ref } from "vue";

export function usePlanDetailsDismiss(
  activeId: Ref<number | null>,
  drawer: Ref<HTMLElement | null>,
  dismiss: () => void,
) {
  watch(activeId, (id, _, onCleanup) => {
    if (id === null) return;

    function dismissOutside(event: Event) {
      if (activeId.value === null) return;
      if (event.target instanceof Node && drawer.value?.contains(event.target)) return;
      dismiss();
    }

    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("focusin", dismissOutside, true);
    onCleanup(() => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("focusin", dismissOutside, true);
    });
  }, { flush: "post" });
}
