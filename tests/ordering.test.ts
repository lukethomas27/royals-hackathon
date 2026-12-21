import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { groupMenu } from "../src/lib/menuGroups";
import { cartLineKey } from "../src/lib/square/modifiers";

// No real credentials or network. All unrecognized requests throw.
process.chdir(mkdtempSync(join(tmpdir(), "royals-order-test-")));
for (const key of Object.keys(process.env)) {
  if (/SQUARE|REDIS|^KV_|VERCEL|STAFF_PASSCODE|ORDER_PROMO/.test(key)) delete process.env[key];
}
process.env.SQUARE_ACCESS_TOKEN = "fake-test-token";
process.env.ORDER_PROMO_CODE = "LOCAL_TEST_ONLY";
const ids = ["06KYFX4ZMH3XB", "LARSXNSYK7Z6G", "L21YPQA79XH0J", "LZQZQS9G9XF1M"];
ids.forEach((id, index) => { process.env[`SQUARE_STAND_SLOT_${index + 1}_LOCATION_ID`] = id; });
const calls: { path: string; body: Record<string, any> }[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
let ready = false;
const fixtureItems = ["Food", "Snacks", "Sweets", "Beer", "Wine", "NA Bev", null, "Specials"].map((cat, i) => ({
  type: "ITEM", id: `item${i}`, present_at_all_locations: true,
  item_data: { name: `Test item ${i}`, reporting_category: cat ? { id: cat } : undefined,
    modifier_list_info: i === 0 ? [{ modifier_list_id: "toppings", min_selected_modifiers: 0, max_selected_modifiers: 2 }] : [],
    variations: [{ type: "ITEM_VARIATION", id: `var${i}`, present_at_all_locations: true,
      item_variation_data: { name: "Regular", price_money: { amount: 500, currency: "CAD" } } }] }
}));
globalThis.fetch = async (input, init) => {
  const url = new URL(String(input));
  assert.equal(url.hostname, "connect.squareupsandbox.com");
  const path = url.pathname;
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  calls.push({ path, body });
  let result;
  if (path === "/v2/locations") result = { locations: ids.map((id, i) => ({ id, name: `SOFMC Concession ${i + 1}`, status: "ACTIVE", address: { country: "CA" } })) };
  else if (path === "/v2/catalog/search-catalog-items") result = { items: fixtureItems };
  else if (path === "/v2/catalog/batch-retrieve") result = { objects: [
    ...["Food", "Snacks", "Sweets", "Beer", "Wine", "NA Bev", "Specials"].map((name) => ({ type: "CATEGORY", id: name, category_data: { name } })),
    { type: "MODIFIER_LIST", id: "toppings", present_at_all_locations: true,
      modifier_list_data: { name: "Toppings", modifiers: [{ type: "MODIFIER", id: "cheese", modifier_data: { name: "Cheese", price_money: { amount: 125, currency: "CAD" } } }] } }
  ] };
  else if (path === "/v2/orders" || path === "/v2/orders/calculate") result = { order: { ...body.order, id: "testOrder", version: 1, total_money: { amount: 0, currency: "CAD" } } };
  else if (path === "/v2/orders/testOrder/pay") result = {};
  else if (path === "/v2/orders/batch-retrieve") result = { orders: [{ id: "testOrder", location_id: ids[1], state: "OPEN", fulfillments: [{ state: ready ? "PREPARED" : "RESERVED" }] }] };
  else throw new Error(`Unexpected network request: ${path}`);
  return Response.json(result);
};
const request = (path: string, body: unknown) => new NextRequest(`http://localhost${path}`, { method: "POST", body: JSON.stringify(body) });

test("customer ordering integration with intercepted Square transport", async (t) => {
  const { GET: stands } = await import("../src/app/api/stands/route");
  const { GET: menu } = await import("../src/app/api/menu/route");
  const { POST: order } = await import("../src/app/api/orders/route");
  const { POST: quote } = await import("../src/app/api/quote/route");
  const { GET: status } = await import("../src/app/api/orders/status/route");
  const { setStandOrderingState } = await import("../src/lib/staffState");
  for (const id of ids) await setStandOrderingState(id, { manualOverride: "open" });
  const base = { recipientName: "Test Fan", customerPhone: "2505550123", promoCode: "LOCAL_TEST_ONLY", lines: [{ itemId: "item0", variationId: "var0", quantity: 3 }] };
  await t.test("two renamed concessions plus Fan Deck; hidden location blocked even when staff opened it", async () => {
    const data = await (await stands()).json();
    assert.deepEqual(data.stands.map((s: {locationId: string}) => s.locationId), ids.slice(1));
    assert.deepEqual(data.stands.slice(0, 2).map((s: {fanName: string}) => s.fanName), ["MrMr Pizza & Fried Chicken", "Salty’s Dogs & Hoagies"]);
    assert.equal((await menu(new NextRequest(`http://localhost/api/menu?locationId=${ids[0]}`))).status, 404);
    assert.equal((await order(request("/api/orders", { ...base, locationId: ids[0] }))).status, 400);
    assert.equal((await quote(request("/api/quote", { ...base, locationId: ids[0] }))).status, 400);
  });
  await t.test("groups retain every item and original categories, with empty COMBO", async () => {
    const data = await (await menu(new NextRequest(`http://localhost/api/menu?locationId=${ids[1]}`))).json();
    const groups = groupMenu(data.items);
    assert.equal(groups.get("FOOD")?.length, 3);
    assert.equal(groups.get("DRINK")?.length, 3);
    assert.deepEqual(groups.get("COMBO"), []);
    assert.equal(groups.get("Other")?.length, 1);
    assert.equal(groups.get("Specials")?.length, 1);
    assert.equal([...groups.values()].flat().length, data.items.length);
    assert.equal(groups.get("FOOD")?.[1].categoryName, "Snacks");
    assert.equal(groups.get("FOOD")?.[0].modifierLists?.[0].modifiers[0].id, "cheese");
  });
  await t.test("plain and modified quantities and destination match in quote and created order", async () => {
    for (const locationId of ids.slice(1)) {
      for (const modifiers of [[], [{ id: "cheese", quantity: 1 }]]) {
        const body = { ...base, locationId, seat: { section: "108", row: "A", seat: "12" }, lines: [{ ...base.lines[0], modifiers }] };
        assert.equal((await quote(request("/api/quote", body))).status, 200);
        const response = await order(request("/api/orders", body));
        assert.equal(response.status, 200, JSON.stringify(await response.json()));
        const created = calls.filter((c) => c.path === "/v2/orders").at(-1)!.body.order;
        const priced = calls.filter((c) => c.path === "/v2/orders/calculate").at(-1)!.body.order;
        assert.equal(created.location_id, locationId);
        assert.deepEqual(created.line_items, priced.line_items);
        assert.equal(created.line_items[0].catalog_object_id, "var0");
        assert.equal(created.line_items[0].quantity, "3");
        assert.deepEqual(created.line_items[0].modifiers ?? [], modifiers.map((m) => ({ catalog_object_id: m.id, quantity: String(m.quantity) })));
        if (locationId === ids[3]) assert.match(created.fulfillments[0].delivery_details.note, /Sec 108 Row A Seat 12/);
      }
    }
  });
  await t.test("missing/blank/malformed seats rejected without creating orders", async () => {
    const count = calls.filter((c) => c.path === "/v2/orders").length;
    for (const seat of [undefined, {}, { section: "108", row: "A" }, { section: "108", seat: "12" }, { row: "A", seat: "12" }, { section: "108", row: " ", seat: "12" }, { section: "112", row: "A", seat: "12" }]) {
      assert.equal((await order(request("/api/orders", { ...base, locationId: ids[3], seat }))).status, 400);
    }
    assert.equal(calls.filter((c) => c.path === "/v2/orders").length, count);
  });
  await t.test("unknown and duplicate modifiers rejected; different selections get distinct cart lines", async () => {
    for (const modifiers of [[{ id: "invented", quantity: 1 }], [{ id: "cheese", quantity: 2 }], [{ id: "cheese", quantity: 1 }, { id: "cheese", quantity: 1 }]]) {
      assert.equal((await order(request("/api/orders", { ...base, locationId: ids[1], lines: [{ ...base.lines[0], modifiers }] }))).status, 400);
    }
    const variation = { id: "var0", name: "Regular", priceMoney: null, soldOut: false, inventoryCount: null };
    assert.notEqual(cartLineKey({ variation }), cartLineKey({ variation, modifiers: [{ id: "cheese", quantity: 1 }] }));
  });
  await t.test("Square Mark ready becomes customer ready status", async () => {
    const req = new NextRequest("http://localhost/api/orders/status?ids=testOrder");
    assert.equal((await (await status(req)).json()).orders[0].stage, "preparing");
    ready = true;
    assert.equal((await (await status(req)).json()).orders[0].stage, "ready");
  });
});
