# J.A.R.V.I.S. // Autonomous Sci-Fi HUD Voice Assistant

A full-screen, futuristic sci-fi voice assistant web HUD inspired by Stark Industries' J.A.R.V.I.S., engineered with **Vite**, **React**, **Tailwind CSS**, **Three.js**, and **Web Audio API**.

---

## ⚡ Core Features

### 1. Hands-Free Wake Word Detection ("Hey Jarvis" / "Jarvis")
- **Continuous Client-Side Phrase Matching**: Runs natively in the browser without heavy model overhead, listening for `"Hey Jarvis"`, `"Jarvis"`, or `"Ok Jarvis"`.
- **Immediate Response & Wake Chime**: Plays an iconic 3-tone Stark Industries chime (`D5 -> A5 -> D6`), instantly activates the Arc-Reactor visualizer, and begins capturing the command.
- **Combined Utterance Extraction**: If you say *"Hey Jarvis what's the weather today?"*, it automatically strips the wake word prefix and dispatches the command without pause.
- **Battery-Aware Power Profiles (`navigator.getBattery`)**:
  - `⚡ WAKE: ON POWER` (Default): Automatically enables wake-word listening when your Mac is charging/plugged in, and pauses on battery to conserve power.
  - `🌐 WAKE: ALWAYS ON`: Keeps wake-word detection active at all times.
  - `⛔ WAKE: DISABLED`: Manual push-to-talk only.
- **Background Tab & Unfocused Support**:
  - Active audio keep-alive pipeline ensures the browser does not throttle or suspend audio capture when switched to other applications.
  - Throttles Three.js WebGL rendering loop when `document.hidden` is true, dropping GPU usage to 0% in the background.
  - Sends macOS desktop notifications when wake word is detected while working in other apps.
- **Global Hotkeys**:
  - **`Option + Space`**: Quick Mac launcher hotkey to talk to Jarvis.
  - **`Cmd + Shift + J`** / **`Ctrl + Shift + J`**: Global voice trigger.
  - **`Spacebar`**: Push-to-talk toggle when window is focused.

### 2. 3D Holographic Arc-Reactor Visualizer
- **Three.js Core & Concentric Rings**: Built with counter-rotating segmented rings, slotted stator brackets, tick-mark radials, dynamic line waveform loops, orbiting data nodes, and an icosahedron quantum wireframe core.
- **Audio Reactivity (Web Audio API AnalyserNode)**:
  - **Microphone Input (Listening)**: Pulses dynamically to user vocal amplitude and frequencies without feedback loops.
  - **TTS Output (Speaking)**: Modulates ring rotation speeds, core glow scale, and waveform vertices during British vocal speech playback.
  - **State Morphing**: Real-time material and lighting color shifts across `idle` (deep cyan breathing), `listening` (reactive white-cyan), `processing` (quantum amber pulse), and `speaking` (vocal resonance).

### 3. Speech-to-Text (STT) & Push-to-Talk
- Continuous speech transcription via `webkitSpeechRecognition` / `SpeechRecognition`.
- Live subtitle transcriptions across the bottom displaying interim spoken words with live status indicators.
- **Silence Auto-Dispatch**: Automatically transmits query upon pause in speech (configurable debounce).

### 4. Neural Backend Integration (n8n Webhook)
- Transmits payload on silence or submission:
  ```json
  {
    "query": "<user_speech_transcript>",
    "sessionId": "jarvis-web"
  }
  ```
- Endpoint: the browser posts to **`/api/jarvis-command`** (`api/jarvis-command.js`), a same-origin
  proxy on the app server. It forwards the body unchanged to n8n, adds the `X-Jarvis-Key` header,
  and streams n8n's reply back as-is. The webhook URL and secret never reach the browser.
  - Server environment variables (Vercel → Settings → Environment Variables, or `.env` locally):
    - `JARVIS_WEBHOOK_URL`: the n8n webhook, e.g. `https://<your-n8n>/webhook/jarvis-command`
      (or the `jarvis-command-stream` test endpoint).
    - `JARVIS_WEBHOOK_SECRET`: the value n8n expects in `X-Jarvis-Key`.
    - Optional `JARVIS_ALLOWED_ORIGINS`: extra origins allowed to call the proxy.
    - Never prefix these with `VITE_`: `VITE_` variables are bundled into the public client.
  - The proxy only accepts same-origin POSTs, rate-limits each IP to 30 requests/minute (per server
    instance), cancels the n8n call when the browser disconnects (e.g. you interrupt Jarvis), and
    never relays n8n error bodies. If n8n rejects the key or can't be reached, Jarvis says
    "I can't reach my systems, sir."
  - `isAuthorizedOwner`, `speaker` and `speakerConfidence` are set by the app from voice
    identification and pass through untouched.
- **Streaming replies** (n8n "streaming" response mode): newline-delimited JSON events (`begin` / `item` / `end` / `error`). The `content` of each `item` is joined in order, shown on screen as it arrives, and spoken sentence by sentence, so speech starts before the full reply exists. An `error` line speaks a short failure message.
- **Legacy replies**: an `application/json` body like `{"output": "..."}` still works (as do `response`, `message`, `text` or a raw string). The body is checked too, so a stream sent as `application/json` is still read as a stream.
- Leading directives (`PLAY_YOUTUBE: <id>`, `PLAY_YOUTUBE_PLAYLIST: <id>`, `PAUSE_YOUTUBE`, `RESUME_YOUTUBE`, `STOP_YOUTUBE`, `NEXT_YOUTUBE`, `PREV_YOUTUBE`, `SET_VOLUME: <0-100>`) run as soon as they're complete and are never spoken. `<short pause>` tags become pauses, not words.
- A new command (wake word, barge-in, Space or the orb) cancels the request in flight, stops the audio and clears the queued sentences.
- The console logs `firstChunk`, `firstText` and `total` time for each request, plus time to first audio.

