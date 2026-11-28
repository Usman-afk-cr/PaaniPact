# PaaniPact – API Contract (proposal)

This file is for the backend developer. It lists every endpoint the frontend calls and the JSON shapes it expects. It is a **starting point to agree on together**, not a description of the backend's database. If the backend needs different names or paths, change this file and the matching `src/api/*Service.js` file. The mock implementation in each service shows the exact expected behaviour, including permission checks.

## Conventions

- **Base URL:** `VITE_API_BASE_URL` (placeholder: `http://localhost:5000/api`).
- **Format:** JSON request and response bodies, with `Content-Type: application/json`.
- **Auth:** `Authorization: Bearer <token>`. The token comes from `/auth/login` or `/auth/register`.
- **Dates:** `YYYY-MM-DD` · times: `HH:mm` (24 h) · timestamps: ISO 8601.
- **Units:** money in PKR as numbers · area in acres · water in litres · flow in cusec.
- **IDs:** strings. Tube wells use readable IDs (`TW-001`), requests too (`REQ-1009`).
- **Language:** values such as statuses (`Pending`), crops (`Wheat`) and availability (`Available`) stay **in English**; the frontend translates them for display. Free text (names, messages) is returned as entered.
- **Errors:** a non-2xx status code plus `{ "message": "Readable error" }`.
  - 401 = not logged in · 403 = not allowed · 404 = not found · 409 = conflict (e.g. phone already registered, action no longer allowed).
- **Delete:** returns `204 No Content`.
- **Response envelopes:** responses are the raw object or array, with no envelope. If the backend wraps them, unwrap them in `apiClient.js`.

---

## Auth & current user

### `POST /auth/login`
```json
{ "identifier": "0300-1111111", "password": "farmer123" }
```
`identifier` is a mobile number (with or without the dash) or an email. Returns `{ "token": "…", "user": User }`.
Errors: `401` wrong credentials · `403` account inactive.

### `POST /auth/register`
Farmer:
```json
{
  "role": "farmer",
  "name": "Bilal Hussain", "phone": "0311-5555555", "email": "", "password": "bilal123",
  "district": "Faisalabad", "tehsil": "Jaranwala", "village": "Chak 210 RB",
  "farmLocation": { "lat": 31.41, "lng": 73.06, "label": "Chak 210 RB" },
  "farmSizeAcres": 15, "primaryCrops": ["Wheat", "Cotton"]
}
```
Owner: the same without `farmLocation`, `farmSizeAcres` and `primaryCrops`, with `"role": "owner"`.
Returns `{ "token", "user" }`. Error `409` if the phone or email is taken.

**Rule:** when an **owner** registers with a phone number that matches tube wells registered by an admin with no owner account (`ownerId: null`), link those wells to the new owner (`ownershipStatus` stays `pending_verification`) instead of creating duplicates.

### `POST /auth/logout` → `204`
### `GET /auth/me` → `User` (or `401`)
### `PUT /users/me` (profile fields) → `User`
### `PUT /users/me/preferences` (partial preferences) → `User`

**User**
```json
{
  "id": "user-farmer-1",
  "role": "farmer",
  "name": "Muhammad Aslam",
  "phone": "0300-1111111",
  "email": "aslam.farmer@example.com",
  "status": "active",
  "district": "Faisalabad", "tehsil": "Faisalabad Saddar", "village": "Chak 208 RB",
  "farmLocation": { "lat": 31.4262, "lng": 73.0619, "label": "Chak 208 RB" },
  "farmSizeAcres": 52,
  "primaryCrops": ["Wheat", "Rice", "Cotton"],
  "createdAt": "2026-06-30T09:00:00Z",
  "preferences": {
    "defaultMapRadiusKm": 15,
    "shareApproximateLocation": false,
    "notifications": { "weather": true, "irrigation": true, "market": false, "recommendations": true, "requests": true }
  }
}
```
- `role` is one of: `farmer | owner | admin`
- `status` is one of: `active | inactive`
- Owners and admins have no farm fields.
- Never return passwords.

