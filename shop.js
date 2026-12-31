'use strict';

const $ = selector => document.querySelector(selector);
const content = $('#content');
const dialog = $('#overlay');
const paths = {
  truck: '<path d="M1 6h13v11H7m-4 0H1V9m13 1h5l4 4v3h-2m-4 0h-3"/><circle cx="5" cy="17.5" r="2.4"/><circle cx="19" cy="17.5" r="2.4"/>',
  bag: '<path d="M4 7h16l1 14H3L4 7Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
  heart: '<path d="M12 21 3.7 12.6C-2.3 6.3 6.1-1.1 12 5.7c5.9-6.8 14.3.6 8.3 6.9Z"/>',
  menu: '<path d="M2 5h20M2 12h20M2 19h20"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.7"/><path d="m16 16 5.5 5.5"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  sliders: '<path d="M2 8h6m4 0h10M2 16h11m4 0h5"/><circle cx="10" cy="8" r="2"/><circle cx="15" cy="16" r="2"/>',
  check: '<path d="m4 12 5 5L21 5"/>'
};
const icon = name => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(i => i.outerHTML = icon(i.dataset.icon));

const labels = {all:'Shop All', new:'New Arrivals', shoes:'Shoes', apparel:'Apparel', accessories:'Accessories', sale:'Sale', wishlist:'Wishlist', search:'Search Results'};
const groups = ['shoes','apparel','accessories'];
const readList = key => {
  try {
    const list = JSON.parse(localStorage.getItem('tempo.' + key));
    if (Array.isArray(list)) return list;
  } catch {}
  return [];
};
function persist(key, list) {
  try { localStorage.setItem('tempo.' + key, JSON.stringify(list)); }
  catch { notify('Browser storage unavailable. Changes last for this visit.'); }
}
let bag = readList('bag').filter(validLine);
let wishes = readList('wishlist').filter(id => lookup(id));
let orders = readList('orders').filter(o => o && /^[A-Z0-9]+$/.test(String(o.code)) && Number.isFinite(o.total) && Number.isFinite(o.time) && Array.isArray(o.lines) && o.lines.every(validLine));
let page, query, filters, product, selectedSize, slide = 0, toastTimer, express;
const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const picture = p => `<span class="photo pic-${p.picture}" style="--x:${p.picture%3*50}%;--y:${Math.floor(p.picture/3)*50}%" role="img" aria-label="${p.name}, ${p.color}"></span>`;
const price = p => `<span class="price">${money(p.price)}${p.original ? ` <s>${money(p.original)}</s>` : ''}</span>`;
const closeButton = `<button class="icon close" aria-label="Close" data-action="close">${icon('close')}</button>`;
const homeLink = '<a class="under" href="#home">Home</a>';
const browse = '<a class="primary" href="#all">Shop all products</a>';
function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2100);
}
function refreshHeader() {
  const {count} = summary(bag);
  $('#counter').textContent = count;
  $('#counter').hidden = !count;
  $('#bagLink').setAttribute('aria-label', 'Shopping bag, ' + count + ' items');
  $('#wishLink').classList.toggle('saved', !!wishes.length);
}
function favorite(p) {
  return `<button class="icon favorite" data-wish="${p.id}" aria-label="Save ${p.name} to wishlist" aria-pressed="${wishes.includes(p.id)}">${icon('heart')}</button>`;
}
function card(p) {
  const tag = p.original ? `<span class="tag discount">${Math.round((1-p.price/p.original)*100)}% OFF</span>` : p.fresh ? '<span class="tag">NEW</span>' : '';
  return `<article class="card">
    <button class="open-product" data-product="${p.id}">
      <span class="tile">${picture(p)}${tag}</span>
      <span class="name">${p.name}</span><span class="kind">${p.type}</span>${price(p)}
    </button>
    ${favorite(p)}
    <button class="icon quick" aria-label="Quick add ${p.name}" data-product="${p.id}">${icon('plus')}</button>
  </article>`;
}
const campaigns = [
  {image:'hero', title:'Find your<br>pace', copy:'Performance gear for every kilometre.', link:'new', action:'Shop new arrivals'},
  {image:'stride', title:'Run<br>lighter', copy:'Breathable layers for hot days on the road.', link:'apparel', action:'Shop apparel'}
];
function renderSlide() {
  const s = campaigns[slide];
  $('#hero').innerHTML = `<img class="scene" src="assets/${s.image}.jpg" alt="" fetchpriority="high">
    <div class="wrap frame">
      <div class="pitch" aria-live="polite">
        <h1>${s.title}<span>.</span></h1><p>${s.copy}</p>
        <a class="primary lime" href="#${s.link}">${s.action}</a>
      </div>
      <div class="markers">${campaigns.map((c,i)=>`<button aria-label="Show campaign ${i+1}" aria-pressed="${i===slide}" data-slide="${i}"></button>`).join('')}</div>
      <div class="controls"><button class="icon" data-slide="${(slide+campaigns.length-1)%campaigns.length}" aria-label="Previous campaign">${icon('left')}</button>
      <button class="icon" data-slide="${(slide+1)%campaigns.length}" aria-label="Next campaign">${icon('right')}</button></div>
    </div>`;
  $('#hero').dataset.scene = s.image;
}
function renderHome() {
  content.innerHTML = `<section id="hero" class="hero" aria-label="Featured collections"></section>
    <section class="wrap featured"><div class="section-title"><h2>Best Sellers</h2><a href="#all" class="under">View all</a></div>
    <div class="grid">${products.slice(0,4).map(card).join('')}</div></section>
    <section class="wrap story"><div><h2>Run essentials</h2><p>Light layers and everyday accessories.</p>
    <a class="primary" href="#accessories">Shop accessories</a></div></section>`;
  renderSlide();
}
function baseList() {
  if (page === 'wishlist') return wishes.map(lookup);
  if (page === 'search') return products.filter(p=>matches(p,query));
  if (page === 'new') return products.filter(p=>p.fresh);
  if (page === 'sale') return products.filter(p=>p.original);
  if (groups.includes(page)) return products.filter(p=>p.category===page);
  return products;
}
function renderCollection() {
  const full = baseList(), list = filterProducts(full,filters);
  const count = ['size','max','category'].filter(k=>filters[k]).length;
  const title = page==='search' ? `Results for “${safe(query)}”` : labels[page];
  content.innerHTML = `<section class="wrap collection">
    <div class="crumb">${homeLink} ${icon('right')} ${labels[page]}</div>
    <h1>${title}</h1>
    ${full.length ? `<div class="toolbar"><button class="filter" data-action="filters">${icon('sliders')} Filters ${count?'('+count+')':''}</button>
      <span>${list.length} item${list.length===1?'':'s'}</span><label class="sort"><select aria-label="Sort products" id="sort">
        <option value="">Featured</option><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>${icon('down')}</label></div>`:''}
    ${count?`<div class="selected">${[labels[filters.category],filters.size,filters.max && 'Up to '+money(filters.max)].filter(Boolean).join(' · ')} <button class="under" data-action="clear">Clear filters</button></div>`:''}
    ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` :
      page==='wishlist' && !full.length ? empty('heart','Your wishlist is empty','Tap the heart on a product to save it here.',browse) :
      empty('search','No matching items','Try a different search or remove a filter.',count?'<button class="primary" data-action="clear">Clear filters</button>':'<button class="primary" data-action="search">Search again</button>')}
  </section>`;
  if ($('#sort')) $('#sort').value = filters.sort;
}
function route() {
  dialog.close();
  const [key, params] = location.hash.slice(1).split('?');
  page = Object.hasOwn(labels,key) ? key : 'home';
  query = (new URLSearchParams(params).get('q')||'').slice(0,80);
  filters = {sort:''};
  document.querySelectorAll('.links a').forEach(a=> a.classList.toggle('current',a.hash==='#'+page));
  document.title = (labels[page] || 'Performance Running Gear') + ' | Tempo Running';
  if (page==='home') renderHome();
  else renderCollection();
  refreshHeader();
  window.scrollTo(0,0);
}
function empty(glyph,title,copy,action) {
  return `<div class="empty">${icon(glyph)}<h3>${title}</h3><p>${copy}</p>${action}</div>`;
}
function openPanel(title,html,mode='drawer') {
  dialog.className = mode;
  dialog.innerHTML = `<div class="panel-head"><h2 id="modalTitle">${title}</h2>${closeButton}</div>${html}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[autofocus],.close')?.focus({preventScroll:true});
}
function searchPanel() {
  openPanel('Search',`<form id="searchForm" class="find">${icon('search')}<input type="search" id="searchBox" placeholder="Search shoes, apparel and more" aria-label="Search store" maxlength="80" autocomplete="off"><button>Search</button></form><div class="results" aria-live="polite"></div>`,'search-panel');
  const input = $('#searchBox');
  input.value = page==='search'?query:'';
  const suggest = () => {
    const term = input.value.trim();
    const choices = products.filter(p=>matches(p,term)).slice(0,5);
    $('.results').innerHTML = `<h3>${term?'Matching products':'Popular picks'}</h3>${choices.map(p=>`<button data-product="${p.id}" class="match">${picture(p)}<span>${p.name}<small>${p.color}</small></span>${price(p)}</button>`).join('') || '<p>No matches. Try “shoes” or “black”.</p>'}`;
  };
  suggest();
  input.oninput = suggest;
  input.focus();
  $('#searchForm').onsubmit = event => {
    event.preventDefault();
    dialog.close();
    const hash = input.value.trim() ? '#search?q='+encodeURIComponent(input.value.trim()) : '#all';
    if (location.hash===hash) route();
    else location.hash = hash;
  };
}
function filterPanel() {
  const items = baseList();
  const categories = [...new Set(items.map(p=>p.category))];
  const group = (name,title,values,display) => `<fieldset><legend>${title}</legend>
    <div class="pills">${['',...values].map(v=>`<label><input type="radio" name="${name}" value="${v}" ${(filters[name]||'')===v?'checked':''}><span>${v?display(v):'All'}</span></label>`).join('')}</div></fieldset>`;
  openPanel('Filters',`<form id="filterForm" class="flow">
    ${categories.length>1?group('category','Category',categories,v=>labels[v]):''}
    ${group('max','Maximum price',[1000,2000,4000,6000,8000],money)}
    ${group('size','Size',[...new Set(items.flatMap(p=>p.sizes))],v=>v)}
    <button class="primary full">Apply filters</button><button class="under" data-action="clear" type="button">Reset filters</button>
  </form>`);
  $('#filterForm').onsubmit = event => {
    event.preventDefault();
    const values = new FormData(event.target);
    filters = {sort:filters.sort,category:values.get('category'),size:values.get('size'),max:Number(values.get('max'))};
    dialog.close();
    renderCollection();
  };
}
const guide = `<h3>Shoes and socks</h3><p>Choose your usual UK size. For shoes, measure from heel to longest toe and allow a little room for movement.</p>
  <table><thead><tr><th>UK</th><th>Foot length (cm)</th></tr></thead><tbody>${shoeSizes.map((s,i)=>`<tr><td>${s}</td><td>${(24+i*0.85).toFixed(1)}</td></tr>`).join('')}</tbody></table>
  <h3>Apparel</h3><p>Measure your chest for tops and your waist for shorts.</p><table><thead><tr><th>Size</th><th>Chest (cm)</th><th>Waist (cm)</th></tr></thead><tbody>${clothingSizes.map((s,i)=>`<tr><td>${s}</td><td>${80+8*i}–${88+8*i}</td><td>${64+8*i}–${72+8*i}</td></tr>`).join('')}</tbody></table>`;
