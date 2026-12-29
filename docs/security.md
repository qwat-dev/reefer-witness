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
| Visitor with a link | Read that one case until the link expires or is disabled | List cases, or learn who owns it |
| Visitor without a link | Nothing | |

Whoever administers the AWS account can access the database directly. The seal protects against changes made through the app, not against its administrator. Sending the fingerprints to the other party on the day of sealing closes that gap.

## How it is enforced

- Row level security on both tables, with one policy per operation.
- Grants by column: the client cannot write the owner, the date, the fingerprints, the token or its expiry.
- No `UPDATE` grant on either table.
- `shared_case` is the only function with elevated rights. It takes an exact token, ignores expired ones and never returns the owner.
- Tokens are random 122-bit values made by the database.
- The publishable key in the browser identifies the app. It grants nothing by itself.
- The published page carries a content security policy: it runs only its own scripts and connects only to its own backend.

## How it is tested

`scripts/check-backend.ts` acts as an owner, another user and a visitor against a running backend, and fails if any of these is possible:

- another user reads, deletes or shares the case, or disables its link;
- the owner edits a sealed case or chooses the expiry of a link;
- a client sets the date, a fingerprint or the owner;
- a shared link shows the owner's alerts;
- a visitor reads the tables, lists links, or opens a disabled link or an unknown token.

It creates two users, so never run it on production:

```sh
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local node scripts/check-backend.ts
```

## Known limits

- A shared link works for anyone who has it. Disable it if it reaches the wrong person.
- The app does not verify that a reading is true, or that a document is authentic.
- The fingerprint of an original Excel workbook is computed in the browser, unlike the ones of the sealed CSV files.
