const loginScreen = document.getElementById('loginScreen');
const adminScreen = document.getElementById('adminScreen');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const addProductForm = document.getElementById('addProductForm');
const addError = document.getElementById('addError');
const adminProductList = document.getElementById('adminProductList');
const logoutBtn = document.getElementById('logoutBtn');
const categorySelect = document.getElementById('category_id');
const catalogSelect = document.getElementById('catalog_id');
const sidebarToggle = document.getElementById('sidebarToggle');
const adminSidebar = document.querySelector('.admin-sidebar');

async function checkAuth() {
  loginScreen.style.display = 'flex'; // Ensure login is visible by default
  adminScreen.style.display = 'none';
  try {
    const res = await fetch('/api/admin/check');
    const data = await res.json();
    if (data.loggedIn) {
      loginScreen.style.display = 'none';
      adminScreen.style.display = 'flex';
      logoutBtn.style.display = 'inline-block';
      loadCategoriesAndCatalogs();
      loadAdminProducts();
    } else {
      // Not logged in, stay on login screen
      loginScreen.style.display = 'flex';
    }
  } catch (_) {
    loginScreen.style.display = 'flex';
  }
}

checkAuth();

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  const password = document.getElementById('password').value;
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      loginScreen.style.display = 'none';
      adminScreen.style.display = 'flex';
      logoutBtn.style.display = 'inline-block';
      loadCategoriesAndCatalogs();
      loadAdminProducts();
    } else {
      loginError.textContent = data.error || 'Giriş başarısız';
    }
  } catch (err) {
    loginError.textContent = 'Bağlantı hatası';
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  adminScreen.style.display = 'none';
  loginScreen.style.display = 'block';
  logoutBtn.style.display = 'none';
  document.getElementById('password').value = '';
});

// --- SIDEBAR TOGGLE ---
const adminOverlay = document.getElementById('adminOverlay');

if (sidebarToggle) {
  sidebarToggle.addEventListener('click', () => {
    adminSidebar.classList.toggle('show');
    if (adminOverlay) adminOverlay.classList.toggle('active');
  });
}

if (adminOverlay) {
  adminOverlay.addEventListener('click', () => {
    adminSidebar.classList.remove('show');
    adminOverlay.classList.remove('active');
  });
}

// Close sidebar when clicking a nav item on mobile
document.querySelectorAll('.admin-nav-item').forEach(item => {
  item.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      adminSidebar.classList.remove('show');
      if (adminOverlay) adminOverlay.classList.remove('active');
    }
  });
});

// ==========  GELİŞTİRİLMİŞ ADMİN İŞLEMLERİ ==========

// --- TAB YÖNETİMİ ---
const currentViewTitle = document.getElementById('currentViewTitle');
document.querySelectorAll('.admin-nav-item').forEach(btn => {
  if(!btn.dataset.tab) return;
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
    
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).style.display = 'block';
    if(currentViewTitle){
      currentViewTitle.textContent = btn.textContent.trim();
    }
  });
});

let allCategories = [];
let allCatalogs = [];

async function loadCategoriesAndCatalogs() {
  try {
    const [catRes, catalogRes] = await Promise.all([
      fetch('/api/categories'),
      fetch('/api/catalogs')
    ]);
    allCategories = await catRes.json();
    allCatalogs = await catalogRes.json();
    
    // Select kutularını güncelle
    categorySelect.innerHTML = '<option value="">— Seçin —</option>' +
      allCategories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    catalogSelect.innerHTML = '<option value="">— Seçin —</option>' +
      allCatalogs.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
      
    // Listeleri güncelle
    renderCategoryList();
    renderCatalogList();
  } catch (_) {}
}

const editProductId = document.getElementById('editProductId');
const saveProductBtn = document.getElementById('saveProductBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const productFormTitle = document.getElementById('productFormTitle');

addProductForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  addError.textContent = '';
  const payload = {
    name: document.getElementById('name').value.trim(),
    description: document.getElementById('description').value.trim(),
    price: document.getElementById('price').value.trim(),
    image_url: document.getElementById('image_url').value.trim(),
    category_id: document.getElementById('category_id').value || null,
    catalog_id: document.getElementById('catalog_id').value || null
  };
  
  const isEditing = !!editProductId.value;
  const url = isEditing ? `/api/admin/products/${editProductId.value}` : '/api/admin/products';
  const method = isEditing ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      resetProductForm();
      loadAdminProducts();
    } else {
      addError.textContent = data.error || (isEditing ? 'Ürün güncellenemedi' : 'Ürün eklenemedi');
    }
  } catch (err) {
    addError.textContent = 'Bağlantı hatası';
  }
});

function resetProductForm() {
  addProductForm.reset();
  editProductId.value = '';
  productFormTitle.textContent = 'Yeni Ürün Ekle';
  saveProductBtn.textContent = 'Kaydet';
  cancelEditBtn.style.display = 'none';
}

cancelEditBtn.addEventListener('click', resetProductForm);