### 5. Text-to-Speech (TTS) Engine
- Prioritizes British voices: `en-GB-RyanNeural` (Microsoft Edge Natural Voice), `Google UK English Male`, `Daniel`, and `en-GB` variants.
- Routes synthesized voice cadences into the Web Audio `AnalyserNode` to drive real-time visualizer oscillations during vocal playback.

**Stop, at any step:** the red **Stop** button (under the reactor and in the conversation panel;
on phones it replaces the type button) or **Esc** cancels whatever Jarvis is doing: listening
(what was heard is thrown away, even mid-transcription), thinking (the n8n request is cancelled),
talking (voice and queued sentences cut), a ringing timer and the follow-up window. No reply;
the wake word still works. Saying **"stop"** does the same when it's the whole sentence ("stop",
"Jarvis, stop", "cancel", "never mind", "be quiet", "enough"...): handled on the device, never
sent to n8n. Longer requests like "stop the music" still go to n8n. While he's talking, start with
"hey Jarvis" ("Hey Jarvis, stop"); while he's thinking, plain "Jarvis, stop" works. Music isn't
stopped by Stop. On Android with "release mic while speaking" on, the mic is closed while he
answers, so use the button there.

**While thinking:** Jarvis no longer says "One moment, sir" (it had to finish before the real
answer could start). If a reply isn't playing after 0.6 s, a soft low pulsing tone fades in and is
cut the instant his first word plays, so it never delays the answer; quick replies skip it.
Settings → **While thinking** switches between the soft tone and silent (the reactor's amber
"thinking" glow shows either way), with a 3-second preview.

### 6. Server-Side Login
- The passcode is checked **on the server** (`api/auth.js`) against `JARVIS_LOGIN_PASSWORD`, using scrypt
  (deliberately slow) and a constant-time comparison. Nothing secret is in the browser code.
- **Lockout:** 5 wrong passcodes from one IP within 15 minutes lock that IP for 15 minutes; 20 failures from
  all IPs within an hour lock new logins for 15 minutes. Devices already logged in keep working.
- A successful login sets an **HttpOnly, Secure, SameSite=Strict** cookie (`__Host-jarvis_session`), signed
  with `JARVIS_SESSION_SECRET`. It lasts **30 days and renews itself** whenever it's used (at most every
  12 hours), so an always-on device stays logged in indefinitely.
- `/api/jarvis-command`, `/api/tts` and `/api/voice-lab` answer **401** without a valid session; the app then
  shows the login screen.
- The lock button in the top bar logs this device out. To log **every** device out, change
  `JARVIS_SESSION_SECRET` (or the password) and redeploy.
- Because the cookie is `Secure`, logging in needs HTTPS (or `localhost` during development).

| Server env var (never `VITE_`) | Value |
|---|---|
| `JARVIS_LOGIN_PASSWORD` | The passcode you type on the login screen |
| `JARVIS_SESSION_SECRET` | A random string of at least 32 characters, e.g. from `openssl rand -base64 32` |

If either is missing (or the secret is shorter than 32 characters), nobody can log in and the login
screen says what to set.

---

