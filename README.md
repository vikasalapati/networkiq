# NetworkIQ — AI Retail Inventory Optimization

NetworkIQ is a full-stack retail inventory optimization platform that combines demand forecasting (XGBoost / scikit-learn), cooperating multi-agent optimization (LangGraph), and manual inter-warehouse stock transfer approvals.

**Live Production URL:** https://networkiq-azure.vercel.app

---

## Architecture

| Service | Directory | Stack | Visibility (Vercel) |
| --- | --- | --- | --- |
| **Frontend** | `frontend/` | React 19, Vite 5, Tailwind CSS, Chart.js | Public (`/*`) |
| **Backend API** | `backend/` | Spring Boot 3.3.2 (Java 21), Spring Security + JWT, JPA/Hibernate | Public (`/api/*`) |
| **ML Service** | `ml-service/` | FastAPI, XGBoost (`xgboost-cpu` on Linux `x86_64`), scikit-learn, pandas | Private (bound via `ML_SERVICE_BASE_URL`) |
| **Agent Service** | `agent-service/` | FastAPI, LangGraph (7-node cooperative pipeline) | Private (bound via `AGENT_SERVICE_BASE_URL`) |
| **Database** | External | PostgreSQL 16 (Neon on Vercel, container in Docker Compose) | Managed |

---

## Default Login Credentials

You can sign in using either the **username** or **email** (or register a new account on `/login`, optionally assigned to a specific warehouse or store).

| Role | Username | Email | Password | Scope / Permissions | Override Env Var |
| --- | --- | --- | --- | --- | --- |
| `ROLE_ADMIN` | `admin` | `admin@networkiq.com` | `admin123` | Global Admin — CSV upload, SKU mapping, approve/deny requests for **all** locations | `SEED_ADMIN_PASSWORD` |
| `ROLE_PLANNER` | `planner` | `planner@networkiq.com` | `planner123` | Global Planner — forecast, optimize, request stock, approve/deny across **all** locations | `SEED_PLANNER_PASSWORD` |
| `ROLE_PLANNER` | `west_mgr` | `west.manager@networkiq.com` | `west123` | **West Logistics Hub** manager — approve/deny requests sourced from West Logistics Hub | `SEED_WEST_MANAGER_PASSWORD` |
| `ROLE_PLANNER` | `north_mgr` | `north.manager@networkiq.com` | `north123` | **North Logistics Hub** manager — approve/deny requests sourced from North Logistics Hub | `SEED_NORTH_MANAGER_PASSWORD` |

> **Security note:** Override the default seed passwords and set a strong `JWT_SECRET` (at least 64 bytes) in production environments.

---

## Key Features

- **Dashboard (`/`)**: Live KPIs for stores, warehouses, SKUs, inventory value, shortages, excess stock, forecasted demand, and service level.
- **Inventory Placement (`/inventory`)**: Search/filter inventory, admin SKU mapping (`+ Map SKU`), edit/delete records, and manual stock requests (`Request Stock` top-bar button and per-row `Request` button).
- **CSV Data Ingestion (`/upload`)**: Admin-only bulk import of 13-column store/product/inventory spreadsheets (`sample_store_data.csv` included).
- **Demand Forecasting (`/forecast`)**: Triggers the private XGBoost FastAPI service (`ml-service`) with automatic heuristic fallback if unreachable.
- **Approvals & Multi-Agent Optimization (`/recommendations`)**:
  - Run the 7-agent LangGraph pipeline (`Demand`, `Inventory`, `Transfer`, `Capacity`, `Cost`, `Review`, `Manager`) with full merged reasoning per proposal.
  - Submit manual stock requests directly from the top bar (`Request Stock`).
  - Filter by **All / Manual Requests / AI Proposals** and **Pending Only / All History**.
  - Approve, modify quantity, or deny requests with an optional decision note; manual requests are preserved when re-running AI optimization.
  - Per-warehouse/store manager ownership enforcement (`HTTP 403` when an assigned manager attempts to decide another location's request).
- **Reports & Audits (`/reports`)**: Tracks scheduled/in-transit/completed/cancelled transfers and displays chronological audit trails.
- **Settings (`/settings`)**: Displays current user profile, assigned warehouse/store, API origin, and live `/api/health` database connectivity status.

---

## Local Development (Docker Compose)

```bash
docker compose up --build
```

| Service | Local URL |
| --- | --- |
| Frontend | `http://localhost:3000` |
| Backend API | `http://localhost:8080` |
| ML Service | `http://localhost:5000` |
| Agent Service | `http://localhost:8000` |
| PostgreSQL | `localhost:5432` (`networkiq` / `postgres` / `postgres`) |

---

## Vercel Deployment (Multi-Service)

Configured in [vercel.json](vercel.json) using Vercel Services and the Container Runtime (`backend/Dockerfile`).

### Required Environment Variables

- **Database** (auto-injected when connecting **Neon** via Vercel Storage):
  - `POSTGRES_URL_NON_POOLING` / `DATABASE_URL` / `POSTGRES_URL` (auto-parsed into JDBC by `NetworkIqApplication.java`; Python services normalize to `postgresql+psycopg2://` automatically)
  - Alternatively, set explicit `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `DATABASE_URL`.
- **Auth**:
  - `JWT_SECRET` — random secret of at least 64 bytes (HS512).
- **Optional overrides**:
  - `SEED_ADMIN_PASSWORD`, `SEED_PLANNER_PASSWORD`, `SEED_WEST_MANAGER_PASSWORD`, `SEED_NORTH_MANAGER_PASSWORD`
  - `SPRING_JPA_HIBERNATE_DDL_AUTO` (default `update`), `SPRING_SQL_INIT_MODE` (default `always`)
  - `ENABLE_SWAGGER` (default `false` for faster container startup)
  - `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` (if a Python service ever exceeds the 500 MB uncompressed limit)

> Do **not** manually set `ML_SERVICE_URL` or `AGENT_SERVICE_URL` on Vercel — `ML_SERVICE_BASE_URL` and `AGENT_SERVICE_BASE_URL` are injected automatically by the private service bindings in `vercel.json`.

### Health Check

```text
GET /api/health
```

Returns `200 OK` with `{"status":"UP","database":"UP"}` when the backend and PostgreSQL are healthy.
