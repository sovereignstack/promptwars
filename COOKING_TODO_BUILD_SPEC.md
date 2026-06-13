# Build Spec — "Today's Kitchen Plan" (Cooking To-Do List)

PromptWars submission spec. Build inside Antigravity, deploy to Google Cloud Run, push the full repo to GitHub. Read `AGENT_BUILD_RULES.md` first — this spec is written to satisfy that rubric, with problem-statement alignment as the top priority.

**Problem statement:** *Build a simple AI micro-app that helps a user generate a personal cooking to-do list based on their day. A structured meal-planning flow that produces: Breakfast/Lunch/Dinner plan, Grocery list, Substitutions, Budget feasibility logic.*

---

## 1. Concept & how it maps to the brief (alignment — read first)

The user describes their day — time to cook, energy, people, diet, allergies, budget, what's in the pantry — and the app generates a day's cooking plan where **each meal is a step-by-step to-do list with timers**, plus a grocery list, substitutions, and a live budget check. Every required output maps to a concrete feature:

| Brief element | Feature that delivers it |
|---|---|
| **Based on their day** | Day-setup panel: cook time available, energy level, number of people, diet, allergies + custom exclusions, today's budget (₹), pantry contents, recent meals to avoid repeating. |
| **Breakfast/Lunch/Dinner plan** | Gemini generates B/L/D; each meal renders as a checkable step-by-step to-do list with per-step timers (the literal "cooking to-do list"). |
| **Grocery list** | Computed in code: all meal ingredients minus pantry items, staples separated into a "check if low" section, leftovers flagged, grouped by aisle. |
| **Substitutions** | Four triggers — dietary, allergy/exclusion, pantry-availability, and budget — each swap shows the reason and the ₹ impact. |
| **Budget feasibility logic** | Built-in ₹ price table; each meal priced in code, summed vs. the user's budget → feasible/over. If over, the engine applies cheaper substitutions and recomputes, showing the saving. |

Reproduce this table in the README (see §11) — it is what the evaluator uses to score alignment.

**Why this design:** it produces all four required outputs unmistakably, makes "based on their day" a real structured input, uses Gemini centrally for generation, and is India-specific (₹ budget, local dishes) as a differentiator. It stays a true micro-app — single container, no external recipe API.

---

## 2. Data source decision (important)

