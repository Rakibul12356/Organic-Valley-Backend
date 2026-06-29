# Organic Valley Backend গাইড (বাংলা)

এই ফাইলটি **ব্যাকএন্ড সম্পূর্ণ নতুন** যারা তাদের জন্য লেখা। এখানে বুঝবেন:

- ব্যাকএন্ড আসলে কী করে
- কোন ফোল্ডার/ফাইল কী কাজ করে
- রিকোয়েস্ট কীভাবে এক ফাইল থেকে অন্য ফাইলে যায়
- প্রজেক্ট চালু করতে কী করতে হবে

**JWT Authentication / Re-authentication গাইড:** [`docs/JWT_AUTHENTICATION_BN.md`](./docs/JWT_AUTHENTICATION_BN.md)

---

## ব্যাকএন্ড কী?

তোমার **React ফ্রন্টএন্ড** হলো দোকানের সামনের অংশ — যেখানে ইউজার দেখে, ক্লিক করে, ফর্ম পূরণ করে।

**ব্যাকএন্ড** হলো পেছনের রান্নাঘর:

- লগইন/রেজিস্টার যাচাই করে
- ডাটাবেসে ইউজারের তথ্য রাখে
- পাসওয়ার্ড নিরাপদ রাখে
- ফ্রন্টএন্ডকে JSON ডাটা পাঠায়

এই প্রজেক্টে ব্যবহার হচ্ছে:

| টেকনোলজি | কাজ |
|----------|-----|
| **Node.js** | JavaScript সার্ভার চালায় |
| **Express.js** | API রুট ও রিকোয়েস্ট হ্যান্ডল করে |
| **PostgreSQL** | ডাটাবেস (ডাটা স্থায়ীভাবে রাখে) |
| **Prisma** | ডাটাবেস স্কিমা ও কুয়েরি সহজ করে |

---

## পুরো ফোল্ডার স্ট্রাকচার

```
backend/
├── package.json              # প্রজেক্ট তথ্য + npm কমান্ড
├── .env.example              # এনভায়রনমেন্ট ভেরিয়েবলের উদাহরণ
├── .env                      # তোমার গোপন সেটিংস (Git-এ যাবে না)
├── README.md                 # এই গাইড ফাইল
│
├── prisma/
│   ├── schema.prisma         # ডাটাবেস টেবিলের ডিজাইন (মূল স্কিমা)
│   └── migrations/           # ডাটাবেস পরিবর্তনের ইতিহাস
│
└── src/
    ├── server.js             # সার্ভার শুরু হয় এখান থেকে
    ├── app.js                # Express অ্যাপ সেটআপ
    │
    ├── config/               # কনফিগারেশন
    ├── routes/               # API URL গুলো
    ├── controllers/          # রিকোয়েস্ট রিসিভ করে রেসপন্স দেয়
    ├── services/             # আসল ব্যবসায়িক লজিক + DB কাজ
    ├── middleware/           # মাঝখানের চেক (auth, validation, error)
    ├── validators/           # ইনপুট যাচাই (Zod)
    ├── utils/                # ছোট হেল্পার ফাংশন
    └── db/
        └── seed.js           # শুরুতে ডেমো ইউজার বসানো
```

---

## রিকোয়েস্ট কীভাবে চলে? (সহজ ফ্লো)

ফ্রন্টএন্ড থেকে ধরো লগইন রিকোয়েস্ট আসলো: `POST /api/auth/login`

```
ফ্রন্টএন্ড (React)
       ↓
server.js  →  সার্ভার চালু
       ↓
app.js     →  JSON পার্স, CORS, security
       ↓
routes/    →  কোন URL-এ কোন কাজ
       ↓
middleware →  ডাটা ঠিক আছে কিনা, লগইন আছে কিনা
       ↓
controller →  রিকোয়েস্ট গ্রহণ করে service-কে বলে
       ↓
service    →  DB থেকে ইউজার খুঁজে, পাসওয়ার্ড চেক করে
       ↓
Prisma     →  PostgreSQL-এ কুয়েরি
       ↓
ফ্রন্টএন্ডে JSON রেসপন্স ফিরে যায়
```

