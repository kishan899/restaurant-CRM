# Restaurant public menu

QR codes open `/menu/:token` with a short code saved on the table record. The backend resolves that code to its restaurant and table, then serves the menu. The public client lets guests build a cart and submit orders to the restaurant CRM.

## Run locally

1. Keep `VITE_API_URL=/api/v1` for local development; Vite proxies API calls to `http://localhost:5000`.
2. Run the backend, then run `npm install` and `npm run dev`. The public menu uses port `5174`.

For production, set `VITE_API_URL` to the backend API base URL, allow the public menu domain in the backend's `CORS_ORIGIN`, and set the owner dashboard's `VITE_PUBLIC_CLIENT_URL` to this app's domain.
