# Aurelia Maison — Full-Stack E-Commerce Platform (FastAPI + PostgreSQL + React)

## Architecture Overview
- **Backend (`backend/`)**: Python 3.12+ / FastAPI, SQLAlchemy 2.x, Alembic migrations, PostgreSQL (`jewellery_shop_db`), Argon2 password hashing, JWT authentication, transactional stock locking, local/adapter image upload storage, and Swagger/ReDoc documentation.
- **Frontend (`frontend/`)**: Existing React + TypeScript + Vite + Tailwind CSS storefront and Admin Console integrated with `/api/v1` via `VITE_API_BASE_URL` and `VITE_USE_MOCK_API`.

---

## 1. PostgreSQL Setup (Windows & pgAdmin)

1. Ensure PostgreSQL service (`postgresql-x64-18` or similar) is running in Windows Services.
2. Open **pgAdmin 4** (or `psql` in PowerShell):
   - Connect to your local PostgreSQL server (`localhost`, port `5432`, user `postgres`).
   - Right-click **Databases → Create → Database...** and create:
     - `jewellery_shop_db` (main development database)
     - `jewellery_shop_test_db` (isolated pytest database)
   - Or run in SQL Query Tool / `psql`:
     ```sql
     CREATE DATABASE jewellery_shop_db;
     CREATE DATABASE jewellery_shop_test_db;
     ```

---

## 2. Backend Setup & Migrations (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` and fill in:
- `DATABASE_URL=postgresql+psycopg://postgres:<YOUR_PASSWORD>@localhost:5432/jewellery_shop_db`
- `TEST_DATABASE_URL=postgresql+psycopg://postgres:<YOUR_PASSWORD>@localhost:5432/jewellery_shop_test_db`
- `SECRET_KEY=<generate a 64-char random hex string>`
- `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` (for initial admin creation)

Run Alembic schema migrations and seed the initial Admin + sample catalogue:
```powershell
alembic upgrade head
python scripts/seed.py
```

Start the FastAPI backend server:
```powershell
uvicorn app.main:app --reload --port 8000
```
- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc UI:** http://127.0.0.1:8000/redoc
- **Health Check:** http://127.0.0.1:8000/health

---

## 3. Frontend Integration & Startup (`frontend/`)

1. Configure `frontend/.env`:
   - `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`
   - `VITE_USE_MOCK_API=false` (set to `true` for standalone offline mock preview)
2. Start the Vite dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open **http://localhost:5173/**.

---

## 4. Automated Testing

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```
*(Uses `TEST_DATABASE_URL` = `jewellery_shop_test_db` and rolls back transactions cleanly—never touches `jewellery_shop_db`.)*

### Frontend (`vitest` & build)
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```
