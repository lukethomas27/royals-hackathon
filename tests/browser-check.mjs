import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const readyOrders = new Set();
const submitted = [];
const item = { id: 'test-item', name: 'Test Pizza', description: null, categoryId: 'food', categoryName: 'Food', taxIds: [], onlineVisible: true, selfServeEnabled: true,
 variations: [{ id: 'test-var', name: 'Regular', priceMoney: { amount: 500, currency: 'CAD' }, soldOut: false, inventoryCount: null }],
 modifierLists: [{ id: 'toppings', name: 'Toppings', min: 0, max: 2, allowQuantities: false, modifiers: [{ id: 'cheese', name: 'Cheese', priceMoney: { amount: 125, currency: 'CAD' }, onByDefault: false }] }] };
await page.route('**/*', async route => {
 const url = new URL(route.request().url());
 if (url.hostname !== '127.0.0.1') return route.abort();
 if (url.pathname === '/api/stands') {
  const response = await route.fetch(); const data = await response.json();
  data.stands.forEach(s => { s.isOpen = true; });
  return route.fulfill({ json: data });
 }
 if (url.pathname === '/api/menu') return route.fulfill({ json: { items: [item], taxesById: {}, source: 'mock' } });
 if (url.pathname === '/api/quote') return route.fulfill({ json: { quote: { currency: 'CAD', subtotalCents: 1250, discountCents: 0, taxCents: 0, totalCents: 1250, taxLines: [], source: 'mock' } } });
 if (url.pathname === '/api/orders') {
  submitted.push(route.request().postDataJSON());
  return route.fulfill({ json: { orderId: `browser-order-${submitted.length}`, paidWith: 'mock', amount: { amount: 1250, currency: 'CAD' }, requiresIdCheck: false } });
 }
 if (url.pathname === '/api/orders/status') return route.fulfill({ json: { orders: (url.searchParams.get('ids') || '').split(',').map(orderId => ({ orderId, stage: readyOrders.has(orderId) ? 'ready' : 'preparing', updatedAt: null })) } });
 return route.continue();
});
try {
 await page.goto('http://127.0.0.1:3017', { waitUntil: 'networkidle' });
 assert.equal(await page.getByRole('button', { name: /Concession 1/ }).count(), 0);
 await page.getByRole('button', { name: /MrMr Pizza.*View menu/ }).click();
 await page.getByRole('button', { name: 'COMBO', exact: true }).click();
 await page.getByText('No combo items available yet.').waitFor();
 await page.getByRole('button', { name: 'FOOD', exact: true }).click();
 await page.getByRole('button', { name: 'Add Test Pizza to cart, choose an option' }).click();
 await page.getByRole('radio', { name: /Regular/ }).click();
 await page.getByRole('checkbox', { name: /Cheese/ }).check();
 await page.getByRole('button', { name: 'Increase quantity' }).click();
 await page.getByRole('button', { name: 'Add 2 Regular to cart' }).click();
 // Header cart opens checkout.
 await page.getByRole('button', { name: /cart/i }).first().click();
 await page.getByPlaceholder('First name').fill('Test Fan');
 await page.getByPlaceholder('Phone number').fill('2505550123');
 await page.getByRole('button', { name: /Place order ·/ }).click();
 await page.getByText('Being prepared', { exact: true }).first().waitFor();
 assert.equal(submitted[0].locationId, 'LOC_MOCK_2');
 assert.deepEqual(submitted[0].lines, [{ itemId: 'test-item', variationId: 'test-var', quantity: 2, modifiers: [{ id: 'cheese', quantity: 1 }] }]);
 await page.getByRole('button', { name: 'Back to stands' }).first().click();
 await page.getByRole('button', { name: /Fan Deck Bar.*View menu/ }).click();
 await page.getByRole('button', { name: 'Just browsing' }).click();
 await page.getByRole('button', { name: 'Add Test Pizza to cart, choose an option' }).click();
 await page.getByRole('radio', { name: /Regular/ }).click();
 await page.getByRole('button', { name: 'Add 1 Regular to cart' }).click();
 await page.getByRole('button', { name: /cart/i }).first().click();
 await page.getByPlaceholder('First name').fill('Test Fan');
 await page.getByPlaceholder('Phone number').fill('2505550123');
 const place = page.getByRole('button', { name: /Place order ·/ });
 assert.equal(await place.isDisabled(), true);
 await page.getByRole('combobox', { name: 'Section' }).selectOption('108');
 assert.equal(await place.isDisabled(), true);
 await page.getByRole('textbox', { name: 'Row', exact: true }).fill('A');
 assert.equal(await place.isDisabled(), true);
 await page.getByRole('textbox', { name: 'Seat', exact: true }).fill('12');
 assert.equal(await place.isEnabled(), true);
 await place.click();
 await page.getByText('Being prepared', { exact: true }).first().waitFor();
 assert.deepEqual(submitted[1].seat, { section: '108', row: 'A', seat: '12' });
 assert.equal(submitted[1].locationId, 'LOC_MOCK_4');
 await page.waitForFunction(() => {
   const orders = JSON.parse(localStorage.getItem('arenapulse:orders:v1') || '[]');
   return orders.length === 2 && orders.every(o => o.stage === 'preparing');
 }, undefined, { timeout: 15000 });
 const orders = await page.evaluate(() => JSON.parse(localStorage.getItem('arenapulse:orders:v1')));
 assert.equal(orders.length, 2);
 assert.equal(new Set(orders.map(o => o.orderId)).size, 2);
 assert.equal(orders.find(o => o.locationId === 'LOC_MOCK_2').orderId, 'browser-order-1');
 assert.equal(orders.find(o => o.locationId === 'LOC_MOCK_4').orderId, 'browser-order-2');
 readyOrders.add('browser-order-1');
 await page.waitForFunction(() => {
   const orders = JSON.parse(localStorage.getItem('arenapulse:orders:v1'));
   return orders.find(o => o.orderId === 'browser-order-1')?.stage === 'ready';
 }, undefined, { timeout: 15000 });
 const updated = await page.evaluate(() => JSON.parse(localStorage.getItem('arenapulse:orders:v1')));
 assert.equal(updated.find(o => o.orderId === 'browser-order-2').stage, 'preparing');
 await page.getByText('Being prepared', { exact: true }).first().waitFor();
 assert.equal(await page.getByText('On its way', { exact: true }).count(), 0);
 await page.getByRole('button', { name: 'Back to stands' }).first().click();
 await page.getByRole('button', { name: /Your order.*MrMr/ }).click();
 await page.getByText('Ready for pickup', { exact: true }).first().waitFor();
 await page.getByText('Head to MrMr Pizza & Fried Chicken and give the name Test Fan.').waitFor();
 await page.screenshot({ path: join(tmpdir(), 'royals-ready.png'), fullPage: true });
 console.log('PASS: two distinct checkout IDs; marking pickup ready updates only its tracker; Fan Deck remains preparing');
 console.log('PASS: mobile browsing, COMBO, modifier quantity, required Fan Deck section/row/seat');
} finally { await browser.close(); }
