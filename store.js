// The catalogue and price calculations are independent of the page and DOM.
const shoeSizes = ['UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const products = [
  {id: 'velocity', name: 'Velocity Pro', category: 'shoes', type: 'Road running shoes', color: 'Volt / Chalk', price: 7499, fresh: true, sizes: shoeSizes,
   description: 'Light mesh, a curved sole and a smooth roll through each stride. A responsive pair for fast intervals and race mornings.'},
  {id: 'air', name: 'AeroLite Tee', category: 'apparel', type: 'Running T-shirt', color: 'Carbon black', price: 1499, sizes: clothingSizes,
   description: 'A relaxed running tee with a fine mesh knit and flat seams. The raglan sleeves leave room for your arms to swing.'},
  {id: 'drift', name: 'Drift Max', category: 'shoes', type: 'Daily running shoes', color: 'Cloud / Silver', price: 5999, original: 7499, sizes: shoeSizes,
   description: 'Soft cushioning from heel to toe and a padded collar make this a comfortable choice for easy miles and long walks.'},
  {id: 'cap', name: 'Pace Cap', category: 'accessories', type: 'Running cap', color: 'Black', price: 999, sizes: ['One size'],
   description: 'A curved peak keeps the sun out of your eyes. Side vents let heat escape and a rear strap adjusts the fit.'},
  {id: 'split', name: 'Split 5″ Shorts', category: 'apparel', type: 'Running shorts', color: 'Slate blue', price: 1899, fresh: true, sizes: clothingSizes,
   description: 'Lightweight shorts with a five-inch inseam, a stretch waistband and a small zipped pocket for your key.'},
  {id: 'flare', name: 'Velocity Race', category: 'shoes', type: 'Race day shoes', color: 'Flame orange', price: 8499, fresh: true, sizes: shoeSizes,
   description: 'A snug racing fit with a springy foam platform. The airy upper and grippy rubber forefoot suit short, fast road efforts.'},
  {id: 'crew', name: 'Core Crew Socks', category: 'accessories', type: 'Running socks', color: 'White', price: 499, sizes: ['UK 4–7', 'UK 8–11'],
   description: 'Ribbed crew socks with a close-fitting arch and extra padding at the heel and toe. Sold as one pair.'},
  {id: 'shell', name: 'Wind Shell', category: 'apparel', type: 'Running jacket', color: 'Slate / Carbon', price: 3199, original: 3999, sizes: clothingSizes,
   description: 'A light, packable layer for breezy training days. The full zip makes it easy to cool down as your pace picks up.'},
  {id: 'vista', name: 'Vista Wrap', category: 'accessories', type: 'Running sunglasses', color: 'Ember / Black', price: 2499, fresh: true, sizes: ['One size'],
   description: 'A wide, curved mirrored lens with a light frame. Textured nose pads help the glasses stay put when you pick up speed.'}
].map((product, picture) => ({ ...product, picture }));

const lookup = id => products.find(product => product.id === id);
const money = value => '₹' + value.toLocaleString('en-IN');
const freeShipping = 2999;

function matches(product, query) {
  const words = [product.name, product.category, product.type, product.color, product.description].join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(term => words.includes(term));
}

function filterProducts(list, {category, size, max, sort}) {
  const result = list.filter(p =>
    (!category || category === p.category) &&
    (!size || p.sizes.includes(size)) &&
    (!max || p.price <= max)
  );
  if (sort === 'low') result.sort((a, b) => a.price - b.price);
  if (sort === 'high') result.sort((a, b) => b.price - a.price);
  if (sort === 'new') result.sort((a, b) => Number(!!b.fresh) - Number(!!a.fresh));
  return result;
}

function validLine(line) {
  return !!line && !!lookup(line.id)?.sizes.includes(line.size) &&
    Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 10;
}

function updateBag(lines, id, size, delta) {
  if (!lookup(id)?.sizes.includes(size) || !Number.isInteger(delta)) return lines;
  const same = line => line.id === id && line.size === size;
  const current = lines.find(same);
  const qty = Math.min(10, (current?.qty || 0) + delta);
  if (qty < 1) return lines.filter(line => !same(line));
  if (!current) return [...lines, {id, size, qty}];
  return lines.map(line => same(line) ? {...line, qty} : line);
}

function summary(lines, express = false) {
  const subtotal = lines.reduce((sum, line) => sum + lookup(line.id).price * line.qty, 0);
  const shipping = !subtotal ? 0 : express ? 199 : subtotal >= freeShipping ? 0 : 99;
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  return {subtotal, shipping, total: subtotal + shipping, count};
}

if (typeof module !== 'undefined') {
  module.exports = {products, lookup, money, matches, filterProducts, validLine, updateBag, summary};
}
