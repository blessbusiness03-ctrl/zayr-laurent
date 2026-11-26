# Zayr Laurent — Jewellery Store

React frontend + Node/Express backend, alag-alag folders mein.

```
website/
├── backend/              ← API server (port 5000)
│   ├── .env              ← ADMIN_KEY aur pricing settings (git mein mat daalein)
│   ├── data/db.json      ← saare products, orders, enquiries (khud banti hai)
│   └── src/
│       ├── server.js         entry point
│       ├── config.js         .env se settings
│       ├── db.js             JSON-file database
│       ├── data/products.js  shuruaati products
│       ├── routes/           products, orders, enquiries, admin
│       ├── middleware/       admin auth, error handling
│       └── utils/            validation, pricing, order ID
├── frontend/             ← React + Vite (port 5173)
│   └── src/
│       ├── pages/            Home, Shop, ProductDetail, Cart, Checkout,
│       │                     OrderSuccess, TrackOrder, Admin
│       ├── components/       Header, Footer, CartDrawer, ProductCard, …
│       ├── context/          Cart, Toast, Settings
│       ├── api/client.js     backend se saari baat-cheet
│       └── styles/global.css
└── purani-static-site/   ← pehle wali HTML website (backup)
```

## Chalane ka tarika

Do terminal kholein:

**Terminal 1 — backend**
```
cd backend
npm install        (sirf pehli baar)
npm run dev
```

**Terminal 2 — frontend**
```
cd frontend
npm install        (sirf pehli baar)
npm run dev
```

Phir browser mein kholein: **http://localhost:5173**

## Admin panel

- Address: http://localhost:5173/admin
- Password: `backend/.env` file mein `ADMIN_KEY=` ke aage wali value
- Admin key sirf usi browser tab tak yaad rehti hai; tab band = logout.

| Section | Kya kar sakte hain |
|---|---|
| Dashboard | Aaj ke orders, pending, revenue, live products, kam stock, haal ke orders |
| Orders | Status filter, search, detail, Confirmed → Shipped → Delivered / Cancel |
| Products | Search, category/status filter, sort; table mein hi price & stock badlein, Live/Draft switch, Featured ★, Copy, Delete |
| Naya / Edit product | Naam, description, 8 photos tak (drag & drop, link, cover chunna, kram badalna), price, MRP, stock, material, purity, weight, category, tag, SKU, URL, Live/Draft, Featured, live preview |
| Categories | Banayein, naam/photo/kram badlein, delete (sirf khaali category) |
| Enquiries | Contact form ke sandesh, call / WhatsApp button |

**Draft** product shop mein nahi dikhta aur uska order nahi ho sakta.
**Featured** products Home page ke "Bestsellers" mein aate hain (8 tak).
Photos `backend/uploads/` mein save hoti hain (JPG/PNG/WEBP/AVIF, 5 MB tak).
Delete karne par bhi purani photo file disk par rehti hai, kyunki purane orders us photo ko dikhate hain.

## Order ka flow

1. Customer cart mein product daalta hai → Checkout par address bharta hai → Cash on Delivery
2. Backend price, stock aur address check karta hai, total khud calculate karta hai
   (frontend ka price nahi maanta), stock ghatata hai, Order ID deta hai (jaise `ZL261125-K7QM`)
3. Customer `/track` par Order ID + mobile number se status dekh sakta hai
4. Admin status badalta hai; cancel karne par stock wapas jud jaata hai

## API

| Method | Path | Kaam |
|---|---|---|
| GET | /api/products?category=&q=&sort= | product list |
| GET | /api/products/:slug | ek product |
| GET | /api/products/categories | categories |
| GET | /api/settings | shipping/GST rules |
| POST | /api/orders | naya order |
| GET | /api/orders/:id?phone= | order track |
| POST | /api/enquiries | contact form |
| GET | /api/admin/stats | dashboard numbers *(admin)* |
| GET | /api/admin/orders | saare orders *(admin)* |
| PATCH | /api/admin/orders/:id/status | status badlein *(admin)* |
| GET/POST | /api/admin/products | list / naya product *(admin)* |
| GET/PUT/PATCH/DELETE | /api/admin/products/:id | dekhein / poora edit / jaldi edit / delete *(admin)* |
| POST | /api/admin/products/:id/duplicate | copy (draft) *(admin)* |
| GET/POST/PUT/DELETE | /api/admin/categories[/:id] | categories *(admin)* |
| POST | /api/admin/uploads | photo upload, field `images` *(admin)* |
| GET | /api/admin/enquiries | enquiries *(admin)* |

Admin routes ke liye header `x-admin-key` zaroori hai.

## Kaam ki commands

- `cd backend && npm run reset-db` — saare orders mita kar products shuruaati haalat mein
- `cd frontend && npm run build` — live server ke liye final files `frontend/dist/` mein

## Aage kya jodna baaki hai

- Online payment (Razorpay / UPI)
- Order par customer ko SMS / WhatsApp / email
- Asli database (MongoDB ya PostgreSQL) — sirf `backend/src/db.js` aur routes badlenge
- Customer login / order history
