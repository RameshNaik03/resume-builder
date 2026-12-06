# ResumeCraft

A full stack resume builder: create professional, ATS-friendly resumes with a live preview and download them as PDFs.

**🔗 Live Demo:** [your-app-url.vercel.app](https://your-app-url.vercel.app) <!-- TODO: add after deploying -->

**🧪 Demo login**

| Email | Password |
| --- | --- |
| `demo@example.com` <!-- TODO --> | `demo1234` <!-- TODO --> |

---

## Screenshots

<!-- TODO: add screenshots to a docs/screenshots folder and update the paths below -->

| Landing page | Dashboard |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Editor with live preview | PDF export |
| --- | --- |
| ![Editor](docs/screenshots/editor.png) | ![PDF](docs/screenshots/pdf.png) |

---

## Features

**Building resumes**

- **Editor with live preview**: every keystroke updates a paged preview; Edit/Preview tabs on phones
- **All resume sections**: personal info, summary, skills, experience (bullets, "currently working here"), education, projects and additional sections (certifications, languages, awards...), with add, remove, reorder and collapse
- **Rich text**: bold, italic, underline and links in the summary, bullets and project descriptions (sanitized on the server)
- **16 layouts in 3 tiers** (Basic, Advanced, Premium), each in 6 corporate color palettes, all built on a shared design foundation: one print type scale, a 4pt spacing scale, consistent rhythm, tabular dates, hanging-indent bullets and drawn (never typed) separators, icons and decorations. The template picker shows one card per layout with color swatches, and marks which layouts are ATS-friendly
- **Optional skill levels** (1 to 5 per skill): layouts such as Infographic draw rated skills as dots; unrated skills stay plain tags, and a level is never guessed
- **Design panel**: fonts (Google Fonts), sizes, spacing and margins, colors and dividers, columns and header layout, bullet style, date format, section order (drag and drop), hidden sections and renamed headings, A4 or US Letter
- **Fit to one page**: one switch (in the top bar and the Design tab) shrinks spacing, then margins, then line height, then text size, only as far as needed and never below readable limits (12 mm margins, 1.25 line height, 9 pt text). A search finds the largest settings that fit, the preview and the PDF use the same values, and turning it off brings back your own settings exactly. The page count is always shown; if the resume still doesn't fit, it says how many lines too long it is and suggests what to cut (the longest sections, roles older than 10 years, long bullets)
- **Profile photo** (optional): upload, crop, and choose its shape, size and border; stored on Cloudinary
- **Autosave**: 2 seconds after you stop typing, with a "Saving… / Saved / Unsaved changes" indicator, Ctrl+S, and a warning before leaving with unsaved changes
- **PDF download**: selectable, ATS-readable text with clickable links and the template's fonts. Entries don't split across pages, a heading never ends a page, a job title stays with its first two bullets, and a list never leaves a single item alone at the top or bottom of a page
- **Import an existing resume** (PDF or DOCX): read by an AI model when one is configured (a local Ollama model or the Claude API), otherwise with a rule-based parser, into an editable resume

**ATS tools**

- **ATS checker** (`/ats-checker`, no login needed): upload a resume or pick a saved one, optionally paste a job description, and get an explainable score out of 100 (parseability, structure, content, keywords, polish) with a fix for every failed check, matched/missing keywords and the text an ATS actually reads. With AI configured (Ollama or Claude), it adds AI content judgments and tailored suggestions
- **ATS optimizer**: creates an improved copy (standard headings, one date format, newest job first, stronger bullets) without changing the original. AI rewrites are checked so they never invent numbers, skills or employers; where a number would help, a `[X%]` placeholder is added and highlighted until you fill it in
- **Review screen**: the score before and after, the original and optimized resume side by side with every change highlighted, accept or reject each change (rejecting undoes it exactly), skills from the job to add if you have them, and Re-score. Once you edit the copy in the editor, the decisions become read-only
- **ATS badge** on each dashboard card, with a one-click Re-check
- **Tailor to a job** (from the dashboard or any resume card): paste a job description and pick a resume; check what was found (title, company, seniority, must-have and nice-to-have skills, responsibilities) and move or remove skills; then get a tailored copy (the original never changes) and an honest match report: a match % with must-haves weighted higher (on its own scale: Strong fit 75%+, Good fit 50–74%, Stretch role under 50%), matched skills with the line of your resume that shows each one, and missing skills. For each missing skill, say "I have this skill" (where you used it, a note, and Skills only or also a bullet you write yourself) or "I don't have this". Nothing is added unless you confirm it. Past jobs are saved with their match %
- **Cover letters** (from a job's match report or the dashboard): written for a tailored resume and its job in English or German, in three tones and lengths, from the resume's real evidence and your confirmed skills, with the recipient's name and salutation ("Sehr geehrte Frau Schmidt," / "Dear Ms. Schmidt,"). Optional guided answers in your own words: your strongest achievement for the job (a short story), why this company, something specific that interests you about it, your earliest start date and, for German letters, a salary expectation. The letter opens by linking the job's most important need to your strongest real evidence (never "I am writing to apply" / "Hiermit bewerbe ich mich"), with two body paragraphs of concrete evidence in natural sentences ("In my role as X at Y, I ...", never pasted resume lines), a motivation paragraph built only from your answers, and a short close with your availability and an invitation to talk. Clichés are banned in both languages ("team player", "passionate", "teamfähig", "belastbar", "hochmotiviert"...). Anything unknown is a clearly marked placeholder, never invented. The editor has the same live preview as the resume editor: the letter is drawn by the resume's own template and palette (a matching set) with generous margins and clear spacing between the date (localized), recipient, bold subject line ("Bewerbung als ..." in German), greeting, paragraphs, sign-off and a signature line above your name, always fitted to one page. A **letter strength check** (specific opening, evidence for the top must-haves, a reason for the company, no clichés, length, no unfilled placeholders; each passes, warns or fails with a tip. Length passes inside its range, e.g. 190–320 words for "standard", warns when a little short (from 120) and fails only well below or above it. When the resume has no more matching evidence for the requested length, the editor says how far it goes ("about N words") instead of padding the letter), **three openings to choose from**, rich text, a word count, highlighted placeholders, Regenerate with other options (it warns before replacing your edits) and a one-page PDF that warns while placeholders are unfilled
- **Applications on the dashboard**: each tailored resume grouped with its job and cover letter (role, company, fit label, links to the resume, cover letter and job description)

**Accounts and app**

- **Authentication**: sign up and log in with JWT, passwords hashed with bcrypt, sessions restored on reload, and password reset by email (Resend)
- **Dashboard**: your resumes as cards with "last updated" times and ATS badges; create, upload, duplicate and delete (with a confirmation)
- **Private by design**: every API route checks the resume belongs to the logged-in user, and other users' resumes return 404
- **Polished UX**: dark mode, loading skeletons, empty states, toasts, friendly error messages (including when a page fails to load), 404 page, layouts that work at phone width, and `prefers-reduced-motion` support
- **Production basics**: rate limits on logins, imports, ATS checks and uploads; no stack traces or internal errors in production; the server refuses to start without its required settings; health check; pages loaded on demand
- **Tested**: API, parser and scoring suites plus browser tests (Puppeteer), run on GitHub Actions

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, React Hook Form, Axios, Tiptap (rich text), dnd kit (drag and drop), react-easy-crop, react-to-print, react-hot-toast |
| Backend | Node.js, Express 5, JWT (jsonwebtoken), bcryptjs, express-rate-limit, Multer, pdf-parse + pdf.js and Mammoth (reading PDF/DOCX), sanitize-html, Zod |
| Database | MongoDB Atlas with Mongoose (MongoDB in Docker for local development) |
| Services | Ollama (local or Ollama Cloud, optional) and/or the Claude API (optional) for import, ATS feedback, tailoring and cover letters; Cloudinary (photos); Resend (password reset emails) |
| Testing and CI | Node's test runner, Puppeteer (browser tests), GitHub Actions |

---

## Folder Structure

```
resume-builder/
├── .github/workflows/           # CI: fast checks on push, browser tests on pull requests
├── client/                      # React frontend (Vite)
│   ├── public/                  # favicon
│   ├── vercel.json              # Sends every path to index.html (deep links)
│   ├── scripts/                 # Style check (design system tokens only) and the unit test loader
│   └── src/
│       ├── api/axios.js         # Axios instance (adds JWT, handles 401)
│       ├── components/
│       │   ├── ui/              # Design system: AppShell, Button, Dialog, Form, Menu, Tabs, Toast, Meter...
│       │   ├── editor/          # Form sections, rich text, design panel, template picker, photo
│       │   ├── ats/             # Results, category cards, resume snapshots for the review
│       │   ├── tailor/          # Tailoring options panel
│       │   ├── original/        # An uploaded original: the file itself and its matching template
│       │   ├── settings/        # Settings sections: profile, email, password, sessions, preferences, data
│       │   └── ...              # ResumeCard, DocumentCard, ApplicationCard, ImportResumeModal, ResumePreview, ErrorBoundary, routes...
│       ├── context/AuthContext.jsx
│       ├── hooks/               # useResume (load + autosave), usePageTitle, usePrefersReducedMotion
│       ├── pages/               # Landing, auth pages, Dashboard, Editor, AtsChecker, AtsReview, Tailor,
│       │                        # CoverLetter, OriginalResume, Settings, ConfirmEmail, NotFound (+ dev/ previews)
│       ├── styles/              # design-system.css (tokens)
│       ├── templates/           # Template registry, layouts, design foundation, design settings, fonts,
│       │                        # pagination, fit to one page, matching an upload's design
│       └── utils/               # Rich text, placeholders, image cropping, password strength, theme...
│
└── server/                      # Express backend
    ├── config/                  # MongoDB connection, required settings check
    ├── controllers/             # auth, account, resumes, import, photos, ATS, jobs, cover letters
    ├── middleware/              # auth (JWT), errorHandler, rateLimiter, upload, validate (request bodies)
    ├── models/                  # User, Resume, Job, CoverLetter, OriginalFile, PendingDeletion
    ├── routes/                  # authRoutes, accountRoutes, resumeRoutes, atsRoutes, jobRoutes, coverLetterRoutes
    ├── validation/schemas.js    # The shape of every route's request body (Zod)
    ├── services/
    │   ├── ai/                  # The AI provider layer: Ollama and Claude behind one interface, fallback chain, notices
    │   ├── import/              # Text extraction from PDF/DOCX, AI and rule-based parsers, design detection, originals
    │   ├── ats/                 # Scoring, keywords, optimizer, AI review and rewrites
    │   ├── jobs/                # Job analysis, tailoring, match report, applications
    │   ├── coverLetters/        # Letter writing, strength check, banned phrases
    │   └── photoStorage.js      # Cloudinary (photos and avatars; failed deletions are queued)
    ├── scripts/retryDeletions.js # Retry queued Cloudinary deletions (npm run cloudinary:retry)
    ├── tests/                   # API and unit test suites + fixtures (npm test, see Testing)
    ├── e2e/                     # Browser tests and the PDF round trip
    ├── app.js                   # The Express app (middleware + routes)
    └── server.js                # Entry point: checks settings, connects to MongoDB, starts the app
```

---

## API Routes

All routes are prefixed with `/api`. 🔒 = requires `Authorization: Bearer <token>`.

| Method | Route | Description | Auth |
| --- | --- | --- | --- |
| GET | `/health` | Health check: `200` when the server and database are up, `503` while the database is unreachable | |
| POST | `/auth/register` | Create an account, returns `{ token, user }` (rate limited) | |
| POST | `/auth/login` | Log in, returns `{ token, user }` (rate limited) | |
| POST | `/auth/forgot-password` | Email a password reset link (same answer whether or not the email exists; rate limited) | |
| POST | `/auth/reset-password/:token` | Set a new password with the emailed link's token (rate limited) | |
| GET | `/auth/me` | Get the logged-in user | 🔒 |
| PATCH | `/account/profile` | Name, contact details that pre-fill new resumes (`phone`, `location`, `linkedin`, `github`, `website`), avatar (multipart `avatar`, square, max 2 MB) or `removeAvatar` (rate limited) | 🔒 |
| PATCH | `/account/preferences` | `theme`, `language`, `defaultTemplate`, `dateFormat`: defaults for new resumes, cover letters and tailoring (rate limited) | 🔒 |
| POST | `/account/email` | Change email (`newEmail`, `currentPassword`): emails a 30-minute, one-use link to the new address and a notice to the old one (rate limited) | 🔒 |
| POST | `/account/email/confirm` | Confirm the change with the link's `token` (only for the account that asked; rate limited) | 🔒 |
| POST | `/account/password` | Change password (`currentPassword`, `newPassword`); logs out other devices, returns a new token (rate limited) | 🔒 |
| POST | `/account/logout-all` | Log out on every device (every existing token stops working; rate limited) | 🔒 |
| GET | `/account/export` | Download all your data as a ZIP: JSON plus uploaded originals and photos (5 per hour) | 🔒 |
| DELETE | `/account` | Delete the account and everything in it (`currentPassword`, `confirm: "DELETE"`; rate limited) | 🔒 |
| GET | `/resumes` | List your resumes (title, updatedAt and ATS badge, newest first) | 🔒 |
| POST | `/resumes` | Create a resume | 🔒 |
| POST | `/resumes/import` | Create a resume from a PDF or DOCX (multipart `file`; rate limited). With `Accept: application/x-ndjson` the progress is streamed, one JSON line per step, then the result | 🔒 |
| POST | `/resumes/import/:importId/quick` | "Use quick import instead": skip the AI step of an import in progress (the rule-based parser finishes it) | 🔒 |
| POST | `/resumes/delete-many` | Bulk delete from the dashboard (JSON: `resumeIds` to delete on their own, `jobIds` for whole applications: job, tailored resume and cover letters; 1 to 100 in total). Ids that aren't yours are ignored; returns how many of each were deleted and how many cover letters were moved or deleted | 🔒 |
| GET | `/resumes/:id` | Get one resume | 🔒 |
| PUT | `/resumes/:id` | Update a resume | 🔒 |
| DELETE | `/resumes/:id` | Delete a resume (its cover letters move to another resume of the same job, or are deleted when none is left) | 🔒 |
| POST | `/resumes/:id/duplicate` | Copy a resume (title gets " (Copy)") | 🔒 |
| GET | `/resumes/:id/original` | The uploaded PDF or DOCX an imported resume came from, unchanged (`?download=1` to save it instead of showing it; owner only, never cached) | 🔒 |
| GET | `/resumes/:id/original/preview` | A DOCX original as HTML, `{ html }`, to show it in the app (`400` for a PDF, which the client draws from the file itself) | 🔒 |
| POST / DELETE | `/resumes/:id/photo` | Upload (multipart `photo`, rate limited) or remove the resume's photo | 🔒 |
| POST | `/ats/analyze` | Score a resume for ATS out of 100 (multipart: `file` or, when logged in, `resumeId`; optional `jobDescription` and `jobTitle`). Returns the grade, five scored categories with every check's reason and fix, matched/missing keywords, the text an ATS sees (`atsView`) and the parsed resume. With AI configured, it judges content quality and writes tailored fixes. Rate limited; nothing is saved | Optional |
| POST | `/ats/optimize` | Create an improved copy of a resume (JSON: `resumeId`, or `parsedResume` from `/analyze`; optional `failedChecks`, `jobDescription`). Fixes structure (standard headings, one date format, newest job first, contact details in the body), rewrites weak bullets with AI when available (never inventing numbers, skills or employers), and adds job skills to Skills only when the resume already shows them. Saves a new resume in an ATS-friendly Basic template and returns every change (`{ id, section, before, after, reason }`), skills to consider adding, and the score before and after. Rate limited; the original is never changed | 🔒 |
| PATCH | `/ats/review/:resumeId` | The review step (JSON: `decisions` `[{ id, status }]` and/or `selectedSkills`). Accepting or rejecting rebuilds the copy from the original plus every change that isn't rejected; `409` once the copy has been edited in the editor. Ticked skills are added to (or removed from) the resume as it is | 🔒 |
| POST | `/ats/rescore/:resumeId` | Score a resume as it is now against the job it was last checked for, and save it as its ATS badge (rate limited) | 🔒 |
| POST | `/jobs/analyze` | Read a pasted job description (JSON: `jobDescription`): job title, company, seniority, must-have and nice-to-have skills, key responsibilities and keywords. AI when available (only skills the description really names are kept), rules otherwise. Rate limited | 🔒 |
| POST | `/jobs/options` | What the tailoring options panel offers for a resume and job (JSON: `resumeId`, `job: { description, analysis }`): the job's skills the resume shows (`skills`, must-haves first), each project's and each job's bullets' relevance (`projects`, `jobs`, used for the per-job bullet limit), whether Projects would go first, and the resume's current template and Fit to one page; plus `suggestedTitle` ("Role – Company"), `tailoredFrom` (the base resume when the chosen one is itself a tailored copy) and `existingVersions` (earlier versions of this resume for this job, which `/jobs/tailor` can replace with `replaceJobId`) | 🔒 |
| POST | `/jobs/tailor` | Tailor a copy of a resume to a job (JSON: `resumeId`, `job: { description, analysis }`). Saves a new resume titled "Role – Company" in an ATS-friendly template with Fit to one page on: a headline and summary aimed at the job from the resume's own facts, the most relevant bullets and projects first, bullets reworded to the job's wording only where they show the same skill (every line passes the optimizer's safety check), and job skills added to Skills only when the resume shows them, quoting where. Returns every change in the review screen's format and an honest match report (must-haves weighted higher, evidence for each matched skill, missing skills). Stores the job with the new resume. Rate limited; the original is never changed | 🔒 |
| POST | `/jobs/confirm-skill` | Add a missing skill the user says they have (JSON: `jobId`, `skill`, `note` on where they used it, `placement`: `"skills"` or `"bullet"`; for a bullet also `target` `{ type: "job" \| "project", id }` and the user's own `bullet` text, which must pass the safety check against the note, the skill and the resume). Recorded as an accepted change in the review; the match report then counts it, with the note as evidence. Skills are never added any other way | 🔒 |
| GET | `/jobs` | Past tailored jobs: role, company, match %, date and their latest cover letter | 🔒 |
| GET | `/jobs/:id` | One job: description, analysis, match report, confirmed and declined skills, the tailored resume, and the jobs and projects a bullet can go under | 🔒 |
| DELETE | `/jobs/:id` | Delete a whole application: the job, its tailored resume and its cover letters (to delete only the resume, use `DELETE /resumes/:id`) | 🔒 |
| POST | `/jobs/:id/decline-skill` | "I don't have this" (JSON: `skill`): remembered for the list; nothing is added and it still counts as missing | 🔒 |
| GET / POST | `/cover-letters` | The user's cover letters (newest first, without bodies) / create one by hand (JSON: `resumeId`, optional `jobId`, `title`, `recipientName`, `companyName`, `body` (sanitized rich text), `tone`, `length`, `language`) | 🔒 |
| GET / PUT / DELETE | `/cover-letters/:id` | Read, update or delete one of the user's letters (also `recipientSalutation`, `subject`, `date` and the guided answers; a new `resumeId` or `jobId` must be the user's own). Changing the body by hand sets `bodyEdited`. Every response with a letter includes its `strength` check (`checks: [{ id, label, status (pass / warn / fail), passed, tip }]`, `passed`, `warnings`, `total`) and `evidenceWords` (set when the requested length couldn't be reached with the resume's evidence) | 🔒 |
| POST | `/cover-letters/:id/opening` | Use another of the letter's three `openingOptions` (JSON: `index`): replaces only the paragraph after the greeting | 🔒 |
| POST | `/cover-letters/:id/regenerate` | Rewrite a letter's body for its job with new options (the same as `/generate`); resets `bodyEdited`. Rate limited | 🔒 |
| POST | `/cover-letters/generate` | Write and save a cover letter for a job (JSON: `jobId`, optional `resumeId` (the job's tailored resume by default), `tone` professional / warm / confident, `length` short ~150 / standard ~250 / detailed ~350 words, `language` en / de, `recipientName`, `recipientSalutation` (`"Frau"`, `"Herr"` or none), and the guided answers, all optional: `whyCompany`, `achievement` (≤600 characters), `companyInterest`, `availability`, `salary` (German letters only)). An opening linking the job's top need to the strongest real evidence (three variants, saved as `openingOptions`), two body paragraphs of concrete evidence (resume lines rewritten as sentences, confirmed skills' notes, or the user's achievement story), a motivation paragraph only from the user's answers, a close with availability (and salary in German). Unknown facts become placeholders (`[Hiring Manager]`, `[Why this company? ...]`); German letters follow formal conventions ("Sehr geehrte Damen und Herren" without a name). AI when available, used only if it passes the safety check (no new numbers, skills, companies or titles, no banned phrase; a failed opening is replaced by a template one); otherwise a structured template. Returns the letter (with its strength check), its placeholders and how it was written. Rate limited | 🔒 |

Errors always return JSON in the form `{ "message": "..." }`. Resumes that belong to another user return `404`. A request body of the wrong shape (a missing required field, or a number, list, object or `null` where text is expected) gets a `400` naming the field, e.g. `"email must be text."` or `"job.description is required."`; the schemas are in `server/validation/schemas.js`.

---

## Running Locally

### Prerequisites

- [Node.js](https://nodejs.org/) 20 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster (or a local MongoDB)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/resume-builder.git
cd resume-builder

cd server && npm install
cd ../client && npm install
```

### 2. Server environment: `server/.env`

Copy `server/.env.example` to `server/.env` and fill it in:

```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/resume-builder?retryWrites=true&w=majority
JWT_SECRET=<a long random string>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Client environment: `client/.env`

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start both apps (two terminals)

```bash
# Terminal 1
cd server
npm run dev     # http://localhost:5000

# Terminal 2
cd client
npm run dev     # http://localhost:5173
```

Open http://localhost:5173 and create an account.

### 5. Optional: AI with Ollama (free, runs on your computer)

Every feature works without AI, using rule-based versions. With AI, imports are read more accurately, the ATS checker judges content and writes tailored fixes, and tailoring and cover letters are reworded for the job. [Ollama](https://ollama.com) runs a model locally: no API key, and nothing leaves your computer.

1. Install Ollama from [ollama.com/download](https://ollama.com/download) (Windows, macOS, Linux) and start it (the app, or `ollama serve`).
2. Pull a model. `qwen2.5:7b` (about 4.7 GB) works well and needs about 8 GB of free memory:

   ```bash
   ollama pull qwen2.5:7b
   ollama list            # it should be listed
   ```

3. Add to `server/.env`:

   ```env
   AI_PROVIDERS=ollama
   OLLAMA_URL=http://localhost:11434
   OLLAMA_MODEL=qwen2.5:7b
   OLLAMA_TIMEOUT_MS=600000
   ```

4. Restart the server. It checks Ollama at startup and logs either `Ollama: reachable at http://localhost:11434, model qwen2.5:7b is pulled`, or what's wrong (`run: ollama pull qwen2.5:7b`, or how to start it) and uses the rules until Ollama is ready. It checks again once a minute, so you don't need to restart after starting Ollama.

How it behaves:

- **Providers in order.** `AI_PROVIDERS` is an ordered list: `ollama`, `anthropic` (the Claude API, with `ANTHROPIC_API_KEY`) or `ollama,anthropic`. On an error, a timeout or output that isn't valid, the next provider is tried, then the rules. Empty or `off` means rules only. If it isn't set, Claude is used when `ANTHROPIC_API_KEY` is set, as before.
- **Notices.** Each result says what did the work, e.g. "Tailored with Ollama (qwen2.5:7b)." or "Ollama (qwen2.5:7b) took longer than 600 seconds (the local model may be too slow on this computer), so this was tailored with rules only."
- **Speed.** Without a GPU (check with `ollama ps`: `100% CPU`), a 7B model reads about 20 tokens a second and writes about 5, so tailoring a real resume takes several minutes; the default timeout (`OLLAMA_TIMEOUT_MS`) is 10 minutes. Imports have their own, shorter limit (`AI_IMPORT_TIMEOUT_MS`, default 60 seconds, for every provider), because the person is watching the upload: after that the rule-based parser reads the resume. While importing, the page shows each step and the time so far, and "Use quick import instead" skips the AI step at once. When AI was skipped or timed out, the editor's import banner says so, so the sections get checked. For quicker results try a smaller model (`ollama pull qwen2.5:3b`, then `OLLAMA_MODEL=qwen2.5:3b`). If the AI's answer isn't used (too slow, unreachable, invalid), the page says so and why; "AI is off" only appears when no provider is configured. `OLLAMA_NUM_CTX` (default 16384 tokens) sets the context window: requests that wouldn't fit are refused rather than silently cut.
- **Same safety checks.** Ollama's output goes through exactly the same checks as Claude's: rewrites that add numbers, skills, companies or titles are dropped (and logged with the reason), and a result is used whole or not at all.
- **Logs.** Each AI request logs its feature, provider, model, token counts (`prompt_eval_count`, `eval_count`) and time, never the resume's content.

### 6. Optional: AI with Ollama Cloud (for a hosted server)

A server on Render (or any host) can't reach Ollama on your computer. [Ollama Cloud](https://docs.ollama.com/cloud) runs the same API on Ollama's servers, so the deployed app can use AI with the same `ollama` provider.

|  | Local Ollama | Ollama Cloud |
|---|---|---|
| `OLLAMA_URL` | `http://localhost:11434` | `https://ollama.com` |
| `OLLAMA_API_KEY` | not needed | required: create one at [ollama.com/settings/keys](https://ollama.com/settings/keys) |
| `OLLAMA_MODEL` | a model you pulled, e.g. `qwen2.5:7b` | a cloud model, e.g. `gpt-oss:120b` (list: [ollama.com/search?c=cloud](https://ollama.com/search?c=cloud), or `curl https://ollama.com/api/tags`) |
| JSON answers | the schema is sent as `format`, so Ollama constrains the output | cloud models don't support structured outputs, so the schema and "Reply with JSON only" go in the system prompt, and the JSON is taken out of the reply |
| Where resume text goes | stays on your computer | processed on Ollama's servers |

**Model.** `gpt-oss:120b` is a good default: it's on Ollama Cloud's model list and follows long instructions and JSON formats well. Use the name exactly as `/api/tags` lists it (the `-cloud` / `:cloud` names are only for the local Ollama app).

**Render settings** (Environment):

```env
AI_PROVIDERS=ollama
OLLAMA_URL=https://ollama.com
OLLAMA_MODEL=gpt-oss:120b
OLLAMA_API_KEY=<your Ollama API key>
OLLAMA_TIMEOUT_MS=120000
AI_DAILY_LIMIT_PER_USER=10
```

How it behaves:

- **The key.** With `OLLAMA_API_KEY` set, every Ollama request (local or cloud) sends `Authorization: Bearer <key>`. The key is never logged; the startup log only says `API key set`. With `OLLAMA_URL` on ollama.com and no key, the server refuses to start and says why.
- **Same checks.** The reply is validated against the same schema, retried once if it isn't valid JSON or doesn't match, then the rules. All the safety checks (no new numbers, skills, companies or titles) run unchanged.
- **Limits and errors.** A wrong key (401/403), the usage limit (429) and server errors (5xx) never break a feature: it uses the rules and says why, e.g. "Ollama Cloud's free limit is reached, so this was tailored with rules only. Try again later." After such an error, Ollama is skipped for a minute, then tried again.
- **A daily limit per user.** The account's limit is shared by every visitor, so `AI_DAILY_LIMIT_PER_USER` caps AI requests per user per day (UTC). Logged-out visitors (the ATS checker) are counted by a hash of their IP address, never the address itself. Each request to the AI layer counts once, with its retry and fallbacks; a flow with several AI steps counts each (on the Tailor page, reading the job and tailoring the resume are 2). Past the limit, features use the rules with the notice "You've used today's 10 AI requests, so this was tailored with rules only. AI is available again tomorrow." Empty or `0` means no limit. The server warns at startup when Ollama Cloud is used without one.
- **Privacy.** With Ollama Cloud, the resume and job text in each request is processed on Ollama's servers (primarily in the US). Ollama says it doesn't log or store prompts and responses and doesn't train on them ([cloud FAQ](https://docs.ollama.com/cloud)). If that isn't acceptable for your users, use local Ollama or `AI_PROVIDERS=off`.

### Deploying

- **Server** (e.g. Render or Railway): root directory `server`, build `npm ci`, start `npm start`, health check path `/api/health`. Set `NODE_ENV=production`, `MONGO_URI` (Atlas), `JWT_SECRET` (32+ random characters) and `CLIENT_URL` (the client's URL), plus the optional keys from `.env.example` (for AI on Render, see "AI with Ollama Cloud" above). The server refuses to start if a required setting is missing or the secret is too weak, and lists what to fix in the log.
- **Client** (e.g. Vercel): root directory `client`, build `npm run build`, output `dist`, and set `VITE_API_URL` to the server's URL + `/api`. `client/vercel.json` sends every path to `index.html`, so links like `/dashboard` or the password reset link work when opened directly.

### Email (Resend)

The server sends account emails through [Resend](https://resend.com): password reset, email change (a link to the new address, a notice to the old one), password changed and account deleted. Set `RESEND_API_KEY` and `EMAIL_FROM` on the server. Without a key, each email is printed in the server's terminal instead, so these features still work locally.

**Who can receive email with Resend's test sender.** Until you verify a domain, send from `ResumeCraft <onboarding@resend.dev>`. That address only delivers to the email you signed up to Resend with. Resend refuses any other recipient (`validation_error`, logged as `Email failed: validation_error`), and the user sees "We couldn't send the email right now". So with the test sender, password reset only works for an account registered with your own Resend login email. It's fine for trying the app, but not for real users.

**Verifying a domain (for real users).**

1. In Resend, open **Domains → Add domain** and enter a domain you own. A subdomain such as `mail.yourdomain.com` keeps this email separate from your main domain's.
2. Add the DNS records Resend shows (an SPF `TXT` record, a DKIM `TXT` record and an `MX` record) at your DNS provider. Adding a DMARC record (`_dmarc`, e.g. `v=DMARC1; p=none;`) also helps delivery.
3. Wait until Resend shows the domain as **Verified** (usually minutes, up to a day or two while DNS updates).
4. Set `EMAIL_FROM` on the server to an address on that domain, e.g. `ResumeCraft <hello@mail.yourdomain.com>`, and restart it. Any recipient can now get email.

**Checking an email that didn't arrive.** Each email logs one line on the server: `Email sent: id=<id>` or `Email failed: <error name>`. The log never includes the address, the link or Resend's error message. Search Resend's **Emails** page for that id to see what happened to it: `delivered` means the recipient's mail server accepted it, so check the spam folder. `bounced` means the address rejected it. `complained` means it was marked as spam. `suppressed` means Resend didn't send it, because that address bounced or complained before (remove it from Resend's suppression list to send again).

Each email has a plain-text and an HTML version with the same short text, a subject naming ResumeCraft, links written out in full and no images (`server/utils/emails.js`). Mail providers trust messages like these more.

---

## Testing

All server tests use Node's built-in test runner. Run them in `server/`:

```bash
npm run lint              # oxlint (warnings fail, as in CI)
npm test                  # all fast suites (~15 s)
npm run test:ollama       # the AI suites again, against a stand-in for Ollama
npm run test:e2e          # browser tests: ATS checker and review, Fit to one page, tailoring, cover letters, Settings, the app shell... (~6 min)
npm run test:roundtrip    # PDF round trip for all 96 templates (~3 min)
```

**Fast suites** (`npm test`, files in `server/tests/`). The API suites start the real app on a free port with their own throwaway database; the rest test a service directly:

| Suite | File | What it checks |
| --- | --- | --- |
| Resumes | `resume.test.js` | Register, create, list, update, duplicate, delete; users can only see and change their own resumes |
| Design | `design.test.js` | Design settings save and reload exactly, invalid values are rejected, duplicates copy them |
| Rich text | `richtext.test.js` | Summary, bullet and project HTML is sanitized (scripts, unsafe links removed); plain text converts safely; the ATS text has no HTML |
| Photos | `photo.test.js` | Upload checks (type, size, field), one photo per resume, duplicates get their own copy, deleting cleans up. Cloudinary is replaced by a stand-in |
| Import | `import.test.js` | PDF and DOCX import, scanned/fake/oversized files rejected, fallback to the rules when the AI fails, rate limit |
| Import regression | `import-regression.test.js` | The parser on an anonymised real CV's text, in the PDF's own text order and in reading order: all jobs, projects and degrees with titles, companies and dates; bullets stay with their job; brackets and wrapped lines stay whole (also `npm run test:import-regression`) |
| ATS scoring | `ats-scoring.test.js` | Individual checks on resume text: technology names (Node.js, React Native, job keywords) aren't counted as overused words, suggestions fit the repeated word; contact details at the top, with partial points and a precise message when location or LinkedIn is missing; job titles match exactly, closely (other seniority, Developer = Engineer) or as a related role; seniority and job-ad words aren't keywords; a product/project line under a job is its subtitle, not a bullet |
| ATS analyze | `ats-analyze.test.js` | The score: validation, categories and checks, job description keywords, risky layouts (columns, tables, headers, scans), saved resumes, the AI review, rate limit |
| ATS review | `ats-review.test.js` | The optimizer's review step: the review saved on the new resume, rejecting each kind of change reverts it exactly (and accepting re-applies it), accept all / reject all, the skills checklist, re-scoring, the dashboard badge, locking the decisions once the resume is edited in the editor (ticked skills and re-scoring still work and keep the edits) |
| AI providers | `ai-providers.test.js` | The AI layer against a stand-in Ollama server: a valid answer (stream off, the JSON schema as `format`, temperature, token usage logged); invalid JSON retried once, then used; invalid twice, or JSON that doesn't match the schema, falls back to the rules; an answer cut off is never used; a prompt too long for the context window isn't sent; the model not pulled (startup check prints `run: ollama pull`), the server down and a timeout, each with its notice; the fallback chain Ollama → Claude → rules in the configured order; `AI_PROVIDERS` parsing and warnings; logs never contain the model's output; an import through the API (never half a resume saved); an import's own time limit (`AI_IMPORT_TIMEOUT_MS`) falling back to the rule-based parser while tailoring keeps the longer one; the streamed progress steps, "Use quick import instead" (only for your own import, stopping the AI request) and closing the page mid-import (nothing saved) |
| Ollama Cloud | `ollama-cloud.test.js` | Against a stand-in Ollama acting as the cloud: `Authorization: Bearer` only when `OLLAMA_API_KEY` is set (chat and the health check); no `format` for the cloud, the schema and "Reply with JSON only" in the system prompt, JSON taken out of a fence or surrounding text, then validated, retried once, then the rules; local Ollama keeps `format`; 401/403, 429 and 5xx (also a non-JSON error page) each fall back with its notice and skip Ollama for a minute; a missing cloud model; the startup check refusing Ollama Cloud without a key and warning without a daily limit; the key in no log or message; `AI_DAILY_LIMIT_PER_USER` through the API per user (a JSON route) and per logged-out visitor (an upload), counted once per request |
| Request validation | `validation.test.js` | Every field of every route that reads a body, sent as a number, a list, an object or `null` (a list of numbers for list fields, text for object fields), and every required field left out: always a `400` naming the field, never a `500`. Also a JSON list as the body, a repeated multipart field, and that well-formed requests still reach the controllers' own checks |
| Design detection | `design-detection.test.js` | Reading an uploaded resume's design from fixture files with a known design (`fixtures/design/make-fixtures.mjs`): serif or sans, the accent colour, one or two columns, header alignment, section order and the user's own headings, bullets and a photo, in PDF and DOCX; a file whose design can't be read gives `null`, never an error |
| Uploaded originals | `original-files.test.js` | An imported resume's original file: stored unchanged and private to its owner, shown and downloaded through `GET /resumes/:id/original`, the DOCX preview, the ATS check on the original, never carried into copies, deleted with its resume |
| Production | `production.test.js` | The startup check for required settings (and a strong `JWT_SECRET` in production), the warning for missing Cloudinary keys in production, the health check, no `X-Powered-By` header |
| Account settings | `account.test.js` | Profile and avatar (validation, square crop), contact details and preferences as defaults for new resumes, cover letters and tailoring; email change (wrong password, address in use, link to the new address, notice to the old one, expired / reused / other user's token); password change logging out other sessions; log out everywhere; rate limits |
| Emails | `email.test.js` | Every account email has a plain-text and an HTML version with the same words, a subject naming ResumeCraft, links written out in full, no images or spammy wording, and a name that can't inject HTML; `sendEmail` sends both versions from `EMAIL_FROM` (default `ResumeCraft <onboarding@resend.dev>`) and logs one line, `Email sent: id=<id>` or `Email failed: <error name>`, never Resend's error message; "forgot password" through the API logs no address, token or key. Resend is replaced by a local stand-in |
| Account data | `account-data.test.js` | The ZIP export (all the user's JSON, originals and photos, nothing of anyone else's; rate limit) and account deletion (nothing left in any collection or on Cloudinary; other users untouched) |
| Pending deletions | `pending-deletions.test.js` | Cloudinary deletions that fail (or can't run without keys) are queued and retried until they succeed (`npm run cloudinary:retry`, also on every server start) |
| ATS optimize | `ats-optimize.test.js` | The improved copy: structure fixes, every change listed, keywords, AI rewrite safety checks; never adds a skill that isn't in the original |
| Cover letters | `coverLetters.test.js` | Banned phrases (English and German, whole words, German inflections); the strength check (each of the six checks passing and failing, with tips; length warns at 120–189 words for "standard" and fails below 120 or above 320); `evidenceWords` when all the evidence is used and the letter is still short (and not otherwise); generated letters: an opening linking the top need to real evidence, three different openings and choosing one (only the opening changes), evidence in natural sentences ("In my role as X at Y, I ...", no quoted lines, the opening's example not repeated), the achievement story in the user's words, the company interest, availability and a German salary expectation (none in English letters), a confirmed skill's note in the user's words, no skill or number that isn't in the resume or confirmed notes, no generic phrases, placeholders for the recipient and "Why this company?", the user's own answers used as given, tones and lengths; German letters use "Sehr geehrte Damen und Herren" without a name and close formally; salutations ("Sehr geehrte Frau Schmidt," / "Sehr geehrter Herr Schmidt," / "Guten Tag Anna Schmidt,", "Dear Ms./Mr. Schmidt," / "Dear Anna Schmidt,"); Regenerate and the hand-edited flag; CRUD with ownership checks and a sanitized body; AI letters with a new number, skill, employer (English or German) or a cliché ("dynamic", "passionate", "teamfähig") are dropped for the template, and an AI opening with a cliché or invented fact is replaced by a template opening |
| Applications | `applications.test.js` | The options panel (`POST /jobs/options`) and tailoring with options; hidden bullets kept and restorable (a rejected review change, or the editor's save); tailoring a tailored copy is flagged with its base resume; the same resume for the same job replaces the existing version or adds one; deleting checks ownership and leaves no cover letter or job orphaned; the original never changes |
| Tailoring service | `tailoring.test.js` | The tailoring service without the API: fixed bugs (years like "1.5+", sentences split at "Node.js", "REST APIs APIs", skills added on a generic word); a bullet may only name skills its own job shows; with a stand-in AI, different jobs get clearly different headlines, summaries and bullets; every option (featured skills, excluded projects, bullets per job, template, language, Fit to one page); the job's company is mentioned but never added as an employer or to your own work (English and German) |
| Job tailoring | `jobs.test.js` | Job analysis (title, company, seniority, must-have vs nice-to-have, responsibilities); a tailored copy (headline, summary, bullet and project order, the job's wording, skills with evidence, template and Fit to one page); a skill the resume doesn't show is never added without confirmation, even from a forged analysis; the original never changes; the match % never counts unconfirmed skills; confirming needs a note and an explicit placement (Skills only, or a bullet the user writes under a chosen job or project, refused if it adds a number or skill they didn't write, and nothing is guessed from the note); "I don't have this"; the saved jobs list; confirmed skills survive rejecting every change in the review; with a stand-in AI, invented skills and new numbers are dropped |

**Browser tests** (files in `server/e2e/`). They start the API (port 5055), Vite (port 5174) and a headless browser themselves, and stop them afterwards:

| Suite | Command | What it checks |
| --- | --- | --- |
| ATS checker + review | `npm run test:e2e` | The ATS checker page as a guest and logged in: upload, progress steps, results, "What the ATS sees", generating the optimized version, the import banner note, phone width and dark mode. Then the review screen: scores, side-by-side previews with highlights, accept / reject (surviving a refresh), the skills checklist, re-score, placeholders highlighted in the review and the editor (never in the PDF), the editor banner, the read-only review after an editor edit, the dashboard's ATS badge and Re-check |
| Fit to one page | `npm run test:e2e` (`fit-one-page.test.js`) | In the editor: a resume a little over one page fits when the switch is turned on and only the switch is saved; turning it off restores the saved design and the preview's settings exactly; a very long resume shows "still N lines too long" with suggestions, never goes below the minimums and never hides content |
| Tailor to a job | `npm run test:e2e` (`tailor.test.js`) | From the dashboard: paste a job, pick a resume, analyze; move and remove skills; tailor; the match ring and breakdown; evidence on hover; "I have this skill" with an edited bullet (the % goes up), a bullet that adds a number refused, Skills only; "I don't have this" kept after a reload; Review changes; saved jobs; the resume card's entry point; the original never changes |
| Cover letters | `npm run test:e2e` (`coverLetter.test.js`) | From the match report: generate a German letter for Frau Schmidt; the editor shows it in the resume's template with "Sehr geehrte Frau Schmidt,", "Bewerbung als ...", a German date, the recipient block, the achievement story, start date and salary expectation, and a signature line; placeholders highlighted; the strength check, with the length warning and the "evidence for about N words" note; choosing another of the three openings changes only the opening; a hand edit is saved; Regenerate in English warns before replacing it; Download PDF warns while placeholders are unfilled; answering "Why this company?" clears them; the dashboard's application card and its links |
| Settings | `npm run test:e2e` (`settings.test.js`) | On a desktop and a phone: the side nav (desktop) and the list of sections (phone, each section on its own page with a link back), no sideways scrolling; Profile saved with a toast and used by new resumes, the avatar cropped, uploaded and shown in the account menu, then removed; Email: a wrong password, "Check your new inbox", the link opened while logged out (log in, back to the link, changed), expired and invalid links; Password: show/hide, the strength hint, mismatch, other sessions logged out; Sessions: log out of all devices after a confirmation; Preferences: the theme at once, language, date format and the default template (used by new resumes); Your data: the ZIP download, and deleting the account (password + DELETE) ending on the landing page with a message |
| Download PDF | `npm run test:e2e` (`pdf-download.test.js`) | In the resume editor and the cover letter, on a desktop and a phone: Download PDF opens the print dialog with the resume's fonts loaded and the title as the file name (`print()` is stubbed, since a headless browser can't show the dialog). Guards against the bug where printing waited for fonts the page never loads |
| Keep the original design | `npm run test:e2e` (`import-original.test.js`) | Uploading a resume: "Your original" shows the real file with two choices and nothing switches to a template on its own; "Edit with a matching template" shows the original beside the closest template and opens the editor with the matched design; "View original" in the editor; "Keep my original design" (all pages, download unchanged, ATS check on the file, the dashboard card shows the original); "Choose a different template" keeps the section order and headings; a Word file shows as a preview; another user can't open someone's original |
| Import progress | `npm run test:e2e` (`import-progress.test.js`) | Importing with a slow stand-in Ollama: the steps (Reading file, Extracting text, Understanding sections with AI) with the time so far; "Use quick import instead" finishes at once with the rule-based parser and stops the AI request; the dialog and the editor's import banner say AI was skipped; left alone, the import falls back after `AI_IMPORT_TIMEOUT_MS` and the banner says the AI took too long |
| No sideways scrolling | `npm run test:e2e` (`no-overflow.test.js`) | No page scrolls sideways at 390px wide (every page of `e2e/pageTour.js`, including the editor's Design tab and template picker); a failure names the page and the widest elements |
| App shell | `npm run test:e2e` (`app-shell.test.js`) | The top navigation: Log in / Sign up when logged out; the main links (the current one marked), dark mode toggle and account menu when logged in; on a phone the links move into the account menu, which works from the keyboard too |
| Public pages | `npm run test:e2e` (`auth-pages.test.js`) | The landing page (headline, one primary action, the ATS checker link, real template thumbnails, no motion with reduced motion), the sign-in pages (one card under the wordmark, inline field errors linked for screen readers, server errors in an alert, the flows end to end) and the 404 |
| Browser cleanup | `npm run test:e2e` (`browser-cleanup.test.js`) | The tests' cleanup stops every process of the browser a run started (found by its profile folder) and nothing else |
| PDF round trip | `npm run test:roundtrip` | Every template: renders a sample resume, prints it to PDF the way the app does, extracts the text with the ATS checker's extractor, and checks that the headings are recognised, the name comes first, each job title is right above its bullets, every contact detail (the website included) and every skill is there as text, and there are no stray separators or spaced-out letters. Extra cases cover settings that change a layout's text order (Timeline Plus with two columns, Infographic with skill levels), a resume a little over one page that prints on exactly one page with Fit to one page on, and a cover letter in three layouts (Classic, Sidebar Pro, Color Block): one page, the name first, then the subject, greeting, opening, achievement story, close and sign-off in order, the name last, with no stray separators. It also fails if any layout steps outside the design foundation's scales. `ROUNDTRIP_ONLY=classic` checks only the templates whose id starts with "classic" |

**Client** (in `client/`): `npm run lint` (oxlint and the style check), `npm test` (unit tests: the style check, matching an upload's design to a template, the password strength hint) and `npm run build` (the production build compiles).

What the tests need:

- **MongoDB** at `mongodb://127.0.0.1:27017`. If nothing answers there, the tests run `docker compose up -d --wait` (the same as `npm run db:up`). To use another server, set `TEST_MONGO_URI`. Every run uses throwaway databases and deletes them at the end.
- **For the browser tests:** Edge or Chrome installed (found automatically, or set `BROWSER_PATH`) and ports 5055 and 5174 free (your dev servers on 5000 and 5173 can keep running; change the ports with `API_PORT` / `CLIENT_PORT`).

**The AI suites run twice:** `npm test` runs them against a stand-in for the Claude API, and `npm run test:ollama` runs the same files (the same safety checks) against a stand-in for Ollama (`tests/helpers/fakeOllama.js`, chosen by `tests/ollama.env`). Neither needs Ollama installed or a Claude key.

No real keys are used: the fast suites never read `server/.env` (they load `app.js` directly), the browser tests start `server.js` with the AI, photo and email keys blanked out (and `AI_PROVIDERS=off`, so a local Ollama is never used), and where a test needs those services it uses local stand-ins. Test files are fictional (`server/tests/fixtures/`; `ats/make-fixtures.cjs` rebuilds the ATS ones). The browser tests save screenshots, PDFs and extracted text in your temp folder under `resume-builder-e2e/`, for when a check fails.

### Continuous integration (GitHub Actions)

| Workflow | Runs on | What it runs |
| --- | --- | --- |
| [CI](.github/workflows/ci.yml) | Every push | The server's `npm run lint`, `npm test` and `npm run test:ollama` (with a MongoDB service container), and the client's lint, unit tests and build |
| [Browser tests](.github/workflows/browser-tests.yml) | Pull requests to `main`, or by hand from the Actions tab ("Run workflow") | `test:roundtrip` and `test:e2e` side by side, with Chrome installed on the runner. If a suite fails, its screenshots and PDFs are uploaded as an artifact |

CI installs packages with `npm ci` from `package-lock.json`, so commit that file when you add or update a package.

---

## Challenges and Solutions

**PDFs that looked right but read wrong.** Some templates exported PDFs that an ATS read as `S U M M A R Y`, with stray `· · ·` separators, or with job titles separated from their bullets. They looked fine on screen, so the bug was invisible. *Solution:* a round-trip test that prints every template to PDF the way the app does, extracts the text with the ATS checker's own extractor, and checks the headings, the order and the separators. Its lessons became rules for every layout: no letter-spacing, no faded or positioned text, and every separator, icon, section number or monogram drawn as a shape so it never turns up in the text.

**Page breaks for a web page that has to print as paper.** The preview is one long HTML page, but the PDF has fixed pages, and the browser's own page breaking split job entries, left headings stranded at the bottom of a page and couldn't keep a layout's decorations tidy. *Solution:* the app paginates itself. Every piece that must stay whole is marked as a block; the hidden full-length sheet is measured, and any block that would cross a page's bottom margin gets padding that moves it to the next page, the same way on screen and in the PDF. Headings and job titles keep with what follows, and lists have orphan/widow control (at least two items on each side of a break, so a title always keeps its first two bullets). Decorations that span a break, like card tints, a timeline's line and the rule between two columns, are drawn page by page from the blocks' measured positions, so they never cross the page margins, never leave an empty stub behind and never run beside an empty column. A dotted rule is drawn as a pattern of gaps laid over the line.

**Importing real-world resumes.** PDFs store text in drawing order, not reading order. Real CVs also wrap long lines, put dates in odd places and use brackets that split across lines. The parser worked on tidy test files and broke on real ones. *Solution:* fixes for each failure, plus a regression test on an anonymised real CV's text, in both the PDF's own order and in reading order.

**Letting AI help without letting it lie.** Asked to "strengthen" a bullet, a language model happily adds a percentage or a skill the person never mentioned. *Solution:* every AI rewrite is checked against the original, and rewrites that add numbers, skills or employers are rejected. Where a number would help, the optimizer adds a visible `[X%]` placeholder instead. It's highlighted in the review and the editor but never printed in the PDF.

**Undoing one change out of many.** Accepting and rejecting optimizer changes in any order had to give exactly the original when everything was rejected. *Solution:* each change is stored as a small operation (e.g. "replace this bullet", "move this line to the subtitle"). The resume is rebuilt from the original plus every change that isn't rejected, so each change reverts exactly. Edits made later in the editor can't be expressed as these operations, so the decisions lock once the resume is edited there, rather than silently overwriting those edits.

**Saving without losing keystrokes.** With autosave, a save can finish while the user is still typing, or a photo upload can finish during a save. *Solution:* the editor tracks a version number and only marks the resume "Saved" when nothing changed during the save. The server sets personal info field by field, so a save never overwrites a photo uploaded at the same moment.

**Fonts missing from the PDF.** The browser could print before the Google Fonts arrived in the print frame, which silently fell back to a default font. *Solution:* the font files themselves are passed to `react-to-print`, which waits for them to load.

**A big first download.** The production build put the editor, the rich text editor and every template into large bundles. *Solution:* every page except the landing page loads on demand, and the rich text editor has its own chunk. The bundler's default also pulled React into that chunk, which would have made every page load it, so that default is turned off. An error boundary shows a "Reload" message if a page's code fails to download.

**Configuration mistakes that fail quietly.** Without `JWT_SECRET`, the server started fine and then failed every login with a 500. Without `CLIENT_URL`, the browser blocked every request with a CORS error. *Solution:* the server checks its required settings at startup and refuses to start, listing what to fix.

---

## What I Learned

- **Test with real data early.** My own CV exposed bugs that sample data never did: the import lost job titles, and my templates weren't ATS-safe.
- **PDFs don't store text in reading order.** CSS letter-spacing, opacity and positioning changed how text was extracted. An automated round-trip test across every template took the pass rate from 4/45 to 100%.
- **Professional design is mostly rules, not decoration.** A shared foundation (type scale, spacing rhythm, palettes) enforced by tests made 16 layouts look consistently polished.
- **Print is harder than screens.** Page breaks needed orphan and widow control, and backgrounds had to be drawn page by page so nothing crosses the margins.
- **AI needs guardrails.** Every AI rewrite, tailored resume and cover letter passes a safety check: no invented numbers, skills, companies or titles. Missing skills are only added when the user confirms them.
- **Design for undo from the start.** Rebuilding the resume from the original plus accepted changes made accept/reject reliable, even when changes depend on each other.
- **Fail fast in production.** The server refuses to start with missing settings instead of failing on every request.

## Future Improvements

- Public share link for a resume
- Import from LinkedIn
- Version history for a resume (go back to an earlier save)
- Client-side component tests (Vitest + Testing Library) next to the browser tests
- Move stored original files (uploaded PDFs and DOCX files) from MongoDB to file storage (e.g. private Cloudinary or S3 objects with signed URLs) before scaling up. Each is up to 5 MB in its own collection today, which is fine for a small user base but makes the database grow quickly and slows backups.
