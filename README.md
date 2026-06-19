# Inventory & Order Management System

A production-ready full-stack application for managing products, customers, and orders with automatic inventory tracking.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | FastAPI, SQLAlchemy, PostgreSQL, Pydantic, Alembic |
| Frontend | React, Vite, Tailwind CSS, Axios, React Router |
| Infrastructure | Docker, Docker Compose |

## Features

- **Product Management** — CRUD with unique SKU validation and non-negative quantity enforcement
- **Customer Management** — Create, list, view, and delete customers with unique email constraint
- **Order Management** — Create orders with automatic stock deduction and total calculation
- **Dashboard** — Real-time stats and low-stock alerts
- **Responsive UI** — Mobile-friendly interface with form validation and toast notifications

## Project Structure

```
inventory-order-management/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application entry point
│   │   ├── config.py            # Settings & environment variables
│   │   ├── database.py          # SQLAlchemy engine & session
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── routers/             # API route handlers
│   │   └── services/            # Business logic layer
│   ├── alembic/                 # Database migrations
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                 # Axios API client
│   │   ├── components/          # Reusable UI components
│   │   └── pages/               # Route pages
│   ├── Dockerfile
│   └── package.json
├── docs/
│   └── API.md                   # Full API documentation
├── docker-compose.yml
└── render.yaml                  # Render deployment config
```

## Quick Start with Docker

**Prerequisites:** Docker and Docker Compose

```bash
git clone <your-repo-url>
cd inventory-order-management
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

Stop services:

```bash
docker compose down
```

Remove volumes (reset database):

```bash
docker compose down -v
```

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Start PostgreSQL locally and update `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_db
```

Run migrations and start the server:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend runs at http://localhost:5173

## Environment Variables

### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/inventory_db` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173,http://localhost:3000` |
| `LOW_STOCK_THRESHOLD` | Quantity threshold for low-stock alerts | `10` |

### Frontend

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:8000/api/v1` |

## Deployment

### Backend — Render

1. Push the repository to GitHub
2. Create a new **Web Service** on [Render](https://render.com)
3. Connect the repo and set **Root Directory** to `backend`
4. Use the settings from `render.yaml` or:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Set environment variables:
   - `DATABASE_URL` — your Neon PostgreSQL connection string
   - `CORS_ORIGINS` — your Vercel frontend URL (e.g. `https://your-app.vercel.app`)

### Database — Neon PostgreSQL

1. Create a project at [Neon](https://neon.tech)
2. Copy the connection string (use the **pooled** connection for serverless)
3. Set it as `DATABASE_URL` in Render

### Frontend — Vercel

1. Import the repo on [Vercel](https://vercel.com)
2. Set **Root Directory** to `frontend`
3. Add environment variable:
   - `VITE_API_URL` = `https://your-render-api.onrender.com/api/v1`
4. Deploy — `vercel.json` handles SPA routing

## API Documentation

Full endpoint reference: [docs/API.md](docs/API.md)

Interactive docs (when backend is running):
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Business Rules

- Product **SKU** must be unique
- Customer **email** must be unique
- Product **quantity** cannot be negative
- Orders with **insufficient stock** are rejected with a descriptive error
- **Stock is reduced** automatically when an order is created
- **Stock is restored** when an order is deleted
- **Order total** is calculated server-side from line-item subtotals
- Customers with existing orders **cannot be deleted**

## License

MIT