## 🚀 Quickstart

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview build
npm run preview
```

---

## 🗣️ Voice ID (speaker recognition)

Jarvis tells the owner apart from guests by voice, so n8n's `isAuthorizedOwner` reflects who actually spoke.

- **Model:** WeSpeaker CAM++ (VoxCeleb), a neural speaker-verification model producing 512-dim voiceprints.
  It runs **on the device** with onnxruntime-web (WebAssembly); voice audio never leaves the browser. The
  29 MB model is downloaded once from Hugging Face, checked against a pinned SHA-256, and cached.
- **Audio:** while unlocked, the mic is buffered in memory (last 15 s), so the words right after
  "Hey Jarvis" are captured. Stretches where Jarvis is speaking (plus a short tail) are left out.
- **Owner has to be verified.** Once an owner is enrolled, a voice command counts as the owner's only if it
  scores **≥ 0.50** against the owner's voiceprint. Too little speech, a weaker match, or the model being
  unavailable all mean **guest**. Typed commands count as the owner (the device is logged in). Until an owner
  is enrolled, voice ID is inactive and everything counts as the owner.
- **Enroll:** HUD → VOICE ID → *Start enrollment*: read 5 phrases (~40 s) on the device and spot you normally
  use. A phrase that doesn't match the others is re-recorded. *Test my voice* shows your live score.
- **Owner-only mode:** voice commands not verified as the owner aren't sent to n8n; Jarvis politely declines.
- **Guests are remembered without registering.** A clearly new voice (≥ 1.5 s of speech) becomes a guest
  profile. **During their visit** (3 minutes between commands), their follow-ups keep teaching their voiceprint
  (up to 12 samples), even ones that match only moderately (≥ 0.35, as long as it isn't the owner), so one
  short first sentence becomes a solid voiceprint before they leave. With room-level background noise this
  took next-visit recognition from 3/8 (single sample) to 7/8.
- **Names:** "My name is Sarah", "Call me Sarah", or "(Hi Jarvis,) I'm Sarah" at the start of a sentence name
  the guest, and Jarvis confirms: "Lovely to meet you, Sarah. I'll remember your voice." Phrases like "I'm
  hungry" or "I'm not sure" are ignored. The owner can say "Jarvis, meet my sister Sarah": the next new voice
  within 2 minutes gets that name. Deliberately chosen names are never overwritten.
- **Duplicates merge:** two guest profiles that sound like the same person (similarity ≥ 0.60; different people
  measured ≤ 0.20) are merged automatically, keeping the given name. VOICE ID also has "Same person as…" to merge
  by hand.
- **Facts about guests** are stored by the n8n agent (long-term memory tagged `[User: <name>]`), keyed by the
  `speaker` name voice ID sends, so they come back whenever the voice is recognized.
- Profiles keep their enrollment samples, plus a few recent high-confidence matches, so they adapt without
  drifting toward someone else.
- **Accuracy (measured):** LibriSpeech, 10 speakers, 5-phrase enrollment: 2–3 s commands identified correctly
  86/87; no strangers accepted at the threshold; 1–2% of owner commands fall back to guest. In Chrome with a
  simulated mic: owner scored 0.83–0.88, strangers 0.08–0.37. A phone mic in a room scores lower than clean
  speech, which is why anything uncertain is treated as a guest.
- Voiceprints are stored per device (localStorage), so enroll on each device you use.
- **Interruptions & echo:** while Jarvis talks, speech that is mostly his own words (fuzzy-matched, so
  mishearings like "1 mom sure" for "One moment, sir" count) is ignored. Interrupting needs a stop word
  ("stop", "wait", "Jarvis"...) or a finished phrase of 3+ words; partial guesses alone never interrupt.
  VOICE ID → *Recent listening events* shows each ignored echo, interruption and voice ID decision.

---

## 👂 Built-in Listening (wake word for Android / Fully Kiosk)

The browser's speech recognizer doesn't exist in Android WebView (Fully Kiosk), and in Chrome on
some phones it hears only silence while voice ID holds the microphone. The **built-in engine**
(the default) avoids both: one shared mic stream does everything.

1. **"Hey Jarvis" is detected on the device** with the openWakeWord models in
   `public/models/wakeword/` (melspectrogram → embedding → `hey_jarvis_v0.1`), run with
   onnxruntime-web. No audio leaves the device while waiting. The models are from
   openWakeWord v0.5.1 and licensed **CC BY-NC-SA 4.0** (non-commercial use only).

   **Plain "Jarvis" works too.** The model was trained on "hey Jarvis", and on its own it
   catches "Jarvis, turn on the lights" rarely. So whenever you start talking after a pause, a
   second detector hears a short recorded "hey" (`hey_prompt.wav`) and then you, for 2.5 s, at
   the same 0.8 threshold. On 10 synthetic voices in a 10-minute test stream this caught every
   "Jarvis…" phrase (9/9 each), while everyday sentences never triggered. Words that sound
   alike at the start of a sentence ("jars", "Travis", "harvest") can trigger it, so a wake from
   this path stays silent (no chime, not shown as listening) until the transcript confirms it
   starts with "Jarvis"; otherwise it's dropped (it shows in the event log as "Not Jarvis").
   With live transcription the confirmation comes within about half a second; in upload mode
   the command simply runs once its transcript starts with "Jarvis". "Hey Jarvis" still reacts
   instantly.
2. **The command is recorded from the same stream.** That includes the last ~2 s, so "Hey Jarvis,
   what's the weather?" said in one breath is kept whole. Recording stops after ~0.9 s of silence.
3. **The command is transcribed by Deepgram Nova-3** through `POST /api/transcribe` (same-origin,
   40/min, login required). The key stays server-side: set `DEEPGRAM_API_KEY` in Vercel →
   Settings → Environment Variables. This is the same key the Voice Lab uses. A command costs
   about $0.0004.

**Live transcription (default):** while you talk, the audio streams to Deepgram **Flux**, a model
built for voice assistants. Flux transcribes as you speak and decides when you've finished your
sentence from the words and the delivery, not only from silence, so the text is ready right
away. The browser connects with a 30-second token from `POST /api/stt-token` (same-origin,
60/min, login required), and the API key never leaves the server. If live transcription isn't
available, the app records and uploads to `/api/transcribe` as before. The key needs the
**Member** role or higher to issue tokens. You can turn live transcription off under
**VOICE ID → LISTENING ENGINE**.

**Conversation flow**, modelled on Alexa Follow-Up Mode and Google Continued Conversation:
- After a reply, Jarvis keeps listening without the wake word for **6 s if he asked you
  something, otherwise 3 s**. The window counts until you *start* talking, so it never cuts you
  off mid-sentence.
- A cyan "STILL LISTENING" ring counts down on screen. A soft falling two-note tone plays when the
  window closes; after that, say "hey Jarvis" again.
- Only the person who started the conversation can follow up without the wake word. Voice ID
  checks each follow-up, so friends talking nearby aren't answered. Anyone can still say
  "hey Jarvis". If voice ID isn't sure who's speaking, the follow-up is accepted.
- "Thanks", "that's all", "never mind", "I'm good" and similar replies end the conversation.
- Each reply's timing (voice ID, first text from n8n, first audio) and how soon your words were
  transcribed show up in **VOICE ID → Recent listening events**.

Switch engines under **VOICE ID → LISTENING ENGINE**. The panel shows a live wake-word score
meter (trigger at 0.8), detections, transcriptions and errors. If the models can't load or
`DEEPGRAM_API_KEY` is missing, the app falls back to the browser recognizer.

---

## 🧭 HUD Layout

**Widgets you can arrange.** The clock, weather, calendar, now playing, System and conversation
cards are widgets. Tap **Layout** (grid icon) in the top bar to arrange them; **Done** or Esc
finishes. The layout is saved on that device (browser storage), so a kiosk TV and a laptop can
each have their own.
- **Wide screens (1024 px and up):** drag a widget to move it, or drag **any corner or edge** to
  resize it (the opposite side stays put; both snap to an 8 px grid and stay on screen), or focus
  it and use the arrow keys (Shift + arrows resize).
  - **–** minimises a widget into the **dock**, a row of icons at the bottom centre that's always
    visible. Tap an icon to bring the widget back.
  - **✕** removes it from the screen. Add it back from **Add widgets**.
  - **Reset** restores the default layout. If the window size changes,
  widgets on the right stay anchored to the right edge and positions and heights scale with the
  height, so columns stay in order. Widgets may overlap; the last one you moved is on top.
- **Phones and tablets (under 1024 px):** the first screen is the voice view (reactor,
  subtitles, tap to talk). Scroll down for the widgets (**At a glance**). In layout mode each one
  gets up / down / minimise / remove buttons, and minimised widgets wait as chips at the top of
  the stack. The conversation lives in the subtitles and **Logs** here, so it isn't in the stack.

**Widget library** (layout mode → **Add widgets**): every widget with a description, showing
whether it's on screen, minimised (Restore) or available (Add). New widgets are placed in free
space, avoiding the reactor's core. Settings for the widgets below are saved per device (⚙ in
the widget):
- **Camera:** a snapshot from one camera via `/api/camera`, with its caption. It refreshes every
  minute, and ⤢ shows it on the big screen. Set the camera name in ⚙.
- **Quick commands:** one-tap buttons that send a command to Jarvis. Edit the list in ⚙.
- **World clocks:** times in chosen cities, marked "tomorrow" or "yesterday" where it differs.
- **Air & UV:** US AQI, PM2.5, ozone and the UV index now and today's max (Open-Meteo, no key).
- **Sun & moon:** sunrise, sunset, golden hour, daylight (and its change since yesterday), and
  the moon phase with how much is lit.
- **Week ahead:** the next 7 days from the calendars chosen in the calendar card.
- **Countdown:** days until a date you pick.
- **Note:** a sticky note saved on the device.
- **Audio:** a live spectrum of the mic and Jarvis's voice.
- **Headlines:** top stories from sources you tick: NPR, BBC, NY Times, Guardian, Ars Technica,
  The Verge, Hacker News, ESPN and KSL. Feeds are fetched by `/api/news`, from that fixed list only.
- **Markets:** stocks, indexes and crypto (`^GSPC`, `^IXIC`, `AAPL`, `BTC-USD`…) via
  `/api/markets` (Yahoo Finance chart data, no key, may be delayed).
- **Sports:** your teams' record, the live score or last result, and the next game (ESPN's
  public data via `/api/sports`). Pick the league and team from lists.
- **Commute:** drive time from the device's location to an address. `/api/commute` uses
  OpenStreetMap (Nominatim + OSRM, no traffic) unless `GOOGLE_MAPS_API_KEY` is set (Google
  Routes API, live traffic).
- **Photo frame:** a cross-fading slideshow of free photos of a topic (Openverse), or your own
  album from the n8n `photos` feed.
- **Shopping list, Reminders, Smart home, Deliveries, Doorbell log, Portfolio, Usage:** your own
  data from n8n (below). Portfolio is read-only and shows percentages only: total gain since
  purchase, cash share, and the top holdings by weight with their gain. `totalGainPct` is labelled
  "Unrealized (current holdings)": it excludes sold positions and dividends. Today's change
  (`dayChangePct`) shows under it and next to each symbol, green or red.
- **Shopping list:** items to get first; checked items go under a collapsible **Pantry** divider
  (collapsed by default), greyed and struck through. Tap a pantry item to put it back on the
  list, or its bin to delete it (used up, won't rebuy). After adding, n8n's `result` shows as
  a toast: `moved_from_pantry` → "Moved back from pantry", `already_on_list` → "Already on the list".
- **Usage:** this month's estimated cost (large), today's runs and cost, and a 14-day sparkline
  of runs. The cost is an estimate covering Jarvis conversations only; n8n's `note` is the tooltip.

### Widget feeds (n8n)

These widgets read from n8n through `/api/feed?name=<feed>`. That route needs a login, accepts
same-origin requests only, and is limited to 60 reads and 30 actions a minute. The server adds
`X-Jarvis-Key: JARVIS_WEBHOOK_SECRET`. Point it at **one** webhook with `JARVIS_FEEDS_URL`, which
is called with `?feed=shopping|tasks|home|deliveries|doorbell|photos|portfolio|usage`, or set
`JARVIS_FEED_<NAME>_URL` for each feed. A feed whose URL isn't set shows "Not connected yet".

GET returns JSON (n8n item arrays work too):

| Feed | Response | Actions the HUD POSTs |
| --- | --- | --- |
| `shopping` | `{ items: [{ id, name, qty?, checked?, addedBy?, addedByOwner? }] }` | `{action:"check", id, checked}` (checked:false = back from the pantry), `{action:"add", name}`, `{action:"remove", id}`; each also carries `op` (same value). An answer of `{ result }` (or `{ out: { result } }`) is passed back to the HUD |
| `tasks` | `{ tasks: [{ id, title, due? (date or ISO), done?, list?, addedBy?, addedByOwner? }] }` | `{action:"complete", id}`, `{action:"add", title}` |
| `home` | `{ devices: [{ id, name, type: light\|switch\|plug\|fan\|lock\|thermostat\|sensor\|cover\|scene\|media, state, value?, unit?, room?, controllable? }] }` | `{action:"toggle", id}`, `{action:"set", id, value}` |
| `deliveries` | `{ packages: [{ id, title, carrier?, status, eta?, url? }] }` | — |
| `doorbell` | `{ events: [{ id, time (ISO), camera?, label?, imageUrl? }] }` | — |
| `photos` | `{ photos: [{ url, caption? }] }` | — |
| `portfolio` | `{ updatedAt (ISO), totalGainPct, cashPct, dayChangePct?, cryptoDayChangePct?, positions: [{ id, symbol, name, weightPct, gainPct, dayChangePct? }] }` (gainPct = since purchase; dayChangePct = today, overall for stocks/ETFs and per holding, crypto holdings over 24 h; cryptoDayChangePct = crypto over 24 h, shown as a smaller line; no dollar amounts, and any extra fields are dropped) | — |
| `usage` | `{ updatedAt, model, today: { runs, tokens, estCost }, month: { runs, tokens, estCost }, last14Days: [{ day, runs, tokens }], note }` (estCost in dollars, an estimate for Jarvis conversations only) | — |

**Who added it:** shopping items and tasks may include `addedBy` (a name) and
`addedByOwner` (true/false). Items added by someone other than the owner show in *italic
blue*, with "Added by …" on hover and a small key under the list, instead of a note in the
item's text. Older notes in the text, like "Eggs (added by guest)" or "Chips - added by Sarah",
are stripped from the name and treated the same way. Without `addedByOwner`, the HUD compares
`addedBy` with the owner's voice-ID name.

Unknown fields are dropped and only `https` links are kept. Actions are checked against the list
above before they're forwarded. Sensors can't be toggled, and **unlocking a lock needs a second
tap** within 4 seconds.

By default on wide screens (TV, desktop) the middle stays clear for the reactor:
- **Left, at a glance:** a large clock and date with a greeting; local weather (Open-Meteo, now
  plus the next 6 hours, no key); now playing, when music is on; and **System**, which shows real
  status: whether Jarvis is listening, the wake-word mode (tap to change), how your words are
  heard (live / upload) and how fast, n8n thinking time, the voice and its start time, the last
  voice ID, and a mic level meter. The weather uses an approximate location from the network
  unless the browser already allows location; tap the crosshair to use the device's precise
  location. Weather refreshes every 15 minutes while the HUD is visible (paused in a background
  tab), about 100 calls a day per open HUD; after a failure it retries at 1, 2, 4 and 8 minutes,
  then waits for the normal refresh. The location lookup (BigDataCloud) is cached for a day.
  Both services are free with no key; Open-Meteo's free tier allows 10,000 calls a day and is
  for non-commercial use.
- **Centre:** the reactor, with a one-line status under it (Standing by / Listening / Thinking /
  Speaking). When Jarvis's screen is up, it takes the centre and the reactor shrinks below it.
  On shorter screens (under about 950 px tall) System sits under the conversation instead.
- **Right, conversation:** the live transcript while you talk, the follow-up countdown, the
  current question and reply in large text with Repeat / Stop, earlier exchanges below, and
  talk / type controls.

**Calendar card:** shows today's all-day events as chips, what's on **now** (until when, where),
the next event with a countdown ("in 25 min · Zoom"), the rest of today, and tomorrow. It
refreshes every 5 minutes (calendar list every 30) while the HUD is visible, and pauses in a
background tab, catching up as soon as you look at it again. That is at most ~290 webhook calls
a day per open HUD, far inside Google Calendar's free quota (the API has no usage charges). The data comes from an n8n webhook, which can use the same Google
Calendar credentials as the agent:
1. In n8n, create a workflow with: **Webhook** (GET, path `jarvis-calendar`, Header Auth
   `X-Jarvis-Key` = the same secret as the command webhook) → **Google Calendar: Get Many**
   (Return All on, *Single Events* on so repeating events are expanded, *After* =
   `{{ $json.query.timeMin }}`, *Before* = `{{ $json.query.timeMax }}`; add a node per calendar
   if you want several) → **Respond to Webhook** (respond with all incoming items as JSON).
2. Activate it and set `JARVIS_CALENDAR_URL` (the webhook's production URL) in Vercel → Settings →
   Environment Variables, then redeploy.

**Several calendars:** the calendar button in the card header opens one switch per calendar,
each with its colour dot, primary first. By default the calendars switched on in Google Calendar
are shown. Your choices are remembered on that device and sent as `calendars`. Events are
coloured by their calendar, and a small "Couldn't load: …" note lists calendars that failed.

`/api/calendar` (same-origin, login, 30/min) adds the `X-Jarvis-Key` header and passes through:
- `?mode=calendars` → `{ calendars: [{ id, name, color, primary, selectedInGoogle }] }`, cached
  10 minutes.
- `?timeMin=&timeMax=&calendars=<ids>&tz=` → `{ events, calendarErrors, calendarsShown }`, up to
  a 62-day range, cached 2 minutes. Ids are checked and URL-encoded (some contain `#`).