---

## Tube wells

**TubeWell**
```json
{
  "id": "TW-001",
  "name": "Ali Tube Well – Chak 207",
  "ownerId": "user-owner-1",
  "ownerName": "Muhammad Ali",
  "ownerPhone": "0300-2222222",
  "lat": 31.4367, "lng": 73.0571,
  "address": "Chak 207 RB, Jhang Road",
  "district": "Faisalabad",
  "waterAvailability": "High",
  "operationalStatus": "Operational",
  "availability": "Available",
  "isActive": true,
  "operatingHours": { "open": "06:00", "close": "20:00" },
  "flowRateCusec": 1.5,
  "pricePerHour": 1200,
  "powerSource": "Electric",
  "depthFt": 220,
  "notes": "Lined watercourse reaches Chak 206, 208 and 209.",
  "ownershipStatus": "verified",
  "registeredBy": { "id": "user-owner-1", "name": "Muhammad Ali", "role": "owner" },
  "registeredAt": "2026-06-15T10:00:00Z",
  "verifiedAt": null
}
```

| Field | Allowed values / notes |
| --- | --- |
| `waterAvailability` | `High` · `Moderate` · `Low` |
| `operationalStatus` | `Operational` · `Under maintenance` · `Not working` |
| `availability` | `Available` · `Unavailable` · `Temporarily disabled` |
| `isActive` | `false` = deactivated by admin → **hidden from farmers** |
| `ownershipStatus` | `verified` · `pending_verification` (registered/assigned by an admin, not yet confirmed by the owner) |
| `ownerId` | `null` when the owner has no account yet |
| optional | `flowRateCusec`, `pricePerHour`, `depthFt`, `notes` may be `null` |

A farmer can request water only if `isActive && availability === "Available" && operationalStatus === "Operational"`.

| Endpoint | Who | Notes |
| --- | --- | --- |
| `GET /tube-wells?active=true` | any logged-in user | active wells for the farmer map |
| `GET /tube-wells/mine` | owner | the owner's wells |
| `GET /tube-wells` | admin | all wells, including inactive ones |
| `GET /tube-wells/:id` | any | inactive wells only for their owner or an admin |
| `POST /tube-wells` | owner, admin | see below |
| `PATCH /tube-wells/:id` | owner (own), admin | details: name, owner contact, location, hours, capacity, price, notes … |
| `PATCH /tube-wells/:id/availability` | owner (own), admin | `availability`, `operationalStatus`, `waterAvailability`, `operatingHours`, `pricePerHour` |
| `PATCH /tube-wells/:id/active` | admin | `{ "isActive": false }` |
| `PATCH /tube-wells/:id/owner` | admin | `{ "ownerId": "user-owner-2" }` → `ownershipStatus = pending_verification` |
| `POST /tube-wells/:id/verify` | owner (own) | `ownershipStatus = verified`, set `verifiedAt` |

**`POST /tube-wells` body**
- Owner: the tube well fields; the owner is the logged-in user, and the well is `verified`.
- Admin: additionally sends one of:
  - `"ownerMode": "existing", "ownerId": "user-owner-2"`, or
  - `"ownerMode": "unregistered", "ownerName": "Ghulam Gondal", "ownerPhone": "0305-2222777"`.

  Both result in `pending_verification`. For `unregistered`, link to an existing owner account if one has that phone number.
- **Partial updates must not clear fields that were not sent** (e.g. an availability update must keep `lat`/`lng`).

**Accountability:** when an admin creates or changes a well that belongs to someone else, record an activity entry with `actor` = admin and `onBehalfOf` = owner (see Activity).

---

## Requests (tube well access workflow)

