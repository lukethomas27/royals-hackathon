"use client";
import { ModifierSelection, SquareCatalogItem } from "@/lib/square/types";

export default function ModifierPicker({ item, value, onChange }: {
  item: SquareCatalogItem; value: ModifierSelection[]; onChange: (value: ModifierSelection[]) => void;
}) {
  return <div className="space-y-3 px-4">{(item.modifierLists ?? []).map((list) => <fieldset key={list.id}>
    <legend className="an-label">{list.name} · {list.min ? `Choose at least ${list.min}` : "Optional"}{list.max ? ` (max ${list.max})` : ""}</legend>
    {list.unavailable && <p>Options unavailable. Please order this item at the counter.</p>}
    {list.modifiers.map((m) => {
      const quantity = value.find((s) => s.id === m.id)?.quantity ?? 0;
      const update = (q: number) => onChange([...value.filter((s) => s.id !== m.id), ...(q > 0 ? [{ id: m.id, quantity: q }] : [])]);
      return <label key={m.id} className="flex items-center justify-between gap-3 py-2">
        <span>{m.name}{m.priceMoney ? ` · $${(m.priceMoney.amount / 100).toFixed(2)}` : ""}</span>
        {list.allowQuantities
          ? <input aria-label={`${m.name} quantity`} type="number" min={0} max={20} value={quantity} onChange={(e) => update(Number(e.target.value))} className="w-16" />
          : <input type="checkbox" checked={quantity > 0} onChange={(e) => update(e.target.checked ? 1 : 0)} />}
      </label>;
    })}
  </fieldset>)}</div>;
}
