# Restaurant public menu

Table QR codes open `/menu/:token` with a short code saved on the table record. The backend resolves that code to its restaurant and table. The owner's online QR opens `/online/:restaurantId` for takeaway and delivery. Delivery addresses are saved per restaurant and guest browser session; the selected address is copied onto each order.

## Run locally

1. Keep `VITE_API_URL=/api/v1` for local development; Vite proxies API calls to `http://localhost:5000`.
2. Run the backend, then run `npm install` and `npm run dev`. The public menu uses port `5174`.
3. Set `VITE_MAPBOX_TOKEN` to a public Mapbox access token for the delivery address map. Browser location requires HTTPS outside localhost. The picker stores a guest-selected pin and manually entered address, without using Mapbox geocoding.

For production, set `VITE_API_URL` to the backend API base URL, allow the public menu domain in the backend's `CORS_ORIGIN`, and set the owner dashboard's `VITE_PUBLIC_CLIENT_URL` to this app's domain.