**Request**
```json
{
  "id": "REQ-1009",
  "farmerId": "user-farmer-1", "farmerName": "Muhammad Aslam", "farmerPhone": "0300-1111111",
  "farmLocation": { "lat": 31.4262, "lng": 73.0619, "label": "Chak 208 RB" },
  "tubeWellId": "TW-001", "tubeWellName": "Ali Tube Well – Chak 207",
  "ownerId": "user-owner-1", "ownerName": "Muhammad Ali",
  "distanceKm": 2.1,
  "requestedDate": "2026-11-28",
  "requestedTime": "07:00",
  "durationHours": 2,
  "waterRequirementAcres": 4,
  "message": "Wheat needs first irrigation",
  "status": "Pending",
  "ownerResponse": { "message": "", "respondedAt": "…", "proposedDate": "2026-11-29", "proposedTime": "15:00" },
  "createdAt": "2026-11-27T09:12:00Z",
  "history": [
    { "status": "Pending", "at": "2026-11-27T09:12:00Z", "by": { "id": "user-farmer-1", "name": "Muhammad Aslam", "role": "farmer" }, "onBehalfOf": null, "note": "" }
  ]
}
```
- `status` is one of: `Pending | Accepted | Alternative Proposed | Rejected | Cancelled | Completed`
- `ownerResponse` is `null` until someone on the owner side responds.
- `proposedDate` and `proposedTime` are present only for `Alternative Proposed`.
- `distanceKm` is the distance from the farm to the tube well (it may be `null`).
- **Privacy:** for the **owner**, return `farmerPhone` masked (e.g. `"0301-•••••22"`) plus `"contactHidden": true` until the status is `Accepted` or `Completed`.

| Endpoint | Who | Returns |
| --- | --- | --- |
| `GET /requests/mine` | farmer | the farmer's requests |
| `GET /requests/incoming` | owner | requests for the owner's tube wells |
| `GET /requests` | admin | all requests |
| `GET /requests/:id` | involved users, admin | one request |
| `POST /requests` | farmer | create (see below) |
| `POST /requests/:id/actions` | see table | perform a workflow action |

**`POST /requests`**
```json
{ "tubeWellId": "TW-001", "requestedDate": "2026-11-28", "requestedTime": "07:00", "durationHours": 2, "waterRequirementAcres": 4, "message": "" }
```
The server fills in the farmer/owner fields and `distanceKm`, generates the `id`, sets `status: "Pending"`, starts `history`, and notifies the owner.
Return `409` if the tube well isn't requestable. Also validate that the time fits the operating hours.

**`POST /requests/:id/actions`**
```json
{ "action": "propose", "message": "Morning is booked", "proposedDate": "2026-11-29", "proposedTime": "15:00" }
```

| action | from status | allowed roles | result |
| --- | --- | --- | --- |
| `accept` | Pending | owner (own well), admin | Accepted |
| `reject` | Pending, Alternative Proposed | owner, admin | Rejected (`message` = reason, required in UI) |
| `propose` | Pending, Alternative Proposed | owner, admin | Alternative Proposed (needs `proposedDate`, `proposedTime`) |
| `complete` | Accepted | owner, admin | Completed |
| `acceptProposal` | Alternative Proposed | farmer (own request), admin | Accepted; `requestedDate/Time` ← proposed values |
| `cancel` | Pending, Alternative Proposed, Accepted | farmer, owner, admin | Cancelled |

For every action:
- append to `history` (with `onBehalfOf` when an admin acts: the owner for owner-side actions, the farmer for `acceptProposal`)
- set `ownerResponse` for owner-side actions
- write an activity entry
- notify the other side

Return `409` if the action isn't allowed from the current status.

---

## Admin

### `GET /admin/overview`
```json
{
  "stats": { "farmers": 5, "owners": 5, "tubeWells": 8, "activeTubeWells": 5, "pendingRequests": 2, "completedRequests": 2, "pendingVerification": 1 },
  "registrationsByMonth": [{ "month": "2026-06", "farmers": 1, "owners": 1 }],
  "requestsByStatus": [{ "status": "Pending", "count": 2 }],
  "recentUsers": [User],
  "recentRequests": [Request]
}
```

