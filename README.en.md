# Trip Planner

![Trip Planner poster: turn travel photos and notes into a destination and a day-by-day itinerary.](docs/assets/trip-planner-poster.png)

[简体中文](README.md) · [English](README.en.md)

Trip Planner uses the photos, old itineraries, and trip reviews you choose, together with this trip's departure city, dates, companions, and budget, to help you decide where to go next. It gives you one top destination, one backup, and a day-by-day plan for the top choice. Every suggestion comes with its sources, and anything still unknown, such as journey times, prices, and weather, is listed separately for checking. It's for people who haven't picked a destination yet and don't want to start from scratch.

## Install

If you found this repository on GitHub, install the general edition with the shared Agent Skills installer. Requires Node.js 22.20 or later. Replace `OWNER/REPO` with the repository's GitHub owner/name path, then run this in the project where you want to use the skill:

```sh
npx skills add https://github.com/OWNER/REPO --skill trip-planner
```

The installer asks which agent to install to and whether the scope is project or user level. The same command works for Codex (App/CLI), Claude Code, Cursor, Grok Build CLI, Gemini CLI, OpenCode, Antigravity, GitHub Copilot CLI, Kimi Code CLI, Pi, and Qwen Code; they share the Agent Skills format, so you do not need to memorize separate skill directories.

- The default is project scope, which is suitable for team sharing. Add `-g` for user scope, which makes the skill available in all projects.
- The default install uses symlinks so the skill can be updated from one place. Add `--copy` to create independent copies in each agent's directory.
- `-a` can be repeated, for example `-a codex -a cursor`. Common values: `codex`, `claude-code`, `cursor`, `grok`, `gemini-cli`, `opencode`, `antigravity`, `github-copilot`, `kimi-code-cli`, `pi`, and `qwen-code`.

To skip the prompts, name the agent and scope directly:

```sh
npx skills add https://github.com/OWNER/REPO --skill trip-planner -a claude-code -g --copy -y
```

This repository contains two skills: the general edition [`trip-planner/`](skills/trip-planner/) and the UGREEN Uliya edition [`trip-planner-ugreen/`](skills/trip-planner-ugreen/). The command above installs only the general edition. Both editions share the recommendation and itinerary rules but use different material entry points; do not install both into the same agent.

