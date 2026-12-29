<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
  <img src="brand/logo-light.svg" alt="" width="120" />
</picture>

# Reefer Witness

Cross-examines the temperature logs of a refrigerated container before the carrier does.

For any food that travels refrigerated or frozen: fruit, vegetables, meat, fish and seafood, dairy. When a container arrives warm or late, the exporter has days to gather evidence. Reefer Witness compares the recorder that travelled with the cargo against the container's own log, finds who had custody when the cold chain failed, and lists the weak points of the exporter's own case.

**Live preview:** https://preview-jxgm--reefer-witness.amplify.app

**Status:** four sample shipments (cherries, frozen salmon, avocados and chilled pork), analysis of your own files, accounts and sealed cases. Real connections to carriers and devices come next.

## Run it

Needs Node 22.18 or later.

```sh
npm ci
npm run dev     # opens the app at http://localhost:5173, without accounts
npm run check   # types, tests and production build
npm run cases   # rebuilds the synthetic demo cases
```

With accounts and saved cases, you also need Docker and a recent AWS CLI v2. No AWS account is needed:

```sh
aws amplifygen3 local run
```

## The interface

One switch reads the same evidence from both sides. As the exporter, you see what to collect. As the carrier, you see the arguments you will face. Every argument has a number that points to its evidence on the chart.

It works in English and Spanish, by keyboard and on phones, and the address keeps the shipment, side and language so a view can be shared.

## Two sources, one trip

"Replay the trip" shows what the app would have said on each day, using only the messages received by then.

| Source | Message format | Status |
| --- | --- | --- |
| Pallet recorder | The device payload that [Tive documents](https://developers.tive.com/docs/data-structures) | Simulated |
| Container unit | A neutral format of this project (`src/feeds/messages.ts`) | Simulated |

**No real carrier or device is connected.** `src/feeds/simulate.ts` generates the messages in the browser. Carriers share their message contents only with contract customers, so each one needs a small translation to the neutral format.

At sea the pallet recorder has no mobile coverage. The app treats that as stored data, not as missing data.

Every message is sealed with SHA-256 together with the one before it (`src/feeds/seal.ts`). A later change shows, as long as the other side also holds the final fingerprint. The seal does not prove the date by itself.

## Your own container

"Analyze your own container" takes the recorder's CSV, the container's log if you have it, and the dates of the trip. The analysis runs in the browser and needs no account.

Choose the product to see its published temperature: the USDA's Handbook 669 for chilled food and the Codex Alimentarius code CAC/RCP 8-1976 for frozen food. It is a reference only; the analysis uses the limits you enter. Frozen cargo has no lower limit, so only warming counts.

It also compares what the carrier promised with what happened: the booked departure, the agreed delivery and the longest transit in the contract. A cooling failure during the extra days is tied to the delay.

The chart always names its container, with the product, route, vessel, booking, bill of lading and seal. The paper trail gets the same treatment. The app lists the documents that back each claim, says what each one proves, and reports contradictions: a mistyped container number (ISO 6346 check digit), a bill of lading dated on another day, or a DUS (the Chilean export declaration) dated after the booked departure. Documents never leave the browser; only their SHA-256 fingerprint is kept.

## How it uses AWS Amplify

| Piece | Use |
| --- | --- |
| Hosting | Builds and serves the app (`amplify.jsonc`) |
| Auth | Email and password accounts, only needed to save cases |
| Postgres | `saved_cases` keeps the original files (`migrations/`) |

The database does the sealing, not the browser. A trigger computes the fingerprint of each file and sets the date, and nobody is granted `UPDATE`, so the app cannot change a saved case. Row level security keeps each case visible only to its owner.

`scripts/check-backend.ts` proves this against a running backend: another user sees nothing, the owner cannot edit, and a client cannot forge a date or a fingerprint. It creates two users, so do not run it on production.

```sh
aws amplifygen3 deploy                  # preview
aws amplifygen3 deploy -e production
```

## What the engine does

- Reads CSV files (`,` `;` or tab; °C or °F). Dates must be ISO: ambiguous ones are rejected, not guessed.
- Finds warm and cold excursions and splits them between custody legs.
- Reports what weakens the claim: excursions before handover, a container log that disagrees, data gaps and incomplete coverage.
- Measures the delay against the agreed delivery date, even when the cold never failed.
- Measures late departures, and transits longer than the contract allows.
- Calculates the Chilean notice deadlines (Commercial Code, articles 1027 for damage and 1029 for delay).

The rules are deterministic, so the same files always give the same result.

## Limits

- The limits in `cases/` are demo values. Use the ones agreed for your product and contract.
- The engine shows when temperatures left the range. It does not prove that this caused the damage.
- The app checks that documents agree with each other. It does not certify that they are authentic.
- The seal shows that a file has not changed since it was saved. It does not show that its readings are true.
- Deadlines depend on the applicable law and contract. This is not legal advice.

All data in `cases/` is synthetic, and so are the container, booking, bill of lading, seal and DUS numbers of the samples. They follow the usual formats, but no real shipment is represented.

## License

MIT