let adminProducts = [];
async function loadAdminProducts() {
  try {
    const res = await fetch('/api/products');
    adminProducts = await res.json();
    if (!adminProducts.length) {
      adminProductList.innerHTML = '<p class="empty">Henüz ürün yok. Yukarıdan ekleyebilirsiniz.</p>';
      return;
    }
    adminProductList.innerHTML = adminProducts.map(adminProductCard).join('');
  } catch (_) {
    adminProductList.innerHTML = '<p class="empty">Ürünler yüklenemedi.</p>';
  }
}

function adminProductCard(p) {
  const img = p.image_url ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}">` : '<span class="no-image">Görsel yok</span>';
  return `
    <div class="product-card" data-id="${p.id}">
      <div class="img-wrap">${img}</div>
      <div class="body">
        <h3>${escapeHtml(p.name)}</h3>
        <p class="price">${p.price ? escapeHtml(p.price) : '-'}</p>
        <div class="actions">
          <button type="button" class="btn btn-outline btn-edit-product" data-id="${p.id}">Düzenle</button>
          <button type="button" class="btn btn-danger btn-delete-product" data-id="${p.id}">Sil</button>
        </div>
      </div>
    </div>
  `;
}

adminProductList.addEventListener('click', async (e) => {
  const id = e.target.dataset.id;
  if (!id) return;
  
  if (e.target.classList.contains('btn-delete-product')) {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (res.ok) loadAdminProducts();
      else alert('Silinemedi.');
    } catch (_) { alert('Bağlantı hatası'); }
  } 
  else if (e.target.classList.contains('btn-edit-product')) {
    const product = adminProducts.find(p => p.id == id);
    if (!product) return;
    
    editProductId.value = product.id;
    document.getElementById('name').value = product.name || '';
    document.getElementById('description').value = product.description || '';
    document.getElementById('price').value = product.price || '';
    document.getElementById('image_url').value = product.image_url || '';
    document.getElementById('category_id').value = product.category_id || '';
    document.getElementById('catalog_id').value = product.catalog_id || '';
    
    productFormTitle.textContent = 'Ürünü Düzenle';
    saveProductBtn.textContent = 'Güncelle';
    cancelEditBtn.style.display = 'block';
    
    // Forma scroll yap
    document.getElementById('productsTab').scrollIntoView({ behavior: 'smooth' });
  }
});


// --- KATEGORİ İŞLEMLERİ ---
// (Benzer CRUD yapısı, yer sorunu olmaması için temel CRUD)
const adminCategoryList = document.getElementById('adminCategoryList');
const categoryForm = document.getElementById('categoryForm');

categoryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editCatId').value;
  const name = document.getElementById('catName').value;
  const sort = document.getElementById('catSortOrder').value;
  
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/api/admin/categories/${id}` : '/api/admin/categories';
  
  try {
    const res = await fetch(url, {
      method: method,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name: name, sort_order: sort})
    });
    if(res.ok) {
      categoryForm.reset();
      document.getElementById('editCatId').value = '';
      loadCategoriesAndCatalogs(); // yeniden yükle
    } else alert('Hata oluştu');
  } catch(e) { alert('Bağlantı hatası'); }
});

function renderCategoryList() {
  if(!allCategories.length) return adminCategoryList.innerHTML = '<p class="empty">Kategori yok.</p>';
  adminCategoryList.innerHTML = allCategories.map(c => `
    <div class="product-card" style="padding: 1rem;">
      <h3>${escapeHtml(c.name)}</h3>
      <div class="actions">
        <button class="btn btn-danger" onclick="deleteCategory(${c.id})">Sil</button>
      </div>
    </div>
  `).join('');
}

window.deleteCategory = async (id) => {
  if(!confirm('Kategoriyi silmek istediğinize emin misiniz?')) return;
  await fetch(`/api/admin/categories/${id}`, {method: 'DELETE'});
  loadCategoriesAndCatalogs();
};

// --- KATALOG İŞLEMLERİ ---
const adminCatalogList = document.getElementById('adminCatalogList');
const catalogForm = document.getElementById('catalogForm');

catalogForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editCatlId').value;
  const name = document.getElementById('catlName').value;
  const desc = document.getElementById('catlDescription').value;
  const sort = document.getElementById('catlSortOrder').value;
  
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/api/admin/catalogs/${id}` : '/api/admin/catalogs';
  
  await fetch(url, {
    method: method,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({name: name, description: desc, sort_order: sort})
  });
  catalogForm.reset();
  document.getElementById('editCatlId').value = '';
  loadCategoriesAndCatalogs(); 
});

function renderCatalogList() {
  if(!allCatalogs.length) return adminCatalogList.innerHTML = '<p class="empty">Katalog yok.</p>';
  adminCatalogList.innerHTML = allCatalogs.map(c => `
    <div class="product-card" style="padding: 1rem;">
      <h3>${escapeHtml(c.name)}</h3>
      <div class="actions">
        <button class="btn btn-danger" onclick="deleteCatalog(${c.id})">Sil</button>
      </div>
    </div>
  `).join('');
}

window.deleteCatalog = async (id) => {
  if(!confirm('Katalogu silmek istediğinize emin misiniz?')) return;
  await fetch(`/api/admin/catalogs/${id}`, {method: 'DELETE'});
  loadCategoriesAndCatalogs();
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
