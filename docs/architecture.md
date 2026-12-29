# Architecture

```mermaid
flowchart LR
  files[CSV or Excel files] --> browser
  subgraph browser[Browser]
    engine[Rule engine] --> view[Analysis, notice, estimate]
  end
  browser -- "only when saving or sharing" --> amplify
  subgraph amplify[AWS Amplify]
    hosting[Hosting]
    auth[Auth]
    api[Data API] --> db[(Postgres)]
  end
  hosting --> browser
```

The analysis runs entirely in the browser. The backend is only involved when someone signs in, saves a case or opens a shared link.

## Code

| Folder | Contents |
| --- | --- |
| `src/engine/` | The rules: excursions, custody, findings, deadlines and the CSV reader. No interface, no network, no dependencies |
| `src/app/` | The React interface |
| `src/feeds/` | The simulated messages behind "Replay the trip" |
| `migrations/` | The database, one file per change |
| `cases/` | Files of the four samples told in the user guide, written by `scripts/generate-cases.ts` |
| `tests/` | Tests for the engine, the forms, the notice, the estimate and the Excel reader |
| `scripts/check-backend.ts` | Tests accounts, codes, privacy, sealing and links against the local backend |

Useful files in `src/app/`:

| File | Purpose |
| --- | --- |
| `address.ts` | The address of each page |
| `trips.ts`, `cases.ts` | The 364 sample containers: a light index, and readings generated when one is opened |
| `finder.ts`, `alerts.ts` | The cascade, the search and the alerts, without interface |
| `metrics.ts` | Key figures and the technical audit: defrost cycles, reception, gaps and drift |
| `Voyage.tsx`, `voyage.mp4` | The trip on the front page: a film of the container from truck to truck, with the readings of a sample trip drawn over it. It can be paused or dragged, and stays still for people who ask for less motion |
| `Proof.tsx` | The worked example of the front page |
| `Account.tsx` | Sign-up, sign-in, the code sent by email, and password recovery |
| `Shared.tsx` | Creating a link for one address, and the page that opens it with a PIN |
| `Audit.tsx` | The technical audit, on the front page and in the carrier's view |
| `VerifyPrint.tsx` | Checks a SHA-256 fingerprint that someone pastes |
| `products.ts` | Foods and their published temperatures |
| `own.ts` | Turns a person's form and files into a case for the engine |
| `papers.ts` | Documents, contradictions between them, and the check digit of the container number |
| `notice.ts`, `claim.ts` | The notice to the carrier and the legal limits |
| `xlsx.ts` | Reads Excel workbooks without a library |
| `backend.ts` | Every call to Amplify. Its SDK loads only when needed |
| `text.ts`, `ownText.ts`, `claimText.ts`, `finderText.ts`, `homeText.ts` | All wording, in English and Spanish |

## Database

| Table | Contents |
| --- | --- |
| `saved_cases` | Name, form details, the original CSV text, two fingerprints, the sealing date and the alerts for searching |
| `case_shares` | One link per case: a random token, the address it is for and an expiry date |

- A trigger, `seal_saved_case`, computes the fingerprints and the date on insert. The client has no permission to write those columns.
- Nobody is granted `UPDATE` on `saved_cases`.
- A function, `shared_case`, returns one case for one exact, unexpired token, and only to the verified address it is for, or to its owner. Visitors have no access to the tables.

Each Amplify environment has its own database. The repository holds the structure, never the data.

## Addresses

| Address | Page |
| --- | --- |
| `/` | Front page |
| `/RWSU4829157` | A sample container |
| `/analyze` | A person's own container and saved cases |
| `/login`, `/signup` | Account |
| `/shared#<token>` | A sealed case opened from a link, after a PIN sent by email |
| Anything else | A page that says it was not found |

`spa_fallback` in `amplify.jsonc` serves the app on all of them. The first addresses, such as `/?case=own`, still work.

## Carrier telemetry

Today the container's log is uploaded as a file. Some carriers also deliver it through an API to customers who contract that service:

