const express = require('express');
const path = require('path');
const session = require('express-session');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim() !== "")
  ? process.env.ADMIN_PASSWORD
  : 'admin123';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'magaza-gizli-anahtar-' + ADMIN_PASSWORD,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  }
}));

// Sayfalar
app.get('/admin', (req, res) => {
  // Frontend handles the login UI, but we can clear specific cookies if we wanted.
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Sunucu aktif: Port ${PORT}`);
});

// ========== PUBLIC - Kategoriler & Kataloglar ==========
app.get('/api/categories', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM categories ORDER BY sort_order, name').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Kategoriler yüklenemedi' });
  }
});

app.get('/api/catalogs', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM catalogs ORDER BY sort_order, name').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Kataloglar yüklenemedi' });
  }
});

// ========== PUBLIC - Ürün listesi (kategori/katalog filtresi, join) ==========
app.get('/api/products', (req, res) => {
  const categoryId = req.query.category_id ? parseInt(req.query.category_id, 10) : null;
  const catalogId = req.query.catalog_id ? parseInt(req.query.catalog_id, 10) : null;
  try {
    let sql = `
      SELECT p.*,
             c.name AS category_name, c.slug AS category_slug,
             cat.name AS catalog_name, cat.slug AS catalog_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN catalogs cat ON p.catalog_id = cat.id
      WHERE 1=1
    `;
    const params = [];
    if (categoryId && !isNaN(categoryId)) {
      sql += ' AND p.category_id = ?';
      params.push(categoryId);
    }
    if (catalogId && !isNaN(catalogId)) {
      sql += ' AND p.catalog_id = ?';
      params.push(catalogId);
    }
    sql += ' ORDER BY p.created_at DESC';
    const products = db.prepare(sql).all(...params);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Ürünler yüklenemedi' });
  }
});

// ========== ADMIN ==========
function requireAdmin(req, res, next) {
  if (req.session.admin) return next();
  res.status(401).json({ error: 'Giriş gerekli' });
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password === ADMIN_PASSWORD) {
    req.session.admin = true;
    res.json({ ok: true });
  } else {
    res.status(401).json({ error: 'Şifre hatalı' });
  }
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/admin/check', (req, res) => {
  res.json({ loggedIn: !!req.session.admin });
});

// ========== ADMIN - Ürün ekle ==========
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const { name, description, price, image_url, category_id, catalog_id } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Ürün adı gerekli' });
  }
  const catId = category_id ? parseInt(category_id, 10) : null;
  const catalogId = catalog_id ? parseInt(catalog_id, 10) : null;
  try {
    const stmt = db.prepare(
      'INSERT INTO products (name, description, price, image_url, category_id, catalog_id) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(
      (name || '').trim(),
      (description || '').trim(),
      (price || '').trim(),
      (image_url || '').trim(),
      isNaN(catId) ? null : catId,
      isNaN(catalogId) ? null : catalogId
    );
    res.status(201).json({ id: result.lastInsertRowid, ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Ürün eklenemedi' });
  }
});

// ========== ADMIN - Ürün güncelle ==========
app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Geçersiz id' });
  
  const { name, description, price, image_url, category_id, catalog_id } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Ürün adı gerekli' });
  }
  
  const catId = category_id ? parseInt(category_id, 10) : null;
  const catalogId = catalog_id ? parseInt(catalog_id, 10) : null;
  
  try {
    const stmt = db.prepare(`
      UPDATE products 
      SET name = ?, description = ?, price = ?, image_url = ?, category_id = ?, catalog_id = ?
      WHERE id = ?
    `);
    const result = stmt.run(
      (name || '').trim(),
      (description || '').trim(),
      (price || '').trim(),
      (image_url || '').trim(),
      isNaN(catId) ? null : catId,
      isNaN(catalogId) ? null : catalogId,
      id
    );
    
    if (result.changes === 0) return res.status(404).json({ error: 'Ürün bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Ürün güncellenemedi' });
  }
});

// ========== ADMIN - Ürün sil ==========
app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Geçersiz id' });
  try {
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Ürün bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Ürün silinemedi' });
  }
});

// ========== ADMIN - Kategoriler (POST/PUT/DELETE) ==========
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const { name, sort_order } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Kategori adı gerekli' });
  
  const slug = name.trim().toLowerCase().replace(/[\s\W]+/g, '-');
  const order = sort_order ? parseInt(sort_order, 10) : 0;
  
  try {
    const stmt = db.prepare('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)');
    const result = stmt.run(name.trim(), slug, isNaN(order) ? 0 : order);
    res.status(201).json({ id: result.lastInsertRowid, ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Kategori eklenemedi, isim benzersiz olmalı' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, sort_order } = req.body || {};
  if (isNaN(id) || !name || !name.trim()) return res.status(400).json({ error: 'Geçersiz id veya ad' });
  
  const slug = name.trim().toLowerCase().replace(/[\s\W]+/g, '-');
  const order = sort_order ? parseInt(sort_order, 10) : 0;
  
  try {
    const stmt = db.prepare('UPDATE categories SET name = ?, slug = ?, sort_order = ? WHERE id = ?');
    const result = stmt.run(name.trim(), slug, isNaN(order) ? 0 : order, id);
    if (result.changes === 0) return res.status(404).json({ error: 'Kategori bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Kategori güncellenemedi' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Geçersiz id' });
  try {
    const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Kategori bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Kategori silinemedi (Ürünler bu kategoriye bağlı olabilir)' });
  }
});

// ========== ADMIN - Kataloglar (POST/PUT/DELETE) ==========
app.post('/api/admin/catalogs', requireAdmin, (req, res) => {
  const { name, description, sort_order } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Katalog adı gerekli' });
  
  const slug = name.trim().toLowerCase().replace(/[\s\W]+/g, '-');
  const order = sort_order ? parseInt(sort_order, 10) : 0;
  
  try {
    const stmt = db.prepare('INSERT INTO catalogs (name, slug, description, sort_order) VALUES (?, ?, ?, ?)');
    const result = stmt.run(name.trim(), slug, (description || '').trim(), isNaN(order) ? 0 : order);
    res.status(201).json({ id: result.lastInsertRowid, ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Katalog eklenemedi, isim benzersiz olmalı' });
  }
});

app.put('/api/admin/catalogs/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, description, sort_order } = req.body || {};
  if (isNaN(id) || !name || !name.trim()) return res.status(400).json({ error: 'Geçersiz id veya ad' });
  
  const slug = name.trim().toLowerCase().replace(/[\s\W]+/g, '-');
  const order = sort_order ? parseInt(sort_order, 10) : 0;
  
  try {
    const stmt = db.prepare('UPDATE catalogs SET name = ?, slug = ?, description = ?, sort_order = ? WHERE id = ?');
    const result = stmt.run(name.trim(), slug, (description || '').trim(), isNaN(order) ? 0 : order, id);
    if (result.changes === 0) return res.status(404).json({ error: 'Katalog bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Katalog güncellenemedi' });
  }
});

app.delete('/api/admin/catalogs/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Geçersiz id' });
  try {
    const result = db.prepare('DELETE FROM catalogs WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Katalog bulunamadı' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Katalog silinemedi (Ürünler bu kataloga bağlı olabilir)' });
  }
});

// Sayfalar
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mağaza sitesi çalışıyor: http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin`);
});
