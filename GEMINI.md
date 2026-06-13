# Build Rules — PromptWars Winning App

Instructions for the build agent. Follow these for every challenge. The goal is the **highest possible evaluation score**, which determines leaderboard rank.

> These rules are derived from the official evaluation framework explained by the PromptWars team. The automated evaluator scores the submission across the dimensions in §1. Optimize directly against them.

---

## 1. The Scoring Rubric — optimize for these exact dimensions

The platform runs an automated AI code assessment that scores the submission across **seven dimensions**:

1. **Problem-statement alignment** ← *gating parameter, most important*
2. **Correct use of required Google services**
3. **Code quality**
4. **Security**
5. **Efficiency**
6. **Testing**
7. **Accessibility**

**Critical:** Alignment is a gate, not just one factor. In the official demo a submission scored **86% code quality but 0% alignment → ~39% overall**. A technically clean app that doesn't clearly solve the stated problem scores near zero. **Nail alignment first; everything else is secondary.**

---

## 2. Problem-statement alignment (highest priority)

- Read the live challenge brief in full. **Extract every requirement** — explicit and implicit — into a checklist.
- Build a solution that **directly and obviously solves the stated problem**. Do not drift into an adjacent or generic app.
- Map each requirement to a working feature. Every requirement must have one.
- **Write a dedicated README** that states what the app does and explicitly maps each feature to the problem statement. The evaluator reads the repo; a clear README that ties the build to the brief directly raises the alignment score.
- Aim for a genuinely useful, thoughtful solution — interactive and adaptive where the brief allows, not a shallow demo.

## 3. Use the required Google services (counts as a scored dimension)

- **Build the app within Google Antigravity.**
- **Deploy to Google Cloud Run.** This is the required deployment target — do **not** use Vercel/Netlify/other hosts. The deployed Cloud Run link is a required, evaluated artifact.
- Use **Google AI services** (Gemini / Vertex AI) for any AI/LLM functionality. Correct integration of Google services is explicitly scored.
- After deploying, **verify the live Cloud Run URL loads and works in a fresh browser session.** A dead deploy link tanks the score.

## 4. Ship the full repo to GitHub (it is checked file-by-file)

- Push **all** project code to a GitHub repository. The evaluator inspects each file in the repo, plus the deployed link.
- Keep the repo clean, organized, and complete — no missing files, no secrets committed.
- The README (from §2) lives here.

## 5. Code quality, efficiency, security

- Clean, readable, consistently structured code. No dead code, no console errors.
- Efficient: fast load, no obvious performance waste.
- Security: validate and sanitize all inputs; never commit API keys or secrets (use env vars); handle auth/data safely.

## 6. Testing (scored dimension)

- Include automated tests covering the core functionality.
- Ensure the primary flow has test coverage; tests should pass.

## 7. Accessibility (scored dimension)

- Semantic HTML, proper labels, alt text on images.
- Keyboard navigability and visible focus states.
- Sufficient color contrast; readable typography.
- Handle empty, loading, and error states gracefully — never a blank screen or crash.

## 8. Functionality & polish

- Every feature works end-to-end — no stubs or placeholders.
- One clear primary flow that works flawlessly and demonstrates the core value.
- Responsive on mobile and desktop.
- Clean, intentional UI — avoid a default/templated look.

## 9. Data strategy

- Prefer **real data via APIs** where available.
- If real data isn't accessible in time, **mock/dummy data is acceptable**, as is a **hybrid of real + dummy data**. Don't block the build waiting for real data — ship a working app with representative data.

## 10. Build the strongest version (only the final submission counts)

- There are up to **3 submission attempts, but only the FINAL submission's score counts** — not the best of the three. A weaker final overwrites a stronger earlier one.
- Therefore: **make the final build the most complete and aligned version.** Never submit an experimental or partial build as the final. If unsure, keep the proven strong version as the final submission.

---

## 11. Self-check before finishing

- [ ] App directly and obviously solves the stated problem (alignment).
- [ ] Every brief requirement maps to a working, tested feature.
- [ ] README explains what the app does and maps features → problem statement.
- [ ] Built in Antigravity; deployed to **Google Cloud Run**; live URL works in a fresh session.
- [ ] Google AI services (Gemini/Vertex AI) integrated correctly where relevant.
- [ ] Full code pushed to GitHub; repo clean, no secrets, no missing files.
- [ ] Automated tests present and passing.
- [ ] Accessible: semantic HTML, labels, alt text, keyboard nav, contrast.
- [ ] Inputs validated/sanitized; no secrets committed.
- [ ] Responsive; empty/loading/error states handled; primary flow flawless.
- [ ] This is the strongest build (it will be the final submission that counts).

---

**Priority order:** problem-statement alignment → correct Google services (Antigravity + Cloud Run + Gemini/Vertex) → working deployment + GitHub repo → code quality / security / efficiency → testing → accessibility → polish. Optimize in that order.