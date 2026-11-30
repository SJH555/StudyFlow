import { ref } from "vue";

// 所有只读文本浮层共用这一个打开实例 id，保证同一时间只展开一个。
export const activePreviewId = ref<string | null>(null);