Events may be the webhook's own shape (`title`, `start`, `end`, `allDay`, `location`,
`calendarId`, `calendarName`, `color`), Google Calendar event objects or n8n items. Colours must
be hex values.

Phones and narrow windows keep the compact layout (subtitles along the bottom).

---

## 📲 Install as an App & Push Notifications

**Install:** Jarvis is an installable web app (manifest + service worker). It gets its own
window and icon and stays up to date with every deploy (nothing is cached).
- **Mac / Windows (Chrome or Edge):** the install icon at the right of the address bar, or
  Settings → **Jarvis app** → Install. It then opens from the Dock / Start menu / Launchpad.
- **Android (Chrome):** ⋮ → **Add to Home screen** → Install (or Settings → Install).
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**. Required for notifications on iOS.

**Notifications (like ntfy, built in):** Settings → **Notifications** → Turn on, on each device
that should get alerts (phone, MacBook, kiosk). They arrive even when Jarvis is closed; tapping
one opens Jarvis. If Jarvis is open, it also shows a banner, and with `"speak": true` reads it
aloud when it isn't busy.

Send one from n8n (HTTP Request node) or anything else:
```
POST https://<your-jarvis>/api/notify
X-Jarvis-Key: <JARVIS_NOTIFY_SECRET>          (or Authorization: Bearer <secret>)
Content-Type: application/json

{ "title": "Laundry", "message": "The washer is done.", "priority": 4, "speak": true }
```
Optional fields: `url` (opened on tap; `/` = Jarvis), `tag` (a newer notification with the same
tag replaces the old one), `tags`, `priority` 1-5 (4+ = high urgency, 5 = stays until dismissed,
1 = silent). ntfy-style requests work too (plain-text body with `Title`, `Priority`, `Tags`,
`Click` headers), so an ntfy workflow only needs the new URL and the key header. Response:
`{ sent, failed, removed }`; devices that uninstalled or revoked permission are removed
automatically.

