# StockPilot Backend

The StockPilot backend is a REST API built with FastAPI and SQLAlchemy. It handles authentication, role-based authorization, business rules and PostgreSQL data storage for the StockPilot Inventory and Order Management System.

## Technology

- Python 3.12
- FastAPI
- SQLAlchemy 2
- Pydantic v2
- PostgreSQL
- JWT authentication
- Argon2 password hashing through `pwdlib`
- PyJWT

## Requirements

- Python 3.12
- PostgreSQL, either installed locally or started using the project's Docker Compose configuration
- pip

## Environment configuration

Create `backend/.env` and provide the database connection details and JWT configuration expected by the application's settings.

Typical configuration values include:

```env
DATABASE_URL=postgresql+psycopg://DB_USER:DB_PASSWORD@localhost:5432/DB_NAME
SECRET_KEY=REPLACE_WITH_A_LONG_RANDOM_SECRET
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

These are example variable names and illustrative values. Confirm the exact names and defaults against `app/core/config.py` (or the settings module in the checked-out project). Use your actual PostgreSQL username, password and database name. Never commit `.env` or real secrets.

## Start the database

From the project root, start the configured PostgreSQL service:

```powershell
docker compose up -d
```

Check its status:

```powershell
docker compose ps
```

Ensure the connection URL in `backend/.env` matches the database service configuration in `docker-compose.yml`.

## Install dependencies

From the project root, create and activate a virtual environment if needed:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Then install the backend dependencies:

```powershell
cd backend
pip install -r requirements.txt
```

## Run the API

From the `backend` directory, with the virtual environment activated:

```powershell
uvicorn app.main:app --reload
```

The local API is normally available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Alternative OpenAPI documentation:

```text
http://127.0.0.1:8000/redoc
```

## Create an administrator

If an initial administrator account is not already present, run the project's helper script from the `backend` directory:

```powershell
python -m scripts.create_admin
```

Follow the prompts and use secure credentials. Do not publish the administrator password.

## API modules

The API includes route groups for:

| Resource | Purpose |
|---|---|
| Authentication | Login and current-user information |
| Products | Product records |
| Categories | Product categories |
| Suppliers | Supplier records |
| Inventory | Stock-in, stock-out, adjustments, movements and low-stock information |
| Purchase Orders | Purchase order creation, confirmation and receiving |
| Sales Orders | Sales order creation, confirmation and fulfilment |
| Customers | Customer records |
| Users | Administrative user management |
| Support | Support request submission, listing and status updates |

The exact endpoint paths, methods, request schemas and response models are available in the running FastAPI documentation at `/docs`.

## Authorization

The application uses JWT bearer authentication. Protected endpoints require a valid access token. Role-based checks restrict operations according to the authenticated user's role.

The intended roles are:

- **ADMIN** — administrative operations, including user management and support request review/status updates.
- **MANAGER** — permitted operational management actions.
- **STAFF** — permitted day-to-day operations and support request submission.

Always rely on backend authorization for security; hiding a frontend button is not a substitute for protecting an API endpoint.

## Database and models

SQLAlchemy models represent the application's users, products, categories, suppliers, stock movements, purchase orders, sales orders, customers and support tickets.

The current application initializes database tables through SQLAlchemy metadata during application startup. If database schema changes are introduced, coordinate model changes with the database and test them against a backup. For a production deployment, a managed migration workflow such as Alembic is recommended.

## Test the API

Start the backend and open `/docs`, or use Postman. Authenticate first and provide the returned bearer token for protected requests.

Recommended checks:

1. Sign in with an Admin, Manager and Staff account.
2. Confirm that protected endpoints reject unauthenticated requests.
3. Confirm that role restrictions are enforced by the backend.
4. Test product, category, supplier and customer operations.
5. Test inventory stock-in, stock-out and adjustment operations and inspect stock movements.
6. Test purchase order confirmation and partial/final receiving.
7. Test sales order confirmation and fulfilment.
8. Submit a support request as a non-admin user, then review it and update its status as Admin.

## Troubleshooting

**Database connection error**

Check that PostgreSQL is running, the database exists, and the credentials/host/port in `backend/.env` match the actual database configuration.

**Import or dependency error**

Activate the project's virtual environment and reinstall dependencies:

```powershell
pip install -r requirements.txt
```

**Frontend receives a CORS error**

Check the backend CORS configuration and allow the frontend development origin, normally `http://localhost:5173`.

**Authentication fails**

Check the login request in `/docs` or Postman. The login endpoint uses the configured OAuth2 password form; in the current project, the email is supplied in the `username` field.

## Security and deployment notes

- Keep `.env` files out of source control.
- Use a long, random JWT secret.
- Use non-default database credentials.
- Use HTTPS and secure deployment settings outside local development.
- Do not expose debug output or database credentials publicly.
- Add automated tests, database migrations, logging and production deployment configuration before treating the service as production-ready.

For frontend setup and the complete project overview, see the [root README](../README.md).
