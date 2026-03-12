const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'store.db'));

// Kategoriler tablosu
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    sort_order INTEGER DEFAULT 0
  )
`);

// Kataloglar tablosu (Öne Çıkanlar, Yeni Sezon vb.)
db.exec(`
  CREATE TABLE IF NOT EXISTS catalogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    sort_order INTEGER DEFAULT 0
  )
`);

// Ürünler tablosu (mevcut + category_id, catalog_id)
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price TEXT,
    image_url TEXT,
    category_id INTEGER REFERENCES categories(id),
    catalog_id INTEGER REFERENCES catalogs(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Eski veritabanlarında kolon yoksa ekle
try {
  db.prepare('SELECT category_id FROM products LIMIT 1').get();
} catch (_) {
  db.exec('ALTER TABLE products ADD COLUMN category_id INTEGER REFERENCES categories(id)');
}
try {
  db.prepare('SELECT catalog_id FROM products LIMIT 1').get();
} catch (_) {
  db.exec('ALTER TABLE products ADD COLUMN catalog_id INTEGER REFERENCES catalogs(id)');
}

// Seed: kategoriler (yoksa ekle)
const categoryCount = db.prepare('SELECT COUNT(*) as n FROM categories').get().n;
if (categoryCount === 0) {
  const insertCat = db.prepare('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)');
  [
    ['Giysi', 'giysi', 1],
    ['Elektronik', 'elektronik', 2],
    ['Ev & Yaşam', 'ev-yasam', 3],
    ['Aksesuar', 'aksesuar', 4],
    ['Kozmetik', 'kozmetik', 5]
  ].forEach((row, i) => insertCat.run(row[0], row[1], row[2]));
}

// Seed: kataloglar (yoksa ekle)
const catalogCount = db.prepare('SELECT COUNT(*) as n FROM catalogs').get().n;
if (catalogCount === 0) {
  const insertCat = db.prepare('INSERT INTO catalogs (name, slug, description, sort_order) VALUES (?, ?, ?, ?)');
  [
    ['Öne Çıkanlar', 'one-cikanlar', 'En çok tercih edilen ürünler', 1],
    ['Yeni Sezon', 'yeni-sezon', 'Bu sezonun yenileri', 2],
    ['Fırsat Ürünleri', 'firsat-urunleri', 'Özel fırsatlar', 3],
    ['Çok Satanlar', 'cok-satanlar', 'Müşteri favorileri', 4]
  ].forEach((row, i) => insertCat.run(row[0], row[1], row[2], row[3]));
}

module.exports = db;
