# QuizBD

A simple university quiz platform. Users register, pick a subject and topic, answer 10-question sessions, and see their results on a dashboard. Admins manage subjects, topics, questions, and users.

## Features

- **Auth:** register and login with bcrypt-hashed passwords and JWT sessions stored in HttpOnly cookies
- **Quizzes:** browse subjects and topics, answer questions, and get scored on the server. Correct answers are only sent back after a submission
- **Dashboard:** personal history of past attempts
- **Admin panel:** CRUD for subjects, topics, and questions, plus user and result overviews
- **Security:** Helmet CSP, rate limiting on auth and submissions, CSRF origin checks, input validation

## Tech stack

- Node.js (ES modules) with Express 5
- MySQL / MariaDB via `mysql2`
- Plain HTML, CSS, and vanilla JavaScript on the frontend (axios for HTTP)
- pnpm as the package manager

## Requirements

- A recent Node.js LTS release
- pnpm (version pinned in `package.json`)
- A running MySQL or MariaDB server

## Setup

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Create the environment file**

   ```bash
   cp .env.example .env
   ```

   Then edit `.env`:

   | Variable | Description |
   | --- | --- |
   | `PORT` | HTTP port (default `3000`) |
   | `DB_HOST` | MySQL host (default `localhost`) |
   | `DB_USER` | MySQL user. Use a least-privilege user, not `root`, in production |
   | `DB_PASSWORD` | MySQL password |
   | `DB_NAME` | Database name (default `quizbd`). Letters, numbers, and underscores only |
   | `DB_SSL` | Set to `true` when connecting to a remote MySQL server |
   | `JWT_SECRET` | At least 32 random characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `ADMIN_EMAIL` | Email for the admin account created by the seed script |
   | `ADMIN_PASSWORD` | Admin password, at least 12 characters, not a common word |

3. **Seed the database**

   ```bash
   pnpm seed
   ```

   This creates the database and tables from `schema.sql`, creates the admin account, and adds sample subjects, topics, and questions. It is safe to run again. It only adds missing subjects, topics, and questions, and it skips the admin if it already exists.

4. **Start the server**

   ```bash
   pnpm start      # production
   pnpm dev        # development, restarts on file changes
   ```

   Open http://localhost:3000.

## Project structure

```
quizbd/
├── public/               # Frontend pages, CSS, and client-side JS
│   ├── *.html            # index, login, register, dashboard, quiz, admin, about
│   ├── css/style.css
│   └── js/               # common.js (shared helpers), per-page scripts
├── src/
│   ├── server.js         # Express app: security headers, rate limits, routes
│   ├── db.js             # MySQL connection pool
│   ├── middleware.js     # JWT auth, admin check, CSRF origin check
│   ├── validate.js       # Input validation helpers
│   ├── seed.js           # Schema setup, admin creation, sample data
│   └── routes/
│       ├── auth.js       # /api/auth: register, login, logout, me
│       ├── quiz.js       # /api: subjects, topics, questions, submit, results
│       └── admin.js      # /api/admin: content and user management
├── schema.sql            # Database schema
└── .env.example
```

## API overview

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create an account and log in |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/auth/logout` | Public | Clear the session cookie |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/public-stats` | Public | Homepage counts |
| GET | `/api/subjects` | Public | List subjects |
| GET | `/api/subjects/:id/topics` | Public | List topics in a subject |
| GET | `/api/topics/:id/questions` | User | Questions for a topic (no answers) |
| POST | `/api/topics/:id/submit` | User | Submit answers and get the score |
| GET | `/api/my-results` | User | Logged-in user's attempts |
| `*` | `/api/admin/*` | Admin | Manage subjects, topics, questions, users, and results |

## Security notes

- Passwords are hashed with bcrypt (cost 10). Plaintext passwords are never stored.
- The JWT (HS256, 24-hour expiry) is set as an HttpOnly, SameSite=Lax cookie. It is not readable from JavaScript.
- Authenticated requests re-load the user from the database, so deleted users lose access right away.
- Cookie-authenticated state-changing requests must come from the same origin.
- Login and registration are limited to 15 attempts per 15 minutes per IP. Quiz submissions are limited to 30 per 15 minutes.
- Set `NODE_ENV=production` to enable secure cookies and HTTPS-only upgrades. Serve the app over HTTPS in production.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm start` | Run the server |
| `pnpm dev` | Run the server with auto-restart |
| `pnpm seed` | Create the schema, admin account, and sample data |

## License

ISC
