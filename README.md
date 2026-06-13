# Today's Kitchen Plan — Personal Cooking To-Do List & Budget Assistant

Today's Kitchen Plan is an offline-friendly Progressive Web App (PWA) designed to help home cooks in India generate, organize, and execute a structured day cooking plan based on their time, energy, dietary constraints, pantry inventory, and budget (₹). It produces Breakfast, Lunch, and Dinner checklists, categorized grocery checklists with leftover packaging math, and cost-effective ingredient substitutions.

## Concept & Brief Mapping

| Brief element | Feature that delivers it |
|---|---|
| **Based on their day** | **Day-Setup Panel:** User configures serving size (people count), cook time available, energy level, diet type, allergies, custom exclusions, daily budget (₹), pantry inventory, and recent meals to avoid. |
| **Breakfast/Lunch/Dinner plan** | **Meal Cards & Cook Mode:** Gemini AI generates slots; each meal renders as a step-by-step checklist with active countdown timers for waiting steps (simmer, soak, boil). |
| **Grocery list** | **Aisle Checklist:** Aggregates required ingredients, filters out pantry stock, separates staples into a "check if low" list, groups by store aisle, and flags leftover packaging quantities. |
| **Substitutions** | **Ingredient Replacements:** Shows alternative suggestions (dietary, allergy, and pantry swaps from Gemini; budget-saving swaps from the engine) along with savings impact. |
| **Budget feasibility logic** | **Deterministic Budget Engine:** Computes costs in code using a built-in Indian retail price table. If the plan exceeds the limit, it automatically applies cheaper alternatives, displays the savings, and updates feasibility. |

---

## Google Services Used

- **Google Antigravity**: Used for autonomous building, testing, and continuous deployment loop checks.
- **Google Cloud Run**: Runs the production Docker container hosting our static React SPA and Express API backend in the `europe-west1` region.
- **Google Gemini**: Integrates `gemini-2.5-flash` model server-side (via `@google/genai`) to generate constrained-vocabulary recipes, diet swaps, and single slot meal regenerations.
- **Google Cloud Firestore (Native Mode)**: Serves as our primary serverless datastore to persist meal plans securely under user sub-collections. Auto-falls back to an in-memory database if credentials are not present (ideal for offline/local development).

---

## Ingredient Catalog & Price Citations

Ingredient prices (defined in `src/data/ingredients.ts`) are typical Indian retail rates in INR (₹) representing average consumer pricing sourced from:
1. **Ministry of Consumer Affairs, Government of India**: Price Monitoring Division daily retail reports for staples (rice, wheat flour, pulses, onions, potatoes, tomatoes).
2. **Major Indian Quick Commerce Apps (Blinkit / BigBasket)**: Current pack pricing for dairy/proteins (paneer, milk, curd, eggs, chicken) and packaged goods.

---

## Production URL

Live Cloud Run Deployment: [https://todays-kitchen-plan-94468738216.europe-west1.run.app](https://todays-kitchen-plan-94468738216.europe-west1.run.app)

---

## Local Development Instructions

### Prerequisites
- Node.js (v20+ recommended)
- Google Cloud SDK (`gcloud`) authenticated locally with Application Default Credentials (ADC) for Vertex AI access.

### Installation
Clone the repository and install dependencies for both root and client spaces:
```bash
npm install
```

### Local Dev Server
Start the Vite React client dev server and the Express API server concurrently:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Test Runner
Execute Vitest test suites:
```bash
npm test
```

### Production Build
Verify typescript syntax and bundle assets:
```bash
npm run build
```

---

## PWA & Offline Support

Today's Kitchen Plan is an installable PWA using `vite-plugin-pwa` (Workbox) that caches static shell assets.
- **Offline Checklists & Timers**: Once a plan is generated, it is cached in the client's `localStorage` and `IndexedDB`. If you take your phone into a kitchen with poor connectivity, **Cook Mode, timers, and the Grocery checklist remain fully functional**.
- **Offline Banner**: An offline alert bar is shown, and the plan generation buttons are disabled with tooltips when network connection is lost (`navigator.onLine === false`).
