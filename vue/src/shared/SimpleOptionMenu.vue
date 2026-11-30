<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";

type Option = { value: string; title: string };

const props = withDefaults(
  defineProps<{
    options: readonly Option[];
    label: string;
    width?: number;
  }>(),
  { width: 160 },
);
const selected = defineModel<string>({ required: true });

const open = ref(false);
const cursor = ref(-1);
const pendingCursor = ref<number | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);
const menuWidth = ref(props.width);
const id = useId();
const triggerId = `${id}-option-trigger`;
const listId = `${id}-option-list`;
const optionId = (index: number) => `${listId}-${index}`;

const currentTitle = computed(
  () => props.options.find((option) => option.value === selected.value)?.title ?? "",
);
const selectedIndex = computed(() =>
  Math.max(0, props.options.findIndex((option) => option.value === selected.value)),
);

watch(open, async (visible) => {
  if (visible) {
    menuWidth.value = Math.round(triggerEl.value?.getBoundingClientRect().width || props.width);
    return;
  }
  cursor.value = -1;
  pendingCursor.value = null;
  await nextTick();
  if (!open.value) triggerEl.value?.focus({ preventScroll: true });
});

// 菜单展开后把焦点交给选中项，方向键即可连续移动。
function afterEnter() {
  void focusOption(pendingCursor.value ?? selectedIndex.value);
  pendingCursor.value = null;
}

async function focusOption(index: number) {
  cursor.value = index;
  await nextTick();
  document.getElementById(optionId(index))?.focus({ preventScroll: true });
}

function choose(value: string) {
  selected.value = value;
  open.value = false;
}

function handleTriggerKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "Escape" && open.value) {
    event.preventDefault();
    event.stopPropagation();
    open.value = false;
    return;
  }
  if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open.value) {
    event.preventDefault();
    event.stopPropagation();
    pendingCursor.value = event.key === "ArrowDown" ? 0 : props.options.length - 1;
    open.value = true;
  }
}

function handleMenuKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    open.value = false;
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    const index = cursor.value >= 0 ? cursor.value : selectedIndex.value;
    const option = props.options[index];
    if (option) choose(option.value);
    return;
  }
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  event.stopPropagation();
  const count = props.options.length;
  if (!count) return;
  const delta = event.key === "ArrowDown" ? 1 : -1;
  void focusOption((cursor.value + delta + count) % count);
}
</script>

<template>
  <VMenu
    v-model="open"
    location="bottom start"
    :offset="6"
    :min-width="0"
    :close-on-content-click="false"
    scroll-strategy="none"
    @after-enter="afterEnter"
  >
    <template #activator="{ props: activator }">
      <button
        ref="triggerEl"
        v-bind="activator"
        :id="triggerId"
        type="button"
        class="simple-option-trigger"
        :style="{ inlineSize: `${width}px` }"
        aria-haspopup="listbox"
        :aria-expanded="open"
        :aria-controls="listId"
        :aria-label="`${label}，当前：${currentTitle}`"
        @keydown="handleTriggerKey"
      >
        <span class="simple-option-value">{{ currentTitle }}</span>
        <VIcon
          :icon="open ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          size="18"
          aria-hidden="true"
        />
      </button>
    </template>

    <div
      :id="listId"
      class="simple-option-menu"
      role="listbox"
      :aria-label="label"
      :style="{ inlineSize: `${menuWidth}px` }"
      @keydown="handleMenuKey"
    >
      <button
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="option.value"
        type="button"
        role="option"
        class="simple-option"
        :class="{ 'is-cursor': cursor === index }"
        :aria-selected="selected === option.value"
        @mousedown.prevent
        @click="choose(option.value)"
        @focus="cursor = index"
      >
        <span>{{ option.title }}</span>
        <VIcon
          v-if="selected === option.value"
          icon="mdi-check"
          size="16"
          aria-hidden="true"
        />
      </button>
    </div>
  </VMenu>
</template>

<style scoped>
.simple-option-trigger {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  block-size: var(--size-list-action);
  padding-inline: var(--space-3);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
  font-size: var(--text-setting);
  text-align: start;
}

.simple-option-value {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.simple-option-trigger .v-icon {
  flex: none;
  color: var(--color-today-accent);
}

.simple-option-trigger:focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: 2px;
}

html[data-pointer-focus] .simple-option-trigger:focus-visible {
  outline: none;
}

.simple-option-menu {
  display: grid;
  gap: 2px;
  padding: var(--space-1);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  box-shadow: var(--elevation-notice);
}

.simple-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  inline-size: 100%;
  block-size: 32px;
  padding-inline: var(--space-2);
  border: 0;
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
  font-size: var(--text-setting);
  text-align: start;
}

.simple-option:hover,
.simple-option.is-cursor {
  background: var(--surface-action-hover);
}

.simple-option[aria-selected="true"] {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.simple-option .v-icon {
  flex: none;
  color: var(--color-today-accent);
}

.simple-option:focus-visible {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}
</style>
