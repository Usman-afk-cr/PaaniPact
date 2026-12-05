# PaaniPact – Backend Integration

Status: the frontend selects mock or API mode through `VITE_USE_MOCK_DATA`. Shared Water/FairCost endpoints are verified against the FastAPI backend and existing database; other service entries may still be pending.

## How switching works
- `.env`: `VITE_USE_MOCK_DATA=true|false`, `VITE_API_BASE_URL=http://127.0.0.1:8000`
- Components only import `src/services/<name>Service.js`. Each picks `services/mock/*.mock.js` or `services/api/*.api.js`.
- Axios client: `src/services/api.js` (Bearer token from localStorage `paanipact-auth-token`, FastAPI `{detail}` errors → `ApiError`).
- Mock data: `src/mocks/`. Demo simulations: `src/services/mock/simulations/` (aquaCrop, fairTurn, fairCost) – replace with backend results.
- Demo logins exist only in mock mode (`getDemoAccounts` returns `[]` in API mode).

## Services (function → endpoint; entries not verified remain pending)
Full purpose/input/output per function is in the JSDoc at the top of each `src/services/*Service.js`.

- **authService**: login POST /auth/login · register POST /auth/register · getCurrentUser GET /auth/me · updateProfile PATCH /users/me · updatePreferences PATCH /users/me/preferences · changePassword POST /auth/change-password · logout (client only)
- **tubewellService**: getNearbyTubewells GET /tubewells/nearby · getTubewell GET /tubewells/{id} · getMyTubewells GET /owners/me/tubewells · createTubewell POST /tubewells · updateTubewell PATCH /tubewells/{id} · deleteTubewell DELETE /tubewells/{id}
- **availabilityService**: getSlots GET /tubewells/{id}/availability · addSlots POST /tubewells/{id}/availability · setSlotStatus PATCH /availability/{id} · deleteSlot DELETE /availability/{id}
- **bookingService**: createBooking POST /bookings · getMyBookings GET /bookings/me · getOwnerBookings GET /owners/me/bookings · getBooking GET /bookings/{id} · accept/reject/cancel/complete POST /bookings/{id}/{action}
- **sharingService**: listSessions GET /sharing/my-sessions (owner) or GET /sharing/open + /sharing/my-participation (farmer) · getSession GET /sharing/sessions/{id} and /sharing/sessions/{id}/allocation · joinSession POST /sharing/sessions/{id}/join · runFairTurn POST /sharing/sessions/{id}/allocate · submit/confirm usage POST /sharing/participants/{id}/usage and /usage/confirm
- **cropProfileService**: CRUD on /crop-profiles
- **aquaCropService**: getSimulationDefaults GET /aquacrop/defaults · runSimulation POST /aquacrop/simulate · getSimulationHistory GET /aquacrop/runs
- **usageService**: GET/POST /water-usage · confirm POST /water-usage/{id}/confirm · DELETE /water-usage/{id}
- **costService**: GET /sharing/cost-reports. Reports use persisted `SharedWaterParticipants.FixedCostShare` and `VariableCostShare`; hourly overtime is included in the fixed share. Payment status is not stored by the current schema.
- **weatherService** GET /weather · **notificationService** GET /notifications, POST read / read-all · **assistantService** POST /assistant/ask

## Fields pending confirmation
- Login response shape (assumed `access_token` or `token` + `user`)
- Field names the UI reads (see mock records in `src/mocks/`): e.g. tubewell `lat, lng, pricePerHour, flowRateCusec, status, operatingHours{open,close}`; booking `slotIds, date, startTime, endTime, hours, status, history[]`; slot `state` (open/requested/booked/shared/blocked, derived)
- Status enum values (`src/utils/constants.js`)
- Whether distance, slot state and the "accept auto-rejects same-slot requests" rule are done server-side (they are in mock)
- If backend names differ, map them inside `services/api/*.api.js` – UI stays unchanged.

## Integration steps
1. Run backend, open `/docs`, compare each endpoint above.
2. Fix paths/payloads in `src/services/api/*.api.js` (add field mapping there).
3. Set `VITE_USE_MOCK_DATA=false`, restart `npm run dev`, test each page.
