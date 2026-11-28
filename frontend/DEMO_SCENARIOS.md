# PaaniPact – Hackathon Demo Scenarios

Ready-made scenarios for presenting PaaniPact to judges. Each one lists **who clicks what**, **what to say**, and **what the audience should see**. For full click-by-click instructions, see [PROJECT_USER_GUIDE.md](PROJECT_USER_GUIDE.md).

**Recommended running order for a 10-minute slot:** Setup → Scenario 1 → 3 → 4 → 6 → 7. Keep 2, 5 and 8 as extras if judges ask.

---

## Before you present (setup checklist)

- [ ] `cd frontend` → `npm run dev` → open **http://localhost:5173**.
- [ ] Log in as anyone → **Settings → Data & integration → Reset demo data**. This gives every demo the same starting point.
- [ ] Open **two browser windows side by side**, both at `http://localhost:5173/login`:
  - **Left window = Farmer:** log in as *Muhammad Aslam* (Demo accounts box).
  - **Right window = Owner:** log in as *Muhammad Ali*.
  Each window keeps its own login, but they share the data, so changes appear live in the other one.
- [ ] Language: **Urdu** (default). Browser zoom 100%. Internet on, so the map tiles load.
- [ ] Have the admin login ready: `0300-9999999` / `admin123`.

| Account | Login | Password |
| --- | --- | --- |
| Farmer – Muhammad Aslam | `0300-1111111` | `farmer123` |
| Owner – Muhammad Ali | `0300-2222222` | `owner123` |
| Admin – Ahmed Raza | `0300-9999999` | `admin123` |

---

## Scenario 1 – "From a dry field to water" (core journey, ~4 min)

**Story:** Aslam's cotton field is dry. His own tube well isn't enough. Muhammad Ali runs two tube wells nearby.

| # | Window | Action | Say / show |
| --- | --- | --- | --- |
| 1 | Farmer | Dashboard → point at the **blue strip** of active requests and the **weather card** | "Everything a farmer needs, in Urdu, on one screen." |
| 2 | Farmer | Click **ٹیوب ویل تلاش کریں** (*Find tube wells*) in the sidebar | The map opens on **his farm**, showing only tube wells, with a radius circle. |
| 3 | Farmer | Click **Ali Tube Well – Chak 207** | Owner, distance from his farm, hours, rate (Rs 1,200/hour), water availability, verified owner. |
| 4 | Farmer | **رسائی کی درخواست** (*Request Access*) → try time **05:00** → Submit | Validation: "time must be within operating hours (6:00 – 8:00)". |
| 5 | Farmer | Change time to **07:00**, water requirement **4** acres, add a message → **درخواست جمع کروائیں** | New ID **REQ-1009**, status **زیرِ التواء** (*Pending*), estimated cost shown. |
| 6 | Owner | Bell shows a new notification → **موصول درخواستیں** (*Incoming Requests*) | Request is already there. **Phone number is masked** for privacy. |
| 7 | Owner | **منظور کریں** (*Accept*) → message "Come at 7, watercourse is open" | Status **منظور شدہ**, farmer's full phone now visible. |
| 8 | Farmer | *(no refresh!)* Look at **My Tube Well Requests** | Status changed live, owner's reply, progress bar and history timeline. |

**Key message:** "Two people, two phones, one shared record, and no phone calls needed to agree on water."

---

## Scenario 2 – New farmer registration (~3 min)

| # | Action | Show |
| --- | --- | --- |
| 1 | Log out → **بطور کسان رجسٹر کریں** (*Register as farmer*) | Simple Urdu form. |
| 2 | Click **Create** with an empty form | Friendly Urdu validation messages. |
| 3 | Fill name *Bilal Hussain*, mobile `0311-5555555`, password `bilal123`, tehsil *Jaranwala*, village *Chak 210 RB*, size 15, crop *Wheat*, then **click the map** to place the farm | Map location picker; no GPS needed. |
| 4 | Submit | Lands directly on his own (empty) farmer dashboard. |

**Talking point:** "The farm location from registration is what we use to calculate distance to tube wells."

---

## Scenario 3 – Negotiating a time (~2 min)

| # | Window | Action | Show |
| --- | --- | --- | --- |
| 1 | Farmer | Request **Ali Solar Tube Well – Chak 209** for tomorrow | Pending. |
| 2 | Owner | **دوسرا وقت تجویز کریں** (*Propose another time*) → 15:00 + "Morning is booked" | Status **متبادل وقت تجویز**. |
| 3 | Farmer | Blue box shows the proposal → **نیا وقت منظور کریں** (*Accept new time*) | Accepted with the new time; the owner is notified. |

---

## Scenario 4 – The owner who doesn't use a smartphone (admin accountability, ~4 min)

**Story:** Ghulam Gondal owns a tube well but has no smartphone. The PaaniPact admin manages it for him, openly.