| Carrier | Service | API, as published by the carrier |
| --- | --- | --- |
| Maersk | [Captain Peter](https://www.maersk.com/news/articles/2023/03/17/maersk-launches-api-integrated-reefer-solution-with-shareable-datalog) | The Integrated package pushes the temperature log to the customer's system |
| Hapag-Lloyd | [Hapag-Lloyd LIVE](https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container-monitoring/hapag-lloyd-live-faq.html) | Data through its API Portal |
| MSC | [iReefer](https://www.msc.com/en/newsroom/press-releases/2025/february/msc-launches-ireefer) | The Ultimate package connects directly with the customer's system |

**Built:** `src/feeds/messages.ts` validates messages in one neutral format, removes repeats and turns them into the same readings that the engine takes from a file. "Replay the trip" exercises it with simulated messages.

**Missing for a real connection:** a server endpoint that receives or fetches the messages, the customer's credentials stored as Amplify secrets, a table for the messages, and a translation from each carrier's format to the neutral one. The last piece needs a customer with a contract. None of these carriers is a partner of this project.

## Decisions

**The samples move with the calendar.** `recent` in `trips.ts` shifts each one by whole weeks when the page opens: the four featured ones by one week at a time, so that their deadlines are running, and the rest by 52, so that they keep their season and never lie in the future. The files in `cases/` keep their original dates.

**Sample alerts are declared, then proven.** The list must not generate 364 trips to show their alerts, so each trip declares its own. A test generates every one and fails if the engine finds anything else.

**The alerts of a saved case come from the browser.** They only help its owner search. The evidence is the sealed files, and a shared link never includes the alerts.

**Fixed rules instead of a language model.** Someone will challenge the result, so the same files must always give the same answer, and each finding must point to its readings.

**Sealing in the database.** A date set by the browser proves nothing, because its owner can change it.

**Ambiguous dates are never guessed.** A file proves its own order when some day is above 12. Otherwise the person chooses, and the choice is saved with the case. Confusing 3 April with 4 March could move a failure from one party's custody to the other's.

**Defrost cycles are recognized by their rhythm.** Rises of 1.5 °C or more that end within two hours count only if they repeat at a regular interval. The chart marks them and never hides a reading.

**Drift is only a hint.** The front page compares the difference between both sensors in the first and last days, without failures or defrost cycles. It does not replace a calibration certificate.

**Short peaks are shown but do not count.** Deviations under two hours, such as defrost cycles, do not count.

**Frozen cargo has only an upper limit.** At −25 °C a frozen product has lost nothing.

**A link is for one address.** A forwarded link must not open. The recipient proves the address with a code from Amplify Auth, so the PIN is checked by the same service as the accounts, with its limit of three tries, and the database compares the address in the session. The app cannot send the link itself: Amplify sends sign-in emails only.

**The token of a link travels after `#`.** Browsers do not send that part of an address to the server, so it stays out of access logs.

**An Excel file becomes CSV before it is sealed.** The database fingerprints that CSV. The app also records the name and fingerprint of the original workbook, computed in the browser, so the person should keep it.

**No library for Excel.** A log only needs the cells of one sheet. The reader is about 130 lines, is tested, and adds no dependency.

**The film of the front page is illustrative.** Its pictures were made with AI: the first frames with Nano Banana, through Higgsfield, and their movement with Gemini. The four clips were trimmed, joined with ffmpeg and stripped of sound. The page draws the temperature, the container out of range and the satellite signal over the film, from the same readings as the chart. Ships do report containers by satellite, but this app does not receive that signal; the note under the film says it is an illustration. The film is 4 MB, loads only when it is on screen, and the chart tells the same trip if it cannot play.

## Built with the AWS Amplify skill

The Amplify part was built with Claude Code and the `aws-amplify` skill from the AWS Agent Toolkit: the app's configuration, the migrations with their grants and policies, the local stack and the deployments.

## Quality checks

`npm run check` runs the type checker, the tests and the production build. Amplify runs it before publishing, so a failing test stops a deployment. GitHub Actions repeats it on every push and confirms that the sample cases match their generator.

Some things need a browser and an account, so they are checked by hand on the published site. On 2026-12-29 these worked, before links asked for a PIN:

- The link to the IMF opens its table, and the estimate gives the expected limit with that day's SDR value.
- A signed-in person fills in the example, analyzes it, seals it and creates a link.
- On the shared page, the sealed fingerprint matches; with one character changed it does not, and a text that is not a fingerprint is explained.
- Once the link is disabled, the shared page no longer opens.

The code for new accounts and the PIN were added later that day:

- In a browser against the local backend, a new account is activated with its code, a wrong PIN is refused, the recipient opens the link with the right one, and the owner sees a note explaining why no PIN was asked.
- On the preview site, the code reaches a real mailbox, and a link opened without a session asks for the address.

The `main` branch is protected: it cannot be deleted or rewritten, and it only accepts commits that already passed the checks and the code analysis on another branch.

Every three days, `.github/workflows/live.yml` confirms that the live app and its database answer. Amplify's free plan pauses a backend after seven days without use, and this check prevents that.