---

## রুট ফাইলগুলো (শুরু করার জায়গা)

### `src/server.js`

**কাজ:** সার্ভারের **প্রবেশদ্বার (entry point)**।

- ডাটাবেসে কানেক্ট হয়
- `app.js` থেকে Express অ্যাপ নেয়
- `PORT` (ডিফল্ট `5000`) এ সার্ভার চালু করে

চালানোর কমান্ড: `npm run dev`

---

### `src/app.js`

**কাজ:** Express অ্যাপ **সেটআপ** করা।

| মিডলওয়্যার | কাজ |
|-------------|-----|
| `helmet` | নিরাপত্তা হেডার |
| `cors` | ফ্রন্টএন্ড (`localhost:3000`) থেকে রিকোয়েস্ট আসতে দেয় |
| `morgan` | কনসোলে রিকোয়েস্ট লগ দেখায় |
| `express.json` | JSON বডি পড়ে |

সব API এখানে `/api` প্রিফিক্সে যুক্ত হয়।

---

## `config/` — সেটিংস

### `src/config/env.js`

**কাজ:** `.env` ফাইল থেকে ভেরিয়েবল পড়ে।

- `PORT` — সার্ভার পোর্ট
- `DATABASE_URL` — PostgreSQL কানেকশন
- `JWT_SECRET` — টোকেন সাইন করার গোপন কী
- `CORS_ORIGIN` — কোন ফ্রন্টএন্ড URL অনুমোদিত

যদি `DATABASE_URL` বা `JWT_SECRET` না থাকে, সার্ভার শুরু হবে না।

---

### `src/config/database.js`

**কাজ:** **Prisma Client** তৈরি ও রাখে।

- `prisma` — ডাটাবেসে কুয়েরি করার অবজেক্ট
- `connectDatabase()` — কানেক্ট চেক
- `disconnectDatabase()` — বন্ধ করা (seed শেষে)

---

## `prisma/` — ডাটাবেস স্কিমা

### `prisma/schema.prisma`

**কাজ:** ডাটাবেসের **ডিজাইন ব্লুপ্রিন্ট**। এখানে লিখলে Prisma বুঝে কী টেবিল বানাতে হবে।

বর্তমানে আছে:

- `UserRole` enum → `customer`, `farmer`, `admin`
- `User` model → ইউজার টেবিল (`users`)

গুরুত্বপূর্ণ ফিল্ড:

| Prisma ফিল্ড | অর্থ |
|--------------|------|
| `email` | ইমেইল (ইউনিক) |
| `passwordHash` | হ্যাশ করা পাসওয়ার্ড (সরাসরি পাসওয়ার্ড রাখা হয় না) |
| `role` | ইউজার টাইপ |
| `farmName`, `specialization` | শুধু farmer-এর জন্য |

স্কিমা বদলালে:

```bash
npm run db:migrate
```

---

### `prisma/migrations/`

**কাজ:** ডাটাবেসে কী পরিবর্তন হয়েছে তার **ইতিহাস**।

- `20250629000000_init/` — প্রথম migration (users টেবিল তৈরি)
- `migration_lock.toml` — PostgreSQL লক ফাইল

---

## `routes/` — API ঠিকানা (URL)

### `src/routes/index.js`

**কাজ:** মূল রাউটার। সবকিছু `/api` এর নিচে।

| URL | কাজ |
|-----|-----|
| `GET /api/health` | সার্ভার ও DB ঠিক আছে কিনা |
| `/api/auth/*` | লগইন/রেজিস্টার ইত্যাদি |

---

### `src/routes/authRoutes.js`

**কাজ:** Authentication সম্পর্কিত সব URL।

| Method | URL | কাজ | লগইন লাগে? |
|--------|-----|-----|------------|
| POST | `/api/auth/login` | লগইন | না |
| POST | `/api/auth/register` | নতুন অ্যাকাউন্ট | না |
| POST | `/api/auth/logout` | লগআউট | হ্যাঁ |
| GET | `/api/auth/me` | বর্তমান ইউজার | হ্যাঁ |
| PATCH | `/api/auth/profile` | প্রোফাইল আপডেট | হ্যাঁ |

