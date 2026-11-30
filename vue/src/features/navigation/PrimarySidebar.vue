<script setup lang="ts">
import type { useSidebar } from "./useSidebar";

const { controls } = defineProps<{ controls: ReturnType<typeof useSidebar> }>();
const page = defineModel<string>({ required: true });
const {
  primaryNavigation,
  sidebarMinWidth,
  sidebarMaxWidth,
  sidebarWidth,
  sidebarCompact,
  beginSidebarResize,
  moveSidebarResize,
  endSidebarResize,
  resizeSidebarByKey,
} = controls;
</script>

<template>
  <aside class="app-sidebar" :class="{ 'sidebar-compact': sidebarCompact }">
    <div class="brand">
      <img class="brand-logo" src="/app-icon.png" alt="" />
      <div><b>StudyFlow</b></div>
    </div>
    <VList
      class="app-primary-nav"
      density="comfortable"
      nav
      aria-label="主导航"
    >
      <VListItem
        v-for="item in primaryNavigation"
        :key="item.key"
        :title="item.label"
        :aria-label="item.label"
        :prepend-icon="item.icon"
        :active="page === item.key"
        :aria-current="page === item.key ? 'page' : undefined"
        rounded="lg"
        @click="page = item.key"
        ><VTooltip v-if="sidebarCompact" activator="parent" location="end">{{
          item.label
        }}</VTooltip></VListItem
      >
    </VList>
    <div class="sidebar-bottom">
      <VDivider /><VList
        class="app-primary-nav"
        density="comfortable"
        nav
        aria-label="设置导航"
        ><VListItem
          title="设置"
          aria-label="设置"
          prepend-icon="mdi-cog-outline"
          :active="page === 'settings'"
          :aria-current="page === 'settings' ? 'page' : undefined"
          rounded="lg"
          @click="page = 'settings'"
          ><VTooltip v-if="sidebarCompact" activator="parent" location="end"
            >设置</VTooltip
          ></VListItem
        ></VList
      >
    </div>
    <div
      class="nav-resize-handle sidebar-resize-handle"
      role="separator"
      aria-label="调整侧边栏宽度"
      aria-orientation="vertical"
      :aria-valuenow="sidebarWidth"
      :aria-valuemin="sidebarMinWidth"
      :aria-valuemax="sidebarMaxWidth"
      tabindex="0"
      @pointerdown.stop="beginSidebarResize"
      @pointermove.stop="moveSidebarResize"
      @pointerup.stop="endSidebarResize"
      @pointercancel.stop="endSidebarResize"
      @click.stop.prevent
      @keydown="resizeSidebarByKey"
    />
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: fixed;
  z-index: 2;
  inset: calc(var(--workspace-titlebar-height) + var(--space-3)) auto var(--space-3) var(--space-3);
  width: var(--sidebar-layout-width);
  display: flex;
  flex-direction: column;
  padding: 30px var(--space-3) 18px;
  background: var(--surface-app);
  border-radius: var(--shape-medium);
  box-shadow: var(--elevation-primary-nav);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 23px 0 32px;
  padding-inline-start: calc(6px + 1px * var(--sidebar-progress));
  overflow: hidden;
}

.brand-logo {
  width: 44px;
  height: 44px;
  flex: none;
  object-fit: contain;
  border-radius: var(--shape-small);
}

.brand > div {
  min-width: 0;
  overflow: hidden;
}

.brand b {
  display: block;
  font-size: 19px;
  font-weight: 700;
  white-space: nowrap;
}

.sidebar-bottom {
  margin-top: auto;
}

.sidebar-bottom :deep(.v-divider) {
  margin-bottom: 14px;
  border-color: var(--outline-card);
}

.app-primary-nav.v-list {
  padding: 0;
  overflow: visible;
  background: transparent;
  color: var(--ink);
}

.app-primary-nav :deep(.v-list-item) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--space-3);
  min-height: 52px;
  margin: 5px 0;
  padding-inline: calc(17.5px - 4.5px * var(--sidebar-progress)) var(--space-2);
  font-size: var(--text-setting);
  letter-spacing: 0;
  color: var(--ink);
}

.app-primary-nav :deep(.v-list-item-title) {
  font-size: var(--text-setting);
  font-weight: 700;
  line-height: 1.35;
  white-space: nowrap;
  text-overflow: clip;
}

.app-primary-nav :deep(.v-list-item__prepend) {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.app-primary-nav :deep(.v-list-item__prepend > .v-icon) {
  margin-inline-end: 0;
  font-size: 21px;
  opacity: 1;
}

.app-primary-nav :deep(.v-list-item__spacer) {
  display: none;
}

.app-primary-nav :deep(.v-list-item--active) {
  background: var(--surface-today-button);
  color: var(--color-today-accent);
}

.app-primary-nav :deep(.v-list-item:hover) {
  background: var(--surface-action-hover);
}

.app-primary-nav :deep(.v-list-item:focus-visible) {
  outline: 2px solid var(--color-today-accent);
  outline-offset: 2px;
}

/* 指针操作后按 ESC 会让浏览器切到 :focus-visible，此时不应再冒出键盘焦点环。 */
html[data-pointer-focus] .app-primary-nav :deep(.v-list-item:focus-visible) {
  outline: none;
}

.app-primary-nav :deep(.v-list-item--active .v-list-item__overlay) {
  opacity: 0;
}

.app-primary-nav :deep(.v-list-item--active:focus-visible .v-list-item__overlay) {
  opacity: var(--v-hover-opacity);
}

.app-primary-nav :deep(.v-list-item:hover:not(:active):not(:focus-visible) .v-list-item__overlay) {
  opacity: 0;
}

.sidebar-compact .brand,
.sidebar-compact .app-primary-nav :deep(.v-list-item) {
  justify-content: center;
  padding-inline: 0;
}

.sidebar-compact .brand > div,
.sidebar-compact .app-primary-nav :deep(.v-list-item__content) {
  display: none;
}

.sidebar-resize-handle {
  inset-inline-end: -5px;
}
</style>