### `GET /admin/reports`
```json
{
  "requestsByWeek": [{ "week": "2026-11-22", "count": 3 }],
  "wellsByAvailability": [{ "name": "Available", "value": 5 }],
  "topTubeWells": [{ "id": "TW-001", "name": "Ali Tube Well – Chak 207", "count": 4 }],
  "requestsByTehsil": [{ "name": "Faisalabad Saddar", "value": 3 }],
  "responseStats": { "total": 8, "responseRate": 88, "acceptanceRate": 57, "adminInterventions": 1 }
}
```

### Farmers and owners (admin only)
- `GET /admin/farmers` → `User[]` with extra `requestCount`
- `GET /admin/owners` → `User[]` with extra `requestCount` and `tubeWellCount`
- `GET /admin/{farmers|owners}/:id` → `User`
- `PUT /admin/{farmers|owners}/:id` → `User`. Editable: name, phone, email, district, tehsil, village (+ farmLocation, farmSizeAcres, primaryCrops for farmers). When an owner's name or phone changes, update `ownerName`/`ownerPhone` on their tube wells.
- `PATCH /admin/{farmers|owners}/:id/status` with `{ "status": "inactive" }` → `User`. Inactive users can't log in.

---

## Activity log

### `GET /activity?limit=50`
Admin: all entries. Owner/farmer: entries that involve them.
```json
{
  "id": "act-08",
  "at": "2026-11-26T08:00:00Z",
  "actor": { "id": "user-admin-1", "name": "Ahmed Raza", "role": "admin" },
  "action": "tubewell_availability",
  "target": { "type": "tubewell", "id": "TW-006", "name": "TW-006" },
  "onBehalfOf": { "id": "user-owner-5", "name": "Malik Nawaz" }
}
```
`action` is one of:
- **Requests:** `request_created`, `request_accepted`, `request_rejected`, `request_proposed`, `request_completed`, `request_cancelled`, `request_proposal_accepted`
- **Tube wells:** `tubewell_registered`, `tubewell_updated`, `tubewell_availability`, `tubewell_activated`, `tubewell_deactivated`, `tubewell_assigned`, `tubewell_verified`
- **Users:** `user_registered`, `user_updated`, `user_activated`, `user_deactivated`

The frontend builds the sentence, e.g. *"Ahmed Raza updated the availability of tube well TW-006 on behalf of Malik Nawaz"*.

---

## Notifications

### `GET /notifications` → `Notification[]` (for the logged-in user)
```json
{ "id": "n-3", "type": "success", "titleKey": "notifications.requestAcceptedTitle", "messageKey": "notifications.requestAcceptedMessage",
  "values": { "id": "REQ-1006", "tubeWell": "Ali Solar Tube Well – Chak 209" }, "link": "/requests?id=REQ-1006", "read": false, "createdAt": "…" }
```
- `type` is one of: `info | success | warning`
- `titleKey`/`messageKey` are translation keys (see `src/locales/*/translation.json` → `notifications`), so the text appears in the user's language.
- `values` fills in the placeholders.

### `PATCH /notifications/:id/read` → `Notification`
### `PATCH /notifications/read-all` → `204`

---

## AI farming assistant

### `POST /assistant/chat`
```json
{ "message": "گندم کو پانی کب دوں؟", "language": "ur", "history": [{ "role": "user", "content": "…" }, { "role": "assistant", "content": "…" }] }
```
Returns:
```json
{ "reply": "…", "followUps": ["…"] }
```
The current frontend uses a **simulated** mock (keyword-matched sample answers) and labels it as such.

---

## Locations (Nearby Services map)

### `GET /locations/providers?lat=31.41&lng=73.07&radiusKm=50&category=fertilizer`
Shops, water sources, machinery and nearby farmers. **Tube wells are not included here**; they come from `GET /tube-wells?active=true`.
```json
{ "id": "loc-fs-1", "name": "Kissan Fertilizer Store", "category": "fertilizer", "lat": 31.4227, "lng": 73.0851,
  "address": "Main Bazaar, Jhang Road", "phone": "0300-0000301", "availability": "Available", "verified": false,
  "rating": 4.6, "hours": "8 AM – 8 PM", "description": "…", "details": { "products": ["Urea", "DAP"], "delivery": true } }
```
- `category` is one of: `water | fertilizer | equipment | pesticide | seed | farmer`
- **Distance is calculated by the frontend.**
- For `farmer` entries, return **rounded coordinates only**, and only for farmers who opted in (`shareApproximateLocation`).

