# Robot and agent evidence

Only statements that a cited source makes. A blank or UNKNOWN cell means that source does not say it. This file does not add capabilities.

Sources used:

| ID | Source | What was read |
|---|---|---|
| S1 | `src/App.jsx` in this repo at branch head `f2672dcccf1e88592ea34a6a0e22d1361dd62379` | Rendered Mission Control copy |
| S2 | `AGENTS.md` in this repo, Concept A go-live section | Constraint notes, not a product spec |
| S3 | `public/media/prime-three-quarter.png` | Live Prime image. 1,174,516 bytes. sha256 `ed4a684c8de627dd81d215a1e242b3e2838c6bfc2c1804e76a2f9f9c38ababfb`. The file itself has no caption |
| S4 | `https://dustinford02.github.io/starc-secplus/` fetched 2026-12-02 | Public page shell. Body text is the loading line quoted below |
| S5 | `https://dustinford02.github.io/starc-secplus/assets/index-BDuRbMRt.js` fetched 2026-12-02 | Public bundle linked from S4. About 10,387,004 bytes. Quotes below are exact substrings |
| S6 | `README.md` at `github.com/dustinford02/starc-secplus` | Read through the GitHub contents API. The same API's repository object lists `visibility` as `private`. The Pages URL in S4 is reachable without that API |
| S7 | `source/README.md` in that same repository | Read through the GitHub contents API |
| S8 | `source/src/world/nova-figure.ts` in that same repository | Read through the GitHub contents API. Header comment and class names only are cited |

`src/App.jsx` now names NOVA and VERA in the Robot Bay. A search of `src/` still finds no `Beacon`.

## Quest Prime

| Field | What a source states | Source |
|---|---|---|
| Name | "Quest Prime" | S1 status board, card title, and image alt |
| Purpose | "A VR and AI assistant I am building for Meta Quest." | S1 |
| Also called | One of "Personal projects: an XR app for Meta Quest, an AI agent team and two learning tools." The sentence does not say which clause is Quest Prime | S1 |
| Status label on the page | "In progress" on the status board and on the card | S1 |
| Status as concept / prototype / demo / functional / tested / planned | UNKNOWN. The page says "In progress" and "I am building". It does not use those other words | S1 |
| Tech named on the page | Chips: "Meta Quest", "XR", "AI assistant" | S1 |
| Demo or public URL | None rendered. S2 says "Quest Prime has no follow link" | S1, S2 |
| Visual | Alt text: "Quest Prime, a blue and gold humanoid robot with a white visor and a glowing circular chest core." That sentence is the page's description of the still, not a test report | S1 |
| Asset | Live image is `public/media/prime-three-quarter.png`, sha256 `ed4a684c8de627dd81d215a1e242b3e2838c6bfc2c1804e76a2f9f9c38ababfb`. `src/App.jsx` sets that path on the Prime image. The file is unchanged | S3, current `src/App.jsx` |
| 3D model, rig, animation clip, repo | UNKNOWN in this portfolio repo. No glTF, GLB, FBX, or video file is in `public/` or `src/` | file listing of this repo |
| Mention on the STARC site | The public bundle has 0 occurrences of "Quest Prime" | S5 |

## NOVA files in this repo

`public/media/robots/nova-meshy-web.glb`, `public/media/robots/nova-poster-front.webp`, and `public/media/robots/nova-poster-back.webp` are a read-only copy from FoxNet33 (`C:\SBP\SecPlus_VR\_incoming_v18` and OneDrive `Meta Quest\meshy designs`). They are not from Claude. The NOVA license is unverified.

## Nova (STARC Security+)

The STARC sources spell the name NOVA and Nova. The portfolio Robot Bay now shows the FoxNet33 files named above. Those files are not a Claude drawing.