---

## `controllers/` — রিকোয়েস্ট গ্রহণকারী

Controller **খুব পাতলা** রাখা হয়েছে — শুধু service কল করে রেসপন্স দেয়।

### `src/controllers/authController.js`

| ফাংশন | কাজ |
|--------|-----|
| `login` | লগইন প্রসেস |
| `register` | রেজিস্টার |
| `logout` | লগআউট |
| `getMe` | লগইন ইউজারের তথ্য |
| `updateProfile` | প্রোফাইল আপডেট |

### `src/controllers/healthController.js`

**কাজ:** `GET /api/health` — সার্ভার ও ডাটাবেস স্ট্যাটাস দেখায়।

---

## `services/` — আসল কাজ এখানে

### `src/services/authService.js`

**কাজ:** সব **ব্যবসায়িক লজিক** + **ডাটাবেস অপারেশন**।

| ফাংশন | কাজ |
|--------|-----|
| `findUserByCredentials` | ইমেইল + পাসওয়ার্ড + role দিয়ে খোঁজে |
| `createUser` | নতুন ইউজার বানায়, পাসওয়ার্ড hash করে |
| `updateUserProfile` | প্রোফাইল আপডেট |
| `signToken` | JWT টোকেন বানায় |
| `buildAuthResponse` | `{ token, user }` ফরম্যাটে দেয় |

**মনে রাখো:** Controller বলে "কী করতে হবে", Service বলে "কীভাবে করবে"।

---

## `middleware/` — মাঝখানের গার্ড

### `src/middleware/auth.js`

**কাজ:** লগইন চেক।

- হেডার থেকে `Authorization: Bearer <token>` নেয়
- JWT যাচাই করে
- `req.user` এ ইউজার বসায়

লগইন ছাড়া `/me`, `/profile` ইত্যাদিতে ঢুকতে পারবে না।

---

### `src/middleware/validate.js`

**কাজ:** রিকোয়েস্ট বডি **যাচাই** করে (Zod দিয়ে)।

উদাহরণ: ইমেইল ভুল হলে, পাসওয়ার্ড ছোট হলে — আগে থেকেই error দেয়।

---

### `src/middleware/errorHandler.js`

**কাজ:** যেকোনো error ধরে সুন্দর JSON error পাঠায়।

---

### `src/middleware/notFound.js`

**কাজ:** ভুল URL এ গেলে `404 Route not found` দেয়।

---

## `validators/` — ইনপুট রুল

### `src/validators/authValidator.js`

**কাজ:** লগইন, রেজিস্টার, প্রোফাইল আপডেটের **নিয়ম**।

- ইমেইল ফরম্যাট ঠিক আছে কিনা
- পাসওয়ার্ড মিলেছে কিনা
- farmer হলে `farmName` আছে কিনা

---

## `utils/` — ছোট হেল্পার

### `src/utils/ApiError.js`

**কাজ:** কাস্টম error ক্লাস (`statusCode` + `message` সহ)।

উদাহরণ: `new ApiError(401, 'Unauthorized')`

---

### `src/utils/asyncHandler.js`

**কাজ:** async ফাংশনে error হলে স্বয়ংক্রিয়ভাবে `errorHandler`-এ পাঠায়।

`try/catch` বারবার না লিখে এটা ব্যবহার করা হয়।

---

## `db/` — সিড ডাটা

### `src/db/seed.js`

**কাজ:** প্রথমবার **ডেমো ইউজার** বসায় (টেস্টিংয়ের জন্য)।

| Role | Email | Password |
|------|-------|----------|
| Customer | `customer@organicvalley.com` | `password123` |
| Farmer | `farmer@organicvalley.com` | `password123` |
| Admin | `admin@gmail.com` | `admin12345` |

চালান: `npm run db:seed`

---

## রুট লেভেল ফাইল

