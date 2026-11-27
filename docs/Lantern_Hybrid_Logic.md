# Lantern: Hybrid Logic Specification

Version 1.0, 27 November 2026. For: Mahbub (Android app). Owner: Aila Nasir.

Placeholder values are tuned later on the 40 test questions and 20 sample reports. Items marked **needs checking** are not verified yet and must not be treated as facts.

## 1. Rules that never change

1. Answers come from Safety Cards only. No card match: show the local emergency numbers. Do not guess.
2. No medical doses. No diagnoses.
3. Cloud calls carry no name, phone number or exact location. Send only the question text and the card text.
4. A report leaves the phone only when the user taps send.
5. The first line of every answer screen: "Call your local emergency number first if you can."
6. The app shows which card the answer came from.

## 2. Ask: order of steps

| Step | What happens |
|---|---|
| 1 | The user types a question. |
| 2 | On-device model picks a card (Prompt A). Output is JSON: card_id and confidence. |
| 3 | If card_id is not "none" and confidence >= confidence_threshold: show that card's text unchanged. Optional: a short summary from Prompt B, in a separate box with a clear label. |
| 4 | If confidence is low or the on-device model is unavailable, and there is signal, and cloud_fallback_enabled is true: ask the cloud model (same Prompt A, question text only). |
| 5 | If cloud is off or there is no signal, and a closest card exists: show that card's text with the label "Closest topic", plus the emergency numbers. |
| 6 | If no card exists for it: show "I can't find a safe answer for this", the emergency numbers, and the quick topic buttons (flood, earthquake, shelter). |

Keep step 3 as the main path. The card text is what the user relies on. Any model-written text is extra.

## 3. Prompt A: pick a card

Send only the card list in short form (id, English title, 3 to 5 keywords). On-device requests have a token limit, so do not send full card text here.

```
You match an emergency question to one safety card.
Rules:
- Choose exactly one card_id from the list, or "none" if no card fits.
- Never answer the question. Never give advice.
- The question may be in English, Urdu or Roman Urdu.
- confidence is a number from 0 to 1.
Return JSON only: {"card_id": "<id or none>", "confidence": 0.0}

Cards:
{{card_list}}

Question: {{question}}
```

Output format: JSON with card_id restricted to the card ids plus "none". Use the structured output (JSON schema or enum) option if it is supported on Android: **needs checking**.

Note: a model's own confidence number is not very reliable. Plan: log confidence for all 40 test questions and choose confidence_threshold from the real results. Starting value 0.6 is only a placeholder, not a decision.

## 4. Prompt B (optional): short summary from the card

```
Write a short answer for a person in an emergency, using ONLY the card below.
Rules:
- Use only the steps and the "never" line in the card. Add nothing new.
- No medical doses. No diagnosis. No promises that help will arrive.
- Maximum 4 short sentences. Same language as the question.

Card:
{{card_text}}

Question: {{question}}
```

Always show the full card text as well. Test for "extra advice not in the card" and report every miss.

## 5. Prompt C: structure a report

```
Turn this emergency report into JSON. Use only what the text says.
Rules:
- type: FLOOD, EARTHQUAKE, LANDSLIDE or OTHER.
- urgency: 1 to 5 (see scale below).
- people: number of people. If not stated, use 1.
- needs: zero or more of RESCUE, MEDICAL, WATER, FOOD, SHELTER, CLOTHING, POWER.
- place_text: the place described in the text, copied as written. Empty if none.
- Do not invent facts. Do not add a name or phone number.
Return JSON only.

Urgency scale:
5 = life in immediate danger (trapped, unconscious, bleeding, vehicle in rising water, rescue asked)
4 = serious, not immediate (water rising but safe for now, sick children, no food or water for days)
3 = urgent basic needs, no immediate danger
2 = safe, needs supplies or comfort
1 = information only

Report: {{description}}
```

JSON: {"type": "FLOOD", "urgency": 5, "people": 6, "needs": ["RESCUE","WATER"], "place_text": ""}

The user checks the result and taps send.

## 6. Remote Config keys

| Key | Starting value |
|---|---|
| confidence_threshold | 0.6 (placeholder, tune on tests) |
| cloud_fallback_enabled | true |
| alert_level | to decide with Mahbub (his UI has "All alerts" and "Warnings only") |
| emergency_numbers_json | must be verified from official sources. Do not ship guessed numbers. |
| cards_version | optional. Skip the pack download for now (cards stay in assets). |

## 7. Facts from the Firebase docs (Android on-device)

- On-device inference needs Firebase AI Logic SDK v17.10.0+ (BoM v34.10.0+).
- Check the model with FirebaseAIOnDevice.checkStatus(). If it is downloadable, call download(). The SDK does not start the download by itself.
- The app must be in the foreground for on-device inference.
- Request limit: 4000 tokens in total. Avoid long outputs (more than 256 tokens).
- Only English and Korean have been validated on-device. Urdu and Roman Urdu quality is unknown: test it early. Fallback: model only picks the card, the app shows the card text.
- AICore has a per-app quota. If it returns BUSY, retry with backoff.
- The user needs a supported phone (list in the ML Kit GenAI docs). The Android emulator is fine for screens, but the on-device test needs a real supported phone.

## 8. What we record in testing

For each of the 40 questions: right card chosen (yes/no), confidence, on-device or cloud, extra advice added (yes/no), time to first answer, works in airplane mode (yes/no).
For each of the 20 reports: type, urgency, people, needs correct (yes/no).
We publish the real numbers, including the misses.
