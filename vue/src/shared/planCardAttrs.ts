import type { HTMLAttributes } from "vue";
import type { Plan } from "../api";

export function planCardAttrs(
  plan: Plan,
  openPlan: (id: number, opener: HTMLElement) => void,
): HTMLAttributes {
  function open(event: Event) {
    if (event.currentTarget instanceof HTMLElement) {
      openPlan(plan.id, event.currentTarget);
    }
  }

  return {
    tabindex: 0,
    role: "group",
    "aria-label": plan.subject,
    "aria-keyshortcuts": "Enter",
    onDblclick: open,
    onKeydown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.target !== event.currentTarget) return;
      event.preventDefault();
      if (!event.repeat) open(event);
    },
  };
}
