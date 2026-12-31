const test = require('node:test');
const assert = require('node:assert/strict');
const { products, matches, lookup, filterProducts, validLine, updateBag, summary, money } = require('../store.js');

test('every product has an ID, a unique photo, valid pricing and a size', () => {
  assert.equal(new Set(products.map(p=>p.id)).size, products.length);
  assert.equal(new Set(products.map(p=>p.picture)).size, products.length);
  for (const p of products) {
    assert(p.price > 0 && p.sizes.length > 0);
    if (p.original) assert(p.original > p.price);
  }
});

test('search matches separate terms across colour, name and category', () => {
  assert(matches(lookup('drift'), '  SILVER shoes '));
  assert(!matches(lookup('drift'), 'silver jacket'));
});

test('filters combine and sorting leaves the original catalogue intact', () => {
  const original = products.slice();
  const list = filterProducts(products, {category:'shoes', size:'UK 7', max:7500, sort:'low'});
  assert.deepEqual(list.map(p=>p.id), ['drift', 'velocity']);
  assert.deepEqual(products, original);
  assert.deepEqual(filterProducts(products,{category:'apparel',size:'UK 9'}), []);
});

test('sizes are distinct bag entries, repeated additions merge', () => {
  const bag = updateBag([], 'air', 'S', 1);
  const next = updateBag(updateBag(bag, 'air', 'M', 1), 'air', 'S', 2);
  assert.equal(next.length, 2);
  assert.equal(next[0].qty, 3);
  assert.equal(bag[0].qty, 1);
  assert.deepEqual(updateBag(next, 'air', 'S', -10), [{id:'air', size:'M', qty:1}]);
});

test('bag enforces quantity bounds and rejects malformed data', () => {
  assert.equal(updateBag([], 'cap', 'One size', 45)[0].qty,10);
  assert.deepEqual(updateBag([], 'air', 'UK 7', 1),[]);
  assert.deepEqual(updateBag([], 'bad', 'S', 1),[]);
  for (const qty of [0, -1, 1.5, '5', 11]) assert.equal(validLine({id:'air', size:'S', qty}),false);
  assert.equal(validLine(null),false);
});

test('delivery fees and INR totals update with quantity and speed', () => {
  assert.equal(summary([]).total,0);
  const bag = updateBag([], 'air', 'M', 2);
  assert.deepEqual(summary(bag), {count:2,subtotal:2998,shipping:99,total:3097});
  const more = updateBag(bag, 'crew','UK 4–7',1);
  assert.equal(summary(more).shipping,0);
  assert.equal(summary(more,true).total,3696);
  assert.equal(money(123456),'₹1,23,456');
});