| # | Action (as **admin**) | Show |
| --- | --- | --- |
| 1 | **ٹیوب ویل انتظام** (*Tube Well Management*) | **TW-007 Gondal Tube Well** is in *Pending ownership verification*: registered by Ahmed Raza, owner has no account. |
| 2 | **Register tube well for an owner** → *Owner not registered yet* → name + phone → click the map → Register | Explain that ownership stays *pending*, with **no duplicate accounts**. |
| 3 | *Manage on behalf* → choose **TW-001** → set **غیر دستیاب** (*Unavailable*) → Save | Yellow note: "you are acting on behalf of Muhammad Ali". |
| 4 | **رپورٹس اور تجزیہ** (*Reports*) → Activity log → tick *Only actions on behalf of others* | *"Ahmed Raza updated the availability of tube well TW-001 on behalf of Muhammad Ali."* |
| 5 | Farmer window: open TW-001 on the map | Now unavailable; the *Request Access* button is disabled. |
| 6 | *(Optional)* Log out → register as **owner** with mobile **`0305-2222777`** → My Tube Wells | TW-007 is linked automatically → **Confirm** → verified. |

**Key message:** "Admins can help people who can't use the app, but every action carries the admin's name. Nobody is silently impersonated."

---

## Scenario 5 – Admin resolves a dispute (~2 min)

| # | Action (as admin) | Show |
| --- | --- | --- |
| 1 | **سروس درخواستیں** (*Service Requests*) → filter *Pending* → open **REQ-1007** | Full details: farmer, tube well, owner, history. |
| 2 | **مسترد کریں** (*Reject*) → try without a reason → then enter "Owner confirmed by phone: no water that day" | A reason is required. |
| 3 | Look at the timeline | *"by Ahmed Raza (Administrator) on behalf of Muhammad Ali"*. The farmer is notified. |

---

## Scenario 6 – Urdu-first, accessible design (~1 min)

1. Point out the **Nastaliq headings**, right-to-left layout, and Urdu numbers and dates (with Western digits for readability).
2. Click **English** → the whole app flips to left-to-right English. Click **اردو** to go back.
3. Toggle **dark mode**.
4. *(Optional)* Shrink the browser to phone width → the menu becomes a drawer that slides in from the right.

**Talking point:** "All translations are written by hand in simple Pakistani Urdu, not machine-translated. More than 1,000 interface texts are checked automatically with `npm run check:i18n`."

---

## Scenario 7 – AI farming assistant (simulated, ~1.5 min)

1. Farmer → **زرعی مددگار (AI)** (*AI Farming Assistant*).
2. Point at the yellow notice: *simulated, not a real AI yet*. **Be upfront about this with the judges.**
3. Tap *گندم کو پانی دینے کا بہترین وقت کیا ہے؟* → typing animation → Urdu answer + follow-up chips.
4. Type `cotton pests` (English) → it understands and answers in Urdu.
5. Explain: "The chat UI and service layer are ready. Swapping in a real model means changing one service file (`aiAssistantService.js`)."

---

## Scenario 8 – Built to plug into the backend (for technical judges, ~1 min)

1. **Settings → Data & integration**: shows *Mock data (prototype mode)* and the API base URL.
2. Explain the architecture: every screen calls a **service** (`src/api/*Service.js`). Each service has a mock version and a real API version, and `VITE_USE_MOCK=false` switches the whole app to the backend.
3. Show `docs/API_CONTRACT.md`: every endpoint and JSON shape the backend teammate needs, including auth, tube wells, requests, admin and activity log.
4. *(Optional)* Show two tabs updating live: the shared data layer emits "data changed" events.

---

## Likely judge questions – honest answers

| Question | Answer |
| --- | --- |
| Is the data real? | No. All people, tube wells, prices and weather are sample data, clearly labelled in the app. The backend will provide real data. |
| Is the AI real? | Not yet. It's a simulated assistant with prepared answers, labelled as such. The UI and service are ready for a real model. |
| How is login secured? | It isn't in the prototype: passwords are stored in the browser. Secure authentication (hashed passwords, tokens) will be done by the backend; the frontend already sends a Bearer token when one exists. |
| What about privacy? | GPS is requested only on a button press. Owners see a farmer's full phone number only after accepting. Other farmers are shown at an approximate (~1 km) location. Admin actions are always attributed. |
| Why Urdu by default? | Our users are Pakistani farmers. Urdu with a right-to-left layout is the most natural interface; English stays available. |
| Can it work offline / on slow internet? | The app itself loads once and then works against local data; the map tiles need internet. A production version could cache tiles. |
| How do owners get paid? | The prototype shows the estimated cost (hours × rate); payment is arranged directly. Digital payments (e.g. JazzCash/Easypaisa) could be a next step. |
