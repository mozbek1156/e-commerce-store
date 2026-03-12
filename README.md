# Mağaza Ürün Vitrini

Sadece ürün göstermek için kullanılan, para akışı olmayan bir mağaza sitesi. Admin panelinden ürün ekleyip silebilirsiniz.

## Özellikler

- **Ana sayfa:** Tüm ürünler grid şeklinde listelenir (ad, açıklama, fiyat etiketi, görsel).
- **Admin paneli:** Şifre ile giriş, ürün ekleme ve silme.
- **Veritabanı:** SQLite (`data/store.db`) — kurulum gerektirmez.

## Kurulum

1. Node.js yüklü olmalı ([nodejs.org](https://nodejs.org)).
2. Proje klasöründe terminal açıp:

```bash
cd magaza-urun-sitesi
npm install
npm start
```

3. Tarayıcıda:
   - **Site:** http://localhost:3000
   - **Admin:** http://localhost:3000/admin  
   - Varsayılan admin şifresi: `admin123`

## Admin şifresini değiştirmek

Şifreyi ortam değişkeni ile verebilirsiniz:

**Windows (PowerShell):**
```powershell
$env:ADMIN_PASSWORD = "yeni_sifreniz"
npm start
```

**Windows (CMD):**
```cmd
set ADMIN_PASSWORD=yeni_sifreniz
npm start
```

## Proje yapısı

```
magaza-urun-sitesi/
├── server.js       # Express sunucusu ve API
├── db.js           # SQLite veritabanı
├── data/           # store.db burada oluşur
├── public/
│   ├── index.html  # Ana sayfa (ürün listesi)
│   ├── admin.html  # Admin paneli
│   ├── style.css   # Ortak stiller
│   ├── app.js      # Ana sayfa JS
│   └── admin.js    # Admin paneli JS
└── package.json
```

## Notlar

- Ödeme veya sepet yok; sadece ürün vitrini.
- Görsel alanına isterseniz harici bir URL verebilirsiniz; boş bırakırsanız "Görsel yok" görünür.
