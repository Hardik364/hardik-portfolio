# Hardik Bajaj — Portfolio

Personal site and case studies. Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lenis
smooth scroll · light and dark themes.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

Needs Node.js 20.9 or newer.

## Edit the content

Everything visitors read lives in two files, so you don't need to touch the components:

- **`lib/data.ts`**: name, intro, links, stats, experience, projects, services, skills and
  education, plus two switches:
  - `profile.booking`: paste a free [Cal.com](https://cal.com) link (for example
    `https://cal.com/your-name/15min`) to show a **Book a call** button beside the contact form.
    Leave it empty to hide the button.
  - `githubActivity`: repositories listed in `hidden` never appear in the live GitHub panel;
    `show: false` removes the panel.
- **`lib/case-studies.ts`**: the case-study pages, `/work/openchat` and `/work/flexitout`.

In `public/`:

- **Resume**: replace `public/Hardik_Bajaj_Resume.pdf` and keep the file name.
- **Screenshots**: `public/projects/<name>-dark.png` and `<name>-light.png`, each a 1440×900
  browser window captured at 1.5× (2160×1350). If a product has no light theme, set
  `shot.themed: false` in `lib/case-studies.ts` and the dark files are used in both themes.
- **Screen recordings**: see [Video loops](#video-loops).

## Deploy

1. Push this folder to a GitHub repository.
2. On [vercel.com](https://vercel.com), choose **Add New → Project** and import the repository.
   No build settings are needed.
3. Under **Settings → Environment Variables**, add `RESEND_API_KEY` and any optional variables
   from the table below. Then use **Deployments → Redeploy**, because a variable only reaches
   deployments made after it was added.
4. Optional custom domain: add it under **Settings → Domains**, set `NEXT_PUBLIC_SITE_URL` to it
   (for example `https://hardikbajaj.dev`) and redeploy.
5. Put the URL on your resume, LinkedIn and GitHub profile.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | Contact form | From [resend.com](https://resend.com). Without it, the form asks visitors to email you directly. |
| `CONTACT_TO_EMAIL` | Optional | Where messages go. Defaults to `profile.email`. |
| `CONTACT_FROM_EMAIL` | Optional | The sender. Needs a domain verified in Resend. Defaults to `Portfolio <onboarding@resend.dev>`. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Your custom domain, used for link previews, `sitemap.xml` and `robots.txt`. Otherwise Vercel's production URL is used. |
| `GITHUB_TOKEN` | Optional, recommended | Raises the GitHub panel's API limit. Needs no permissions. |
| `GEMINI_API_KEY` | Optional | Lets the voice guide answer any typed or spoken question with Google's Gemini AI. A free key; see [Voice guide AI](#voice-guide-ai). |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Optional | A natural voice for the voice guide, from Azure's free tier. See [Voice guide voice](#voice-guide-voice). |
| `AZURE_SPEECH_VOICE` | Optional | The Azure voice. Defaults to `en-IN-PrabhatNeural`, a male Indian English voice. |
| `GEMINI_MODEL` | Optional | The Gemini model to ask first. Defaults to `gemini-flash-lite-latest`, the quickest; when it's busy, `gemini-flash-latest` is asked next. |

To test locally, copy `.env.example` to `.env.local` and fill in what you need. `.env.local` is
git-ignored. Never commit keys.

## Contact form

Messages arrive by email through [Resend](https://resend.com), which is free at this volume. Each
email's reply-to is the visitor's address, so hitting Reply answers them directly. Until a key is
set, the form still works for visitors: it tells them to email you and gives them a mail link.

1. Sign up at resend.com with the same address as `profile.email` in `lib/data.ts`. Until you
   verify a domain, Resend only delivers to the address you signed up with.
2. Create an API key with sending access.
3. Add it to Vercel as `RESEND_API_KEY` and redeploy.
4. If you later buy a domain, verify it in Resend and set `CONTACT_FROM_EMAIL`, for example
   `Hardik Bajaj <hello@yourdomain.com>`.

Spam protection is built in:

- a hidden honeypot field;
- forms submitted less than 3 seconds after the page opened are dropped;
- each visitor can send 5 messages every 10 minutes.

## Voice guide AI

With `GEMINI_API_KEY` set, the voice guide sends typed and spoken questions to Google's Gemini AI,
so it can answer questions the script can't ("Have you led a team?", "What did you test at
Sprouts.ai?"). It answers as you, in the first person. The AI only sees what the site says about
you, from `lib/guide-facts.ts`, and is told not to guess beyond it, not to agree to anything on
your behalf (interviews, rates, start dates) and to say it's an AI if asked. The tour and the
topic buttons still use the script.

1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sign in with a Google
   account and choose **Create API key**. Leave billing off: then the free tier can never charge
   you, and if visitors use up its daily limit, questions just return an error until it resets.
2. In Vercel, add it as `GEMINI_API_KEY` under **Settings → Environment Variables**, then
   redeploy.

It asks Gemini's quickest model first, Flash-Lite. When Google is busy and turns free requests
away, it tries Flash next. If the key is missing, both are busy or the free limit is used up, the
guide quietly answers from its script instead. Each visitor can ask 20 AI questions every 10 minutes. The chat box
tells visitors that their typed and spoken questions go to Google's Gemini AI. On the free tier,
Google may use what's sent to improve its products, so the facts file holds nothing that isn't
already on the site.

## Voice guide voice

Browser voices sound robotic in most browsers, and they differ from one browser to the next. With
an Azure key, the voice guide speaks in Azure's natural `en-IN-PrabhatNeural` voice everywhere,
and the orb moves with its loudness. Azure's free tier (F0) gives 0.5 million characters a month.
Each scripted sentence is recorded once and then served from browsers' and Vercel's caches, so
the quota mostly goes to AI answers, at about 200 characters each.

1. Sign up at [portal.azure.com](https://portal.azure.com). Azure asks for a card and a phone
   number to verify you, and after 30 days the account has to move to pay-as-you-go. A Free (F0)
   resource stays free: it stops at its monthly limit instead of charging.
2. Choose **Create a resource**, search for **Speech** and create one. Pick your subscription,
   a new resource group, region **Central India**, any name, and the **Free F0** pricing tier.
3. Open the resource's **Keys and Endpoint** page. Copy **KEY 1** and the **Location/Region**
   (for example `centralindia`).
4. In Vercel, add them as `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, then redeploy.

If Azure is down, out of free characters or not set up, the guide uses the browser's voice
instead. The voice route only reads sentences from the guide's script and AI answers the guide
has signed, so nobody else can spend the quota.

## Live GitHub panel

The **Live from GitHub** panel under Selected work shows your public repositories, recent pushes
and languages. It is built on the server and refreshes at most once an hour.

- **If GitHub fails during a refresh**, the last good version stays up.
- **If GitHub fails during a build**, the saved copy in `lib/github-snapshot.json` is used.
  `npm run snapshot` refreshes that copy; run it now and then.
- **`GITHUB_TOKEN`** is worth adding on Vercel, because GitHub allows only 60 anonymous requests
  an hour per IP address and Vercel's servers share addresses. Create a
  [fine-grained token](https://github.com/settings/personal-access-tokens/new) with repository
  access set to *Public repositories* and no permissions. If it expires, the site logs a warning
  and carries on without it.

## Video loops

The project cards and case-study heroes play short, silent screen recordings over their
screenshots:

- a clip downloads only when it's on screen and pauses when it leaves;
- clips are skipped for visitors who prefer reduced motion or use Data Saver;
- the screenshot underneath always stays, so nothing is lost if a clip doesn't play.

Clips live at `public/projects/<name>-<theme>.mp4`, matching the screenshots. OpenChat and
FlexItOut both have `-light` and `-dark` clips, and each one follows the site theme.

To make or replace a clip, record 12–20 seconds of the product in a 1440×900 window with any
screen recorder, then run:

```bash
npm run clip -- "C:\path\to\recording.mp4" flexitout-dark --from 2 --to 18
```

The command:

- trims to `--from`/`--to` (seconds, both optional);
- fits the frame to 1440×900 at 30 fps and drops the audio;
- cross-fades the end into the start, so the loop never jumps;
- writes `public/projects/flexitout-dark.mp4`.

Aim for under 1 MB; `--crf 27` gives a smaller file. It needs ffmpeg:
`winget install Gyan.FFmpeg`, then open a new terminal.

The current FlexItOut clips scroll through the landing page. A recording of a real workout, with
the webcam pose tracking counting reps, would show the product far better.

## Extras

- **Ctrl K / ⌘ K** opens a command menu to:
  - jump to any section or case study;
  - switch theme;
  - copy your email;
  - download the resume;
  - open your links.
- **Sound**: optional interface sounds, off by default and remembered per visitor. Switch them on
  from the footer or the command menu.
- **Theme** follows the visitor's system setting until they choose one.
- **Voice orb**: the hero's WebGL orb reacts to the pointer and to clicks. On devices without a
  capable GPU it falls back to a CSS version.
- **Voice guide**: tapping the orb opens a chat box that greets the visitor out loud and walks
  them through the site. It offers a full tour, topic buttons (experience, projects, skills,
  about, contact, resume), typed questions and, in Chrome, Edge and Safari, spoken ones. Each
  answer scrolls to its section, and the orb talks while the guide speaks.
  - It speaks as you, in the first person ("I built…"). Its greeting says it's a voice version
    of you (an AI version when the AI is on), and the chat box is titled "Hardik · AI voice" or
    "Hardik · voice guide", so visitors know they aren't talking to you live.
  - With Azure set up, it speaks in a natural Indian English voice on every browser. See
    [Voice guide voice](#voice-guide-voice). Without it, or if Azure is unavailable, it uses the
    browser's built-in speech: a male English voice where it can find one, Indian English first.
    Where no voice works, it answers in text only. Visitors can mute it, and the choice is
    remembered.
  - The tour and the topic buttons follow a script, `lib/voice-guide.ts`, built from
    `lib/data.ts`. When the resume changes, check the hand-written lines there (`ROLE_NOTES` and
    the about line).
  - With a Gemini key, typed and spoken questions are answered by AI instead. See
    [Voice guide AI](#voice-guide-ai).
- **Reduced motion** is respected throughout:
  - the orb draws one still frame;
  - video loops and text scrambles are skipped;
  - reveals become simple fades.

## Where things are

| File | What it holds |
| --- | --- |
| `app/layout.tsx` | Fonts, SEO and link-preview metadata, site-wide chrome |
| `app/page.tsx` | Home page; loads the GitHub panel's data (hourly) |
| `app/work/[slug]/` | Case-study pages and their link-preview images |
| `app/api/contact/route.ts` | Contact form endpoint: validation, spam limits, sending through Resend |
| `app/api/guide/route.ts` | The voice guide's AI answers, through Gemini's free tier |
| `app/api/voice/route.ts` | The voice guide's natural voice: one sentence to an MP3, through Azure |
| `app/globals.css` | Colour tokens for both themes, grain, theme-switch reveal, orb fallback |
| `components/chrome.tsx` | Preloader, custom cursor, scroll progress, nav, theme toggle, interface sounds |
| `components/command-menu.tsx` | The Ctrl K / ⌘ K command menu |
| `components/hero.tsx` | Hero, rotating role, live IST clock |
| `components/voice-orb.tsx` | The WebGL voice orb |
| `components/voice-guide.tsx` | The voice guide's chat box and the orb's tap target |
| `lib/voice-guide.ts` | What the voice guide says, and how it reads questions |
| `lib/speech.ts` | The voice guide's speech: Azure recordings, or the browser's speech synthesis |
| `lib/natural-voice.ts` | Azure voice settings, and signatures for AI answers |
| `lib/guide-facts.ts` | What the voice guide's AI knows: the site's content as plain text |
| `components/signal-field.tsx` | The animated network behind the hero |
| `components/projects.tsx` | Featured projects and the "more work" grid |
| `components/github-pulse.tsx` | The Live from GitHub panel |
| `components/case-study.tsx` | Case-study page layout |
| `components/diagrams.tsx`, `code-block.tsx` | Architecture diagrams and code samples in the case studies |
| `components/browser-frame.tsx` | Browser frame, theme-aware screenshots, video loops |
| `components/transition.tsx` | Page transitions, including the card-to-case-study morph |
| `components/sections.tsx` | About, marquee, experience, services, skills, education, contact, footer |
| `components/contact-form.tsx` | Contact form |
| `components/motion.tsx` | Reusable animations: text reveals, scramble text, magnetic buttons, counters |
| `lib/github.ts` | GitHub fetch and fallback |
| `lib/sound.ts` | Interface sounds (Web Audio, off by default) |
| `scripts/` | `npm run clip` and `npm run snapshot` |
