import { SquareCatalogItem } from "./square/types";

/** Presentation only: retain original items, categories and catalog IDs. */
export function groupMenu(items: SquareCatalogItem[]) {
  const groups = new Map<string, SquareCatalogItem[]>([["FOOD", []], ["DRINK", []], ["COMBO", []]]);
  for (const item of items) {
    const category = item.categoryName?.trim() || "Other";
    const key = /^(food|snacks?|sweets)$/i.test(category) ? "FOOD"
      : /^(beer|wine(?:, cider & coolers)?|liquor|na bev(?: pst exempt)?)$/i.test(category) ? "DRINK"
      : /^combos?$/i.test(category) ? "COMBO" : category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  return groups;
}
