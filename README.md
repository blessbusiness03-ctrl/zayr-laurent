# Zayr Laurent — Jewellery Store

React frontend + Node/Express backend, alag-alag folders mein.

| Hissa | Kahan chalta hai |
|---|---|
| Frontend (React + Vite) | **Vercel** |
| Backend (Express API) | **Render** |
| Database | **Neon** (PostgreSQL) |
| Product photos | **Cloudinary** |

```
website/
├── render.yaml           ← Render ka setup (backend)
├── backend/              ← API server (port 5000)
│   ├── .env              ← secrets (GitHub par NAHI jaati) — .env.example dekhein
│   └── src/
│       ├── server.js         entry point
│       ├── config.js         .env se settings
│       ├── db.js             Neon (PostgreSQL) connection
│       ├── schema.sql        database tables (server start par apne aap banti hain)
│       ├── models.js         database row → API format
│       ├── cloudinary.js     photo upload
│       ├── data/products.js  shuruaati sample products
│       ├── routes/           products, orders, enquiries, admin, uploads
│       ├── middleware/       admin auth (+ rate limit), error handling
│       ├── scripts/          db:import, db:reset
│       └── utils/            validation, pricing, order ID, slug
├── frontend/             ← React + Vite (port 5173)
│   ├── vercel.json       ← Vercel ka setup
│   └── src/
│       ├── pages/            store pages + pages/admin/ (admin panel)
│       ├── components/       Header, Footer, ProductCard, admin/ …
│       ├── context/          Cart, Toast, Settings, Admin
│       ├── api/client.js     backend se saari baat-cheet
│       └── styles/           global.css, admin.css
└── purani-static-site/   ← pehle wali HTML website (backup)
```

## Local par chalana

1. `backend/.env.example` ko copy karke `backend/.env` banayein aur `DATABASE_URL`, `CLOUDINARY_URL`, `ADMIN_KEY` bharein.
2. Do terminal:

```
cd backend
npm install        (sirf pehli baar)
npm run dev
```
```
cd frontend
npm install        (sirf pehli baar)
npm run dev
```

Browser: **http://localhost:5173** · Admin: **http://localhost:5173/admin**

Tip: Neon mein ek alag **dev branch** bana kar local ke liye uska connection string use karein,
taaki testing ka data live dukaan mein na jaaye.

## Live karna (deploy)

### 1. Neon (database)
1. https://neon.tech par project banayein (region: **Singapore**, India ke paas).
2. Dashboard → **Connect** → connection string copy karein (`postgresql://...?sslmode=require`).
3. Tables khud ban jaati hain jab backend pehli baar chalta hai.

### 2. Cloudinary (photos)
1. https://cloudinary.com par account banayein.
2. Dashboard → **API Keys** → "API environment variable" (`cloudinary://...`) copy karein.

### 3. Purana local data Neon mein (sirf ek baar)
`backend/.env` mein `DATABASE_URL` aur `CLOUDINARY_URL` daal kar:
```
cd backend
npm run db:import
```
Ye `data/db.json` ke products, categories, orders, enquiries Neon mein daalta hai aur
`uploads/` ki photos Cloudinary par chadha deta hai. Dobara chalana safe hai.

### 4. Render (backend)
1. https://render.com → **New → Blueprint** → GitHub repo `zayr-laurent` chunein (`render.yaml` apne aap padha jaayega).
2. Render puchhega: `DATABASE_URL`, `CLOUDINARY_URL`, `CLIENT_ORIGIN` — bharein
   (`CLIENT_ORIGIN` abhi `http://localhost:5173` rakh sakte hain, Vercel ke baad badlein).
3. `ADMIN_KEY` Render khud banata hai — Environment tab mein dekh sakte hain. Yahi admin panel ka password hai.
4. Deploy ke baad address milega, jaise `https://zayr-laurent-api.onrender.com`. Check: `/api/health` → `{"ok":true,"db":"ok"}`.

### 5. Vercel (frontend)
1. https://vercel.com → **Add New → Project** → repo `zayr-laurent` import karein.
2. **Root Directory: `frontend`** (zaroori). Framework: Vite (apne aap).
3. Environment Variable: `VITE_API_URL` = `https://<render-address>/api`
4. Deploy → address milega, jaise `https://zayr-laurent.vercel.app`.

### 6. Dono ko jodna
Render → Environment → `CLIENT_ORIGIN` = Vercel ka address (kai ho to comma se:
`https://zayr-laurent.vercel.app,https://zayrlaurent.com`). Save karte hi Render dobara deploy karega.

GitHub par push karte hi Render aur Vercel dono apne aap naya version deploy kar dete hain.

**Render free plan:** 15 minute koi na aaye to server so jaata hai; pehli request mein 30–50 second.
Asli launch par `render.yaml` mein `plan: starter` karein (ya Render dashboard se plan badlein).

