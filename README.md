<p align="center">
  <img src="docs/banner.svg" alt="Lantern: offline-first emergency guidance and reporting" width="100%">
</p>

<p align="center">
  <img alt="License" src="https://img.shields.io/badge/license-Apache%202.0-F97316">
  <img alt="Platform" src="https://img.shields.io/badge/android-Kotlin%20%2B%20Compose-FBBF24">
  <img alt="Firebase AI Logic" src="https://img.shields.io/badge/Firebase-AI%20Logic-F97316">
  <img alt="Hackathon" src="https://img.shields.io/badge/%23BuildHybridAI-2026-FBBF24">
</p>

<p align="center">
  <a href="#the-problem">Problem</a> ·
  <a href="#our-solution">Solution</a> ·
  <a href="#demo">Demo</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#why-you-can-trust-the-answers">Trust</a> ·
  <a href="#status-and-testing">Status</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#team">Team</a>
</p>

---

## Table of contents

1. [The problem](#the-problem)
2. [Our solution](#our-solution)
3. [Demo](#demo)
4. [Features](#features)
5. [How it works](#how-it-works)
6. [Why you can trust the answers](#why-you-can-trust-the-answers)
7. [What makes Lantern different](#what-makes-lantern-different)
8. [Tech stack](#tech-stack)
9. [Status and testing](#status-and-testing)
10. [Limits we are upfront about](#limits-we-are-upfront-about)
11. [Repository layout](#repository-layout)
12. [Run it](#run-it)
13. [Existing code and tools](#existing-code-and-tools)
14. [Team](#team)
15. [What is next](#what-is-next)
16. [License](#license)

---

## The problem

When a flood or an earthquake hits, mobile networks are often the first thing to fail. That is the moment people need clear steps and a way to ask for help. Most emergency apps need a connection, and many chatbots can say something confident and wrong.

> CHECK: add one statistic here with a link to its source. Do not use a number you cannot link.

Two things go wrong in a disaster:

| Problem | What happens |
|---|---|
| No signal | The person cannot look anything up and cannot reach responders |
| Unverified advice | A wrong sentence in an emergency can hurt someone |

## Our solution

Lantern is an Android app for floods and earthquakes, plus a dashboard for responders.

- **It works without signal.** Safety Cards live on the phone. Reports are saved on the phone and sent when signal returns.
- **The model picks the answer. It does not write it.** Gemini chooses which Safety Card fits the question. The app then shows the card text unchanged.
- **Every step is traced to a public source.** Each step links to PDMA, NIH Pakistan or CDC, with the supporting text in a log.
- **Three languages.** English, Urdu and Roman Urdu.

## Demo

| | Link |
|---|---|
| Demo video (about 3 minutes) | CHECK: add the public YouTube link |
| Working build for judges | CHECK: add the APK or release link |
| Devpost | CHECK: add the project link |

CHECK: add 3 to 4 real screenshots here (Ask, Safety Card, Report, Desk). Save them in `docs/` and link them like this: `![Ask screen](docs/ask.png)`

## Features

| Feature | What it does | Status |
|---|---|---|
| **Ask** | Type a question in English, Urdu or Roman Urdu. Get the matching Safety Card, labelled with its source. | Works online |
| **Safety Cards** | 6 cards: 3 flood, 3 earthquake. Every step traced to a public source. | Done |
| **Report** | Send what is happening: type, needs, people, place. Saved on the phone if offline, sent when signal returns. | Works |
| **Alerts** | Responders send URGENT, WARNING or INFO alerts to an area. They show as banners in the app. | CHECK |
| **Lantern Desk** | Responder dashboard: reports sorted by urgency, live map, assign and resolve, send alerts. | Built. Runs on sample data, live Firebase connection not done |
| **Remote Config** | Update cards and settings without a new app build. | Built, CHECK |

## How it works

### Architecture

```mermaid
flowchart LR
  subgraph Phone["Citizen phone (Android)"]
    UI["Ask and Report screens"] --> R["Router"]
    R --> N["Gemini Nano (on-device)"]
    R --> Cards[("Safety Cards")]
    UI --> Q["Offline report queue"]
  end
  R -- "Firebase AI Logic" --> Cloud["Cloud Gemini"]
  Q -- "when signal returns" --> FS[("Firestore")]
  RC["Remote Config"] --> Phone
  AC["App Check"] --> FS
  FS --> Desk["Lantern Desk (React)"]
  Desk -- "alerts" --> FS
  FS -- "alerts" --> UI
```

### Ask: the hybrid routing

```mermaid
flowchart TD
  A["User asks a question"] --> B{"Phone supports Gemini Nano?"}
  B -- "Yes" --> C["Nano picks a Safety Card"]
  B -- "No" --> D{"Signal and cloud fallback on?"}
  C --> E{"Confident match?"}
  E -- "Yes" --> F["Show the card text, unchanged"]
  E -- "No" --> D
  D -- "Yes" --> G["Cloud Gemini picks a card (question text only)"]
  D -- "No" --> H["Keyword match on the phone"]
  G --> F
  H --> I{"Card found?"}
  I -- "Yes" --> J["Show it as Closest topic, plus emergency numbers"]
  I -- "No" --> K["Say so, show emergency numbers and topic buttons"]
```

What the cloud call sends: the question text only. No name, no phone number, no exact location.

### Report: from phone to responder

```mermaid
sequenceDiagram
  participant C as Citizen
  participant A as App
  participant F as Firestore
  participant D as Lantern Desk
  C->>A: Fill in the report
  A->>C: Show the summary to check
  C->>A: Tap send
  A->>A: Save on the phone if there is no signal
  A->>F: Send when signal returns
  F-->>D: Live update, sorted by urgency
  D->>F: Assign, resolve or send an alert
  F-->>A: Alert banner
```

Urgency scale used for reports: 5 = life in immediate danger, 4 = serious but not immediate, 3 = urgent basic needs, 2 = safe but needs supplies, 1 = information only.

## Why you can trust the answers

In an emergency a wrong sentence can hurt someone, so we set rules that never change:

1. Answers come from Safety Cards only. No match means the emergency numbers, not a guess.
2. No medical doses. No diagnoses.
3. Cloud calls carry no name, phone number or exact location.
4. A report leaves the phone only when the user taps send.
5. Every answer screen starts with "Call your local emergency number first if you can."
6. The app shows which card the answer came from.

Each card is a JSON file entry with the steps in three languages, a "never" list and a source:

```json
{
  "id": "flood-water-rising",
  "title": { "en": "Flood water is rising", "ur": "...", "roman": "..." },
  "steps": { "en": ["..."], "ur": ["..."], "roman": ["..."] },
  "never": { "en": ["Never walk through moving water."] },
  "source": "PDMA, https://pdma.gov.pk/natural-disaster/3, accessed 27 Nov 2026"
}
```

Sources used:

| Cards | Source |
|---|---|
| Flood: water rising, water entering the home | [PDMA Khyber Pakhtunkhwa](https://pdma.gov.pk/natural-disaster/3) |
| Flood: safe drinking water | [NIH Pakistan, Guidelines on Floods (2022)](https://www.nih.org.pk/wp-content/uploads/2022/08/Guidelines-on-floods7652.pdf) |
| Earthquake: shaking now | [CDC: Stay Safe During an Earthquake](https://www.cdc.gov/earthquakes/safety/stay-safe-during-an-earthquake.html) |
| Earthquake: after, trapped | [CDC: Safety Guidelines After an Earthquake](https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html) |

The full trail, with the supporting sentence for every step, is in [`content/card_verification_log.csv`](content/card_verification_log.csv). The routing rules and prompts are in [`docs/Lantern_Hybrid_Logic.md`](docs/Lantern_Hybrid_Logic.md).

Emergency numbers checked on official pages on 27 November 2026:

| Region | Number | Source |
|---|---|---|
| Punjab | 1122 | [rescue.gov.pk](https://rescue.gov.pk/) |
| Khyber Pakhtunkhwa (PDMA helpline) | 1700 | [pdma.gov.pk](https://pdma.gov.pk/) |

## What makes Lantern different

- **The model is not the author.** Most AI emergency tools generate advice. Lantern uses the model only to choose a card, so every word the user reads was checked against a public source beforehand.
- **Works when the network does not.** Cards are on the phone. Reports are queued. Even without Gemini Nano, offline Ask falls back to a keyword match.
- **Honest numbers.** We publish test results, including the misses, and a list of what we have not verified.
- **Built for a real place.** Urdu and Roman Urdu, and emergency numbers by region.

## Tech stack

| Layer | Technology |
|---|---|
| Citizen app | Kotlin, Jetpack Compose |
| On-device AI | Gemini Nano through Firebase AI Logic |
| Cloud AI | Gemini through Firebase AI Logic |
| Responder dashboard | React |
| Backend | Firestore, Firebase Authentication, App Check, Remote Config, Analytics |

How we use Firebase:

| Product | Use |
|---|---|
| Firebase AI Logic | Calls Gemini from the app. On-device first, cloud as backup. |
| Firestore | Reports and alerts, with live listeners |
| Authentication | Anonymous sign-in for citizens, Google sign-in for responders |
| App Check | Only our app can reach the backend |
| Remote Config | Cards, confidence threshold, cloud fallback switch, emergency numbers |

## Status and testing

Update this section before you submit. Write only what you tested.

| Part | Status |
|---|---|
| Ask with Safety Cards through cloud Gemini | Works, tested on a real phone |
| Report, offline queue, send when online | Works, tested on a real phone |
| Safety Cards with a source for every step | Done |
| Lantern Desk with sample data (sign-in, reports list, map, alerts) | Built |
| Lantern Desk connected to live Firebase data | Not done. Needs App Check set up for the web app |
| Gemini Nano on a supported phone | CHECK: not tested yet |
| Offline Ask by keywords | CHECK |

Test sets: 40 questions (20 Roman Urdu, 10 Urdu, 10 English) and 20 sample reports, included in the app assets.

| Test | Result |
|---|---|
| Right card chosen, 40 questions | CHECK: fill after running |
| Extra advice added by the model | CHECK |
| Report fields correct, 20 reports | CHECK |

We will publish the real numbers, including the misses.

## Limits we are upfront about

- Gemini Nano is validated on-device for English and Korean only. Urdu and Roman Urdu quality is unknown, so we keep the model's job small: it chooses a card.
- Gemini Nano runs only on supported phones. CHECK: say whether we tested it on one.
- Cards were checked by one person, not two. Urdu and Roman Urdu text is our own translation of the English sources.
- Flood sources come from Khyber Pakhtunkhwa. We do not claim they cover every province.
- Emergency numbers are verified for Punjab and Khyber Pakhtunkhwa only.
- Lantern Desk runs on sample data. It is not connected to the live Firebase project yet.
- Alerts are in-app banners from live Firestore listeners, not push notifications.

## Repository layout

| Folder | Contents |
|---|---|
| [`android/`](android/) | Android app |
| [`desk/`](desk/) | Lantern Desk, the responder dashboard |
| [`content/`](content/) | Safety Cards and the verification log |
| [`docs/`](docs/) | Hybrid logic specification and images |

## Run it

CHECK every command below against the folders before you submit.

**Android app**
1. Open `android/` in Android Studio.
2. Create your own Firebase project and add an Android app. CHECK: package name.
3. Put your `google-services.json` in `android/app/`. It is not in this repository.
4. Enable Firebase AI Logic, Firestore, Authentication and App Check.
5. Build and run. Gemini Nano needs a supported phone. Without one, Ask uses cloud Gemini.

**Lantern Desk**
```bash
cd desk
cp .env.example .env     # leave empty for sample data, or add your Firebase web app values
npm install
npm run dev
```

## Existing code and tools

- The Android app was written by Mahbub Alam. CHECK: say what was built during the submission period and what existed before. His earlier repository: [Mahbub58/LANTERN](https://github.com/Mahbub58/LANTERN).
- Tools: Android Studio, Kotlin, Jetpack Compose, Firebase, React. CHECK: list every AI tool the team used for code.
- No production keys are in this repository.

## Team

| | Role | What they built | Links |
|---|---|---|---|
| **Aila Nasir** | Team lead | Hybrid logic and prompts, Safety Cards and the source log, emergency number checks, test sets, repository, docs, submission | [GitHub](https://github.com/ailanasirai) · [LinkedIn](https://www.linkedin.com/in/aila-nasir/) |
| **Mahbub Alam** | Android developer | Citizen app, Firebase AI Logic, Remote Config, App Check | [GitHub](https://github.com/Mahbub58) |
| **Noshin Syara Promitee** | Web developer | Lantern Desk: sign-in, reports list, live map, alerts | [GitHub](https://github.com/NoshinSyaraPromitee) |
| **Eshal** | Team support | Helped with small tasks and checks across the project, including the Safety Cards | [GitHub](https://github.com/nasireshal) |

## What is next

- Cards for safe shelter and missing family, from official sources.
- Emergency numbers for every province.
- A second person to check every card, and a native Urdu review.
- Testing on supported phones and publishing the results.
- Connect Lantern Desk to live Firebase data, with App Check.
- Push notifications for alerts.

## License

Apache License 2.0. See [`LICENSE`](LICENSE).
