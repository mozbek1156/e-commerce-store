const productsEl = document.getElementById('products');
const loadingEl = document.getElementById('loading');
const categoriesEl = document.getElementById('categories');
const catalogsWrap = document.getElementById('catalogsWrap');
const searchCategorySelect = document.getElementById('searchCategorySelect');

let allProducts = [];
let categories = [];
let catalogs = [];
let activeCategoryId = '';

function escapeHtml(str) {
  if (str == null) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function productToCard(p, options = {}) {
  const showCatalog = options.showCatalog !== false;
  const img = p.image_url
    ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy">`
    : '<span class="no-image">Görsel yok</span>';
  const desc = p.description
    ? `<p class="description">${escapeHtml(p.description)}</p>`
    : '';
  const price = p.price ? `<p class="price">${escapeHtml(p.price)}</p>` : '';
  const categoryBadge = p.category_name
    ? `<span class="product-badge category-badge">${escapeHtml(p.category_name)}</span>`
    : '';
  const catalogBadge = showCatalog && p.catalog_name
    ? `<span class="product-badge catalog-badge">${escapeHtml(p.catalog_name)}</span>`
    : '';
  const badges = [categoryBadge, catalogBadge].filter(Boolean).join('');
  return `
    <article class="product-card" data-id="${p.id}" style="cursor: pointer;">
      <div class="product-card-badges">${badges}</div>
      <div class="img-wrap">${img}</div>
      <div class="body">
        <h3>${escapeHtml(p.name)}</h3>
        ${desc}
        ${price}
      </div>
    </article>
  `;
}

async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    categories = await res.json();
    renderCategories();
  } catch (_) {
    categories = [];
  }
}

function renderCategories() {
  const pills = categories.map(c =>
    `<button type="button" class="category-pill" data-category-id="${c.id}">${escapeHtml(c.name)}</button>`
  ).join('');
  categoriesEl.innerHTML = '<button type="button" class="category-pill active" data-category-id="">Tümü</button>' + pills;

  categoriesEl.querySelectorAll('.category-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      categoriesEl.querySelectorAll('.category-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategoryId = btn.dataset.categoryId || '';
      
      // Update top select to match
      if(searchCategorySelect) {
        searchCategorySelect.value = activeCategoryId;
      }
      
      filterAndRender();
      categoriesEl.style.display = 'none'; // Close dropdown on selection
    });
  });

  // Populate the Search Bar Select Dropdown
  if (searchCategorySelect) {
    searchCategorySelect.innerHTML = '<option value="">Tüm Kategoriler</option>' + categories.map(c =>
      `<option value="${c.id}">${escapeHtml(c.name)}</option>`
    ).join('');
    
    searchCategorySelect.addEventListener('change', (e) => {
      activeCategoryId = e.target.value;
      // sync pills
      categoriesEl.querySelectorAll('.category-pill').forEach(b => {
        b.classList.remove('active');
        if (b.dataset.categoryId == activeCategoryId) {
          b.classList.add('active');
        }
      });
      filterAndRender();
    });
  }
}

// Nav Bar Categories Dropdown Toggle
const catBtn = document.getElementById('catBtn');
if (catBtn) {
  catBtn.addEventListener('click', () => {
    categoriesEl.style.display = categoriesEl.style.display === 'none' ? 'block' : 'none';
  });
}


async function loadCatalogs() {
  try {
    const res = await fetch('/api/catalogs');
    catalogs = await res.json();
    renderCatalogBlocks();
  } catch (_) {
    catalogs = [];
  }
}

