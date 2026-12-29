# Security and privacy

## Where the data is

| Data | Place |
| --- | --- |
| Samples, analysis, notice, estimate | The browser only |
| Files and form of a saved case | The app's Postgres database in AWS Amplify, region us-east-2 |
| Documents such as the bill of lading | Never uploaded. Only their fingerprint, number, date and file name are kept, and only if the case is saved |
| Email and password | Amplify Auth. The app never stores the password |

Preview and production have separate databases.

## Who can see a saved case

| Person | Can | Cannot |
| --- | --- | --- |
| Owner | Read, delete, share | Edit it, or change its date or fingerprints |
| Another user | Nothing | See that it exists |
| Recipient of a link, with the PIN sent to their email | Read that one case until the link expires or is disabled | List cases, or learn who owns it |
| Anyone else with that link | Nothing | See whether the link is valid |
| Visitor without a link | Nothing | |

Whoever administers the AWS account can access the database directly. The seal protects against changes made through the app, not against its administrator. Sending the fingerprints to the other party on the day of sealing closes that gap.

## How it is enforced

- Row level security on both tables, with one policy per operation.
- Grants by column: the client cannot write the owner, the date, the fingerprints, the token or its expiry.
- No `UPDATE` grant on either table.
- `shared_case` is the only function with elevated rights. It takes an exact token, answers only the verified address the link is for (or its owner), ignores expired links and never returns the owner.
- Tokens are random 122-bit values made by the database.
- The publishable key in the browser identifies the app. It grants nothing by itself.
- One account holds up to 20 cases and 20 MB. Saves of the same account wait for each other, so many at once cannot pass the limit.
- An account works only after its address is verified with a six-digit code. Signing up answers the same for a new address and a registered one.
- Codes and PINs last ten minutes and stop working after three wrong tries.
- Passwords have at least 12 characters.
- The published page carries a content security policy: it runs only its own scripts and styles, and connects only to its own backend. The code never inserts text as HTML.
- The app does not open inside another site's frame.
- Files are read in the browser with size limits, also after decompressing an Excel workbook.
- All traffic uses HTTPS, and the managed firewall of AWS Amplify stands in front of the site and the backend.

## How it is tested

`scripts/check-backend.ts` acts as an owner, another user, the recipient of a link and a visitor against the local backend, and fails if any of these is possible:

- another user reads, deletes or shares the case, or disables its link;
- the owner edits a sealed case or chooses the expiry of a link;
- a client sets the date, a fingerprint or the owner;
- a shared link shows the owner's alerts;
- an account passes its limits by saving many cases at once, or signs up with a short password;
- someone enters without verifying their address, or with a wrong code or PIN;
- a visitor or another account opens a link that is not for them;
- a visitor reads the tables, lists links, or opens a disabled link or an unknown token.

It creates users and reads their codes from the local test mailbox:

```sh
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local node scripts/check-backend.ts
```

GitHub Actions checks types, tests, the build and the signatures of the packages on every push. Its actions are pinned to an exact version. CodeQL analyzes the code on every push, and Dependabot proposes updates.

## Known limits

- **Codes depend on the email arriving.** Amplify sends up to 100 emails a day for the whole AWS account, from a shared address. A real service needs its own mail server.
- **Password guessing is only slowed by Amplify's limit,** 600 attempts per minute from one address. The app has no second factor for accounts.
- **The session lives in the browser's local storage,** because the backend is on another domain. The content security policy reduces the risk of a script stealing it.
- **`npm audit` reports GHSA-q747-mqgr-4gh7** in `better-auth`, a dependency of the Amplify SDK. It concerns sign-in by phone number, which this app does not use. Version 1.7.16 fixes it, but the SDK pins 1.7.7: on 29 December 2026 there was no SDK release with the fix.
- **There is no `frame-ancestors` header,** because Amplify static hosting cannot set one. The app refuses to open in a frame by itself.
- The recipient of a link can download or copy what they see. Whoever controls that mailbox can open it.
- The app does not verify that a reading is true, or that a document is authentic.
- The fingerprint of an original Excel workbook is computed in the browser, unlike the ones of the sealed CSV files.
