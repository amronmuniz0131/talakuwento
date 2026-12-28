# Talakuwento CRUD API

Node.js + Express + TypeScript + MongoDB/Mongoose API with 5 admin accounts and 50 initial users assigned to each admin.

## Important security notes
- Never commit `.env`, `seed-credentials.json`, or real database credentials.
- Rotate the MongoDB password and JWT secret if they were exposed in a screenshot or chat.
- Admin password is shared for the five initial demo accounts. Change it and ideally add per-admin password management before production.
- User login codes are random, high-entropy codes. Only their SHA-256 hashes are stored. The raw code is returned once at creation/reset or saved in the private seed output.
- HTTPS is required in production. Configure `CORS_ORIGIN` to your real frontend origin.

## Setup
1. Install Node.js 20+ and MongoDB Atlas.
2. Copy `.env.example` to `.env`.
3. Fill in `MONGODB_URI`, a new `JWT_SECRET` (32+ characters), and `ADMIN_DEFAULT_PASSWORD` (12+ characters).
4. Install dependencies:
   ```bash
   npm install
   ```
5. Create the initial accounts:
   ```bash
   npm run seed
   ```
   This creates `admin1` through `admin5`, with 50 users per admin. One-time user codes are written to the private `seed-credentials.json`. Securely distribute the codes, then delete the file.
6. Start development server:
   ```bash
   npm run dev
   ```
7. Build and run:
   ```bash
   npm run build
   npm start
   ```

Base URL: `http://localhost:4000`

## Initial demo admin accounts
Usernames: `admin1`, `admin2`, `admin3`, `admin4`, `admin5`.
Password for all five: value of `ADMIN_DEFAULT_PASSWORD` in `.env`.

## API routes

### Authentication
- `POST /api/auth/admin/login` body: `{ "username": "admin1", "password": "..." }`
- `POST /api/auth/user/login` body: `{ "code": "TAL-..." }`

### Admin (Bearer admin JWT)
- `GET /api/admin/users` - only this admin's users
- `POST /api/admin/users` body: `{ "username": "new_username" }`; returns login code once
- `GET /api/admin/users/:id` - user and scores
- `PUT /api/admin/users/:id` body: `{ "username": "updated_name" }` or `{ "isActive": false }`
- `DELETE /api/admin/users/:id` - deletes user and scores
- `POST /api/admin/users/:id/reset-code` - returns a new code once; old code stops working
- `GET /api/admin/scores` - scores only for this admin's users

### User (Bearer user JWT)
- `POST /api/scores` body: `{ "storyTitle": "Alamat ng Pinya", "quizScore": 8, "totalQuestions": 10 }`
- `GET /api/scores/my-scores` - only the logged-in user's scores

## Example requests

Admin login:
```bash
curl -X POST http://localhost:4000/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin1","password":"your-admin-password"}'
```

User login:
```bash
curl -X POST http://localhost:4000/api/auth/user/login \
  -H "Content-Type: application/json" \
  -d '{"code":"TAL-PASTE-CODE-HERE"}'
```

List users (replace TOKEN):
```bash
curl http://localhost:4000/api/admin/users \
  -H "Authorization: Bearer TOKEN"
```

Create user:
```bash
curl -X POST http://localhost:4000/api/admin/users \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"username":"student_new"}'
```

Save quiz score:
```bash
curl -X POST http://localhost:4000/api/scores \
  -H "Authorization: Bearer USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"storyTitle":"Alamat ng Pinya","quizScore":8,"totalQuestions":10}'
```

## Ownership rules
Each user document has an `adminId`. All admin user and score queries filter by the authenticated admin ID. Users can only submit and view their own scores because the API takes `userId` from the JWT, never from request JSON.

The seed creates exactly 50 users for each admin. Admin CRUD can subsequently add or delete users, so counts may change after seeding. The admin ownership assignment never changes through these endpoints.
