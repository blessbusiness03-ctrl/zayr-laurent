// ===== Product data (yahan apne products badal sakte hain) =====
const IMG = id => `https://images.unsplash.com/${id}?w=600&q=80`;

const products = [
  { id: 1, name: 'Rani Haar Necklace',     cat: 'necklace', type: '22K Gold',      price: 185000, old: 210000, tag: 'Bridal',     img: IMG('photo-1599643478518-a784e5dc4c8f') },
  { id: 2, name: 'Solitaire Diamond Ring', cat: 'ring',     type: '18K Diamond',   price: 92000,  old: null,   tag: 'Bestseller', img: IMG('photo-1605100804763-247f67b3557e') },
  { id: 3, name: 'Kundan Jhumka',          cat: 'earring',  type: '22K Kundan',    price: 48500,  old: 54000,  tag: 'New',        img: IMG('photo-1535632066927-ab7c9ab60908') },
  { id: 4, name: 'Classic Gold Kada',      cat: 'bangle',   type: '22K Gold',      price: 76000,  old: null,   tag: '',           img: IMG('photo-1602751584552-8ba73aad10e1') },
  { id: 5, name: 'Pearl Layered Mala',     cat: 'necklace', type: 'Gold & Pearl',  price: 64000,  old: 72000,  tag: 'Trending',   img: IMG('photo-1611591437281-460bfbe1220a') },
  { id: 6, name: 'Eternity Band',          cat: 'ring',     type: '18K Diamond',   price: 58000,  old: null,   tag: '',           img: IMG('photo-1515562141207-7a88fb7ce338') },
  { id: 7, name: 'Diamond Drop Earrings',  cat: 'earring',  type: '18K Diamond',   price: 71000,  old: 79000,  tag: 'Bestseller', img: IMG('photo-1573408301185-9146fe634ad0') },
  { id: 8, name: 'Antique Bangle Set',     cat: 'bangle',   type: '22K Antique',   price: 132000, old: null,   tag: 'Bridal',     img: IMG('photo-1588444837495-c6cfeb53f32d') },
];

const rupee = n => '₹' + n.toLocaleString('en-IN');
const $ = s => document.querySelector(s);

// ===== Render products =====
const grid = $('#productsGrid');
const wishlist = new Set();

function renderProducts(filter = 'all') {
  const list = filter === 'all' ? products : products.filter(p => p.cat === filter);
  grid.innerHTML = list.map((p, i) => `
    <article class="product" style="animation-delay:${i * 0.06}s">
      <div class="product-img">
        <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'">
        ${p.tag ? `<span class="product-tag">${p.tag}</span>` : ''}
        <button class="wish ${wishlist.has(p.id) ? 'active' : ''}" data-wish="${p.id}" aria-label="Wishlist">♥</button>
      </div>
      <div class="product-body">
        <small>${p.type}</small>
        <h4>${p.name}</h4>
        <div class="price">${rupee(p.price)}${p.old ? `<del>${rupee(p.old)}</del>` : ''}</div>
        <button class="btn btn-outline add-btn" data-add="${p.id}">Add to Cart</button>
      </div>
    </article>`).join('');
}
renderProducts();

// Filters
function setFilter(f) {
  document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b.dataset.filter === f));
  renderProducts(f);
}
$('#filters').addEventListener('click', e => {
  if (e.target.matches('.filter')) setFilter(e.target.dataset.filter);
});
document.querySelectorAll('.collection').forEach(c =>
  c.addEventListener('click', () => setFilter(c.dataset.cat))
);

// ===== Cart =====
let cart = [];
try { cart = JSON.parse(localStorage.getItem('zl-cart')) || []; } catch (e) { cart = []; }

function saveCart() {
  try { localStorage.setItem('zl-cart', JSON.stringify(cart)); } catch (e) {}
}

function renderCart() {
  const items = $('#cartItems');
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.qty * products.find(p => p.id === i.id).price, 0);
  $('#cartCount').textContent = count;
  $('#cartTotal').textContent = rupee(total);

  if (!cart.length) {
    items.innerHTML = '<p class="cart-empty">Aapka cart khaali hai ✦</p>';
    return;
  }
  items.innerHTML = cart.map(i => {
    const p = products.find(x => x.id === i.id);
    return `
      <div class="cart-item">
        <img src="${p.img}" alt="${p.name}" onerror="this.style.visibility='hidden'">
        <div>
          <h6>${p.name}</h6>
          <div>${rupee(p.price)}</div>
          <div class="qty">
            <button data-dec="${p.id}">−</button><span>${i.qty}</span><button data-inc="${p.id}">+</button>
          </div>
        </div>
        <button class="remove" data-remove="${p.id}">Hatayein</button>
      </div>`;
  }).join('');
}

function addToCart(id) {
  const item = cart.find(i => i.id === id);
  item ? item.qty++ : cart.push({ id, qty: 1 });
  saveCart(); renderCart();
  showToast(`${products.find(p => p.id === id).name} cart mein add ho gaya`);
}

grid.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  const wish = e.target.closest('[data-wish]');
  if (add) addToCart(+add.dataset.add);
  if (wish) {
    const id = +wish.dataset.wish;
    wishlist.has(id) ? wishlist.delete(id) : wishlist.add(id);
    wish.classList.toggle('active');
    showToast(wishlist.has(id) ? 'Wishlist mein add kiya ♥' : 'Wishlist se hataya');
  }
});

$('#cartItems').addEventListener('click', e => {
  const t = e.target;
  const id = +(t.dataset.inc || t.dataset.dec || t.dataset.remove);
  if (!id) return;
  const item = cart.find(i => i.id === id);
  if (t.dataset.inc) item.qty++;
  if (t.dataset.dec) item.qty--;
  if (t.dataset.remove || item.qty < 1) cart = cart.filter(i => i.id !== id);
  saveCart(); renderCart();
});

const openCart = () => { $('#cart').classList.add('open'); $('#overlay').classList.add('show'); };
const closeCart = () => { $('#cart').classList.remove('open'); $('#overlay').classList.remove('show'); $('#menu').classList.remove('open'); };
$('#cartBtn').addEventListener('click', openCart);
$('#closeCart').addEventListener('click', closeCart);
$('#overlay').addEventListener('click', closeCart);

$('#checkoutBtn').addEventListener('click', () => {
  if (!cart.length) return showToast('Pehle kuch products add karein');
  cart = []; saveCart(); renderCart(); closeCart();
  showToast('Shukriya! Aapka order place ho gaya 🎉');
});

renderCart();

// ===== Mobile menu =====
$('#hamburger').addEventListener('click', () => {
  const open = $('#menu').classList.toggle('open');
  $('#overlay').classList.toggle('show', open);
});
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', closeCart));

// ===== Header shadow on scroll =====
window.addEventListener('scroll', () => {
  $('#header').classList.toggle('scrolled', window.scrollY > 20);
});

// ===== Reveal on scroll =====
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// ===== Forms =====
$('#newsletterForm').addEventListener('submit', e => {
  e.preventDefault(); e.target.reset();
  showToast('Subscribe karne ke liye shukriya!');
});
$('#contactForm').addEventListener('submit', e => {
  e.preventDefault(); e.target.reset();
  showToast('Appointment request mil gayi. Hum jaldi call karenge!');
});

// ===== Toast =====
let toastTimer;
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
