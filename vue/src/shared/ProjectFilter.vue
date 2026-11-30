<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";

const props = defineProps<{
  options: { value: number; title: string; color?: string }[];
  field?: boolean;
  compactMenu?: boolean;
  expandedMenu?: boolean;
  narrowMenu?: boolean;
  attach?: string;
  disabled?: boolean;
}>();
const selected = defineModel<number>({ required: true });
const open = ref(false);
const query = ref("");
const cursor = ref(-1);
const search = ref<HTMLInputElement | null>(null);
const optionList = ref<HTMLElement | null>(null);
const id = useId();
const triggerId = `${id}-project-filter`;
const listId = `${id}-project-options`;
const getOptionId = (value: number) => `${listId}-${value}`;

const currentOption = computed(() => props.options.find((item) => item.value === selected.value));
const currentTitle = computed(() => currentOption.value?.title ?? (props.field ? "选择学习项目" : "全部项目"));
const results = computed(() => {
  const term = query.value.trim().toLocaleLowerCase();
  return props.options.filter((item) => item.title.toLocaleLowerCase().includes(term));
});
const focusedOption = computed(() => results.value[cursor.value]);

watch(open, async (visible) => {
  query.value = "";
  cursor.value = -1;
  if (visible) return;
  await nextTick();
  if (!open.value) document.getElementById(triggerId)?.focus({ preventScroll: true });
});

watch(results, () => {
  cursor.value = -1;
  if (optionList.value) optionList.value.scrollTop = 0;
});

function choose(value: number) {
  selected.value = value;
  open.value = false;
}

async function handleSearchKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) {
    event.stopPropagation();
    return;
  }
  if (event.key === "Escape") {
    event.stopPropagation();
    open.value = false;
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    const option = focusedOption.value ?? results.value[0];
    if (option) choose(option.value);
    return;
  }
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  event.stopPropagation();
  const count = results.value.length;
  if (!count) return;
  const delta = event.key === "ArrowDown" ? 1 : -1;
  cursor.value = (cursor.value < 0 && delta < 0) ? count - 1 : (cursor.value + delta + count) % count;
  await nextTick();
  const option = focusedOption.value;
  if (option) document.getElementById(getOptionId(option.value))?.scrollIntoView({ block: "nearest" });
}

function showOverflowTitle(event: MouseEvent) {
  const label = event.currentTarget;
  if (!(label instanceof HTMLElement)) return;
  label.title = label.scrollWidth > label.clientWidth ? label.textContent ?? "" : "";
}
</script>

<template>
  <VMenu
    v-model="open"
    :location="compactMenu ? 'bottom start' : 'bottom end'"
    :offset="6"
    :min-width="compactMenu ? 0 : undefined"
    :attach="attach"
    :close-on-content-click="false"
    @after-enter="search?.focus({ preventScroll: true })"
  >
    <template #activator="{ props: activator }">
      <VBtn
        v-bind="activator"
        :id="triggerId"
        :disabled="disabled"
        class="plan-project-select"
        :class="{ 'plan-project-field': field, 'plan-project-placeholder': field && !currentOption }"
        variant="outlined"
        rounded="lg"
        :prepend-icon="field ? undefined : 'mdi-filter-variant'"
        append-icon="mdi-chevron-down"
        aria-haspopup="dialog"
        :aria-label="`${field ? '学习项目' : '按学习项目筛选'}，当前：${currentTitle}`"
      >
        <span>{{ currentTitle }}</span>
      </VBtn>
    </template>
    <div
      class="plan-project-menu"
      :class="{
        'plan-project-menu-wide': field && !compactMenu,
        'plan-project-menu-compact': compactMenu,
        'plan-project-menu-expanded': expandedMenu,
        'plan-project-menu-narrow': narrowMenu,
      }"
      role="dialog"
      :aria-label="field ? '选择学习项目' : '筛选学习项目'"
    >
      <label class="project-search">
        <VIcon icon="mdi-magnify" size="18" aria-hidden="true" />
        <input
          ref="search"
          v-model="query"
          placeholder="搜索项目"
          aria-label="搜索项目"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          :aria-controls="listId"
          :aria-activedescendant="focusedOption ? getOptionId(focusedOption.value) : undefined"
          @keydown="handleSearchKey"
        />
      </label>
      <div ref="optionList" class="project-options">
        <div :id="listId" role="listbox" aria-label="学习项目">
          <button
            v-for="(item, index) in results"
            :id="getOptionId(item.value)"
            :key="item.value"
            type="button"
            tabindex="-1"
            role="option"
            class="project-option"
            :class="{ 'project-option-focus': cursor === index }"
            :aria-selected="selected === item.value"
            @mousedown.prevent
            @click="choose(item.value)"
          >
            <span class="project-color-slot" aria-hidden="true">
              <span v-if="item.color" class="project-color-marker" :style="{ background: item.color }" />
            </span>
            <span class="project-option-title" @mouseenter="showOverflowTitle">{{ item.title }}</span>
            <VIcon v-if="selected === item.value" icon="mdi-check" size="16" aria-hidden="true" />
          </button>
        </div>
        <p v-if="!results.length" role="status" class="project-empty">未找到匹配的项目</p>
      </div>
    </div>
  </VMenu>