---

## Farm data

The farmer's own crops (scoped to the logged-in farmer):

- `GET /crops` → `Crop[]` · `GET /crops/:id` · `POST /crops` · `PUT /crops/:id` · `DELETE /crops/:id`
```json
{ "id": "crop-1", "farmerId": "user-farmer-1", "name": "Wheat", "variety": "Akbar-2019", "field": "Field A – North", "areaAcres": 12,
  "plantingDate": "2026-11-02", "expectedHarvest": "2027-04-15", "stage": "Germination", "health": "Healthy", "progress": 15, "notes": "" }
```
- `stage` is one of: `Sowing | Germination | Vegetative | Flowering | Maturity | Harvest`
- `health` is one of: `Healthy | Needs attention | Critical`

**Weather:** `GET /weather?location=Faisalabad`
```json
{ "location": "Faisalabad, Punjab", "updatedAt": "…",
  "current": { "temperature": 22, "feelsLike": 21, "icon": "partly-cloudy", "humidity": 66, "rainProbability": 10, "windSpeed": 9, "windDirection": "NW", "uvIndex": 4, "pressure": 1016, "visibilityKm": 4, "sunrise": "06:41", "sunset": "17:09" },
  "forecast": [{ "date": "2026-11-27", "icon": "partly-cloudy", "high": 24, "low": 11, "rainProbability": 10, "rainfallMm": 0, "humidity": 66, "windSpeed": 9 }],
  "alerts": [{ "id": "alert-1", "severity": "warning", "title": "…", "message": "…" }] }
```
- `icon` is one of: `sunny | partly-cloudy | cloudy | fog | rain | storm` (the frontend shows the condition text from this).

**Soil:** `GET /soil/reports` → `[{ id, fieldName, crop, soilType, ph, moisture, nitrogen, phosphorus, potassium, organicMatter, ec, soilTemperature, lastTested, moistureHistory: [{ date, moisture }] }]`
- N, P and K are in kg/ha.
- `soilType` is one of: `Loam | Clay Loam | Sandy Loam`

**Irrigation:**
- `GET /irrigation/overview` → `{ status: { systemStatus, activeField, waterSource, todayUsageLiters, weeklyTargetLiters }, zones: [{ id, field, crop, moisture, targetMin, targetMax, method, lastIrrigated }], waterUsage: [{ date, liters, target }] }`
- `GET/POST /irrigation/schedules`, `PUT/DELETE /irrigation/schedules/:id`, each returning `{ id, field, crop, date, startTime, durationMinutes, method, waterSource, status, notes }`
- `method` is one of: `Flood | Furrow | Drip | Sprinkler`
- `waterSource` is one of: `Own tube well | Rented tube well | Canal`
- `status` is one of: `Scheduled | Completed | Skipped`

**Market:**
- `GET /market/prices` → `[{ id, crop, category, market, unit, currentPrice, previousPrice, updatedAt }]`
- `GET /market/prices/history?crop=Wheat` → `[{ month: "Jun", Lahore: 3500, Faisalabad: 3450, Multan: 3400 }]`

**Recommendations:**
- `GET /recommendations` → `[{ id, title, summary, details: [], category, priority, crop, field, status, createdAt }]`
- `PATCH /recommendations/:id` `{ status: "done" }`
- An optional `i18n: { ur: { title, summary, details } }` provides Urdu text.

**Dashboard:** `GET /dashboard/summary` → `{ totalCrops, totalAreaAcres, activeFields, weather: { temperature, icon }, irrigation: { systemStatus, nextScheduled: { field, date, startTime } | null } }`
