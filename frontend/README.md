# StockPilot Frontend

The StockPilot frontend is a React application built with Vite. It provides the user interface for inventory, products, categories, suppliers, purchase orders, sales orders, customers, user administration and Contact Support.

## Technology

- React
- Vite
- JavaScript
- Axios for HTTP requests
- React Router
- Lucide React icons
- Recharts

## Requirements

- Node.js (current LTS recommended)
- npm
- The StockPilot FastAPI backend running locally or at a reachable URL

## Installation

From the StockPilot project root:

```powershell
cd frontend
npm install
```

## Environment configuration

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Change the URL if the backend is hosted elsewhere. Vite exposes variables prefixed with `VITE_` to frontend code. Do not place secrets or private credentials in this file.

## Run the development server

```powershell
npm run dev
```

Open the URL printed by Vite, normally:

```text
http://localhost:5173
```

## Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run the configured Oxlint checks |

## Source layout

```text
src/
├── assets/       # Static assets
├── components/   # Shared UI components, including the sidebar
├── pages/        # Dashboard and business module pages
├── services/     # API client and service helpers
├── App.jsx       # Main application layout and page selection
├── App.css       # Application styles
├── index.css     # Global styles
└── main.jsx      # React entry point
```

## Backend connection and authentication

The Axios client is configured in `src/services/api.js`. It uses `VITE_API_URL` as its base URL (with a local backend URL as a fallback) and attaches the saved JWT token as a Bearer token to API requests.

Sign in through the application. The backend validates credentials and returns the token used for subsequent authenticated requests. If requests fail, check that:

1. The backend is running.
2. `VITE_API_URL` points to the correct backend address.
3. The browser can reach the backend and the backend CORS configuration permits the frontend origin.
4. The user is signed in and the token is valid.

After changing `.env`, restart the Vite server so the new environment value is loaded.

## Main application modules

The frontend includes pages for:

- Dashboard
- Products
- Categories
- Suppliers
- Inventory
- Purchase Orders
- Sales Orders
- Customers
- User Management
- Contact Support

Available navigation and actions depend on the signed-in user's role. User Management is intended for administrators. Contact Support allows eligible non-admin users to submit requests; administrators can review requests and update their status.

## Build

Run:

```powershell
npm run build
```

Vite writes the production build to `dist/`. The build command checks whether the frontend can be bundled; it does not replace testing against a running backend.

## Troubleshooting

**Port 5173 is already in use / Vite reports another process**

If another Vite instance is already running, use that existing terminal or stop the old process before starting another instance. For example, in PowerShell, if the reported process ID is `21532`:

```powershell
Stop-Process -Id 21532 -Force
npm run dev
```

Only stop the process if you have confirmed it is the old Vite development server.

**API requests fail**

Check the backend terminal, the `VITE_API_URL` value and the browser developer console. Also check the backend's CORS settings.

**A page is missing or displays unexpected content**

Check that the relevant page component is imported and rendered by `src/App.jsx`, and that the matching file exists in `src/pages/`.

## Security

Do not commit `.env`, authentication tokens or user credentials. Frontend environment variables are bundled into client-side code, so they must never contain server-side secrets.

For the full project setup, see the [root README](../README.md).
