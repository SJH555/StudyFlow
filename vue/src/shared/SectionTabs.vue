<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";

type TabItem = { key: string; title: string };

const props = defineProps<{
  items: readonly TabItem[];
  modelValue: string;
  label: string;
}>();
const emit = defineEmits<{ "update:modelValue": [key: string] }>();

const root = ref<HTMLElement | null>(null);
const availableWidth = ref(0);
let observer: ResizeObserver | null = null;

onMounted(() => {
  if (!root.value) return;
  availableWidth.value = root.value.clientWidth;
  observer = new ResizeObserver((entries) => {
    availableWidth.value = entries[0]?.contentRect.width ?? 0;
  });
  observer.observe(root.value);
});
onUnmounted(() => observer?.disconnect());

// 页签按中文字符估算宽度，避免逐个测量 DOM；预留「更多」按钮的位置。
function estimatedWidth(item: TabItem) {
  return Array.from(item.title).length * 16 + 32;
}

const layout = computed(() => {
  const budget = Math.max(0, availableWidth.value - 72);
  const ordered = [
    ...props.items.filter((item) => item.key === props.modelValue),
    ...props.items.filter((item) => item.key !== props.modelValue),
  ];
  const visibleKeys = new Set<string>();
  let used = 0;
  for (const item of ordered) {
    const width = estimatedWidth(item);
    // 当前页签始终保留，其余入口放不下时收进「更多」。
    if (item.key === props.modelValue || used + width <= budget) {
      visibleKeys.add(item.key);
      used += width;
    }
  }
  return {
    visible: props.items.filter((item) => visibleKeys.has(item.key)),
    hidden: props.items.filter((item) => !visibleKeys.has(item.key)),
  };
});
</script>

<template>
  <div ref="root" class="section-tabs" role="tablist" :aria-label="label">
    <VBtn
      v-for="item in layout.visible"
      :key="item.key"
      class="section-tab"
      :class="{ 'section-tab--active': item.key === modelValue }"
      variant="text"
      :ripple="false"
      role="tab"
      :aria-selected="item.key === modelValue"
      @click="emit('update:modelValue', item.key)"
    >{{ item.title }}</VBtn>
    <VMenu v-if="layout.hidden.length" location="bottom start" :offset="6">
      <template #activator="{ props: activator }">
        <VBtn
          v-bind="activator"
          class="section-tab-more"
          variant="text"
          :ripple="false"
          append-icon="mdi-chevron-down"
        >更多</VBtn>
      </template>
      <VList class="section-tabs-menu" density="compact" rounded="lg" aria-label="更多分类">
        <VListItem
          v-for="item in layout.hidden"
          :key="item.key"
          :title="item.title"
          @click="emit('update:modelValue', item.key)"
        />
      </VList>
    </VMenu>
  </div>
</template>

<style scoped>
.section-tabs {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-5);
  min-inline-size: 0;
  overflow: hidden;
}

.section-tab.v-btn,
.section-tab-more.v-btn {
  min-inline-size: 0;
  padding-inline: 0;
  border-radius: 0;
  font-size: var(--text-title);
  font-weight: var(--weight-medium);
  letter-spacing: 0;
  text-transform: none;
}

.section-tab.v-btn {
  color: var(--color-today-muted);
  block-size: 44px;
}

.section-tab--active.v-btn {
  color: var(--color-today-accent);
  border-block-end: 2px solid var(--color-today-accent);
}

.section-tab.v-btn:hover {
  color: var(--color-today-accent);
}

.section-tab.v-btn :deep(.v-btn__overlay),
.section-tab-more.v-btn :deep(.v-btn__overlay) {
  opacity: 0;
}

.section-tab-more.v-btn {
  flex: none;
  color: var(--color-today-muted);
}

.section-tabs-menu.v-list {
  min-inline-size: 140px;
  padding: var(--space-1);
  border: 1px solid var(--outline-today);
  background: var(--surface-app);
}
</style>