## SEO

- **Business ki jaankari ek jagah:** `frontend/src/seo/site.js` (naam, address, phone, email, timings).
  Home ka "Hamse Milein" section aur Google ka structured data dono yahin se aate hain.
- Har page ka apna title, description, canonical, Open Graph / Twitter tags — `useSEO()` hook (`frontend/src/seo/useSEO.js`).
- Structured data (JSON-LD): WebSite + Organization (har page), JewelryStore (Home), Product + Offer + Breadcrumb (product page), Breadcrumb (shop).
- `www.zayrlaurent.in/sitemap.xml` — backend se banta hai, naya product live hote hi usme aa jaata hai.
- `robots.txt` — admin, cart, checkout, order, track Google se bahar; un pages par `noindex` bhi.
- **Share preview:** `frontend/middleware.js` — WhatsApp/Facebook/Google jaise bots ko `/product/...` par
  product ka naam, photo, price seedha HTML mein milta hai. Aam customers ke liye kuch nahi badalta.

## Admin panel

- Address: `/admin` · Password: `ADMIN_KEY` (local: `backend/.env`, live: Render → Environment)
- Admin key sirf usi browser tab tak yaad rehti hai; tab band = logout.
- Ek IP se 15 minute mein 10 galat koshish ke baad 15 minute ki rok.

| Section | Kya kar sakte hain |
|---|---|
| Dashboard | Aaj ke orders (India time), pending, revenue, live products, kam stock, haal ke orders |
| Orders | Status filter, search, detail, Confirmed → Shipped → Delivered / Cancel |
| Products | Search, category/status filter, sort; table mein hi price & stock badlein, Live/Draft switch, Featured ★, Copy, Delete |
| Naya / Edit product | Naam, description, 8 photos tak (drag & drop, link, cover, kram), price, MRP, stock, material, purity, weight, category, tag, SKU, URL, Live/Draft, Featured, live preview |
| Categories | Banayein, naam/photo/kram badlein, delete (sirf khaali category) |
| Enquiries | Contact form ke sandesh, call / WhatsApp button |

- **Draft** product shop mein nahi dikhta aur uska order nahi ho sakta.
- **Featured** products Home page ke "Bestsellers" mein aate hain (8 tak).
- Photos Cloudinary par jaati hain (JPG/PNG/WEBP/AVIF, 5 MB tak) aur website par sahi size/format mein dikhti hain.

## Order ka flow

1. Customer cart → Checkout (address) → Razorpay UPI/cards or direct UPI with manual verification. COD is not accepted.
2. Backend price, stock aur address check karta hai, total khud calculate karta hai, stock ghatata hai
   (database row lock — do log ek saath aakhri piece nahi khareed sakte), Order ID deta hai (jaise `ZL261125-K7QM`)
3. Customer `/track` par Order ID + mobile number se status dekhta hai
4. Payment verification ke baad order confirm hota hai. Admin shipping status badalta hai; cancel par stock wapas. Refunds must be processed manually.

Payment credentials, webhook setup, manual UPI approval and test-mode checklist: [PAYMENTS.md](PAYMENTS.md).

## API

| Method | Path | Kaam |
|---|---|---|
| GET | /api/health | server + database check |
| GET | /api/products?category=&q=&sort=&featured= | product list (naye pehle) |
| GET | /api/products/:slug | ek product |
| GET | /api/products/categories | categories |
| GET | /api/settings | shipping/GST rules |
| POST | /api/orders | naya order |
| GET | /api/orders/:id?phone= | order track |
| POST | /api/enquiries | contact form |
| GET | /api/admin/stats | dashboard *(admin)* |
| GET | /api/admin/orders | orders *(admin)* |
| PATCH | /api/admin/orders/:id/status | status badlein *(admin)* |
| GET/POST | /api/admin/products | list / naya product *(admin)* |
| GET/PUT/PATCH/DELETE | /api/admin/products/:id | dekhein / poora edit / jaldi edit / delete *(admin)* |
| POST | /api/admin/products/:id/duplicate | copy (draft) *(admin)* |
| GET/POST/PUT/DELETE | /api/admin/categories[/:id] | categories *(admin)* |
| POST | /api/admin/uploads | photo upload → Cloudinary, field `images` *(admin)* |
| GET | /api/admin/enquiries | enquiries *(admin)* |

Admin routes ke liye header `x-admin-key` zaroori hai.

## Kaam ki commands (backend folder mein)

- `npm run db:import` — purani `data/db.json` + `uploads/` photos → Neon + Cloudinary
- `npm run db:reset -- --yes` — ⚠ SAARA data mita kar sample products (live database par mat chalayein)

## Aage kya jodna baaki hai

- Live payment credentials, merchant activation and end-to-end test-mode verification
- Order par customer ko SMS / WhatsApp / email
- Privacy, Refund, Terms pages
- Customer login / order history
