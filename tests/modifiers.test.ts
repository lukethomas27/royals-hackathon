import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultModifiers, modifierError, unitPrice } from "../src/lib/square/modifiers";
import { mockCatalogForLocation } from "../src/lib/square/mock";

test("modifier limits, defaults, repeated quantities and display prices", () => {
  const item = { ...mockCatalogForLocation()[1], modifierLists: [{ id: "sauces", name: "Sauces", min: 1, max: 3, allowQuantities: true,
    modifiers: [{ id: "sauce", name: "Sauce", priceMoney: { amount: 100, currency: "CAD" }, onByDefault: true }] }] };
  assert.deepEqual(defaultModifiers(item), [{ id: "sauce", quantity: 1 }]);
  assert.ok(modifierError(item, []));
  assert.equal(modifierError(item, [{ id: "sauce", quantity: 3 }]), null);
  assert.ok(modifierError(item, [{ id: "sauce", quantity: 4 }]));
  assert.equal(unitPrice({ item, variation: item.variations[0], modifiers: [{ id: "sauce", quantity: 2 }] }), 1299);
  item.modifierLists[0].allowQuantities = false;
  assert.ok(modifierError(item, [{ id: "sauce", quantity: 2 }]));
  assert.ok(modifierError({ ...item, modifierLists: [{ ...item.modifierLists[0], unavailable: true }] }, [{ id: "sauce", quantity: 1 }]));
});
