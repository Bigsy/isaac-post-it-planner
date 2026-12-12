import { hudIconPath } from "../data/sprites";
import { wikiLink } from "../data/wiki";
import type { ActionItem } from "../types";

export function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el;
}

export function pct(n: number, total: number): string {
  return total === 0 ? "0.0" : ((n / total) * 100).toFixed(1);
}

export function hudIcon(statKey: string): string {
  const src = hudIconPath(statKey);
  if (!src) return "";
  return `<img src="${src}" alt="" class="hud-icon">`;
}

export function linkifyText(
  text: string,
  links?: { text: string; url: string }[],
): string {
  if (!links || links.length === 0) return text;

  let html = text;
  for (const link of links) {
    html = html.replace(link.text, wikiLink(link.url, link.text));
  }
  return html;
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function actionAnchorId(item: ActionItem): string {
  return `action-${item.id}`;
}
