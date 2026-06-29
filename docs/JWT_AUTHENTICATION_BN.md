# JWT Authentication ও Re-authentication গাইড (বাংলা)

এই ডকুমেন্টে ব্যাখ্যা করা হয়েছে Organic Valley প্রজেক্টে **লগইন, রেজিস্টার, টোকেন যাচাই (re-authentication)** এবং **ফ্রন্টএন্ডে ব্যবহার** কীভাবে কাজ করে।

---

## ১. Authentication কী? Re-authentication কী?

| শব্দ | অর্থ |
|------|------|
| **Authentication** | ইউজার নিজেকে প্রমাণ করে (লগইন/রেজিস্টার) |
| **JWT Token** | লগইন সফল হলে সার্ভার একটি গোপন সাইন করা টোকেন দেয় |
| **Re-authentication** | পেজ রিলোড বা নতুন API কলের সময় টোকেন আবার যাচাই করা |

এই প্রজেক্টে **session টেবিল নেই**। বদলে:

1. লগইন/রেজিস্টারে JWT পাওয়া যায়
2. ফ্রন্টএন্ড `localStorage`-এ টোকেন রাখে
3. প্রতিটি protected API-তে `Authorization: Bearer <token>` পাঠায়
4. অ্যাপ খুললে `GET /api/auth/me` দিয়ে টোকেন আবার যাচাই হয় — এটাই **re-authentication**

---

## ২. পুরো ফ্লো (এক নজরে)

