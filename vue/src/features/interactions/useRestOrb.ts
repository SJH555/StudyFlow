import { onMounted, onUnmounted, ref, watch, type Ref } from "vue";

// ä¼æ¯åççä½ç½®å¨åºç¨ä¼è¯åä¿çï¼ä¸é¡µé¢æ»å¨ç¬ç«ã
export function useRestOrb(orb: Ref<HTMLElement | null>, page: Ref<string>) {
  const position = ref({ x: 0, y: 0 });
  let placedByUser = false;
  let drag: { id: number; x: number; y: number } | null = null;

  function clampPosition(x: number, y: number) {
    if (!orb.value) return { x, y };
    const { width, height } = orb.value.getBoundingClientRect();
    const inset = 8;
    const titlebarBottom = document.querySelector(".windows-titlebar")?.getBoundingClientRect().bottom ?? 0;
    const viewport = document.documentElement;
    const maxX = Math.max(0, viewport.clientWidth - width);
    const maxY = Math.max(0, viewport.clientHeight - height);
    return {
      x: Math.max(Math.min(inset, maxX), Math.min(Math.max(0, maxX - inset), x)),
      y: Math.max(Math.min(titlebarBottom + inset, maxY), Math.min(Math.max(0, maxY - inset), y)),
    };
  }

  function findInitialPosition() {
    if (!orb.value) return position.value;
    const { width, height } = orb.value.getBoundingClientRect();
    const card = document.querySelector(".today-content .learning-card");
    if (!card) return clampPosition(window.innerWidth - width - 16, 220);

    const area = card.getBoundingClientRect();
    const gap = 12;
    const occupied = [
      ...Array.from(card.querySelectorAll(".learning-actions, .learning-timer, .pause-day"), (el) =>
        el.getBoundingClientRect(),
      ),
      ...Array.from(card.querySelectorAll(".learning-info > *"), (el) => {
        // ç¨å®éæå­åºåï¼ç­æ é¢å³ä¾§ççç½ä¹å¯æ¾åçã
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      }),
    ];
    const preferredX = area.left + (area.width - width) / 2;
    const preferredY = area.top + (area.height - height) / 2;
    const xs = [preferredX, area.left + gap, area.right - width - gap];
    const ys = [preferredY, area.top + gap, area.bottom - height - gap];
    for (const rect of occupied) {
      xs.push(rect.left - width - gap, rect.right + gap);
      ys.push(rect.top - height - gap, rect.bottom + gap);
    }
    let nearest = Infinity;
    let candidate: { x: number; y: number } | undefined;
    for (const x of xs) {
      for (const y of ys) {
        if (x < area.left + gap || x + width > area.right - gap ||
            y < area.top + gap || y + height > area.bottom - gap) continue;
        const overlaps = occupied.some((r) =>
          x < r.right + gap && x + width + gap > r.left &&
          y < r.bottom + gap && y + height + gap > r.top,
        );
        if (overlaps) continue;
        const distance = Math.hypot(x - preferredX, y - preferredY);
        if (distance < nearest) {
          nearest = distance;
          candidate = { x, y };
        }
      }
    }
    return candidate
      ? clampPosition(candidate.x, candidate.y)
      : clampPosition(area.right - width - gap, area.bottom + gap);
  }

  function updatePosition() {
    if (!orb.value) return;
    const { x, y } = position.value;
    position.value = placedByUser || drag ? clampPosition(x, y) : findInitialPosition();
  }

  function clearDrag() {
    drag = null;
    document.body.classList.remove("rest-orb-dragging");
  }

  watch([orb, page], ([element]) => {
    if (!element) clearDrag();
    else updatePosition();
  }, { flush: "post" });

  onMounted(() => window.addEventListener("resize", updatePosition));
  onUnmounted(() => {
    window.removeEventListener("resize", updatePosition);
    clearDrag();
  });

  function beginRestDrag(event: PointerEvent) {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    drag = { id: event.pointerId, x: event.clientX - position.value.x, y: event.clientY - position.value.y };
    document.body.classList.add("rest-orb-dragging");
    document.getSelection()?.removeAllRanges();
    orb.value?.setPointerCapture(event.pointerId);
  }

  function moveRestDrag(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    event.preventDefault();
    position.value = clampPosition(event.clientX - drag.x, event.clientY - drag.y);
    placedByUser = true;
  }

  function endRestDrag(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    clearDrag();
    if (orb.value?.hasPointerCapture(event.pointerId)) orb.value.releasePointerCapture(event.pointerId);
  }

  return { position, beginRestDrag, moveRestDrag, endRestDrag };
}
