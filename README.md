# Gourmet QR — Restaurant Ordering System

Cloudflare Workers-powered QR code restaurant ordering system with Kurdish Sorani, Kurdish Bahdini, and English language support.

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Cloudflare Workers |
| Router | Hono v4 |
| Database | Cloudflare D1 (SQLite) |
| File Storage | Cloudflare R2 |
| Auth | JWT (HS256, Web Crypto API) |
| Frontend | Vanilla JS + TailwindCSS |
| i18n | Custom (EN / Sorani / Bahdini) |

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Create D1 database
```bash
npm run db:create
```
Copy the `database_id` from the output and paste it into `wrangler.toml`.

### 3. Run schema migrations
```bash
npm run db:migrate:local   # local dev
npm run db:migrate         # production
```

### 4. Create R2 bucket
```bash
npm run r2:create
```

### 5. Set production secrets
```bash
wrangler secret put JWT_SECRET
wrangler secret put ADMIN_PASSWORD
```

### 6. Start dev server
```bash
npm run dev
```

### 7. Deploy
```bash
npm run deploy
```

## Pages

| URL | Description |
|-----|-------------|
| `/?table=1` | Customer menu (table 1) |
| `/kitchen` | Kitchen display (auto-refresh) |
| `/admin` | Admin panel |

## Admin Default Credentials (dev)

Configured in `.dev.vars`:
- **Username:** `admin`
- **Password:** `changeme123`

> ⚠️ Change `ADMIN_PASSWORD` and `JWT_SECRET` before deploying to production.

## Languages

Switch between English, Kurdish Sorani (RTL), and Kurdish Bahdini using the navbar buttons. Language preference is saved in `localStorage`. Menu items display their localised names/descriptions when available.
