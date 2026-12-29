# StockPilot

**StockPilot** is an Inventory and Order Management System built to manage products, stock levels, suppliers, customers, purchasing, sales and user access from one application.

The project uses a React frontend, a FastAPI backend and PostgreSQL for persistent data storage. It includes JWT-based authentication and role-based access for **Admin**, **Manager** and **Staff** users.

## Features

- **Authentication and access control** — sign in using JWT authentication and access features according to the user's role.
- **Dashboard** — view an overview of inventory and business activity.
- **Product management** — maintain product records.
- **Category management** — organise products into categories.
- **Supplier management** — maintain supplier records.
- **Inventory management** — record stock-in, stock-out and stock adjustments, and review stock movements and low-stock information.
- **Purchase orders** — create and manage purchase orders, confirm orders and receive stock.
- **Sales orders** — create and manage sales orders, confirm and fulfil orders.
- **Customer management** — maintain customer records.
- **User management** — administrative user and role management.
- **Contact Support** — staff and managers can submit support requests; administrators can review requests and update their status.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, Axios, React Router, Lucide React, Recharts |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL |
| Authentication | JWT and password hashing |
| Development | VS Code, Postman, Docker Compose |

## Application structure

```text
StockPilot/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── main.py
│   ├── scripts/
│   │   └── create_admin.py
│   ├── .env
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── .env
│   └── package.json
├── .venv/
├── docker-compose.yml
└── README.md
```

## Prerequisites

Install the following before running the project:

- Python 3.12
- Node.js and npm
- Docker Desktop (if using the supplied Docker Compose PostgreSQL service)
- Git (for version control)

## Run locally

### 1. Start PostgreSQL

From the project root, start the database service:

```powershell
docker compose up -d
```

Check the database service in Docker Desktop or with:

```powershell
docker compose ps
```

The database connection settings must match the values in `backend/.env`.

### 2. Configure and run the backend

Create and activate the virtual environment from the project root if it does not already exist:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
cd backend
pip install -r requirements.txt
```

Create `backend/.env` using the environment variables required by the backend configuration. Set the PostgreSQL connection URL and a strong, private JWT secret. Do not commit this file.

Start the API:

```powershell
uvicorn app.main:app --reload
```

The API is expected at `http://127.0.0.1:8000`. FastAPI's interactive API documentation is available at:

- `http://127.0.0.1:8000/docs`

If the project requires an initial administrator account, use the provided script from the backend directory:

```powershell
python -m scripts.create_admin
```

Follow the script prompts. Do not put real passwords or secrets in this README.

### 3. Configure and run the frontend

Open a second terminal:

```powershell
cd frontend
npm install
```

Create `frontend/.env` with the backend URL:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the Vite development server:

```powershell
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Roles

The application uses three roles:

| Role | Intended access |
|---|---|
| **Admin** | Administrative access, including user management and reviewing/updating support requests |
| **Manager** | Operational access to permitted inventory, purchasing, sales and customer features; can submit support requests |
| **Staff** | Day-to-day access to permitted operational features; can submit support requests |

The backend enforces access rules through authentication and role checks. The frontend also presents navigation according to the signed-in user's role.

## API overview

The backend exposes REST endpoints for authentication and the main business resources. The exact request and response schemas are documented by the running API at `/docs`.

Main resource groups include:

- Authentication and current-user information (`/auth`)
- Products (`/products`)
- Categories (`/categories`)
- Suppliers (`/suppliers`)
- Inventory and stock movements (`/inventory`)
- Purchase orders (`/purchase-orders`)
- Sales orders (`/sales-orders`)
- Customers (`/customers`)
- User administration (`/users`)
- Support requests (`/support`)

## Testing

Use the FastAPI Swagger UI at `/docs` or Postman to exercise the API. Verify the application with separate Admin, Manager and Staff accounts. In particular, test:

- Login and authenticated requests.
- Role restrictions on protected endpoints and navigation.
- Product, category, supplier and customer operations.
- Stock-in, stock-out and stock-adjustment movements.
- Purchase order confirmation and receiving.
- Sales order confirmation and fulfilment.
- Support request submission by a non-admin user and review/status updates by an admin.

## Security and GitHub checklist

Before pushing the project to GitHub:

- Keep `backend/.env` and `frontend/.env` out of version control.
- Never commit database passwords, JWT secrets, access tokens or real user credentials.
- Keep `.env.example` files with placeholder values if useful.
- Check that `.gitignore` excludes `.env`, virtual environments, `node_modules`, build output and local database files.
- Use a strong secret key and non-default database credentials outside local development.

## Documentation

- [Frontend setup and details](frontend/README.md)
- [Backend setup and API details](backend/README.md)

## Project status

StockPilot contains the core inventory, order, customer, user-access and support workflows. Before presenting a release as production-ready, run the full role-based and end-to-end test checklist in the actual deployment environment, and add automated tests, database migrations and production deployment hardening as appropriate.

---

**StockPilot — Inventory & Order Management System**