const shipping = `<p>Standard delivery takes 4–7 business days and costs ₹99. Orders of ₹2,999 or more qualify for free standard delivery.</p><p>Express delivery takes 2–3 business days and costs ₹199.</p><p>Unused items in their original packaging can be returned within 14 days of delivery.</p><p>These are sample policies for a portfolio demo. No orders are shipped.</p>`;
const info = {
  sizes:['Size guide', guide],
  delivery:['Shipping & returns',shipping],
  about:['About Tempo','<p>Tempo is a fictional running store built as a front-end portfolio project by Sriram Elumalai.</p><p>Explore the catalogue, save favourites and try a simulated checkout. Your bag, wishlist and demo orders stay in this browser.</p><p>This demo makes no sales and collects no payment or shipping information.</p><a class="under" target="_blank" rel="noopener" href="https://github.com/SRIRAMVS/tempo-running">View the project on GitHub</a>']
};
function openProduct(p) {
  product = p;
  selectedSize = p.sizes.length===1 ? p.sizes[0] : p.sizes.includes(filters.size) ? filters.size : '';
  dialog.className='details';
  dialog.innerHTML = `${closeButton}<div class="preview">${picture(p)}</div>
    <div class="detail-text">
      <small>${p.type}</small><h2 id="modalTitle">${p.name}</h2>${price(p)}
      <p>${p.description}</p><strong>Colour</strong> &nbsp; ${p.color}
      <div class="sizes-heading"><strong>Select size</strong>${p.sizes.length>1?'<button class="under" data-action="guide">Size guide</button>':''}</div>
      <div class="pills">${p.sizes.map(size=>`<button data-size="${size}" aria-pressed="${size===selectedSize}">${size}</button>`).join('')}</div>
      <div id="sizeError" role="alert"></div>
      <div class="buy"><button class="primary full" data-action="add">Add to bag</button>${favorite(p)}</div>
      <details id="guide"><summary>Fit &amp; sizing ${icon('down')}</summary>${p.sizes.length===1?'<p>One size fits most adults.</p>':guide}</details>
      <details><summary>Shipping &amp; returns ${icon('down')}</summary>${shipping}</details>
    </div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('.close').focus({preventScroll:true});
}
function lineItem(line,index,editable=false) {
  const p = lookup(line.id);
  return `<div class="line">${picture(p)}<div class="line-info">
    <div class="split"><strong>${p.name}</strong><strong>${money(p.price*line.qty)}</strong></div>
    <small>${p.color} · ${line.size}${editable?'':' · Qty '+line.qty}</small>
    ${editable?`<div class="split">
      <div class="qty">
        <button class="icon" data-delta="-1" data-index="${index}" aria-label="Decrease quantity for ${p.name}" ${line.qty===1?'disabled':''}>${icon('minus')}</button>
        ${line.qty}<button class="icon" data-delta="1" data-index="${index}" aria-label="Increase quantity for ${p.name}" ${line.qty>=10?'disabled':''}>${icon('plus')}</button>
      </div>
      <button class="under" data-delta="-10" data-index="${index}">Remove</button>
    </div>`:''}
  </div></div>`;
}
function totals(fast) {
  const {subtotal, shipping, total} = summary(bag, fast);
  return `<div class="split"><span>Subtotal</span>${money(subtotal)}</div><div class="split"><span>Shipping</span>${shipping?money(shipping):'Free'}</div>
    <div class="split total"><strong>Total</strong><strong>${money(total)}</strong></div>`;
}
function bagPanel(added=false) {
  const {count, subtotal} = summary(bag);
  openPanel('Shopping bag ('+count+')', !count ? empty('bag','Your bag is empty','Start with our collection of running gear.',browse) :
    `<div class="message">${icon(added?'check':'truck')}${added?'Added to your bag':subtotal>=freeShipping?'You qualify for free standard shipping.':'Add '+money(freeShipping-subtotal)+' for free standard shipping.'}</div>
    <div class="lines">${bag.map((line,i)=>lineItem(line,i,true)).join('')}</div>
    <div class="totals">${totals(false)}<button class="primary full" data-action="checkout">Checkout</button>
    <button class="under" data-action="close">Continue shopping</button></div>`);
}
function checkout() {
  express=false;
  openPanel('Checkout',`<div class="message">Portfolio demo. No charges or deliveries.</div>
    <div class="flow"><h3>Delivery address</h3><p>Demo Runner<br>12 Sample Street, Chennai<br>Tamil Nadu 600001, India</p>
    <fieldset><legend>Delivery method</legend>
      <label class="delivery"><input type="radio" name="speed" value="standard" checked>Standard · 4–7 days <strong>${summary(bag).shipping?'₹99':'Free'}</strong></label>
      <label class="delivery"><input type="radio" name="speed" value="express">Express · 2–3 days <strong>₹199</strong></label>
    </fieldset>
    <h3>Order summary</h3>${bag.map((l,i)=>lineItem(l,i)).join('')}
    </div><div class="totals"><div id="amounts">${totals(false)}</div>
    <button class="primary full" data-action="place">Place demo order</button>
    <button class="under" data-action="bag">Back to bag</button></div>`);
}
function placeOrder() {
  if (!bag.length) return;
  const time = Date.now();
  const code = time.toString(36).toUpperCase();
  const total = summary(bag,express).total;
  orders = [{code,time,total,lines:bag},...orders].slice(0,10);
  persist('orders', orders);
  bag=[];
  persist('bag',bag);
  refreshHeader();
  openPanel('Order confirmed',empty('check','Demo order #'+code,'Total '+money(total)+'. No money was taken and no items will be shipped.','<button class="primary" data-action="orders">View demo orders</button>'));
}
function orderPanel() {
  openPanel('Demo orders', orders.length?`<div class="flow"><p>The last ten demo orders on this browser.</p>
    ${orders.map(o=>`<details><summary>#${safe(o.code)} · ${money(o.total)} ${icon('down')}</summary>
      <small>${new Date(o.time).toLocaleDateString('en-IN',{dateStyle:'medium'})}</small>
      ${o.lines.map((line,i)=>lineItem(line,i)).join('')}</details>`).join('')}
      <button class="under" data-action="forget">Clear demo history</button></div>`:empty('bag','No demo orders yet','Completed checkouts appear here.',browse));
}
const actions = {
  close: () => dialog.close(), search:searchPanel, filters:filterPanel,
  clear:()=>{dialog.close();filters={sort:filters.sort};renderCollection();},
  menu:()=>openPanel('Menu',`<nav class="navigation">${['all','new',...groups,'sale','wishlist'].map(k=>`<a href="#${k}">${labels[k]} ${icon('right')}</a>`).join('')}</nav>`),
  bag:()=>bagPanel(), checkout, place:placeOrder, orders:orderPanel,
  forget:()=>{orders=[];persist('orders',orders);orderPanel();},
  guide:()=>{$('#guide').open=true;$('#guide').scrollIntoView({block:'start'});},
  add:()=>{
    if (!selectedSize) {
      $('#sizeError').textContent='Please select a size.';
      dialog.querySelector('[data-size]').focus();
      return;
    }
    if (bag.some(l=>l.id===product.id && l.size===selectedSize && l.qty>=10)) {
      $('#sizeError').textContent='You already have the maximum of 10 in your bag.';
      return;
    }
    bag = updateBag(bag, product.id, selectedSize, 1);
    persist('bag',bag);refreshHeader();bagPanel(true);
  }
};
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if (link) {
    dialog.close();
    if (link.hash===location.hash && link.hash!=='#content') route();
    return;
  }
  const button=event.target.closest('button');
  if (!button) return;
  const d=button.dataset;
  if (d.action) actions[d.action]();
  if (d.info) {
    const [name,html]=info[d.info];
    openPanel(name,`<div class="flow">${html}</div>`);
  }
  if (d.slide!==undefined) {
    slide=Number(d.slide);
    const prev=button.getAttribute('aria-label');
    renderSlide();
    [...document.querySelectorAll('#hero button')].find(b=>b.getAttribute('aria-label')===prev)?.focus({preventScroll:true});
  }
  if (d.product) openProduct(lookup(d.product));
  if (d.wish) {
    const exists=wishes.includes(d.wish);
    wishes=exists ? wishes.filter(id=>id!==d.wish) : [d.wish,...wishes];
    persist('wishlist',wishes);
    document.querySelectorAll('[data-wish]').forEach(b=>b.setAttribute('aria-pressed',wishes.includes(b.dataset.wish)));
    refreshHeader();
    if (!dialog.open) notify(exists?'Removed from wishlist':'Saved to wishlist');
    if (page==='wishlist') renderCollection();
  }
  if (d.size) {
    selectedSize=d.size;
    dialog.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b===button));
    $('#sizeError').textContent='';
  }
  if (d.delta) {
    const line=bag[Number(d.index)];
    const scroll=dialog.scrollTop;
    bag=updateBag(bag,line.id,line.size,Number(d.delta));
    persist('bag',bag);refreshHeader();bagPanel();
    dialog.scrollTop=scroll;
    dialog.querySelector(`[data-index="${d.index}"][data-delta="${d.delta}"]`)?.focus({preventScroll:true});
  }
});
document.addEventListener('change',event=>{
  if (event.target.id==='sort') {
    filters.sort=event.target.value;
    renderCollection();$('#sort').focus({preventScroll:true});
  }
  if (event.target.name==='speed') {
    express=event.target.value==='express';
    $('#amounts').innerHTML=totals(express);
  }
});
dialog.addEventListener('click',event=>{
  const r=dialog.getBoundingClientRect();
  if (event.target===dialog && (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)) dialog.close();
});
window.addEventListener('hashchange',route);
route();