</template>

<style scoped>
.plan-project-select.v-btn {
  inline-size: 192px;
  min-inline-size: 0;
  justify-content: space-between;
  border-color: var(--outline-today);
  background: var(--surface-app);
  color: var(--ink);
}

.plan-project-select :deep(.v-btn__content),
.project-option-title {
  display: block;
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plan-project-field.v-btn {
  inline-size: 100%;
  block-size: var(--size-field);
  font-size: var(--text-title);
  font-weight: 400;
  letter-spacing: normal;
  text-transform: none;
}

.plan-project-field :deep(.v-btn__content) {
  justify-self: start;
  max-inline-size: 100%;
  text-align: start;
}

.plan-project-placeholder.v-btn {
  color: var(--color-today-muted);
}

.plan-project-menu {
  inline-size: min(300px, calc(100dvw - 2 * var(--space-3)));
  max-inline-size: 100%;
  max-block-size: inherit;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--ink);
  box-shadow: var(--elevation-notice);
  font-size: var(--text-setting);
}

.plan-project-menu-wide {
  inline-size: 100%;
}

.plan-project-menu-narrow {
  inline-size: min(240px, calc(100dvw - 2 * var(--space-3)));
}

.plan-project-menu-compact {
  inline-size: min(360px, calc(100dvw - 2 * var(--space-3)));
  --project-visible-options: 8;
}

.plan-project-menu-expanded {
  inline-size: min(420px, calc(100dvw - 2 * var(--space-3)));
}

.project-search {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-2);
  min-block-size: calc(2 * var(--space-4));
  margin: var(--space-2);
  padding-inline: var(--space-2);
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-small);
  background: var(--surface-app);
  color: var(--color-today-muted);
}

.project-search:focus-within {
  border-color: var(--color-today-accent);
  color: var(--color-today-accent);
}

.project-search input {
  flex: 1;
  min-inline-size: 0;
  color: var(--ink);
  font: inherit;
  outline: none;
}

.project-search input::placeholder,
.project-empty {
  color: var(--color-today-muted);
}

.project-options {
  --project-option-height: calc(2 * var(--space-4));
  max-block-size: calc(var(--project-visible-options, 6) * var(--project-option-height));
  min-block-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.project-options::-webkit-scrollbar {
  width: var(--space-1);
}

.project-options::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}

.project-options::-webkit-scrollbar-thumb {
  border-radius: var(--shape-small);
  background: var(--outline-today);
}

.project-option {
  display: grid;
  grid-template-columns: var(--space-3) minmax(0, 1fr) var(--space-4);
  align-items: center;
  gap: var(--space-2);
  inline-size: 100%;
  block-size: var(--project-option-height);
  padding-inline: var(--space-3);
  background: var(--surface-app);
  color: var(--ink);
  text-align: start;
  font: inherit;
}

.project-color-slot {
  display: grid;
  place-items: center;
}

.project-color-marker {
  inline-size: calc((var(--space-1) + var(--space-2)) / 2);
  block-size: calc((var(--space-2) + var(--space-3)) / 2);
  border-radius: var(--shape-small);
}

.project-option:hover {
  background: var(--surface-action-hover);
}

.project-option[aria-selected="true"] {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.project-option-focus {
  outline: 2px solid var(--color-today-accent);
  outline-offset: -2px;
}

.project-empty {
  margin: 0;
  padding: var(--space-2) var(--space-3);
}
</style>