| Field | What a source states | Source |
|---|---|---|
| Name | "NOVA" and, in code comments and the class, "Nova" | S5, S6, S8 |
| Purpose, in the character's line | "I am NOVA, your guide tonight. That big wall is the threat map." | S5 |
| Purpose, sample line used by the voice button | "This is NOVA. Evening, analyst. The alert is nine minutes old; watch one with me first." | S5 |
| Worked examples | Strings include "NOVA, worked example", "NOVA reads each field.", "NOVA turns a worry into a number.", "NOVA works through the basics.", "NOVA shuts one port.", "NOVA sets up the account step by step.", "NOVA confirms before anyone patches.", "NOVA checks each line against the baseline.", "NOVA weighs each zone.", "NOVA handles one report end to end.", "Ask NOVA" | S5 |
| Phone behavior | "NOVA answers from his written lines. His live AI link (the local model on the PC) is not reachable from a public site, so he uses the scripted answers here." | S6 |
| Campaign | "Each has NOVA's worked example". The ending includes "NOVA's close" | S6 |
| Voice | "NOVA as Michael (50%) and George (50%)", Kokoro, speed 0.95. S5 credits: "NOVA and VERA speak with the Kokoro-82M v1.0 speech model ... (NOVA: Michael and" the rest of that credit is in the same sentence in S5 | S6, S5 |
| Figure | Class `NovaFigure`, mesh name `NovaBody`, root name `NovaFigure`. Comment: rebuilt in v19.1 "as one skinned hologram". Comment lists a faceless crown, light band, shoulder speaker rings, chest lens, fingertip light, one skinned mesh, and motion (walk, breathe, gestures, look-at, nod). Comment says the Quest browser's cost concern was draw calls | S8 |
| Voice asset file | `docs/voice/nova.bin` and `source/public/voice/nova.bin`, each 522,240 bytes, are in the git tree. The tree listing does not describe the audio | git tree `a44201ea938a17718f033fb7242f982ade8151d6` |
| Status as concept / prototype / demo / functional / tested / planned | The phone README calls the site playable and says specific campaign and voice work is "Not yet checked on a real phone". It does not apply the words concept, prototype, demo, functional, tested, or planned to NOVA as a product stage | S6 |
| Live AI | The public site does not use the PC's local model. Scripted lines only, per S6 | S6 |
| Relation to Quest Prime | UNKNOWN. No source read here says they are the same character | S1, S5 |

## VERA (second named STARC companion)

The name is stated. It was not inferred from a role description.

| Field | What a source states | Source |
|---|---|---|
| Name | "VERA" | S5, S6 |
| Purpose, in the character's line | "This is VERA. I bring back what you missed, right when it is due." | S5 |
| Purpose, another line | "I am VERA. I give short hints and bring back what you miss." | S5 |
| Campaign ending line | "I am VERA. I check what stuck, and I will be straight with you: finishing the campaign is not the same as passing the exam." | S5 |
| README summary of that ending | "VERA's note that finishing the campaign is not the same as passing the exam." | S6 |
| UI | Code sets `companionName="VERA"` and `setCompanionName("VERA")` | S5 |
| Voice | "VERA speaks as a blend of the Kokoro voices Heart (70%) and Bella (30%)". S5 credits "VERA: Heart and Bella" | S6, S5 |
| Credits line | "Game, rooms, NOVA, VERA, questions and animations: written and drawn by the STARC project (Dustin Ford with Claude)." | S5 |
| Status as concept / prototype / demo / functional / tested / planned | UNKNOWN as a stage label. S6 says the campaign voice lines and chapters 2–10 are "Not yet checked on a real phone" | S6 |
| 3D figure of VERA | UNKNOWN. `nova-figure.ts` names Nova only. No `vera-figure` file was in the git tree | S8, git tree |
| Relation to Quest Prime or to the portfolio "AI agent fleet" | UNKNOWN | S1 has neither name |

## Other names that showed up

| Name | What a source states | What it does not state | Source |
|---|---|---|---|
| Beacon | `source/README.md` table says `src/fx/companion.ts` is "Beacon, the companion drone." | The public bundle's 20 "beacon" hits are exam and scene lines about network beaconing, such as "That is the beacon." They do not say a character named Beacon is still in the phone build | S7, S5 |
| AI agent fleet | "A team of AI agents that help run my research and projects." Status label "Running" | No member names, no tech stack, no URL, no demo, no test status | S1 |
| Companion | `source/README.md` says `src/hub.ts` includes "companion". The phone bundle sets the companion name to VERA in the snippets above | The portfolio repo has no companion object | S7, S5 |

## Gaps

| Gap | Why it is a gap |
|---|---|
| NOVA file license | The GLB and posters are a read-only FoxNet33 copy, not from Claude. The license is unverified |
| Portfolio does not say the AI agent fleet includes NOVA or VERA | S1 |
| Quest Prime's build state beyond "In progress" / "I am building" | S1 does not say prototype, demo, functional, or tested |
| Quest Prime model file | No 3D asset in this repo |
| Whether Beacon the drone still ships in the phone game | S7 names it. S5's sampled "beacon" strings are not that character |
| A stage label for NOVA and VERA | S6 describes a playable phone site and unchecked-on-phone items. It does not use one of the requested stage words for either name |
| STARC repository visibility | The GitHub repository object says `private`. S4 and S5 were fetched without authentication. This file cites both |
| Pages bundle identity | S5 is whatever `index.html` linked on 2026-12-02 (`index-BDuRbMRt.js`). The HTML does not name a git SHA |