### `package.json`

**কাজ:** প্রজেক্টের নাম, dependencies, npm scripts।

| কমান্ড | কাজ |
|--------|-----|
| `npm run dev` | ডেভ সার্ভার (auto restart) |
| `npm start` | প্রোডাকশন মোড |
| `npm run db:generate` | Prisma client বানায় |
| `npm run db:migrate` | migration চালায় |
| `npm run db:seed` | ডেমো ডাটা বসায় |
| `npm run db:studio` | ডাটাবেস GUI খোলে |
| `npm run db:push` | স্কিমা সরাসরি DB-তে পুশ (দ্রুত টেস্ট) |

---

### `.env` ও `.env.example`

**কাজ:** গোপন সেটিংস।

```
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/organic_valley
JWT_SECRET=তোমার-গোপন-কী
CORS_ORIGIN=http://localhost:3000
```

`.env` কখনো GitHub-এ আপলোড করবে না।

---

## প্রথমবার সেটআপ (ধাপে ধাপে)

### ১. PostgreSQL ইনস্টল ও চালু করো

PostgreSQL আপনার কম্পিউটারে চলতে হবে।

### ২. ডাটাবেস বানাও

```bash
createdb organic_valley
```

অথবা pgAdmin দিয়ে `organic_valley` নামে ডাটাবেস তৈরি করো।

### ৩. `.env` সেট করো

```bash
cd backend
copy .env.example .env
```

`DATABASE_URL`-এ তোমার PostgreSQL ইউজারনেম/পাসওয়ার্ড ঠিক করো।

### ৪. Dependencies ইনস্টল

```bash
npm install
```

### ৫. Migration চালাও

```bash
npm run db:migrate
```

### ৬. ডেমো ডাটা বসাও

```bash
npm run db:seed
```

### ৭. সার্ভার চালু

```bash
npm run dev
```

ব্রাউজারে চেক করো: [http://localhost:5000/api/health](http://localhost:5000/api/health)

`database: "connected"` দেখলে সব ঠিক।

---

## ফ্রন্টএন্ডের সাথে সংযোগ

ফ্রন্টএন্ডের `.env` এ:

```
VITE_API_BASE_URL=http://localhost:5000/api
```

ফ্রন্টএন্ড `src/api/authApi.js` থেকে এই API গুলো কল করে:

- `POST /auth/login`
- `POST /auth/register`
- `GET /auth/me`
- ইত্যাদি

---

## নতুন ফিচার যোগ করতে হলে (ধারণা)

ধরো **Product** API যোগ করতে চাও:

1. `prisma/schema.prisma` → `Product` model যোগ
2. `npm run db:migrate`
3. `src/services/productService.js` → DB লজিক
4. `src/controllers/productController.js` → রিকোয়েস্ট হ্যান্ডল
5. `src/routes/productRoutes.js` → URL
6. `src/routes/index.js` → নতুন রাউট যুক্ত

একই প্যাটার্ন বারবার ফলো করলে কোড পরিষ্কার থাকে।

---

## সাধারণ সমস্যা

| সমস্যা | সমাধান |
|--------|---------|
| `Can't reach database server` | PostgreSQL চালু আছে কিনা দেখো |
| `Missing JWT_SECRET` | `.env` ফাইল আছে কিনা দেখো |
| CORS error | `CORS_ORIGIN` এ ফ্রন্টএন্ড URL (`http://localhost:3000`) আছে কিনা |
| Migration error | `DATABASE_URL` সঠিক কিনা, DB তৈরি হয়েছে কিনা |

---

## সংক্ষেপে মনে রাখার সূত্র

```
schema.prisma  →  ডাটাবেস ডিজাইন
routes         →  URL ঠিকানা
controller     →  রিকোয়েস্ট গ্রহণ
service        →  আসল কাজ + DB
middleware     →  auth, validation, error
server.js      →  সব শুরু
```

প্রশ্ন থাকলে এই ফাইল আবার পড়ো — প্রতিটি ফোল্ডারের ভূমিকা এখানে আছে।