```
┌─────────────────────────────────────────────────────────────────┐
│  প্রথমবার লগইন / রেজিস্টার                                        │
├─────────────────────────────────────────────────────────────────┤
│  Frontend → POST /api/auth/login বা /register                    │
│       ↓                                                          │
│  Backend → পাসওয়ার্ড যাচাই → JWT বানায় → { token, user }     │
│       ↓                                                          │
│  Frontend → localStorage এ token + user সেভ                       │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Re-authentication (পেজ রিলোড / অ্যাপ আবার খোলা)               │
├─────────────────────────────────────────────────────────────────┤
│  AuthContext → localStorage থেকে token পড়ে                     │
│       ↓                                                          │
│  axios interceptor → GET /api/auth/me তে Bearer token পাঠায়     │
│       ↓                                                          │
│  authenticate middleware → JWT verify → DB থেকে user খুঁজে     │
│       ↓                                                          │
│  সফল হলে → user আপডেট | ব্যর্থ হলে → logout + login পেজে        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Protected API (profile, logout ইত্যাদি)                         │
├─────────────────────────────────────────────────────────────────┤
│  প্রতিটি রিকোয়েস্টে axios স্বয়ংক্রিয়ভাবে token হেডারে বসায়   │
│       ↓                                                          │
│  authenticate middleware → req.user সেট করে                      │
│       ↓                                                          │
│  controller → service → response                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## ৩. Backend — কোন ফাইল কী করে?

### `src/services/authService.js`

| ফাংশন | কাজ |
|--------|-----|
| `signToken(user)` | JWT টোকেন তৈরি (`sub`, `role`, `email` সহ) |
| `buildAuthResponse(user)` | `{ token, user }` ফরম্যাটে রেসপন্স বানায় |
| `findUserByCredentials()` | লগইনে ইমেইল+পাসওয়ার্ড+role যাচাই |
| `findUserById()` | টোকেন থেকে পাওয়া user id দিয়ে DB খোঁজে |
| `createUser()` | রেজিস্টারে নতুন ইউজার তৈরি |

### `src/controllers/authController.js`

| ফাংশন | কাজ |
|--------|-----|
| `login()` | লগইন লজিক চালায়, JWT সহ রেসপন্স |
| `register()` | রেজিস্টার (শুধু customer/farmer) |
| `getMe()` | লগইন ইউজারের তথ্য ফেরত (re-auth এর জন্য) |
| `updateProfile()` | প্রোফাইল আপডেট |
| `logout()` | ক্লায়েন্ট সাইডে টোকেন মুছে ফেলার জন্য success |

### `src/middleware/auth.js`

| ফাংশন | কাজ |
|--------|-----|
| `authenticate` | `Authorization` হেডার থেকে JWT নেয়, verify করে, `req.user` বসায় |

**ধাপ:**
1. `Bearer <token>` আছে কিনা দেখে
2. `jwt.verify()` দিয়ে স্বাক্ষর যাচাই
3. `payload.sub` (user id) দিয়ে DB থেকে ইউজার খোঁজে
4. `req.user` এ সেফ ইউজার ডাটা রাখে

### `src/middleware/authorize.js`

| ফাংশন | কাজ |
|--------|-----|
| `authorizeRoles(...roles)` | নির্দিষ্ট role (admin/farmer) ছাড়া ঢুকতে দেয় না |
| `requireAdmin` | শুধু admin-এর জন্য শর্টকাট |

> `authenticate` আগে চালাতে হবে, তারপর `authorizeRoles`।

### `src/routes/authRoutes.js`

| Method | URL | Middleware | কাজ |
|--------|-----|------------|-----|
| POST | `/login` | validate | লগইন |
| POST | `/register` | validate | রেজিস্টার |
| POST | `/logout` | **authenticate** | লগআউট |
| GET | `/me` | **authenticate** | **Re-authentication / সেশন যাচাই** |
| PATCH | `/profile` | **authenticate** + validate | প্রোফাইল আপডেট |

### JWT টোকেনের ভিতরে কী থাকে?

```json
{
  "sub": "user-uuid-id",
  "role": "customer",
  "email": "john@example.com",
  "iat": 1234567890,
  "exp": 1235172690
}
```

- `sub` = ইউজারের আইডি
- `exp` = মেয়াদ শেষ হওয়ার সময় (`.env` এ `JWT_EXPIRES_IN=7d`)

---

## ৪. Frontend — কোন ফাইল কী করে?

### `src/api/axios.js`

- সব API কলের `baseURL` সেট করে
- **Request interceptor:** `localStorage` থেকে token নিয়ে প্রতিটি রিকোয়েস্টে `Authorization: Bearer ...` যোগ করে

### `src/api/authApi.js`

| মেথড | API | কাজ |
|-------|-----|-----|
| `login()` | POST `/auth/login` | লগইন |
| `register()` | POST `/auth/register` | রেজিস্টার |
| `getMe()` | GET `/auth/me` | **Re-authentication** |
| `logout()` | POST `/auth/logout` | লগআউট |
| `updateProfile()` | PATCH `/auth/profile` | প্রোফাইল আপডেট |

### `src/context/AuthContext.jsx`

| ফাংশন/স্টেট | কাজ |
|-------------|-----|
| `token`, `user` | বর্তমান লগইন স্টেট |
| `verifySession()` | অ্যাপ লোডে `getMe()` কল — **re-authentication** |
| `login()` | লগইন API → token/user সেভ |
| `register()` | রেজিস্টার API → token/user সেভ |
| `logout()` | token/user মুছে ফেলা |
| `isAuthenticated` | `user && token` থাকলে true |
| `isAdmin`, `isFarmer`, `isCustomer` | role চেক |

### `src/hooks/useAuth.js`

যেকোনো কম্পোনেন্টে `useAuth()` দিয়ে AuthContext ব্যবহার।

### Route Guards

| কম্পোনেন্ট | কাজ |
|-----------|-----|
| `ProtectedRoute` | লগইন ছাড়া ঢুকতে দেয় না |
| `FarmerRoute` | শুধু farmer |
| `AdminRoute` | শুধু admin |

---

## ৫. Re-authentication কখন ঘটে?

### ক) অ্যাপ প্রথম লোড / পেজ রিফ্রেশ

```jsx
// AuthContext.jsx — useEffect
useEffect(() => {
  verifySession(); // token থাকলে GET /auth/me কল
}, [token]);
```

**ধাপ:**
1. `localStorage` থেকে `ov_auth_token` পড়ে
2. token থাকলে `authApi.getMe()` কল
3. axios স্বয়ংক্রিয়ভাবে Bearer token পাঠায়
4. Backend `authenticate` middleware যাচাই করে
5. সফল → `user` আপডেট | ব্যর্থ → `clearAuth()` + login এ redirect

### খ) Protected পেজে যাওয়া

```jsx
// ProtectedRoute.jsx
if (!isAuthenticated) {
  return <Navigate to={ROUTES.LOGIN} />;
}
```

`isLoading` চলাকালীন অপেক্ষা করে, তারপর auth স্টেট দেখে।

### গ) Protected API কল (profile update ইত্যাদি)

প্রতিটি রিকোয়েস্টে axios interceptor token বসায় → backend `authenticate` চালায়।

---

## ৬. ফ্রন্টএন্ডে কীভাবে ব্যবহার করবেন?

### ধাপ ১ — `.env` সেট করুন

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### ধাপ ২ — `AuthProvider` দিয়ে অ্যাপ মোড়ান

```jsx
// src/providers/AppProviders.jsx (ইতিমধ্যে আছে)
<AuthProvider>
  <RouterProvider router={router} />
</AuthProvider>
```

### ধাপ ৩ — যেকোনো কম্পোনেন্টে `useAuth` ব্যবহার

```jsx
import { useAuth } from '@hooks/useAuth';