**Setup (once):**
1. Keys: run `npx web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY` and
   `VAPID_PRIVATE_KEY` in Vercel → Settings → Environment Variables. Optional: `VAPID_SUBJECT`
   (`mailto:you@example.com`).
2. A small store for the device list: Vercel → Storage → **Upstash** → **Upstash for Redis** (free tier; not the separate "Redis" entry, which is a different service) and
   connect it to the project. It sets `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or set
   `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` yourself). A custom prefix on these names is fine.
3. `JARVIS_NOTIFY_SECRET`: a long random string for n8n's requests (falls back to
   `JARVIS_WEBHOOK_SECRET`).
4. Redeploy, then turn notifications on in Settings on each device and press **Send test**.

**Keeping the free database alive:** Upstash archives free databases that get no traffic for a
few weeks. A Vercel Cron job (`crons` in `vercel.json`) calls `/api/push?keepalive=1` once a day
(about 09:17 UTC), which reads and writes one tiny key so the store never looks idle. If you set
`CRON_SECRET` in Vercel, Vercel sends it with the call and it's checked; without it, only calls
that come from Vercel Cron are accepted. Vercel → project → **Settings → Cron Jobs** shows it and
has a **Run** button.

`/api/push` (HUD: same-origin, login, 30/min) lists, adds and removes devices and sends tests;
`/api/notify` (secret, 60/min, 10 wrong secrets/min per IP) sends.

## ⏲️ Timers

Jarvis sets timers with directives on the first lines of a reply, like the `SHOW_*` ones. They're
never spoken or shown in the subtitles:

| Directive | What it does |
| --- | --- |
| `SET_TIMER: <seconds> \| <label>` | Starts a countdown tile (e.g. `SET_TIMER: 600 \| pasta`). Whole seconds, up to a day; the label is optional, and a trailing "timer" is dropped. Several can run at once; a new timer with the same label replaces the old one. |
| `CANCEL_TIMER: <label or "all">` | Removes the matching timer(s): the exact label first, otherwise labels containing it. |

- Timers show as tiles in the centre column above the status line (on phones, under the top bar),
  with a live countdown, a progress bar and ✕ to cancel.
- When a timer ends, a bell chimes, the tile turns into "**Pasta is done**", and Jarvis says
  "Sir, your pasta timer is done." This repeats every 30 s until dismissed. Several finished
  timers are announced together. If Jarvis is talking or listening, the spoken reminder waits for
  a gap.
- To dismiss: tap the tile, or say "Hey Jarvis" (that silences it) and then "stop" (or "turn it
  off", "thanks", …). That "stop" is handled locally and isn't sent to n8n.
- Each timer stores its end time on the device (localStorage), so it keeps time while Jarvis
  talks or music plays and survives a reload. A timer that ended while the page was closed rings
  when it opens.

---

## 📻 Internet Radio & Audio Streams (keeps playing with the screen off)

YouTube's embedded player stops when a phone's screen turns off or Jarvis goes to the background
(background play is a YouTube Premium feature). Radio and audio streams play through Jarvis's
own audio player instead, which phones keep playing in the background, with lock-screen /
notification controls (play, pause, next / previous station). On Mac, Windows and the kiosk,
YouTube keeps playing in the background anyway.

Directives (one per line at the start of a reply, like the YouTube ones):
- `PLAY_RADIO: <station or genre>`: e.g. `lofi`, `jazz`, `classical`, `80s`, `BBC Radio 1`,
  `KSL NewsRadio`. Jarvis looks it up in [Radio Browser](https://www.radio-browser.info) (free,
  open directory, no key), by name and by genre, and plays the best match that works (https
  streams first; it tries the next match if one won't start). "Next" moves to another match.
- `PLAY_STREAM: <https url> | <title>`: a specific stream or audio file (must be https).
- `PAUSE_MUSIC`, `RESUME_MUSIC`, `STOP_MUSIC`, `NEXT_MUSIC`, `PREV_MUSIC`, `SET_VOLUME: <0-100>`
  control whatever is playing (the `*_YOUTUBE` ones work the same). Starting radio stops YouTube
  and vice versa. Radio ducks while Jarvis talks, like YouTube (iPhones ignore volume set by a web
  page, so there it stays at full volume).

If the browser needs a tap before sound can start (no recent tap on the page; installed apps
are usually exempt), the player says "Tap play to start".

## 🖥️ Jarvis's Screen (images, video, cameras)

Jarvis can put things on a screen in the HUD. Like the YouTube directives, these go at the start
of a reply, one per line. They are carried out and never spoken or shown in the subtitles:

| Directive | What it does |
| --- | --- |
| `SHOW_IMAGE_SEARCH: <what to show>` | **The default for "show me a picture of…".** The app finds a real, openly licensed photo (Openverse, then Wikimedia Commons; no keys needed) and shows it with a small credit line. Language models invent image URLs that don't exist, so Jarvis should only name what to show. |
| `SHOW_IMAGE: <https url>` | Shows the image, fading in. Stays until `CLEAR_SCREEN`, another `SHOW_*`, the ✕ button, or 3 minutes. |
| `SHOW_VIDEO: <https url>` | Plays a direct video file (mp4/webm) with controls. It is muted while Jarvis talks or listens, like YouTube's volume ducking. Close it with ✕. |
| `SHOW_CAMERA: <camera name>` | Shows a snapshot from `/api/camera`, with its caption ("Live" or "Last motion 2:39 PM"), a refresh button, and an automatic refresh every 60 s. Closes after 3 minutes. |
| `SHOW_CAMERA: front door, garage` / `SHOW_CAMERA: all` | Several cameras (up to 8), labelled with their names and captions. The layout picks the arrangement that makes each feed largest for the space and the feeds' shape: in the normal panel, two wide feeds stack one above the other. Tap a feed to enlarge it, with thumbnails to switch cameras; **Back to all cameras** or Esc returns to the grid. `all` shows every image the media webhook returns for `camera=all`. Refreshes every minute. |
| `CLEAR_SCREEN` | Hides the screen. |

Example reply: `SHOW_CAMERA: front door` on the first line, then `Here's the front door, sir.`

