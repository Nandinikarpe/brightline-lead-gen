# Brightline Consulting — Lead Generation Site

A business lead-generation website with a public homepage, an enquiry form, and a
password-protected admin panel for managing submitted leads.

## Stack

- **Backend:** Node.js + Express
- **Database:** SQLite (via `better-sqlite3`), file-based, no external DB service needed
- **Auth:** email/password login, bcrypt-hashed passwords, JWT stored in an `httpOnly` cookie
- **Frontend:** plain HTML/CSS/JS, no framework or build step

## Project structure

```
public/                 Static front-end (served directly by Express)
  index.html            Homepage
  enquiry.html          Public enquiry form
  css/styles.css        Shared styles
  js/enquiry.js         Enquiry form logic (calls POST /api/leads)
  admin/
    login.html          Admin login page
    dashboard.html       Admin lead-management dashboard (auth-gated)
    js/login.js
    js/dashboard.js

server/
  index.js              Express app entry point
  db/index.js           SQLite connection + schema + default admin creation
  db/seed.js            Optional: inserts 5 sample leads for testing
  middleware/auth.js    JWT cookie auth guard
  routes/auth.js        POST /api/auth/login, /logout, GET /api/auth/me
  routes/leads.js       Public POST /api/leads; admin-only GET/PATCH/DELETE
```

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` and set:

- `JWT_SECRET` — a long random string (e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the admin account created automatically on first run

Then start the server:

```bash
npm start
```

Visit:

- `http://localhost:3000/` — homepage
- `http://localhost:3000/enquiry.html` — enquiry form
- `http://localhost:3000/admin/login.html` — admin login → dashboard

Optional: seed 5 sample leads for testing the dashboard without submitting the form manually:

```bash
npm run seed
```

## How auth works

1. On first server start, if no admin account exists in the database, one is created from
   `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`, with the password bcrypt-hashed before storage.
2. `POST /api/auth/login` checks the submitted email/password against the stored hash, and on
   success signs a JWT (8-hour expiry) and sets it as an `httpOnly`, `sameSite=lax` cookie —
   JavaScript on the page can't read it, which blocks typical XSS-based token theft.
3. Every admin API route (`GET/PATCH/DELETE /api/leads*`, `GET /api/auth/me`) runs through
   `requireAuth` middleware, which verifies the cookie's JWT before allowing the request.
4. `dashboard.html` calls `GET /api/auth/me` on load; if it gets a 401, it redirects to
   `login.html` instead of showing any lead data.
5. Both login and the public enquiry endpoint are rate-limited (`express-rate-limit`) to slow
   down brute-force login attempts and form-spamming.

The enquiry form itself (`POST /api/leads`) is intentionally public — anyone should be able to
submit an enquiry without logging in. Only *reading, updating, and deleting* leads requires
admin auth.

## Pushing to git

```bash
git init
git add .
git commit -m "Initial commit: lead-gen site with admin auth"
```

`.gitignore` already excludes `node_modules/`, `.env`, and the SQLite database file, so secrets
and local data won't be committed. Whoever clones the repo runs through the Setup steps above
to create their own `.env` and local database.

## Known limitations (by design, for a project this size)

- Single admin role — no multi-user admin accounts or permissions.
- No password-reset flow — change `ADMIN_PASSWORD` in `.env` and re-run with an empty `admins`
  table (or update the row directly) to rotate it.
- SQLite is file-based — fine for a small business or a prototype; swap in Postgres/MySQL via
  a different driver if you outgrow it.
