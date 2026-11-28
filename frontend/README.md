# PaaniPact – Frontend

Find Water. Book Your Turn. Share Fairly. Farmers find nearby tubewells, book irrigation slots and share water fairly; owners manage tubewells, slots and requests.

React + Vite + React Router, Leaflet/OpenStreetMap, Recharts, Lucide, Axios. English only.

```
npm install
npm run dev
```

- Runs on mock data (`VITE_USE_MOCK_DATA=true`); set `false` + `VITE_API_BASE_URL` for the FastAPI backend.
- Demo logins: Farmer 0300-1111111 / farmer123 · Owner 0300-2222222 / owner123 (mock mode only).
- User guide: [PROJECT_USER_GUIDE.md](PROJECT_USER_GUIDE.md) · Backend hookup: [BACKEND_INTEGRATION.md](BACKEND_INTEGRATION.md)

Structure: `src/services` (service selectors + `mock/` + `api/`), `src/mocks` (sample data), `src/pages` (farmer/owner/shared), `src/components` (ui, domain, map, charts).
