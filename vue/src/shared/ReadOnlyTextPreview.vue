<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useAttrs,
  useId,
  watch,
} from "vue";
import { activePreviewId } from "./readOnlyPreviewState";

// 组件有 Teleport 兄弟节点，关闭自动继承，把父级 class 等属性转发到触发文字上。
defineOptions({ inheritAttrs: false });
const attrs = useAttrs();

const props = withDefaults(
  defineProps<{
    text: string;
    kind: "text" | "path";
    label?: string;
    placement?: "top" | "bottom";
    openOn?: "click" | "hover";
  }>(),
  { placement: "bottom", openOn: "click" },
);

const id = useId();
const triggerEl = ref<HTMLElement | null>(null);
const overlayEl = ref<HTMLElement | null>(null);
const truncated = ref(false);
const overlayStyle = ref<Record<string, string>>({});
const openedAbove = ref(false);
const isOpen = computed(() => activePreviewId.value === id);

// 路径按目录分隔符切成片段，用 <wbr> 提供换行机会；wbr 不产生字符，复制仍是原文。
const pathParts = computed(() => {
  const parts: string[] = [];
  let current = "";
  for (const char of props.text) {
    current += char;
    if (char === "\\" || char === "/") {
      parts.push(current);
      current = "";
    }
  }
  if (current) parts.push(current);
  return parts.length ? parts : [""];
});

let resizeObserver: ResizeObserver | null = null;
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
// 鼠标从文字移到浮层要跨过 6px 间隙，留一点时间再关闭。
const hoverCloseDelay = 140;

function clearHoverTimer() {
  if (hoverTimer) clearTimeout(hoverTimer);
  hoverTimer = undefined;
}

function measure() {
  const element = triggerEl.value;
  if (!element) return;
  let clipped = element.scrollWidth > element.clientWidth + 1;
  // 兜底：省略号渲染后 scrollWidth 有时与内容宽度一致，用 Range 量文本真实宽度。
  if (!clipped && element.firstChild) {
    const range = document.createRange();
    range.selectNodeContents(element);
    clipped = range.getBoundingClientRect().width > element.clientWidth + 1;
  }
  truncated.value = clipped;
  if (isOpen.value) void position();
}

function close() {
  if (activePreviewId.value === id) activePreviewId.value = null;
}

function openPreview() {
  // 悬浮时重新测量：能完全展示就不弹，只有被截断才展开。
  measure();
  if (!truncated.value) return;
  activePreviewId.value = id;
}

function toggle() {
  if (props.openOn === "hover") return;
  // 点击时重新测量，避免布局变化后缓存值过期导致点不开。
  measure();
  if (!truncated.value) return;
  if (isOpen.value) close();
  else activePreviewId.value = id;
}

// 键盘仍可操作：Enter / 空格展开，Esc 收起。
function toggleKeyboard() {
  if (props.openOn !== "hover") return toggle();
  if (isOpen.value) close();
  else openPreview();
}

function onTriggerEnter() {
  if (props.openOn !== "hover") return;
  clearHoverTimer();
  openPreview();
}

function leaveHover() {
  if (props.openOn !== "hover") return;
  clearHoverTimer();
  hoverTimer = setTimeout(close, hoverCloseDelay);
}

function onOverlayEnter() {
  if (props.openOn !== "hover") return;
  clearHoverTimer();
}

async function position() {
  await nextTick();
  const trigger = triggerEl.value;
  const overlay = overlayEl.value;
  if (!trigger || !overlay || !isOpen.value) return;
  const rect = trigger.getBoundingClientRect();
  const margin = 12;
  const gap = 6;
  const maxWidth = Math.min(420, Math.max(160, window.innerWidth - margin * 2));
  overlay.style.maxInlineSize = `${maxWidth}px`;
  const width = overlay.offsetWidth;
  const height = overlay.offsetHeight;
  let left = props.kind === "path" ? rect.right - width : rect.left;
  // 路径浮层右边缘贴齐省略号；靠近窗口边缘时仍保持可见。
  if (left + width > window.innerWidth - margin)
    left = Math.max(margin, window.innerWidth - margin - width);
  left = Math.max(margin, left);
  const below = rect.bottom + gap;
  const above = rect.top - gap - height;
  let top: number;
  // 标题类预览默认向上展开；底部空间不足等情况下再回退到下方。
  if (props.placement === "top") {
    if (above >= margin) top = above;
    else if (below + height <= window.innerHeight - margin) top = below;
    else top = Math.max(margin, window.innerHeight - margin - height);
  } else {
    if (below + height <= window.innerHeight - margin) top = below;
    else if (above >= margin) top = above;
    else top = Math.max(margin, window.innerHeight - margin - height);
  }
  openedAbove.value = top === above;
  const leftPx = `${Math.round(left)}px`;
  const topPx = `${Math.round(top)}px`;
  // 先写 DOM 再同步响应式状态，避免淡入第一帧出现在错误位置。
  overlay.style.left = leftPx;
  overlay.style.top = topPx;
  overlayStyle.value = {
    left: leftPx,
    top: topPx,
    maxInlineSize: `${maxWidth}px`,
  };
}