- Only `https://` URLs are loaded. Anything else is ignored.
- A camera name may contain letters, digits, spaces and `_ - .`, up to 64 characters.
- If an image, video or camera snapshot fails to load, the screen shows "Couldn't load that …".
- On wide displays (the kiosk/TV), the screen fills the left side, the reactor moves to the right,
  and the subtitles stay at the bottom.
- The ⛶ button in the screen's top bar (wide displays) makes it fill the whole HUD, over the
  widgets; press it again or Esc to return.

**Image search:** `GET /api/image-search?q=<what>` (same-origin, login, 20/min) searches Openverse
(photographs first), falls back to Wikimedia Commons, and returns the first of the top results
that actually loads, with title, creator, licence and source. Results are cached for 30 minutes.

**Camera replies the proxy accepts:** raw image bytes, or JSON with an `https` snapshot link
(`url`, `imageUrl`, `snapshotUrl`) or base64 (`data` plus `mimeType`, or a `data:image/…` value).
For several cameras (`camera=all`), send a JSON array or n8n items, or
`{ cameras: [...] }`, with one object per camera: `{ camera: "Front door", source: "Live", url
| data }`. With `?multi=1` the proxy returns them all as data URLs, up to 8 and 4 MB in total
(Vercel's response limit). Failures come back with a code and a detail, and the screen shows
them in plain words.

**Camera proxy:** `GET /api/camera?camera=<name>` calls `JARVIS_MEDIA_URL?camera=<name>` with the
`X-Jarvis-Key: JARVIS_WEBHOOK_SECRET` header (the same secret as the command proxy). It returns
the image plus its `X-Image-Source` header. Requests need a login session, come from the same
origin only, and are limited to 30/min. Set
`JARVIS_MEDIA_URL=https://n8n.wolfcubventures.com/webhook/jarvis-media` in Vercel → Settings →
Environment Variables (server-side, no `VITE_`). The n8n webhook must answer with an image
(`image/jpeg` or `image/png`; SVG is refused).

The directive parser lives in `src/services/directives.ts` and its tests in
`src/services/directives.test.ts`. Run them with `npm test`.

---

## 🔒 Server Route Protection

All server routes (`/api/tts`, `/api/jarvis-command`, `/api/voice-lab`, `/api/transcribe`, `/api/stt-token`, `/api/image-search`, `/api/calendar`, `/api/camera`, and the HUD side of `/api/push`) share `api/_lib/requestGuard.js`:

- **Same-origin only.** Requests must come from the app's own pages (matching `Origin`, or
  `Sec-Fetch-Site: same-origin`). Other websites, and scripts that don't send browser headers, get 403.
  No CORS headers are sent, so other sites' pages can't call these routes. Add extra origins with
  `JARVIS_ALLOWED_ORIGINS` (comma-separated) if you ever need to.
