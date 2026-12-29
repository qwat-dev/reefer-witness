<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
  <img src="brand/logo-light.svg" alt="" width="120" />
</picture>

# Reefer Witness

*One trip. Two records. Who had the cargo when it warmed up?*

**Technical cold chain evidence for exporters, carriers and insurers.**

When a container of food arrives warm or late, the exporter has very little time: under Chilean law, written notice of visible damage is due by the next working day. Reefer Witness compares the recorder that travelled with the cargo against the container's own log, finds who had custody when the cold chain failed, shows what each side would check in the evidence, and drafts the notice to the carrier.

It works for any food that travels refrigerated or frozen: fruit, vegetables, meat, fish and seafood, dairy.

**Live app:** https://reeferwitness.amplify.app (no account needed)

**Video (2:46):** https://youtu.be/zWDTlGW8sNk

![The analysis of a sample shipment: the cargo recorder and the container's log leave the allowed range at the same time](docs/images/analysis.png)

## Try it in one minute

1. Open the app and switch the example on the front page to **Carrier** to see the technical audit of the same data.
2. Choose **Examples**, then **84 containers with alerts**, to search 364 sample containers by product, destination, number or alert.
3. Choose **Analyze**, then **Fill in with a sample** and **Analyze**.
4. Scroll to **Notice to the carrier** and **How much you could claim**.
5. To seal a case and share it with a link, create an account with an email you can open: a six-digit code activates it. The link opens only for the address you choose, with a PIN sent to it. To try both sides, use a second address of yours.

The [user guide](docs/user-guide.md) covers every step.

## What it does

| Step | What you get |
| --- | --- |
| Find | A container by type of food, product and destination, by number, or by its alerts |
| Compare | The cargo recorder against the container's supply and return air, on one chart split by who held the cargo |
| Measure | Time out of range, degree-hours, highest temperature and data gaps |
| Review | What the records establish and what is still open to question, for each side |
| Check the papers | Which documents back the claim, what each one proves, and what contradicts what |
| Notify | A notice of damage or delay, in English or Spanish, with its legal deadlines |
| Estimate | The loss against the legal limits of the carrier's liability |
| Seal | The database fingerprints and dates the files; nobody can edit them in the app afterwards |
| Share | A read-only link for one person, who opens it with a PIN sent to their email. It expires and can be disabled |

The analysis uses fixed rules, not a language model. The same files always give the same answer.

## How it uses AWS Amplify

| Piece | Use |
| --- | --- |
| Hosting | Builds and serves the app (`amplify.jsonc`) |
| Auth | Email and password accounts, verified with a code sent by email, password recovery, and a PIN by email for shared links. Only needed to save a case |
| Postgres | Keeps, seals and shares the saved cases (`migrations/`) |

The database does the sealing, not the browser. [Architecture](docs/architecture.md) explains how the pieces fit, and [Security](docs/security.md) explains who can see what and how that is tested.

## Run it

Needs Node 22.18 or later.

```sh
npm ci
npm run dev     # the app at http://localhost:5173, without accounts
npm run check   # types, tests and production build
npm run cases   # rebuilds the sample cases
```

With accounts and saved cases you also need Docker and a recent AWS CLI v2. No AWS account is needed:

```sh
aws amplifygen3 local run
```

To deploy to your own AWS account:

```sh
aws amplifygen3 deploy                  # preview
aws amplifygen3 deploy -e production
```

## Documentation

| Document | For |
| --- | --- |
| [User guide](docs/user-guide.md) | Using the app, file formats, what each result means |
| [Architecture](docs/architecture.md) | How the code, the database and Amplify fit together, and why |
| [Security and privacy](docs/security.md) | Where the data is, who can read it, and the checks that prove it |
| [Rules and sources](docs/rules-and-sources.md) | Every rule of the analysis, with the law or publication behind it |

## What is real and what is not

- **Real:** the analysis, the accounts, the sealing, the links, the legal deadlines and limits, and the published temperature range of each food.
- **Invented:** the sample shipments, with their readings, ports of call, dates, container, booking, bill of lading, seal and DUS numbers. They follow the usual formats, but no real shipment, company or vessel is represented.
- **Simulated:** "Replay the trip" generates its messages in the browser. No carrier or device is connected.
- **Illustrative:** the film on the front page, made with AI, and its satellite signal.
- **Possible, not built:** receiving the container's log from a carrier's API. See [Carrier telemetry](docs/architecture.md#carrier-telemetry).

## Limits

- The engine shows when temperatures left the range. It does not prove that this caused the damage.
- The app checks that documents agree with each other. It does not certify that they are authentic.
- The seal shows that a file has not changed since it was saved. It does not show that its readings are true.
- Deadlines, limits and the notice follow Chilean law. Another law may govern your contract. This is not legal advice.

## License

[MIT](LICENSE)
