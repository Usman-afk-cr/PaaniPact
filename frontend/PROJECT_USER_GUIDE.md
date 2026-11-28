# PaaniPact – User Guide

## Install & run
```
cd frontend
npm install
npm run dev      # http://localhost:5173
```
Build: `npm run build`. Mock mode is on by default (`.env.development`: `VITE_USE_MOCK_DATA=true`). All data is stored in the browser; reset it in Profile & Settings → Reset demo data.

## Demo accounts (mock mode only)
| Role | Phone | Password |
| --- | --- | --- |
| Farmer (Muhammad Aslam) | 0300-1111111 | farmer123 |
| Tubewell Owner (Muhammad Ali) | 0300-2222222 | owner123 |

Tip: open two browser windows (farmer + owner) – they share data and update live. Profile menu → "Switch to demo …" also swaps roles.

## Farmer workflow
1. Dashboard → **Find Tubewells**: map/list/compare, filter by radius, price, power.
2. Open a tubewell → select back-to-back slots → **Send booking request**.
3. **My Bookings**: see Pending → Accepted/Rejected; cancel if needed.
4. **Water Sharing**: join an open session, or on a tubewell page switch to "Start sharing" to create one (owner approves).
5. **Crop Profiles**: add/edit fields. **AquaCrop Insights**: pick profile + soil moisture → irrigation decision (DEMO SIMULATION).
6. **FairTurn** (turn schedule), **Water Usage**, **FairCost Reports** (your share), Weather, AI Assistant.

## Owner workflow
1. **My Tubewells** → Register tubewell (map/GPS location, price, flow, hours).
2. **Availability**: pick dates → Publish slots; block/reopen/delete slots.
3. **Booking Requests**: Accept (other requests for same slot auto-rejected) / Reject / Mark completed (records usage).
4. **Water Sharing**: approve sessions → Run FairTurn (DEMO ALLOCATION) → Record usage & complete → Generate FairCost report (DEMO DATA).

## Full demo (~5 min)
1. Owner: register a tubewell, publish tomorrow's slots.
2. Farmer: Find Tubewells → new tubewell is on the map → book a slot.
3. Owner: Booking Requests → accept BK-1001 (BK-1003 auto-rejected) and the new booking.
4. Farmer: My Bookings shows Accepted + notification.
5. Farmer joins session WS-102; Owner runs FairTurn, records usage, generates FairCost; Farmer sees their share.
6. Farmer: AquaCrop → Dry → Run simulation.

Note: AquaCrop, FairTurn and FairCost are frontend demo calculations, not validated models. Backend hookup: see BACKEND_INTEGRATION.md.