**Gemini generates the meals; a built-in ₹ price table drives all cost/budget math.** Do NOT integrate a third-party recipe API (Spoonacular/Edamam/TheMealDB). Reasons: those APIs are search-not-generation (can't reason over "20 min, low energy, ₹150, these pantry items"), skew Western with thin Indian-dish coverage, price only in USD/English, and carry restrictive caching/data-deletion terms that conflict with saving plans. Leaning on Gemini also scores directly on the rubric's "correct use of Google services."

**Constrained-vocabulary technique (critical for correctness):** pass Gemini the priced ingredient catalog (§5) and instruct it to compose meals using those ingredient names wherever possible. Every returned ingredient then maps cleanly to a price and an aisle, so the grocery list and budget are exact, not hallucinated. Unmatched ingredients fall back to a default price and are flagged.

---

## 3. Tech stack & architecture

Single containerized full-stack app = one Cloud Run service. Same stack as the sibling project for consistency.

- **Frontend:** React + Vite + TypeScript, Tailwind. Use a lightweight timer for cook mode.
- **PWA:** installable on phone + offline cook mode via `vite-plugin-pwa` (Workbox). See §3a.
- **Backend:** Node.js + Express + TypeScript, serving the built frontend as static files and exposing `/api/*`.
- **AI:** Google **Gemini** (current Flash model) via `@google/genai`, **server-side only** (key never reaches the client).
- **Persistence:** Cloud **Firestore** (Native mode) via Firebase Admin SDK to save the day's plan. Fallback if blocked: in-memory + client `localStorage` keyed by anonymous device ID (note tradeoff in README).
- **User:** no login. Anonymous `userId` (UUID) in a cookie, sent with every API call.

```
React SPA ──fetch /api/* (userId cookie)──▶ Express (Cloud Run container)
  POST /api/plan         Gemini: day inputs (+ catalog) → B/L/D meals JSON
  POST /api/swap-meal    Gemini: regenerate ONE meal under same constraints
  POST /api/save         persist plan to Firestore
  GET  /api/plan/:id     load a saved plan
  (static) serves built React app
Firestore: users/{userId}/plans/{planId}

Pure code (no AI): pricing, grocery-list build, budget check, budget substitutions.
```

**Design rule:** all ₹ math and the budget/substitution logic run in code from the catalog — never ask Gemini to compute prices or totals. Gemini generates dishes and prose only. Keeps numbers consistent, explainable, and unit-testable.

## 3a. PWA & offline (installable phone app)

The app is a Progressive Web App so a user can install it to their home screen and use it like a native app — a strong fit because the natural flow is: generate the plan with network, then use cook mode + grocery list in the kitchen where connectivity is patchy. Cloud Run serves HTTPS by default, which satisfies the PWA secure-context requirement.

- **Tooling:** `vite-plugin-pwa` (wraps Workbox) — minimal config, auto-generates the service worker and registers it.
- **Manifest** (`manifest.webmanifest`): `name` "Today's Kitchen Plan", short_name "Kitchen Plan", `display: standalone`, `start_url: "/"`, sensible `theme_color`/`background_color`, and icons at 192px, 512px, plus a **maskable** 512px icon (Android adaptive). Provide an `apple-touch-icon` for iOS.
- **Service worker / caching strategy:**
  - **Precache the app shell** (HTML/JS/CSS/icons) so the UI loads instantly and offline.
  - **Never serve stale API data as fresh:** use NetworkFirst (with a short timeout, small fallback cache) for `GET /api/*` reads; do **not** cache `POST` generation calls.
  - Use `registerType: 'autoUpdate'` and prompt the user to refresh when a new version is available, so updates aren't stuck behind an old cached shell.
- **Offline behavior (scoped, not magic):** generating a new plan needs network (Gemini). Once generated, the current plan is also stored locally (IndexedDB via the persistence layer / `localStorage` fallback), so **cook mode, step timers, and the grocery checklist work fully offline**. Show a small offline banner and disable the "generate"/"swap meal" buttons (with an explanatory tooltip) when `navigator.onLine` is false.
- **Install prompt:** capture `beforeinstallprompt`, and show a subtle "Install app" button (hidden once installed or unsupported). iOS has no prompt API — show brief "Add to Home Screen via Share" hint when on iOS Safari.
- **Verify with Lighthouse:** the build should pass the installability checks (manifest, service worker, HTTPS, icons).

---

## 4. Data model

```ts
type DayInput = {
  numPeople: number;
  cookTime: 'quick' | 'medium' | 'elaborate';   // ~<20 / ~20-45 / 45+ min
  energy: 'low' | 'medium' | 'high';
  diet: 'veg' | 'nonveg' | 'vegan' | 'jain' | 'eggetarian';
  allergies: string[];          // from a known list
  exclusions: string[];         // free-text "ingredients to avoid"
  budgetInr: number;            // total for the day
  pantry: string[];             // catalog ingredient names the user already has
  recentMeals: string[];        // dish names to avoid repeating (optional)
  meals: ('breakfast' | 'lunch' | 'dinner')[]; // default all three
};

type Ingredient = {
  name: string;        // catalog key where possible
  quantity: number;
  unit: 'g' | 'kg' | 'ml' | 'l' | 'item' | 'dozen';
  inPantry: boolean;   // set in code
  isStaple: boolean;   // set in code
  costInr: number;     // computed in code (0 if pantry/staple)
};

type Step = { text: string; timerSeconds?: number; done?: boolean };

type Swap = { ingredient: string; alternative: string; reason: 'diet'|'allergy'|'pantry'|'budget'; deltaInr: number };

type Meal = {
  slot: 'breakfast' | 'lunch' | 'dinner';
  name: string;
  servings: number;
  prepTimeMin: number;
  ingredients: Ingredient[];
  steps: Step[];        // the to-do list
  swaps: Swap[];        // suggestions (diet/allergy/pantry from Gemini; budget from engine)
  costInr: number;      // computed in code
};

type Plan = {
  id: string; userId: string; createdAt: string;
  input: DayInput;
  meals: Meal[];
  groceryList: { aisle: string; items: { name: string; quantity: number; unit: string; costInr: number }[] }[];
  staplesToCheck: string[];
  totalCostInr: number;
  budgetInr: number;
  feasible: boolean;
  appliedBudgetSwaps: Swap[];
};
```

---

## 5. Ingredient catalog & ₹ price table (built-in, India-specific)

Ship as `src/data/ingredients.ts`. Values are illustrative typical Indian retail prices — **verify and cite sources in the README** (e.g. government consumer-price data / major grocery apps) and adjust. Conservative, defensible numbers preferred.

```ts
// price is per the given baseUnit; aisle groups the grocery list; staples are assumed on-hand
export const INGREDIENTS: Record<string, {
  price: number; baseUnit: 'kg'|'l'|'dozen'|'item'; aisle: string; staple?: boolean;
}> = {
  // produce
  onion:        { price: 40,  baseUnit: 'kg', aisle: 'Produce' },
  tomato:       { price: 50,  baseUnit: 'kg', aisle: 'Produce' },
  potato:       { price: 35,  baseUnit: 'kg', aisle: 'Produce' },
  spinach:      { price: 40,  baseUnit: 'kg', aisle: 'Produce' },
  cabbage:      { price: 30,  baseUnit: 'kg', aisle: 'Produce' },
  green_chilli: { price: 60,  baseUnit: 'kg', aisle: 'Produce' },
  ginger:       { price: 120, baseUnit: 'kg', aisle: 'Produce' },
  garlic:       { price: 200, baseUnit: 'kg', aisle: 'Produce' },
  lemon:        { price: 5,   baseUnit: 'item', aisle: 'Produce' },
  // grains & flours
  rice:         { price: 60,  baseUnit: 'kg', aisle: 'Grains' },
  wheat_flour:  { price: 45,  baseUnit: 'kg', aisle: 'Grains' },
  poha:         { price: 55,  baseUnit: 'kg', aisle: 'Grains' },
  rava_semolina:{ price: 50,  baseUnit: 'kg', aisle: 'Grains' },
  bread:        { price: 45,  baseUnit: 'item', aisle: 'Bakery' }, // per loaf
  // pulses
  toor_dal:     { price: 140, baseUnit: 'kg', aisle: 'Pulses' },
  moong_dal:    { price: 120, baseUnit: 'kg', aisle: 'Pulses' },
  chana:        { price: 90,  baseUnit: 'kg', aisle: 'Pulses' },
  rajma:        { price: 130, baseUnit: 'kg', aisle: 'Pulses' },
  // dairy & protein
  milk:         { price: 60,  baseUnit: 'l', aisle: 'Dairy' },
  curd:         { price: 70,  baseUnit: 'kg', aisle: 'Dairy' },
  paneer:       { price: 350, baseUnit: 'kg', aisle: 'Dairy' },
  eggs:         { price: 80,  baseUnit: 'dozen', aisle: 'Dairy' },
  tofu:         { price: 200, baseUnit: 'kg', aisle: 'Dairy' },
  soya_chunks:  { price: 120, baseUnit: 'kg', aisle: 'Pulses' },
  chicken:      { price: 240, baseUnit: 'kg', aisle: 'Meat' },
  mutton:       { price: 750, baseUnit: 'kg', aisle: 'Meat' },
  // staples (assumed on hand — excluded from buy-list and budget by default)
  cooking_oil:  { price: 140, baseUnit: 'l', aisle: 'Staples', staple: true },
  salt:         { price: 20,  baseUnit: 'kg', aisle: 'Staples', staple: true },
  sugar:        { price: 45,  baseUnit: 'kg', aisle: 'Staples', staple: true },
  turmeric:     { price: 250, baseUnit: 'kg', aisle: 'Staples', staple: true },
  chilli_powder:{ price: 300, baseUnit: 'kg', aisle: 'Staples', staple: true },
  cumin:        { price: 400, baseUnit: 'kg', aisle: 'Staples', staple: true },
  mustard_seeds:{ price: 150, baseUnit: 'kg', aisle: 'Staples', staple: true },
};

export const DEFAULT_PRICE_PER_KG = 80; // fallback for unmatched ingredients (flag these)

// budget-swap groups: cheaper alternatives, with diet tags so swaps respect constraints
export const SUBSTITUTIONS: Record<string, { alt: string; tags: string[] }[]> = {
  mutton:  [{ alt: 'chicken', tags: ['nonveg'] }, { alt: 'soya_chunks', tags: ['veg','vegan'] }],
  chicken: [{ alt: 'eggs', tags: ['eggetarian','nonveg'] }, { alt: 'soya_chunks', tags: ['veg','vegan'] }],
  paneer:  [{ alt: 'tofu', tags: ['vegan','veg'] }, { alt: 'chana', tags: ['veg','vegan'] }],
  rajma:   [{ alt: 'chana', tags: ['veg','vegan'] }],
};
```

**Cost rule:** normalize the meal ingredient's quantity to the catalog base unit, then `costInr = (quantity_in_base_unit) * price`. Pantry items and staples → `costInr = 0` (not on the buy list). Scale by `servings/numPeople` as appropriate.

---

## 6. Screens

Mobile-first, responsive. Flow: Day Setup → Plan → Cook mode → Grocery.

1. **Day Setup** (the "based on your day" panel): people, cook-time (quick/medium/elaborate), energy, diet, allergies (chips) + custom exclusions (free text), budget ₹ slider/input, pantry (add chips from catalog + free text), optional recent-meals, which meals to plan. One clean screen. "Generate my plan" → `/api/plan`.

2. **Plan view:** B/L/D as cards (name, prep time, ₹ cost). A prominent **budget meter** at top: ₹ total vs. budget, feasible/over badge. If over, show the applied budget swaps with savings ("Swapped mutton → chicken, saved ₹X"). Each card has a **"swap this meal"** button (→ `/api/swap-meal`) and opens Cook mode.

3. **Cook mode (the to-do list):** full-screen, ordered checkable steps for the meal; steps with `timerSeconds` show a start/pause countdown. Checking off steps tracks progress. This is the literal cooking to-do list.

4. **Grocery list:** items grouped by aisle with checkboxes; pantry items omitted; staples shown separately under "Check if you're low"; leftover quantities flagged when a pack exceeds what the meals use. Show running ₹ total.

5. **Substitutions:** surfaced inline per ingredient (tap an ingredient → see Gemini's diet/allergy/pantry alternatives) plus the budget-swap summary on the Plan view.

---

## 7. Gemini integration — exact calls

Server-side. Always instruct JSON-only output and parse defensively (strip ``` fences, try/catch, validate against the schema, drop invalid items).

### 7a. Generate plan (`/api/plan`)
Inject the catalog ingredient-name list and the day inputs.
```
You are a meal-planning engine for a home cook in India.
Given the user's day, generate a plan for the requested meals (breakfast/lunch/dinner).
Use ingredient names from THIS catalog wherever possible: <inject catalog keys>.
Hard rules:
- Respect diet (<diet>): never include disallowed items (e.g. veg = no meat/egg/fish; vegan = no dairy/egg; jain = no onion/garlic/root veg).
- NEVER include any allergen or excluded ingredient: <allergies + exclusions>.
- Prefer ingredients the user already has: <pantry>.
- Match effort to time=<cookTime> and energy=<energy> (fewer steps / simpler dishes when quick/low).
- Avoid repeating these recent dishes: <recentMeals>.
- Scale quantities for <numPeople> people.
Return ONLY a JSON array (no prose, no markdown). Each meal:
{ "slot": "breakfast"|"lunch"|"dinner",
  "name": string,
  "servings": <numPeople>,
  "prepTimeMin": number,
  "ingredients": [{ "name": <catalog key or plain name>, "quantity": number, "unit": "g"|"kg"|"ml"|"l"|"item"|"dozen" }],
  "steps": [{ "text": string, "timerSeconds": number|null }],
  "swaps": [{ "ingredient": string, "alternative": string, "reason": "diet"|"allergy"|"pantry" }] }
Put a timerSeconds on any step involving waiting (boil, simmer, rest, bake, soak); null otherwise.
```
Then in code: match each ingredient to the catalog (normalize names), mark pantry/staple, compute `costInr`, build the grocery list, run the budget engine (§8).

### 7b. Regenerate one meal (`/api/swap-meal`)
Same rules, single `slot`, plus: "Suggest a DIFFERENT dish from `<previous name>` for this slot." Recompute pricing + budget after.

No Gemini call is used for pricing, totals, grocery list, or budget messaging — those are deterministic in code.

---

## 8. Budget & substitution engine (deterministic, in code)

1. **Price** every ingredient (§5 cost rule); sum per meal → `meal.costInr`; sum meals → `totalCostInr` (pantry + staples excluded).
2. **Feasibility:** `feasible = totalCostInr <= budgetInr`.
3. **If over budget**, apply budget swaps until feasible or options exhausted:
   - Find the most expensive non-staple, non-pantry ingredient across meals.
   - Look it up in `SUBSTITUTIONS`; pick the cheapest alternative whose `tags` are compatible with the user's `diet` and that isn't in allergies/exclusions.
   - Replace it, recompute that meal's cost, record a `Swap` with `reason:'budget'` and `deltaInr` (the saving).
   - Repeat with the next most expensive item. Stop when feasible or no valid swaps remain.
   - If still over, mark `feasible:false` and show the gap with a clear message.
4. **Substitution suggestions** (the deliverable) = Gemini's diet/allergy/pantry `swaps` + the engine's budget `swaps`, all shown with reason and ₹ delta.

Keep all of this pure and unit-tested.

---

## 9. Testing (scored dimension)

Vitest + React Testing Library.

- **Pricing engine (highest value):** unit conversion to base unit; `costInr` per ingredient; pantry/staple → 0; meal and total sums. Cover every base unit.
- **Grocery builder:** pantry exclusion, staples separation, aisle grouping, leftover flagging.
- **Budget engine:** under-budget passes unchanged; over-budget applies valid swaps respecting diet/allergy; `feasible` flips correctly; reports correct savings.
- **Ingredient matching:** Gemini name → catalog key normalization (e.g. "toor dal"/"arhar"/"toor_dal").
- **API routes** with mocked Gemini; **one smoke test per screen**.
- **PWA:** test that the manifest is present/valid and the service worker registers; verify the offline-mode UI (banner shows, generate/swap disabled) when `navigator.onLine` is false.

Core pure functions (pricing, grocery, budget, matching) should be fully covered.

---

## 10. Non-functional requirements

**Accessibility:** semantic HTML; labelled inputs; cook-mode steps are a proper list with checkboxes and `aria` state; timers announce via `aria-live`; budget meter has a text equivalent; keyboard-navigable; AA contrast; respects `prefers-reduced-motion`.

**Security:** `GEMINI_API_KEY` from env / Secret Manager, never in repo or client bundle; validate and length-cap all inputs server-side; per-IP rate limit on `/api/plan` and `/api/swap-meal`; Firestore rules scope each user to their own `userId` path; `.gitignore` + `.env.example`, no secrets committed.

**Efficiency:** one Gemini call per plan (not per meal); regenerate only the single swapped meal; cache the loaded plan locally so cook mode/grocery work offline; precache the app shell via the service worker; lazy-load cook mode; small bundle.

---

## 11. README → problem-statement mapping (drives alignment score)

Near the top of the README: one-line description; **the §1 mapping table verbatim**; the Google services used (Antigravity built-with, Cloud Run deployed-on, Gemini generation, Firestore persistence); a note that the app is an installable PWA with offline cook mode; a note that prices use a built-in India ₹ catalog with cited sources; the live Cloud Run URL + run-locally steps + how to install to home screen.

---

## 12. Deployment (Cloud Run)

- Multi-stage `Dockerfile`: build the Vite frontend, compile the server, run the server serving static + API; listen on `process.env.PORT`.
- Deploy via the Cloud Run MCP; pass your GCP project ID; on Windows run execution via Command Prompt.
- Service env vars: `GEMINI_API_KEY`; Firestore uses the runtime service account (ADC).
- After deploy: open the live URL fresh and run the full flow (setup → plan → cook mode → grocery → over-budget swap); then install to a phone home screen, confirm offline cook mode works, and run a Lighthouse PWA check. Fix anything broken before submitting.

---

## 13. Build sequence (milestones for the agent)

1. Scaffold Vite+React+TS frontend and Express+TS backend in one repo; health route; Dockerfile; deploy a "hello" to Cloud Run to prove the pipeline.
2. Add `ingredients.ts` + pricing, grocery-builder, and budget/substitution engine + full unit tests (no AI yet).
3. Build the Day Setup screen and `DayInput` validation.
4. `/api/plan` (Gemini, constrained vocabulary) + ingredient matching → priced Plan; render Plan view with budget meter.
5. Cook mode: step-by-step checklist + per-step timers.
6. Grocery list view (aisle grouping, staples-separated, leftovers, checkboxes).
7. Budget swaps surfaced on Plan view; Substitutions UI; `/api/swap-meal`.
8. Add PWA: `vite-plugin-pwa`, manifest + icons (incl. maskable), service worker (precache shell, NetworkFirst for GET APIs, autoUpdate), local plan cache for offline cook mode, install button + offline banner.
9. Firestore save/load; accessibility pass; security hardening; rate limiting; empty/loading/error states.
10. Full test suite green; README with the §1 mapping table and cited price sources.
11. Final deploy to Cloud Run; verify live (run full flow + install to phone home screen + offline cook mode + Lighthouse PWA pass); push full repo to GitHub. This deploy is the final submission — make it the strongest version.

---

## 14. Out of scope (keep it shippable)

Single day only (matches "based on their day" — no weekly calendar). No receipt scanning, no grocery-delivery/Instacart integration, no smart-appliance or fridge sync, no accounts beyond anonymous ID, no calorie/macro tracking, no community features, no external recipe API. A complete, polished version of the above beats a half-built bigger app — completeness drives the score.
