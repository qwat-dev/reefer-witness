<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
  <img src="brand/logo-light.svg" alt="" width="120" />
</picture>

# Reefer Witness

Cross-examines the temperature logs of a refrigerated container before the carrier does.

Built around Chilean cherries, which cross the Pacific on dedicated ships in about 23 days. When a container arrives warm or late, a small exporter has days to gather evidence. Reefer Witness compares the recorder that travelled with the cargo against the container's own log, finds who had custody when the cold chain failed, and lists the weak points of the exporter's own case.

**Status:** analysis engine and interface with four sample cherry shipments. Real connections, your own files, accounts and the AWS Amplify deployment come next.

## Run it

Needs Node 22.18 or later.

```sh
npm ci
npm run dev     # opens the app at http://localhost:5173
npm run check   # types, tests and production build
npm run cases   # rebuilds the synthetic demo cases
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

## What the engine does

- Reads CSV files (`,` `;` or tab; °C or °F). Dates must be ISO: ambiguous ones are rejected, not guessed.
- Finds warm and cold excursions and splits them between custody legs.
- Reports what weakens the claim: excursions before handover, a container log that disagrees, data gaps and incomplete coverage.
- Measures the delay against the agreed delivery date, even when the cold never failed.
- Calculates the Chilean notice deadlines (Commercial Code, article 1027).

The rules are deterministic, so the same files always give the same result.

## Limits

- The set point in `cases/` follows the UC Davis optimum for cherries (-0.5 ± 0.5 °C). The tolerance is a demo value. Use the limits agreed for your product and contract.
- The engine shows when temperatures left the range. It does not prove that this caused the damage.
- Deadlines depend on the applicable law and contract. This is not legal advice.

All data in `cases/` is synthetic.

## License

MIT