function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target;
  if (
    target instanceof Node &&
    (triggerEl.value?.contains(target) || overlayEl.value?.contains(target))
  )
    return;
  close();
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== "Escape" || !isOpen.value) return;
  event.stopPropagation();
  close();
}

function addListeners() {
  document.addEventListener("pointerdown", onDocumentPointerDown, true);
  document.addEventListener("keydown", onDocumentKeydown, true);
  window.addEventListener("resize", close);
  window.addEventListener("scroll", close, true);
}

function removeListeners() {
  document.removeEventListener("pointerdown", onDocumentPointerDown, true);
  document.removeEventListener("keydown", onDocumentKeydown, true);
  window.removeEventListener("resize", close);
  window.removeEventListener("scroll", close, true);
}

watch(isOpen, (visible) => {
  if (visible) {
    addListeners();
    void position();
  } else {
    // 保留上次的定位，让离开动画在原位淡出，不跳到左上角。
    removeListeners();
  }
});

watch(
  () => props.text,
  () => void measure(),
);

onMounted(() => {
  measure();
  if (triggerEl.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(triggerEl.value);
  }
});

onUnmounted(() => {
  clearHoverTimer();
  removeListeners();
  resizeObserver?.disconnect();
  close();
});
</script>

<template>
  <span
    v-bind="attrs"
    ref="triggerEl"
    class="readonly-preview-trigger"
    :class="[
      kind === 'path' ? 'is-path' : 'is-text',
      { 'is-clipped': truncated, 'is-hover': openOn === 'hover' },
    ]"
    :role="truncated ? 'button' : undefined"
    :tabindex="truncated ? 0 : undefined"
    :aria-expanded="truncated ? isOpen : undefined"
    :aria-label="label"
    @click="toggle"
    @mouseenter="onTriggerEnter"
    @mouseleave="leaveHover"
    @keydown.enter.prevent="toggleKeyboard"
    @keydown.space.prevent="toggleKeyboard"
  >{{ text }}</span>

  <Teleport to="body">
    <Transition name="readonly-preview">
      <div
        v-if="isOpen"
        ref="overlayEl"
        class="readonly-preview-overlay"
        :class="{ 'is-above': openedAbove }"
        data-copyable
        :style="overlayStyle"
        @copy.stop
        @mouseenter="onOverlayEnter"
        @mouseleave="leaveHover"
      >
        <span
          v-if="kind === 'path'"
          class="readonly-preview-body is-path"
          data-copyable
        ><template v-for="(part, index) in pathParts" :key="index">{{ part }}<wbr v-if="index < pathParts.length - 1" /></template></span>
        <span v-else class="readonly-preview-body is-text" data-copyable>{{ text }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.readonly-preview-trigger {
  display: block;
  flex: 0 1 auto;
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.readonly-preview-trigger.is-clipped {
  cursor: pointer;
}

/* 悬浮触发时文字不可点，光标保持普通。 */
.readonly-preview-trigger.is-hover {
  cursor: default;
}

.readonly-preview-trigger.is-text {
  color: var(--ink);
  font: inherit;
  font-weight: 700;
  text-align: start;
}

.readonly-preview-trigger.is-path {
  flex: 1 1 auto;
  color: var(--color-today-muted);
  font-family: "Cascadia Mono", "Consolas", "SFMono-Regular", "Menlo", monospace;
  font-size: var(--text-body);
}

.readonly-preview-trigger:focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: 2px;
}

html[data-pointer-focus] .readonly-preview-trigger:focus-visible {
  outline: none;
}

.readonly-preview-overlay {
  position: fixed;
  z-index: 4000;
  inline-size: max-content;
  max-inline-size: min(420px, calc(100vw - 24px));
  padding: 10px 12px;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-notice);
  transform-origin: top left;
  user-select: text;
  -webkit-user-select: text;
}

.readonly-preview-overlay.is-above {
  transform-origin: bottom left;
}

/* 渐显：轻微下滑＋淡入，关闭时原位淡出。 */
.readonly-preview-enter-active {
  transition:
    opacity 180ms ease-out,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.readonly-preview-leave-active {
  transition:
    opacity 130ms ease-in,
    transform 130ms ease-in;
}

.readonly-preview-enter-from,
.readonly-preview-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

/* 向上展开时反向滑入，动画方向跟着浮层走。 */
.readonly-preview-overlay.is-above.readonly-preview-enter-from,
.readonly-preview-overlay.is-above.readonly-preview-leave-to {
  transform: translateY(6px) scale(0.98);
}

.readonly-preview-body {
  display: block;
  overflow-wrap: anywhere;
  user-select: text;
  -webkit-user-select: text;
}

.readonly-preview-body.is-text {
  color: var(--ink);
  font-size: var(--text-setting);
  font-weight: 400;
  line-height: 1.6;
}

.readonly-preview-body.is-path {
  color: var(--color-today-muted);
  font-family: "Cascadia Mono", "Consolas", "SFMono-Regular", "Menlo", monospace;
  font-size: var(--text-body);
  line-height: 1.65;
}
</style>
