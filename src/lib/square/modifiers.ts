import { ModifierSelection, SquareCatalogItem } from "./types";
import type { CartLine } from "./tax";

export function defaultModifiers(item: SquareCatalogItem): ModifierSelection[] {
  return (item.modifierLists ?? []).flatMap((list) => list.modifiers.filter((m) => m.onByDefault).map((m) => ({ id: m.id, quantity: 1 })));
}
export function modifierError(item: SquareCatalogItem, selections: ModifierSelection[]): string | null {
  if (!Array.isArray(selections)) return "Invalid modifier selection.";
  const lists = item.modifierLists ?? [];
  const allowed = new Set(lists.flatMap((list) => list.modifiers.map((m) => m.id)));
  const seen = new Set<string>();
  for (const s of selections) {
    if (!s || !allowed.has(s.id) || seen.has(s.id) || !Number.isInteger(s.quantity) || s.quantity < 1 || s.quantity > 20) return "Invalid modifier selection.";
    seen.add(s.id);
  }
  for (const list of lists) {
    if (list.unavailable) return "Options are unavailable for this item. Please order it at the counter.";
    const chosen = selections.filter((s) => list.modifiers.some((m) => m.id === s.id));
    const count = chosen.reduce((sum, s) => sum + s.quantity, 0);
    if (!list.allowQuantities && chosen.some((s) => s.quantity !== 1)) return `Choose each ${list.name} option only once.`;
    if (count < list.min || (list.max > 0 && count > list.max)) return `Choose ${list.min}${list.max ? `–${list.max}` : " or more"} options for ${list.name}.`;
  }
  return null;
}
export function cartLineKey(line: Pick<CartLine, "variation" | "modifiers">): string {
  return JSON.stringify([line.variation.id, [...(line.modifiers ?? [])].sort((a, b) => a.id.localeCompare(b.id))]);
}
export function modifierNames(line: Pick<CartLine, "item" | "modifiers">): string {
  const all = (line.item.modifierLists ?? []).flatMap((list) => list.modifiers);
  return (line.modifiers ?? []).map((s) => `${s.quantity} × ${all.find((m) => m.id === s.id)?.name ?? s.id}`).join(", ");
}
export function unitPrice(line: Pick<CartLine, "item" | "variation" | "modifiers">): number {
  const all = (line.item.modifierLists ?? []).flatMap((list) => list.modifiers);
  return (line.variation.priceMoney?.amount ?? 0) + (line.modifiers ?? []).reduce((sum, s) => sum + (all.find((m) => m.id === s.id)?.priceMoney?.amount ?? 0) * s.quantity, 0);
}
