// 数据保护：仅在输入框/文本域内允许复制，防止整页学习数据被拷贝（隐私保护）。
// 例外：显式标记 data-copyable 的只读正文（全文预览浮层、日志正文）允许选中并复制。
export function preventDataCopy(event: ClipboardEvent) {
  const target = event.target;
  if (target instanceof HTMLElement && target.closest("[data-copyable]")) return;
  const anchor = window.getSelection()?.anchorNode;
  const anchorElement =
    anchor instanceof HTMLElement ? anchor : anchor?.parentElement;
  if (anchorElement?.closest("[data-copyable]")) return;
  if (
    !(target instanceof HTMLInputElement) &&
    !(target instanceof HTMLTextAreaElement)
  )
    event.preventDefault();
}
