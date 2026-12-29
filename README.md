# Reefer Witness

Cross-examines the temperature logs of a refrigerated container before the carrier does.

When fruit arrives damaged, a small exporter has days to gather evidence. Reefer Witness compares the recorder that travelled with the cargo against the container's own log, finds who had custody when the cold chain failed, and lists the weak points of the exporter's own case.

**Status:** analysis engine only. The web app on AWS Amplify comes next.

## Run it

Needs Node 22.18 or later.

```sh
npm ci
npm run check   # types and tests
npm run cases   # rebuilds the synthetic demo cases
```

## What the engine does

- Reads CSV files (`,` `;` or tab; °C or °F). Dates must be ISO: ambiguous ones are rejected, not guessed.
- Finds warm and cold excursions and splits them between custody legs.
- Reports what weakens the claim: excursions before handover, a container log that disagrees, data gaps and incomplete coverage.
- Calculates the Chilean notice deadlines (Commercial Code, article 1027).

The rules are deterministic, so the same files always give the same result.

## Limits

- Thresholds in `cases/` are demo values. Use the limits agreed for your product and contract.
- The engine shows when temperatures left the range. It does not prove that this caused the damage.
- Deadlines depend on the applicable law and contract. This is not legal advice.

All data in `cases/` is synthetic.

## License

MIT