function renderCatalogBlocks() {
  if (!catalogs.length) {
    catalogsWrap.innerHTML = '';
    return;
  }
  catalogsWrap.innerHTML = catalogs.map(cat => {
    const inCatalog = allProducts.filter(p => p.catalog_id === cat.id);
    if (inCatalog.length === 0) return '';
    const cards = inCatalog.slice(0, 4).map(p => productToCard(p, { showCatalog: false })).join('');
    return `
      <div class="catalog-block container">
        <div class="catalog-block-header">
          <h2 class="section-title">${escapeHtml(cat.name)}</h2>
          ${cat.description ? `<p class="catalog-desc">${escapeHtml(cat.description)}</p>` : ''}
        </div>
        <div class="products-grid catalog-grid">${cards}</div>
      </div>
    `;
  }).filter(Boolean).join('');
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    allProducts = await res.json();
    await loadCategories();
    await loadCatalogs();
    loadingEl.remove();
    filterAndRender();
  } catch (err) {
    loadingEl.textContent = 'Ürünler yüklenirken hata oluştu.';
  }
}

const searchInput = document.getElementById('searchInput');
const productModal = document.getElementById('productModal');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.getElementById('closeModal');

function filterAndRender() {
  let list = allProducts;
  
  // Kategori Filtresi
  if (activeCategoryId !== '') {
    const id = parseInt(activeCategoryId, 10);
    list = list.filter(p => p.category_id === id);
  }
  
  // Arama Filtresi
  const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
  if (searchTerm) {
    list = list.filter(p => 
      p.name.toLowerCase().includes(searchTerm) || 
      (p.description && p.description.toLowerCase().includes(searchTerm))
    );
  }

  if (!list.length) {
    productsEl.innerHTML = '<p class="empty">Eşleşen ürün bulunamadı.</p>';
    return;
  }
  productsEl.innerHTML = list.map(p => productToCard(p)).join('');
}

if (searchInput) {
  searchInput.addEventListener('input', () => {
    filterAndRender();
  });
}

// Modal İşlemleri
productsEl.addEventListener('click', (e) => {
  const card = e.target.closest('.product-card');
  if (!card) return;
  const productId = parseInt(card.dataset.id, 10);
  const product = allProducts.find(p => p.id === productId);
  if (product) openModal(product);
});

// Ayrıca Kataloglardaki ürünlere de tıklamayı ekleyelim
catalogsWrap.addEventListener('click', (e) => {
  const card = e.target.closest('.product-card');
  if (!card) return;
  const productId = parseInt(card.dataset.id, 10);
  const product = allProducts.find(p => p.id === productId);
  if (product) openModal(product);
});

function openModal(p) {
  const img = p.image_url 
    ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}">`
    : `<span class="no-image" style="font-size:2rem; color:var(--muted)">Görsel Yok</span>`;
  
  const categoryBadge = p.category_name ? `<span class="product-badge category-badge">${escapeHtml(p.category_name)}</span>` : '';
  const catalogBadge = p.catalog_name ? `<span class="product-badge catalog-badge">${escapeHtml(p.catalog_name)}</span>` : '';
  const badges = [categoryBadge, catalogBadge].filter(Boolean).join('');

  modalBody.innerHTML = `
    <div class="modal-img-wrap">
      ${img}
    </div>
    <div class="modal-info">
      <div style="margin-bottom: 1rem; display:flex; gap:0.5rem;">${badges}</div>
      <h2>${escapeHtml(p.name)}</h2>
      ${p.price ? `<div class="price">${escapeHtml(p.price)}</div>` : ''}
      ${p.description ? `<div class="desc">${escapeHtml(p.description).replace(/\n/g, '<br>')}</div>` : '<div class="desc" style="color:var(--muted); font-style:italic;">Açıklama bulunmuyor.</div>'}
      <button class="btn btn-primary" style="width:100%; padding:0.8rem; font-size:1.1rem;" onclick="alert('Bu ürün katalog amaçlı sergilenmektedir. Satın alma işlemi aktif değildir.')">İlgileniyorum</button>
    </div>
  `;
  productModal.classList.add('active');
  document.body.style.overflow = 'hidden'; // Arka plan kaydırmayı engelle
}

function closeModal() {
  productModal.classList.remove('active');
  document.body.style.overflow = '';
}

if (closeModalBtn) {
  closeModalBtn.addEventListener('click', closeModal);
}

productModal.addEventListener('click', (e) => {
  if (e.target === productModal) {
    closeModal();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && productModal.classList.contains('active')) {
    closeModal();
  }
});

loadProducts();
