<script setup lang="ts">
import DirectoryStatusButton from "../../shared/DirectoryStatusButton.vue";
import DirectorySwitch from "../../shared/DirectorySwitch.vue";
import RowActionsMenu from "../../shared/RowActionsMenu.vue";
import RecordBadge from "../../shared/RecordBadge.vue";
import ListActionButton from "../../shared/ListActionButton.vue";
import ReadOnlyTextPreview from "../../shared/ReadOnlyTextPreview.vue";
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { sameSubjectContent, useSubjectsStore } from "../../stores/subjects";
import type { Subject } from "../../api";
import { useAppStore } from "../../stores/app";
import { nextEffectiveDay } from "../../shared/format";
import { useSubjectDraft } from "./useSubjectDraft";
const { allSubjects, managedSubjects } = storeToRefs(useSubjectsStore());
const directorySubjects = computed(() => {
  const plannedById = new Map(managedSubjects.value.map((subject) => [subject.id, subject]));
  return allSubjects.value.flatMap((today) => {
    const planned = plannedById.get(today.id);
    if (!planned || today.deleted) return [];
    return [{
      ...(planned.deleted ? today : planned),
      archivedToday: today.archived,
      pendingDeletion: planned.deleted,
      pending: planned.archived !== today.archived,
      pendingEdit: !sameSubjectContent(today, planned),
    }];
  });
});
const enabledSubjects = computed(() => directorySubjects.value.filter((subject) => !subject.archivedToday));
const stoppedSubjects = computed(() => directorySubjects.value.filter((subject) => subject.archivedToday));
const app = useAppStore();
const pendingDay = computed(() => nextEffectiveDay(new Date(app.now)));
const {
  subjectTab,
  subjectPlanTarget,
  showSubjectPlans,
} = useSubjectDraft();
const { beginAddSubject, beginEditSubject, archiveSubject, restoreSubject, beginDeleteSubject, undoSubjectDelete } =
  useSubjectsStore();

function openRelatedPlans(subject: Subject) {
  subjectPlanTarget.value = subject;
  showSubjectPlans.value = true;
}
</script>

<template>
  <section class="subject-directory" aria-label="学习项目">
    <div class="subject-directory-toolbar">
      <DirectorySwitch
        v-model="subjectTab"
        class="subject-directory-switch"
        label="学习项目状态"
        :options="[
          { value: 'enabled', label: '启用', count: enabledSubjects.length },
          { value: 'hidden', label: '停用', count: stoppedSubjects.length },
        ]"
      />
      <VBtn
        class="subject-primary-action subject-add-action"
        variant="flat"
        rounded="lg"
        prepend-icon="mdi-plus"
        @click="beginAddSubject"
      >添加项目</VBtn>
    </div>
    <div class="subject-directory-list" role="region" aria-label="学习项目列表" tabindex="0">
      <div
        v-for="s in subjectTab === 'enabled' ? enabledSubjects : stoppedSubjects"
        :key="s.id"
        class="subject-directory-row"
      >
        <div class="subject-directory-name">
          <span class="subject-dot" :style="{ background: s.color }"></span>
          <ReadOnlyTextPreview
            class="subject-name-preview"
            :text="s.name"
            kind="text"
            placement="top"
            open-on="hover"
            :label="`学习项目 ${s.name}`"
          />
          <RecordBadge v-if="s.pendingDeletion" tone="warning" icon="mdi-delete-outline">明日起删除</RecordBadge>
          <RecordBadge
            v-else-if="s.pending"
            :tone="s.archived ? 'amber' : 'primary'"
            :icon="s.archived ? 'mdi-eye-off-outline' : 'mdi-undo'"
          >
            {{ s.archived ? "明日起停用" : "明日起启用" }} · {{ pendingDay }}
          </RecordBadge>
          <RecordBadge v-else-if="s.pendingEdit" icon="mdi-clock-outline">明日起变更</RecordBadge>
        </div>
        <div class="subject-directory-actions">
          <ListActionButton
            v-if="subjectTab === 'enabled'"
            action="edit"
            class="subject-primary-action"
            flat
            :disabled="s.pendingDeletion"
            @click="beginEditSubject(s)"
          />
          <DirectoryStatusButton
            :enabled="!s.archivedToday"
            :undo="s.pending"
            :disabled="s.pendingDeletion"
            :aria-label="`${s.pending ? '撤销' : s.archivedToday ? '启用' : '停用'} ${s.name}`"
            @click="s.archived ? restoreSubject(s) : archiveSubject(s)"
          />
          <RowActionsMenu
            :trigger-id="`subject-menu-${s.id}`"
            :label="`${s.name}的更多操作`"
            primary-icon="mdi-calendar-clock-outline"
            primary-label="关联计划"
            :danger-icon="s.pendingDeletion ? 'mdi-undo' : 'mdi-delete-outline'"
            :danger-label="s.pendingDeletion ? '撤销删除' : '删除'"
            @primary="openRelatedPlans(s)"
            @danger="s.pendingDeletion ? undoSubjectDelete(s.id) : beginDeleteSubject(s)"
          />
        </div>
      </div>
      <div
        v-if="subjectTab === 'enabled' && !enabledSubjects.length"
        class="subtle-empty"
      >
        没有启用的学习项目
      </div>
      <p v-if="subjectTab === 'hidden' && !stoppedSubjects.length" class="directory-empty-state">
        <span>没有停用的学习项目</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
