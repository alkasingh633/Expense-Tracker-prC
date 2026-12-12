# Expense Tracker

A responsive personal finance app for tracking income, expenses, category budgets, and recurring transactions.

## Stack and layout

- `frontend/`: React 19, TypeScript, Vite, Tailwind 4, shadcn/ui, React Router, TanStack Query, Recharts.
- `backend/`: Express 5, Mongoose, Zod validation, cookie JWT authentication.
- `backend/src/`: application middleware, routes, controllers, models, schemas, and utilities.

## Local development

Requirements: Node.js 22+, npm, and MongoDB 7+.

1. Install dependencies with `npm install` in `frontend/` and `backend/`.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` and a long random `JWT_SECRET`.
3. Copy `frontend/.env.example` to `frontend/.env` if the API differs from `http://localhost:5000/api`.
4. Start MongoDB, then run `npm run dev` in `backend/` and `frontend/` in separate terminals.

The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:5000`.

## Docker Compose

Set `JWT_SECRET` in the shell, then run `docker compose up --build`. The app is served at `http://localhost:5173`, the API at `http://localhost:5000`, and MongoDB data persists in the `expense-data` volume. Compose supplies the backend database URL and `CLIENT_URL`; local `.env` files are only needed for non-container development.

## Environment variables

Backend (`backend/.env.example`):

- `PORT`: API port (default `5000`).
- `NODE_ENV`: `development`, `test`, or `production`.
- `MONGO_URI`: MongoDB connection string.
- `JWT_SECRET`: signing secret for session cookies.
- `JWT_EXPIRES_IN`: token duration (default `7d`).
- `CLIENT_URL`: allowed frontend origin (default `http://localhost:5173`).

Frontend (`frontend/.env.example`):

- `VITE_API_URL`: API base URL, including `/api`.

## Scripts

Frontend: `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`.

Backend: `npm run dev`, `npm start`, `npm test`.

For browser tests, start the app and API with a test database, install the Playwright Chromium browser, then run `npm run test:e2e` from `frontend/`.

## API overview

All API routes are under `/api`. Authenticated requests use the httpOnly `token` cookie; tests may also send a Bearer token.

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/profile`, `PATCH /auth/profile`, `PATCH /auth/password`, `DELETE /auth/account`.
- `GET /expenses` supports pagination, search, filters, and sorting. `POST /expenses`, `GET /expenses/:id`, `PUT /expenses/:id`, `DELETE /expenses/:id` manage transactions.
- `GET /expenses/summary` returns aggregate totals and chart series. `GET /expenses/export` streams CSV. `POST /expenses/bulk-delete` removes selected records.
- `/budgets` provides budget CRUD; `GET /budgets/status?month=YYYY-MM` returns spending against limits.
- `/recurring` provides recurring rule CRUD; due rules are materialized when an expense list is requested.

## CI and screenshots

GitHub Actions runs frontend lint, typecheck, unit tests, and build, plus backend tests against MongoDB 7. Screenshots: add current product screenshots here.