- **Per-IP rate limits:** `/api/jarvis-command` 30/min, `/api/tts` 60/min, `/api/voice-lab` 60/min, `/api/transcribe` 40/min, `/api/stt-token` 60/min, `/api/image-search` 20/min, `/api/calendar` 30/min, `/api/camera` 30/min
  (429 with `Retry-After`). Counted in memory on each server instance, so they stop runaway loops
  and casual abuse rather than acting as one global limit.
- All of them also require a logged-in session (see **Server-Side Login**).
- The exception is `/api/notify`, which n8n calls from outside: it needs the
  `JARVIS_NOTIFY_SECRET` key instead (see **Install as an App & Push Notifications**).

---

## 🎧 Voice Comparison Lab (pick Jarvis's TTS provider by ear)

Open it from **VOICE → Compare TTS providers by ear**, or go to `/#/voice-compare` (log in first).
It plays the same test lines through each provider so you can compare them side by side, including a blind
test with star ratings. It is separate from the live voice: `api/tts.js` and the audio engine are unchanged.

- Each line is generated **once per voice** and cached in your browser (IndexedDB) and on the server (temp dir),
  so replays cost nothing. ↻ regenerates a clip and calls the provider again.
- Shown per play: time to first audio, total generation time, characters, and estimated cost at list price.
- `<short pause>` is handled like the live pipeline: sent as-is to Gemini, turned into a comma pause elsewhere.