const MyComponent = () => {
  const { user, isAuthenticated, login, logout, isLoading } = useAuth();

  if (isLoading) return <p>Loading...</p>;

  if (!isAuthenticated) return <p>Please log in</p>;

  return (
    <div>
      <p>Welcome, {user.name}</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
};
```

### ধাপ ৪ — লগইন ফর্ম

```jsx
const { login } = useAuth();

const handleLogin = async () => {
  await login({
    email: 'customer@organicvalley.com',
    password: 'password123',
    role: 'customer',
  });
  navigate('/'); // সফল হলে redirect
};
```

### ধাপ ৫ — রেজিস্টার ফর্ম

```jsx
const { register } = useAuth();

await register({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  password: 'password123',
  confirmPassword: 'password123',
  role: 'customer',
  phone: '+880 1234567890',
  address: 'Dhaka',
  termsAccepted: true,
});
```

### ধাপ ৬ — Protected Route রেজিস্টার

```jsx
// router.jsx
{
  element: <ProtectedRoute />,
  children: [
    { path: 'profile', element: <ProfilePage /> },
    { path: 'cart', element: <CartPage /> },
  ],
}
```

### ধাপ ৭ — Role-based Route

```jsx
// শুধু Farmer
{ element: <FarmerRoute />, children: [...] }

// শুধু Admin
{ element: <AdminRoute />, children: [...] }
```

### ধাপ ৮ — নতুন protected API কল

axios ইতিমধ্যে token বসায়, তাই স্বাভাবিকভাবে কল করলেই হবে:

```js
import api from '@api/axios';

const { data } = await api.get('/some-protected-endpoint');
```

Backend এ সেই রুটে `authenticate` middleware যোগ করতে হবে।

---

## ৭. localStorage এ কী সেভ হয়?

| Key | মান |
|-----|-----|
| `ov_auth_token` | JWT string |
| `ov_auth_user` | ইউজার অবজেক্ট (JSON) |

লগআউটে দুটোই মুছে যায় (`clearAuth`)।

---

## ৮. Error Handling

| পরিস্থিতি | Frontend আচরণ |
|-----------|---------------|
| ভুল পাসওয়ার্ড | login error message দেখায় |
| টোকেন মেয়াদ শেষ | `getMe()` fail → auto logout |
| টোকেন নেই | `isAuthenticated = false` → login redirect |
| Admin route এ non-admin | Home এ redirect |

---

## ৯. Backend এ নতুন Protected API যোগ

```js
// routes/exampleRoutes.js
import { authenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/authorize.js';

router.get('/admin-only', authenticate, requireAdmin, handler);
router.get('/any-logged-in', authenticate, handler);
```

---

## ১০. গুরুত্বপূর্ণ ফাইল তালিকা

### Backend
- `src/services/authService.js` — JWT তৈরি + DB
- `src/middleware/auth.js` — টোকেন যাচাই (re-auth এর মূল)
- `src/middleware/authorize.js` — role চেক
- `src/routes/authRoutes.js` — auth API রুট
- `src/controllers/authController.js` — request হ্যান্ডলার

### Frontend
- `src/api/axios.js` — token auto-attach
- `src/api/authApi.js` — auth API wrapper
- `src/context/AuthContext.jsx` — সেশন + re-auth
- `src/hooks/useAuth.js` — hook
- `src/components/routing/ProtectedRoute/` — route guard

---

## ১১. দ্রুত মনে রাখার সূত্র

```
লগইন/রেজিস্টার  →  JWT পাওয়া  →  localStorage সেভ
পেজ রিলোড        →  getMe()     →  টোকেন re-verify (re-authentication)
API কল           →  axios       →  Bearer token পাঠায়
Backend          →  authenticate → req.user সেট
Frontend route   →  ProtectedRoute → isAuthenticated চেক
```

---

## ১২. টেস্ট করার উপায়

1. Backend: `cd backend && npm run dev`
2. Frontend: `npm run dev`
3. লগইন করুন
4. DevTools → Application → Local Storage → `ov_auth_token` দেখুন
5. পেজ রিফ্রেশ করুন — লগইন থাকলে re-auth কাজ করছে
6. Network ট্যাবে `GET /api/auth/me` রিকোয়েস্ট দেখুন
7. `ov_auth_token` মুছে দিলে → আবার login এ যাবে

---

প্রশ্ন থাকলে `backend/README.md` ও এই ফাইল পড়ুন, অথবা কোডের কমেন্ট দেখুন — প্রতিটি গুরুত্বপূর্ণ ফাংশনে বাংলা/ইংরেজি ব্যাখ্যা যোগ করা হয়েছে।