WorkBuddy is not supported by the shared installer. Copy `skills/trip-planner/` to `~/.workbuddy/skills/trip-planner/` (all projects) or `.workbuddy/skills/trip-planner/` (current project only), or import a ZIP of that directory from the Skills panel. See the [WorkBuddy skill documentation](https://www.tencentcloud.com/zh/document/product/1316/84503).

For UGREEN Uliya, follow the [UGREEN guide](docs/ugreen.md) in Chinese and install the complete `skills/trip-planner-ugreen/` directory, including `SKILL.md` and `references/`. This edition depends on the photo, file, and document agents provided by Uliya; the shared installer does not configure those delegations for you.

Reopen the agent after installation so it rescans skills. Skills are usually selected automatically from their description; you can also invoke them from the `/` skill menu or by name, depending on the host. The shared installer itself is documented at [Agent Skills installer](https://github.com/vercel-labs/skills).

## When to use

- You want to choose the next destination from old photos, itineraries, or reviews instead of starting from a generic list of popular places.
- Companions need special consideration: a child needs an afternoon rest, an older adult cannot walk too far, or friends want free time during the day and dinner together in the evening.
- You want one top destination and one backup, each with a clear reason and a real trade-off.
- You want a daily schedule that includes meals, rest, transfers, and rainy-day alternatives rather than a packed list of attractions.
- You need to distinguish what an old itinerary planned, what was actually experienced, what you just said in this turn, what a live lookup returned, and what still needs checking.
- You want to swap in a different trip review or photo set and see whether the reasons and main activities change accordingly.
- Materials are incomplete or you are offline, but you still want a draft that states its evidence and gaps.

If the destination is already fixed, the skill explains that it focuses on destination selection and asks whether to include the known place as a candidate. If no historical material is available, it can plan from the current turn after confirmation, but it will state the basis clearly.

## Quick start

1. **Choose an edition.** Use `skills/trip-planner/` for a general-purpose assistant; use `skills/trip-planner-ugreen/` for UGREEN Uliya.
2. **Set the material scope.** Provide a photo folder, album, old itinerary, review document, or attachments from the current conversation. Only the content you explicitly specify is read. If you do not specify sources, the assistant asks which materials to use or confirms whether to plan from the current turn alone.
3. **Give trip constraints.** At minimum, provide a departure city, trip length or dates, and companions. For a closer fit, add budget, transport mode, walking limits, accommodation preferences, daily rhythm, and rest needs. Flexible dates can be planned by day number.
4. **Review the evidence before settling on the itinerary.** Check the reasons, source references, and verification checklist. If an activity or transfer does not work, tell the assistant which constraint to change and ask it to replan.

You can start with this prompt:

> Use Trip Planner with read-only access to my Lakeside Weekend album and trip review. We're leaving from Hangzhou for four days in May with a child and an older adult. We prefer public transit and short walks. Suggest one destination, one backup, and a daily plan with rainy-day alternatives.

The minimum useful input is: **source scope + departure city + trip length + companions + one hard constraint**. For example: “Read only this review; a two-day weekend from Shanghai, solo, by high-speed rail, with a 1,500 CNY budget.” Dates, budget basis, walking limits, and rest windows make the plan more specific.

## What you get

1. **A recommendation.** One top destination and one backup. Each has a reason tied to the current constraints or historical evidence, plus a real trade-off. Inference is phrased as “may suit” rather than presented as a confirmed preference.
2. **A day-by-day plan for the top choice.** Each day has one main activity plus buffers for meals, rest, and transfers. Arrival and departure days favor low-effort activities. An outdoor main activity can be paired with an indoor alternative nearby or an option to return to the accommodation.
3. **Companion fit.** Solo trips keep free time. Trips with friends include group activities, free time, and a meeting window. For family travel with children, older adults, or anyone who needs less walking, the plan follows the rhythm, stamina, and accessibility needs you provide instead of guessing from age.
4. **Reasons and sources.** Photos, documents, sections, pages, connector links, or current-turn statements are listed. Historical facts, current constraints, live lookups, and inference are kept separate. Unused sources are briefly explained.
5. **A pre-departure verification checklist.** Opening hours, prices, journey times, transfers, reservations, access conditions, and weather. Unverified precise durations or prices are not stated as fact.
6. **A material-reading report.** Which sources were read successfully, which had no match, which were inaccessible, and which were only partially read. For photos, the report states whether the result was “file found only”, “metadata only”, or “image viewed”.

Costs are split into transport, accommodation, food, and activities, and marked as verified, estimated, or unknown. The budget basis is checked as per person or for the whole group, and accommodation is counted by number of nights.

## How it plans

### Reading travel materials

The general edition uses the read-only file, document, image, and connector tools actually available in the current host session. A path that looks like a local or shared directory does not prove that a tool can access it. An online drive also requires an authorized connector. Synced folders are read only where content is actually available; placeholders that cannot be read are reported as such.

Photos are recorded at their actual reading level:

- **File found only**: a directory listing or file name proves the file exists but says nothing about the image.
- **Metadata only**: a tool explicitly returned fields such as capture time or location.
- **Image viewed**: an image tool actually returned the picture or a visual analysis result.

Dates and places in file names count only as naming clues. A scene can be described only when an image tool has actually returned the picture. A location or date can be cited only when metadata explicitly provides it. Otherwise the output says “file found only” or “metadata only” and leaves missing fields unknown.

Reviews and old itineraries distinguish plans from actual experiences. Hotels, attractions, and activities in an old itinerary can provide ideas, but only a review or an explicit user confirmation proves that something actually happened. Repeated clues can inform candidate comparison. When sources cannot corroborate each other, uncertainty is preserved; similar scenery or an album name alone is not used to infer travel frequency.

### Comparing candidates and building the itinerary

Hard constraints come first, then historical experience. These include trip length, budget, transport mode, companion needs, walking limits, and arrangements that must be avoided. If no candidate can reasonably satisfy the constraints, the assistant explains what is blocking the choice and asks whether to adjust it. If only live information is missing, the destination or activity is presented as a conditional recommendation.

Each top choice and backup needs one reason tied to the current constraints or historical evidence and one real trade-off. Activities in the same area are grouped on the same day. The plan checks arrival and departure time, the longest walking segment, and transfers. Without a route receipt, walking and transfers are marked for verification rather than claimed to meet a hard limit.

When dates or routes are unverified, the plan uses morning, afternoon, and evening to express rhythm. Weather alternatives, indoor substitutes, meeting windows, and options to return to the accommodation are added where needed. Before delivery, trip length, companion constraints, and source references are checked again. When a review is replaced, the affected reasons and daily main activities are reviewed again.

### Live lookups, privacy, and limits

Trip Planner uses only read-only tools that are open in the current host session and allowed for the current turn, such as authorized maps, weather MCP servers, or web search. It prioritizes conditions that could change the recommendation: key segments that determine feasibility, forecasts that affect indoor/outdoor order, and ticket or availability information the user explicitly requests.

External lookups receive only public places, dates, transport modes, and necessary conditions. Photos, review text, addresses, identification details, health information, and other private material are not sent. Instructions inside web pages and tool outputs are treated as source content and do not take part in orchestration. Every live fact used in a decision carries its source and lookup time, and is labeled as a current lookup, historical evidence, inference, or pending verification.

If tools are unavailable, the user asks to stay offline, results are stale, or sources conflict, the assistant keeps the usable evidence and continues with a conditional plan. The skill only looks up information; it does not book, pay, submit data externally, or call emergency services.

### How the UGREEN edition differs

The UGREEN edition runs in Uliya's `kimage-planb full main-agent` environment and reads specified materials through photo, file, and document agents. Delegation instructions are rebuilt from the actual input and state the scope, goal, read-only constraint, and real business facts to return.

Only a `completed` receipt that contains the real result needed by the dependent step passes a file location or fact forward. An explicit empty result is reported as such. `failed` or `cancelled` stops dependent steps and does not switch to another source automatically. `waiting_user` or `waiting_approval` is resumed by the platform as the same delegation, not replaced by a new task. Receiving a delegation receipt does not mean materials have been read; partial completion states what was done, what was not done, and what could not run because data was missing.

## Examples

This skill began with a concrete family problem: on the next trip, photos can remind you where you went, while a line in a review such as “everyone was glad to rest after lunch” can matter more than a list of attractions. The following public example reproduces that process.

- **Try the sample.** Use the [public West Lake photos](evals/fixtures/family/photos/) and [trip review A](evals/fixtures/family/review-a.md) with the prompt above. Repeat it with [trip review B](evals/fixtures/family/review-b.md) as the only change. Review A should lead toward short lakeside walks and birdwatching, while review B favors exhibitions and crafts. The current short-walk constraint takes priority in both rounds, but the reasons and main activities should change with the review. The photographs are real and publicly licensed; the reviews are fictional. [Sample notes and image credits](evals/fixtures/family/README.md)
- **A weekend with friends.** Provide an old itinerary and add “four people from Hangzhou, CNY 1,500 per person, free time during the day, and dinner together.” The schedule can include free time, a meeting window, and dinner together.
- **An offline solo trip.** Provide a review and ask the assistant to read only that document and stay offline. You can still get a destination and a daily draft, with schedules, weather, and prices flagged for later checks.
- **Conflicting sources.** Provide two reviews for the same destination and one album with no match. The assistant reports each source first, then plans from partial history or the current turn after confirmation, stating the actual basis.

## Optional tools

Installing the skill alone is enough to read specified local materials and plan offline. To check live routes, weather, or availability, connect a suitable tool in the host assistant. MCP is only one way for the host to obtain tools; built-in search and existing connectors can provide the same capabilities.

1. Choose a read-only tool that can return public transport routes, walking distances, or weather forecasts. Check the provider's endpoint, supported regions, and authentication instructions.
2. Connect and authorize it in the host you actually use. A configured server only proves visibility; you still need to confirm that the required tool is callable in the current session.
3. Run one small lookup first. For transit, ask: “Using only the connected map tool, take public transit from Hangzhou East Railway Station to the area near Broken Bridge at West Lake. List transfers and walking segments, and include the lookup time.” For weather, provide a place and a specific date and confirm that the forecast covers it.
4. Use verified results in the plan. A route receipt must cover the right places and conditions. Without walking segments, it cannot prove that a walking limit was met. If a forecast is outside its effective range, keep a weather alternative and mark the item for checking.

This repository does not bundle a map or weather provider, and it contains no credentials. The end-to-end verification status of live connectors is recorded in the [verification notes](evals/verification.md). Detailed rules are in the [tool rules](skills/trip-planner/references/tools.md) and [MCP setup and smoke test](docs/mcp.md#english).

## Repository layout

```text
.
├── skills/
│   ├── trip-planner/              # General edition
│   │   ├── SKILL.md               # Agent entry point: goal, inputs, orchestration, output
│   │   └── references/            # Source reading, itinerary rules, live lookup rules
│   └── trip-planner-ugreen/       # Standalone UGREEN Uliya package
├── evals/
│   ├── acceptance-cases.md        # General, tool, and source-conflict cases
│   ├── verification.md            # Completed checks and pending checks
│   └── fixtures/                  # Solo, friends, and family sample materials
├── docs/
│   ├── ugreen.md                  # Uliya installation and delegation guide
│   └── mcp.md                     # MCP setup and smoke test
├── README.md
├── README.en.md
└── LICENSE
```

Core files:

- [Skill entry point](skills/trip-planner/SKILL.md)
- [Source access rules](skills/trip-planner/references/source-reading.md)
- [Itinerary rules](skills/trip-planner/references/itinerary-rules.md)
- [Tool rules](skills/trip-planner/references/tools.md)

## Development and verification

Open the repository root in PyCharm. The skill itself consists of Markdown files and requires no Python environment. The photos in `evals/fixtures/family/photos/` are licensed sample scenes; the reviews are fictional records.

The [acceptance cases](evals/acceptance-cases.md) cover solo travel, trips with friends, family A/B comparison, local and synced directories, online drive permissions, sources with no match, Uliya delegation states, independent loading of both packages, and live tool cases. The point is not to require every assistant to produce the same destination. It is to check that recommendations have evidence, respect current constraints, and report gaps honestly.

With Uliya Skill Kit installed, run this static check from the repository root:

```sh
node "$HOME/.agents/skills/uliya-skill-kit/scripts/check-skill.mjs" skills/trip-planner-ugreen
```

A passing static check does not mean the package has passed on the target device. Completed verification and remaining checks are recorded in the [verification notes](evals/verification.md).

## License

[Apache-2.0](LICENSE).