### Provider keys

Set these as **server-side** environment variables: in `.env` / `.env.local` for `npm run dev`, and in
Vercel → Project → Settings → Environment Variables for deployments. Never prefix them with `VITE_`, which
would bundle them into the browser. A provider whose key isn't set shows as "not configured".

| Provider (voices) | Env vars | How to get a key | Free tier | List price |
|---|---|---|---|---|
| Google Cloud TTS, Chirp 3 HD (`en-GB-Chirp3-HD-Iapetus`, `-Algieba`) | `GOOGLE_TTS_API_KEY` | Google Cloud console → create/select a project → enable **Cloud Text-to-Speech API** → APIs & Services → Credentials → **Create API key** (restrict it to the Text-to-Speech API). Billing must be enabled. | 1M Chirp 3 HD characters/month | $30 / 1M chars |
| Azure Speech (`en-GB-RyanNeural`, `en-GB-ThomasNeural`) | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` (e.g. `eastus`) | Azure portal → Create resource → **Speech** → pricing tier **Free F0** → Keys and Endpoint → copy Key 1 and the Location/Region. | F0: 0.5M neural chars/month | $15 / 1M chars |
| OpenAI `gpt-4o-mini-tts` (`cedar`, `ash`) | `OPENAI_API_KEY` | platform.openai.com → API keys → **Create new secret key** (needs prepaid credit). | None | ~$0.015 / min of audio ($12 / 1M audio tokens) |
| Deepgram Aura-2 (`aura-2-draco-en`) | `DEEPGRAM_API_KEY` | console.deepgram.com → sign up → API Keys → **Create a New API Key**. | $200 free credit, no card | $0.030 / 1K chars |
| Deepgram Flux TTS (all seven British males: Jack, Tanner, Colin, Rufus, Kit, Sean, Conor) | `DEEPGRAM_API_KEY` (same key) | Same as above. | Uses the same credit | $0.045 / 1K chars |
| Edge TTS (`en-GB-RyanNeural`, current fallback) | none | Not needed. | Free | Free (unofficial endpoint, no SLA) |
| Gemini 3.8 Flash TTS (your designed voice) | `GEMINI_API_KEY` | aistudio.google.com → **Get API key**. The lab also uses the key you saved in the HUD's voice settings. | Free tier is rate-limited (about 100 requests/day) | $9 / 1M audio tokens (~$0.0135 / min) |

Notes:
- Chirp 3 HD male voices available in en-GB: Achird, Algenib, Algieba, Alnilam, Charon, Enceladus, Fenrir,
  Iapetus, Orus, Puck, Rasalgethi, Sadachbia, Sadaltager, Schedar, Umbriel, Zubenelgenubi. Change which two
  are tested with `VOICE_LAB_GOOGLE_VOICES=Iapetus,Algieba`.
- Deepgram Aura-2 has only one UK-English male voice (Draco), and its only delivery control is speed.
  Deepgram's newer **Flux TTS** has seven British male voices (Kit, Colin, Sean, Conor, Jack, Rufus, Tanner);
  all are in the lab. Each Deepgram row has a **speed** control, and Flux rows also have **delivery**
  (Deepgram's beta "expressivity", -2 calm to +2 animated). Each setting is cached as its own clip. Flux
  also gets real pauses for `<short pause>` (500 ms) and `<long pause>` (1 s), unless speed is above 1.15,
  which Deepgram doesn't allow together with pauses.
- Streaming: Azure, OpenAI and Deepgram Aura-2 stream raw PCM and play as it arrives; Edge streams MP3 (played
  progressively through Media Source Extensions). Google Chirp 3 HD streams only over gRPC, so this page
  uses its REST API (not streamed); Flux likewise streams only over WebSocket, so its batch API is used. Gemini is not streamed, matching the live pipeline.
- **Jarvis polish** (checkbox above the grid) plays every voice through the live app's sound processing
  (chest warmth, diction crispness, suit-intercom sheen, starting from your Voice Lab settings), plus a
  pitch shift of up to ±3 semitones. It runs in the browser on cached clips, so it costs nothing. With it
  on, clips play after they finish downloading.
- **Auto-match to Gemini** (panel above the grid): pick a voice and press *Analyze and match*. It uses
  the 4 test lines (generating any missing clips once), measures pitch, pitch movement, pace, pauses and
  tone balance for both voices through the live app's sound, and sets pitch / extra warmth / extra
  crispness for the matched voice in two refining passes. Pace and delivery are provider settings, so it
  suggests a new speed (one click, then re-run to regenerate) and, for Flux, a delivery step when Gemini's
  intonation is noticeably more or less animated. The Gemini reference is never adjusted.
- Prices are list prices checked in November 2026; free tiers aren't subtracted in the page's estimates.
- The lab endpoint requires a logged-in session, like the rest of the app.

---

## 🛠️ Tech Stack
- **Framework**: React 19 + TypeScript + Vite 6
- **Styling**: Tailwind CSS v4 + Custom HUD Scanline & CRT shaders
- **3D Graphics**: Three.js
- **Audio & Speech**: Web Audio API (`AudioContext`, `AnalyserNode`) + Web Speech API (`SpeechRecognition`, `SpeechSynthesis`) + Battery API
- **Icons**: Lucide React
