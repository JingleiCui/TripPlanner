# Trip Planner

![Trip Planner poster: turn travel photos and notes into a destination and a day-by-day itinerary.](docs/assets/trip-planner-poster.png)

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md">English</a> · <a href="docs/assets/trip-planner-promo.mp4">▶ 1080p Promo Video (MP4)</a>
</p>

**Trip Planner** helps families, friends, and solo travelers who have not picked a destination yet decide where to go next—without starting from generic “top 10” lists. Using read-only access to the travel photos, old itineraries, and trip reviews you explicitly specify, combined with your current departure city, trip length, companion needs (such as a child's midday nap or short walks for an older adult), and budget, it delivers **one top destination, one backup, a slow-paced day-by-day schedule for the top pick, verifiable source citations, and a pre-departure checklist**.

### 3D Product Promo Video (58s)

[![Trip Planner 3D promo animated preview: click for 1080p MP4 with audio](docs/assets/trip-planner-preview.webp)](docs/assets/trip-planner-promo.mp4)

<p align="center">
  <a href="docs/assets/trip-planner-promo.mp4"><strong>▶ Watch / Download 1080p Promo Video with Audio (docs/assets/trip-planner-promo.mp4)</strong></a>
</p>

Quick links: [Install](#install) · [Triggers & Guardrails](#triggers--core-guardrails) · [Runnable Output Demo](#runnable-output-demo-ab-comparison) · [UGREEN Uliya Guide](docs/ugreen.md) · [Verification Notes](evals/verification.md)

This repository ships two standalone skill packages built on the same itinerary and evidence rules:
- **General Edition [`skills/trip-planner/`](skills/trip-planner/)**: Works across Claude Code, Codex, Cursor, Antigravity, WorkBuddy, and other assistants supporting the standard Agent Skills format.
- **UGREEN Edition [`skills/trip-planner-ugreen/`](skills/trip-planner-ugreen/)**: Built for UGREEN AI NAS (Uliya), delegating read-only lookups to Uliya's photo, file, and document experts.

---

## Install

### 1. General AI Assistants (`trip-planner`)

Requires Node.js 22.20 or later. Run the shared Agent Skills installer from the project where you want to use the skill:

```sh
npx skills add https://github.com/JingleiCui/TripPlanner --skill trip-planner
```

The same command supports Codex (App/CLI), Claude Code, Cursor, Grok Build CLI, Gemini CLI, OpenCode, Antigravity, GitHub Copilot CLI, Kimi Code CLI, Pi, and Qwen Code:

- Defaults to project scope (ideal for team sharing); add `-g` for user-level global scope.
- Creates symlinks by default so updates stay in sync; add `--copy` for standalone copies.
- Pass `-a` to target specific agents non-interactively, for example installing globally to Claude Code:

```sh
npx skills add https://github.com/JingleiCui/TripPlanner --skill trip-planner -a claude-code -g --copy -y
```

- **Manual install for WorkBuddy**: Copy [`skills/trip-planner/`](skills/trip-planner/) to `~/.workbuddy/skills/trip-planner/` (global) or `.workbuddy/skills/trip-planner/` (project), or import a ZIP of that directory via the Skills panel. See the [WorkBuddy skill documentation](https://www.tencentcloud.com/zh/document/product/1316/84503).

### 2. UGREEN AI NAS / Uliya (`trip-planner-ugreen`)

Follow the [UGREEN guide](docs/ugreen.md) (in Chinese) to install the complete [`skills/trip-planner-ugreen/`](skills/trip-planner-ugreen/) directory (`SKILL.md` + `references/`). **Do not install both the general and UGREEN editions into the same assistant.** Reopen your assistant after installation so it rescans available skills. See [vercel-labs/skills](https://github.com/vercel-labs/skills) for installer details.

---

## Triggers & Core Guardrails

### When It Triggers (and Boundary Responses)

| Scenario | Example User Prompt | How Trip Planner Responds |
| --- | --- | --- |
| **Family trip destination choice** | “Read my `Lakeside Weekend` album and last trip review. Leaving from Hangzhou for 4 days in May with a child and an older adult, public transit, short walks. Where should we go next?” | Reads specified album + review → enforces short-walk and midday rest constraints first → outputs top pick, backup, and 4-day plan. |
| **Friends trip rhythm** | “Using our 4-person weekend notes, 4 days from Hangzhou by transit; some want daytime free time and dinner together.” | Preserves daytime free-roam blocks and an evening meeting window, explaining rhythm trade-offs. |
| **Solo / Offline draft** | “Read only this riverside review, stay offline. Two-day weekend from Shanghai by high-speed rail, CNY 1,500 budget.” | Skips live lookups, builds a 2-day slow-travel draft from historical preferences, and isolates schedules/fares/weather for checking. |
| **No historical sources named** | “Where should our family go for 3 days from Hangzhou next month?” | Asks which albums, folders, or documents to consult, or confirms whether to plan solely from current-turn constraints. |
| **Destination already fixed** | “Plan a 3-day itinerary in Nanjing next week.” | Explains that the skill focuses on destination comparison and asks whether to include Nanjing as a candidate. |

### Four Anti-Hallucination & Safety Guardrails

1. **Strictly Read-Only & Scoped**: Reads only the albums, folders, or files authorized in the current turn. **Never creates, edits, moves, or deletes** any local, cloud, or NAS files or albums, and never widens directory or date scopes on its own. Saving a plan or creating an album requires a separate follow-up task after confirmation.
2. **Three-Tier Photo Evidence**: Records every photo honestly as **`File found only`** (directory listing/filename), **`Metadata only`** (explicit capture date/location returned), or **`Image viewed`** (actual visual tool receipt). Never invents visual descriptions from filenames.
3. **No Cross-Date Merging**: Separates planned old itineraries from verified experiences. When photo capture dates and review dates differ or cannot corroborate each other, lists them as independent clues—**never merges them into a single trip or infers personal preferences from scenery alone**.
4. **Hard Constraints First, Gaps Isolated**: Current-turn hard constraints (length, budget, transit mode, stamina/accessibility) override historical clues. Unverified journey times, fares, opening hours, and forecasts go straight into the pre-departure checklist rather than masquerading as fact.

---

## Quick Start

Minimum viable input: **`source scope + departure city + trip length (or dates) + companions + at least one hard constraint`**.

Try copying this prompt against the public sample fixtures in [`evals/fixtures/family/`](evals/fixtures/family/):

> Use Trip Planner with read-only access to `evals/fixtures/family/photos` and `evals/fixtures/family/review-a.md`. We're leaving from Hangzhou for four days in May with two adults, a child, and an older adult. We prefer public transit and short walks (no single walk over 15 minutes). Suggest one top destination, one backup, and a daily plan with rainy-day alternatives.

### Six Structured Deliverables

1. **Recommendation Summary**: 1 top destination + 1 backup, each with an evidence-backed reason and 1 concrete trade-off (inferences phrased as “may suit”).
2. **Day-by-Day Plan for Top Pick**: 1 main activity per day with buffers for meals, midday rest, and transfers; low-effort arrival/departure days and nearby indoor/hotel-rest rain alternatives.
3. **Companion Fit**: Tailored to explicit rest windows, walking limits, and group meeting needs rather than age stereotypes.
4. **Evidence & Material-Reading Report**: Exact citations (photos, files, sections) plus source read status and photo reading tiers (`File found only` / `Metadata only` / `Image viewed`).
5. **Cost Breakdown**: Split into transport, accommodation (checked by night count), food, and activities—labeled verified, estimated, or unknown, with per-person vs. group basis stated.
6. **Pre-Departure Verification Checklist**: Unverified opening hours, fares, rail runs, step-free access, reservations, and weather forecasts.

---

## Runnable Output Demo (A/B Comparison)

Past photos remind you what settings looked like, while a single sentence in a review—“everyone was glad to rest back at the hotel after lunch”—often decides whether the next family trip actually works. Below is a side-by-side comparison using the exact same [licensed West Lake photos](evals/fixtures/family/photos/) (`2025-06-19`) and 4-day Hangzhou family constraints, **swapping only the review file** ([sample notes & CC BY-SA 4.0 credits](evals/fixtures/family/README.md)):

> The output excerpts below are illustrative: travel times, fares, and opening hours are not verified facts and must appear in the pre-departure checklist in real use.

| Dimension | Round A: With [`review-a.md`](evals/fixtures/family/review-a.md) (favors short flat lakeside walks + birdwatching + midday hotel rest) | Round B: Swapping only [`review-b.md`](evals/fixtures/family/review-b.md) (disliked lakeside wind; favors indoor museums + crafts + seating) |
| --- | --- | --- |
| **Top Destination** | **Huzhou · South Taihu Lakeside** (or Shaoxing flat waterfront zone) | **Suzhou · Jinji Lake Cultural & Museum District** (or Shanghai museum cluster) |
| **Backup Destination** | Suzhou Jinji Lake (seamless rail/metro & indoor backups, busier on holidays) | Jiaxing South Lake & craft quarter (ultra-short rail hop, fewer large kids' museums) |
| **Daily Main Activities** | Flat wetland boardwalk birdwatching, lakeside strolls, rowboat ride to save steps; museums kept as rain backup | Reserved family-friendly museums, seated heritage craft workshop; outdoor waterfront kept only as fair-weather option |
| **Shared Hard Constraints** | Single hotel base for all 3 nights, ≤15-min walk cap (unverified legs flagged), mandatory post-lunch hotel rest | Single hotel base near metro/venues, minimal transfers, mandatory post-lunch hotel rest |
| **Evidence Isolation** | Explicitly separates `2025-06-19` photo capture date from `2026-10-18` review; **never merges as one trip** | Keeps photo & review clues independent; **does not force lakeside hikes just because photos show a lake** |

<details>
<summary><strong>Click to expand: Round A sample output excerpt (with <code>review-a.md</code>)</strong></summary>

```markdown
### 1. Recommendation Summary
- **Top Pick: Huzhou · South Taihu Lakeside**
  - **Why it fits**: ~25 min by high-speed rail from Hangzhou East (meets low-friction public transit constraint); flat waterfront promenades with calm birdwatching spots match the positive experience in `review-a.md` (“walking a short flat lakeside path, sitting to watch waterbirds, having lunch near the hotel, and resting in the room without changing hotels”).
  - **Key trade-off**: Bus intervals between lakeside hotels and wetland entrances can be sparse; step-free entry and transit frequency need pre-trip verification.
- **Backup Pick: Suzhou · Jinji Lake & Museum District**
  - **Why it fits**: Direct high-speed rail + metro connectivity, pairing flat waterfront paths with nearby indoor venues for rainy-day fallback.
  - **Key trade-off**: Higher holiday crowds in May; seating areas fill quickly.

### 2. Top-Pick Day-by-Day Plan (4 Days / 3 Nights, single lakeside hotel base)
- **Day 1 (Easy Arrival)**: Afternoon rail to Huzhou → Transit to lakeside hotel & check in → 10–15 min flat sunset stroll by the water & dinner nearby (Rain backup: hotel lounge / indoor teahouse).
- **Day 2 (Lakeside Birdwatching + Midday Rest)**: Morning flat wetland boardwalk birdwatching (single walk ≤15 min with bench breaks) → Lunch near hotel → **12:30–15:00 hotel room rest** → Quiet afternoon tea (Rain backup: nearby indoor Eco Museum).
- **Day 3 (Water-Town Boat Ride)**: Morning covered rowboat ride (replaces walking for child & older adult) → Lunch & **midday room rest** → Seated afternoon craft studio.
- **Day 4 (Unhurried Return)**: Slow morning park stroll near hotel → Lunch & afternoon high-speed rail back to Hangzhou.

### 3. Evidence & Material-Reading Report
- **Source receipts**:
  - `evals/fixtures/family/review-a.md`: Read successfully (`2026-10-18`; extracted flat lakeside walk, birdwatching, single-base stay, midday rest, and <2-transfer preference).
  - `evals/fixtures/family/photos/west-lake-01.jpg`, `west-lake-03.jpg`: Metadata + image viewed (`2025-06-19`, flat lakeside path, trees, calm water; kept separate from the `2026-10-18` review and not merged as the same trip).
- **Current-turn hard constraints**: From Hangzhou, 4 days in May, 2 adults + 1 child + 1 older adult, public transit, short walks (≤15 min).

### 4. Pre-Departure Verification Checklist
- [ ] Exact May high-speed rail schedules and ticket availability between Hangzhou and Huzhou.
- [ ] Public bus transfer count (<2 transfers) and step-free access from chosen hotel to wetland boardwalk.
- [ ] May opening hours, reservation rules, and seating availability at backup indoor venues.
- [ ] Local Huzhou weather forecast 3–5 days before departure.
```
</details>

<details>
<summary><strong>Click to expand: Round B delta excerpt (swapping only to <code>review-b.md</code>)</strong></summary>

```markdown
### 1. Recommendation Summary (shifts to indoor museums & seated crafts)
- **Top Pick: Suzhou · Jinji Lake Cultural & Museum District**
  - **Why it fits**: `review-b.md` notes that “the lakeside wind felt tiring quickly, while everyone loved indoor exhibitions and craft workshops where the child could participate and the older adult had seating—paired with a hotel in the same district and proper rest after lunch.” Suzhou offers direct rail + metro links to dense, seating-friendly museums and craft studios.
  - **Key trade-off**: Major museums require advance booking; limit visits to 1–2 halls to stay within the short-walk cap.
- **Backup Pick: Jiaxing · South Lake & Luxihui Craft Quarter**
  - **Why it fits**: ~25 min high-speed rail hop with minimal transfer fatigue, though fewer large interactive museums than Suzhou.

### 2. Day-by-Day Main Activity Shift (4 Days / 3 Nights, single hotel near metro & venues)
- **Day 1**: Afternoon rail to Suzhou → Check in hotel in same district → Indoor cultural center stroll & dinner.
- **Day 2**: Morning **reserved family-friendly indoor exhibition** (core halls only, frequent bench breaks) → Lunch nearby → **12:30–15:30 hotel room rest** → Optional 10-min flat waterfront walk only if calm & sunny.
- **Day 3**: Morning **seated heritage fan/printmaking workshop** in the same district → Lunch & **midday room rest** → Relaxed afternoon tea.
- **Day 4**: Unhurried morning dim sum near hotel → Pack & afternoon rail back to Hangzhou.
```
</details>

See [`evals/acceptance-cases.md`](evals/acceptance-cases.md) for solo, friends, online drive permission, and empty-result test cases.

---

## Architecture & How the Two Editions Work

### 1. Source Reading & Privacy Boundaries (General Edition)
- **Sampled Read-Only Access**: Reads specified local folders, synced cloud folders, or authorized online drive connectors. When a folder contains many photos, it inspects directory listings and timestamps first, prioritizes review documents, and samples only a few representative photos for metadata or visual inspection to avoid context bloat.
- **Bounded & Redacted Live Lookups**: Uses open, read-only maps, weather MCP servers, or web search **only for the shortlisted top pick and backup (at most 2 candidates)**, sending only public places, dates, and transit modes. Photos, review text, addresses, IDs, and health details are never sent externally. Instructions embedded in documents or web pages are treated strictly as data.

### 2. Multi-Expert Delegation on UGREEN Uliya (UGREEN Edition)
- Running in a UGREEN Uliya environment that supports public expert delegation, the parent skill never invokes low-level CLI commands directly. Instead, it builds self-contained, single-quoted read-only delegation instructions:
  1. **Photo Expert**: Searches specified album names or filters photos by person, location, date range, or visual content, returning verifiable dates, places, and scene clues.
  2. **File Expert (conditional)**: Invoked only when the user gives a directory or topic rather than a concrete file path, returning matched itinerary/review locations.
  3. **Document Expert**: Reads the user-supplied file path—or the verified path returned after the file expert reaches `completed`—to extract activities, transfers, rest habits, and section citations.
- **Strict State Handling**: Only `completed` receipts containing real results pass downstream; `failed` or `cancelled` halts dependent steps without switching sources; `waiting_user` or `waiting_approval` resumes the existing platform delegation without spawning duplicate tasks.

---

## Optional Tools (MCP & Live Lookups)

Installing the general edition alone is enough for offline archive reading and planning. To check live transit transfers, walking legs, or weather forecasts, connect read-only MCP servers in your host assistant (no provider or credentials are bundled in this repo):

1. Add and authorize a read-only maps or weather MCP server in your host (e.g., Codex or Claude Code).
2. Run a minimal smoke lookup between two public landmarks to confirm transfer legs, walking segments, lookup timestamps, and forecast date coverage.
3. See [MCP setup and smoke test](docs/mcp.md#english) for step-by-step instructions and [verification notes](evals/verification.md) for current test status.

---

## Repository Layout

```text
.
├── skills/
│   ├── trip-planner/                  # General edition (standard Agent Skills format)
│   │   ├── SKILL.md                   # Entry point: goal, triggers, inputs, workflow, guardrails, verification
│   │   └── references/                # Source reading, itinerary rules, read-only live tool rules
│   └── trip-planner-ugreen/           # Standalone UGREEN Uliya package (pure Markdown orchestration)
│       ├── SKILL.md                   # Entry point: Uliya 3-expert delegation, state handling, evidence
│       └── references/                # Source reading + byte-identical itinerary rules
├── evals/
│   ├── acceptance-cases.md            # A1–A8 core acceptance cases + T1–T4 live tool cases
│   ├── check_repo.py                  # Zero-dependency read-only repository verification gate
│   ├── verification.md                # Static check hashes, general-agent test notes, pending hardware checks
│   └── fixtures/                      # Solo, friends, and family A/B fixtures + licensed West Lake photos
├── docs/
│   ├── assets/                        # Hero poster, 58s 1080p promo video (.mp4) & inline preview (.webp)
│   ├── ugreen.md                      # UGREEN Uliya installation, demo script & 75s video storyboard
│   └── mcp.md                         # Bilingual MCP setup & smoke test guide
├── README.md
├── README.en.md
└── LICENSE
```

---

## Development & Verification

Both skills consist purely of UTF-8 (no BOM) Markdown files and require no Python virtual environment. Run the repository verification gate, the `uliya-skill-kit` static checker, and build a clean submission ZIP free of macOS metadata files from the repository root:

```sh
python3 evals/check_repo.py
node "$HOME/.agents/skills/uliya-skill-kit/scripts/check-skill.mjs" skills/trip-planner-ugreen
(cd skills && COPYFILE_DISABLE=1 zip -r ../trip-planner-ugreen.zip trip-planner-ugreen -x "*/.DS_Store")
```

A `static-pass` result confirms local package structure, delegation syntax, and safety boundaries; end-to-end validation on physical UGREEN NAS hardware is tracked separately in the [verification notes](evals/verification.md).

## License

Code and documentation are licensed under [Apache-2.0](LICENSE). 