.subject-directory-name .subject-dot {
  flex: none;
}

.subject-directory {
  display: flex;
  flex-direction: column;
  inline-size: 100%;
  block-size: 100%;
  min-block-size: 0;
  border: 1px solid var(--outline-today);
  border-radius: var(--shape-medium);
  background: var(--surface-app);
  box-shadow: var(--elevation-today-card);
  color: var(--ink);
}

.subject-directory-toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-3);
}

.subject-directory-switch {
  margin: 0;
}

.subject-directory-switch :deep(.v-btn) {
  inline-size: calc(110px + var(--space-3));
}

.subject-add-action.v-btn {
  margin-inline-start: auto;
  font-weight: var(--weight-medium);
}

.subject-directory-list {
  --subject-action-width: var(--size-list-action-width);
  --subject-action-gap: var(--space-2);
  flex: 1 1 auto;
  min-block-size: 0;
  margin-inline: var(--space-4);
  border: 1px solid var(--outline-today);
  border-block-end: 0;
  border-start-start-radius: var(--shape-medium);
  border-start-end-radius: var(--shape-medium);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.subject-directory-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  min-block-size: calc(var(--space-6) * 2 + var(--space-2));
  padding: var(--space-3) var(--space-4);
}

.subject-directory-row + .subject-directory-row {
  border-block-start: 1px solid var(--outline-today);
}

.subject-directory-name {
  display: flex;
  align-items: center;
  min-inline-size: 0;
  gap: var(--space-2);
}

.subject-name-preview {
  flex: 0 1 auto;
  min-inline-size: 0;
}
:global(.subject-primary-action.v-btn) {
  background: var(--surface-today-button) !important;
  color: var(--color-today-accent) !important;
}
:global(.subject-primary-action.v-btn:enabled:hover) {
  background: var(--surface-action-hover) !important;
}
:global(.subject-primary-action.v-btn:enabled:hover:not(:active):not(:focus-visible) .v-btn__overlay) {
  opacity: 0;
}
.subject-directory-actions {
  display: grid;
  grid-template-columns: repeat(2, var(--subject-action-width)) calc(var(--size-list-action) + var(--space-1));
  justify-content: end;
  align-items: center;
  gap: var(--subject-action-gap);
}

.subject-directory-actions > .v-btn {
  min-inline-size: 0;
  inline-size: 100%;
  block-size: var(--size-list-action);
  padding-inline: var(--space-1);
  letter-spacing: normal;
  text-transform: none;
}

.subject-directory-actions .directory-status-button {
  grid-column: 2;
}

.subject-directory-actions :deep(.row-action-trigger) {
  grid-column: 3;
}

.subject-directory-actions > .v-btn:disabled {
  background: var(--surface-learning-action-neutral) !important;
  color: var(--color-today-muted) !important;
  opacity: 0.72;
}

.subject-directory-actions > .v-btn:disabled :deep(.v-btn__overlay) {
  background: var(--surface-app);
  opacity: 0.25;
}

.subject-directory-name :deep(.record-badge) {
  flex: none;
}

.subject-directory-actions :deep(.v-btn__prepend) {
  margin-inline-end: var(--space-1);
}

@media (max-width: 1050px) {
  .subject-directory-list {
    --subject-action-width: 60px;
    --subject-action-gap: var(--space-1);
  }

  .subject-directory-actions :deep(.v-btn__prepend) {
    display: none;
  }
}
</style>
