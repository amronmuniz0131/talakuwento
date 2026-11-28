# Talakuwento Backend

Node.js + Express + MongoDB Atlas backend for one Super Admin, up to five Admin accounts (recommended operational limit), and up to 50 registered users per Admin.

## Important security note

The MongoDB credentials shown in your screenshot were exposed. Change/reset that Atlas database user's password before using this backend. Put the NEW connection string only in `.env`; never send it in chat or commit it to GitHub.

## 1. Install

Use Node.js 18 or newer. Open a terminal inside this folder:

```bash
npm install
```

Copy `.env.example` to `.env`, then fill in:
- `MONGO_URI`: your NEW MongoDB Atlas connection string. Include `/talakuwento` as the database name.
- `JWT_SECRET`: a long random value of at least 32 characters.
- `SUPERADMIN_NAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`: initial Super Admin credentials.

Do not commit `.env`.

## 2. Create the first Super Admin

```bash
npm run create-superadmin
```

This creates one Super Admin account. The Super Admin can create Admin accounts through the protected API. Create exactly five Admin accounts from the Super Admin dashboard/API.

## 3. Start server

```bash
npm run dev
```

Server default: `http://localhost:5000`

Health check: `GET http://localhost:5000/`

## 4. API endpoints

All protected endpoints require header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authentication
- `POST /api/auth/admin/login` body: `{ "email": "...", "password": "..." }`
- `POST /api/auth/user/login` body: `{ "userId": "...", "password": "..." }`
- `GET /api/auth/me`

### User registration and access codes
- `POST /api/access-codes/register` public body:
  `{ "accessCode": "TALA-XXXXXXXX", "userId": "U001", "fullName": "Juan Dela Cruz", "password": "AtLeast8Chars" }`
  Optional: `email`
- `POST /api/access-codes/generate` Admin only. Generates one unique, one-time code.
- `GET /api/access-codes` Admin sees only their codes; Super Admin sees all.

### Admin dashboard
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:userId/status` body: `{ "isActive": false }`

### Super Admin
- `GET /api/super-admin/dashboard`
- `GET /api/super-admin/admins`
- `POST /api/super-admin/admins` body: `{ "fullName": "...", "email": "...", "password": "AtLeast8Chars" }`
- `PATCH /api/super-admin/admins/:adminId/status` body: `{ "isActive": false }`

### Story scores
- `POST /api/stories/results` User only:
  `{ "storyTitle": "Alamat ni Maria Makiling", "category": "Alamat", "score": 5, "totalQuestions": 6 }`
- `GET /api/stories/my-results`

## 5. Important behavior

- Each Admin can have at most 50 registered users. The limit is enforced by the backend, not the frontend.
- Access codes are unique and one-time-use. A code is assigned to the Admin who generated it. The user is assigned to that Admin during registration; the browser cannot choose or override the Admin.
- Admin user-list and code-list queries are filtered by the authenticated Admin ID. Super Admin can view all.
- User passwords are hashed using bcrypt.
- Access codes are shown in admin records so an Admin can identify the code given to each assigned user.
- Story result records store the Admin ID at the time of submission so Admin filtering is reliable.
- MongoDB transactions are used for registration. MongoDB Atlas supports transactions on replica-set clusters. If you use a standalone local MongoDB server, use a replica set or adapt the registration flow.
- The Super Admin can create up to five Admin accounts. The backend rejects a sixth Admin account.
- Add frontend integration, input validation, audit logging, password reset, backups, and production deployment hardening before public launch.

## 6. Example registration flow

1. Admin logs in.
2. Admin calls `POST /api/access-codes/generate`.
3. Backend returns a code such as `TALA-1A2B3C4D`.
4. Admin gives the code to one user.
5. User registers using that code, User ID, full name, and password.
6. Backend marks the code used and assigns the user to the code's Admin.
7. Admin's `/api/admin/users` response includes User ID, full name, access code, and all story attempts/scores.

## 7. CORS

For development, CORS is open. For deployment, set `CLIENT_ORIGIN` in `.env` to your exact frontend origin (or comma-separated origins), for example:

```env
CLIENT_ORIGIN=http://localhost:5173
```
