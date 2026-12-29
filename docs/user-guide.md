# User guide

The app works in English and Spanish, by keyboard and on phones. The samples, the analysis, the notice and the estimate need no account.

## Find a container

**Examples** opens the sample containers: 28 products, each with ten trips without alerts and three with a problem.

- Choose the type of food, the product and the destination. Each choice narrows the next one, and the last list holds the containers that remain.
- **Containers with alerts** opens the list. Filter it by alert, or search by container number, booking, bill of lading, vessel, product or port.
- Each alert shows the first legal deadline that it starts.

| Alert | Meaning |
| --- | --- |
| Temperature | The cargo left its allowed range |
| Delay | The cargo departed or arrived more than a day late, or exceeded the agreed transit |
| Sensors disagree | The recorder warmed up and the container's log did not |
| Missing readings | There are gaps in the records |

Every container has its own address, such as `/RWSU4829157`, so you can bookmark it or go back to it.

## Read a sample

Four of the samples tell a story step by step. Their dates move forward every week, so they were always delivered in the last eight days and their deadlines are still running. The rest keep the season of each harvest. The fingerprint of a sample covers its dates, so it also changes when they move; the fingerprint of a case you seal never does.


| Sample | What happens | What it teaches |
| --- | --- | --- |
| `RWSU4829157`, cherries | The cooling fails at sea and both records show it | A claim that holds |
| `RWSU6130472`, frozen salmon | It was already too warm on the road to the port | The failure came before the carrier had the cargo |
| `RWSU2705861`, lemons | The recorder warms up at the port and the container's log does not | Evidence that can be disputed |
| `RWSU9053214`, chilled pork | It never lost its cold, but arrived 12 days late | A claim for delay |

- The **red** line is the recorder that travelled with the cargo. The **blue** line is the return air of the container unit and the **green** one its supply air. The shaded band is the allowed range and the dashed line is the set point.
- The regular blue peaks, with a mark at the bottom, are **defrost cycles**: short rises of the return air. They are always shown. Under two hours, they do not count as a deviation.
- The figures above the chart are the time out of range, the degree-hours over the limit, the highest temperature and the total time without readings.
- In the samples, the bar follows the whole route: road to the port, port, sea voyage, port of destination and road to the buyer, and the marks above it show gate-in, loading, discharge and gate-out. The form does not ask for those dates, so your own cases show four stages: plant, port of origin, sea voyage and destination.
- The bar above the chart shows who held the cargo at each stage.
- Each numbered argument points to its evidence. Select it to zoom in.
- **Read the evidence as** switches between the exporter's side (what to collect) and the carrier's side (what a technical audit observes).
- Read as the carrier, the page ends with a **technical audit** instead of the notice and the amount: the air of the unit outside and during the event, the cargo's temperature on receipt, the defrost cycles, the data gaps and any sign of drift in the portable recorder.
- **Print report** prints the analysis or saves it as PDF, without the menus, the buttons or the forms left empty. It prints the side you are reading: as the exporter, it includes your open points, so check it before you send it to the carrier.
- **Replay the trip** shows what the app would have reported on each day. Its messages are simulated.

![The same screen, read as the carrier](images/carrier-side.png)

## Analyze your own container

**Files.** The recorder's file is required and the container's log is optional.

- CSV, TSV or text in UTF-8, or an Excel workbook (`.xlsx`). Up to 2 MB.
- One column with the date and time together, and one with the temperature in °C or °F. The app guesses the columns and you can correct them.
- If the container's log also has a supply air column, the chart shows it. The rules use only the column you choose, normally the return air.
- Dates and times go in the same column. The safest form is year-month-day, such as `2026-12-15 08:30`. Dates like `15/12/2026` also work, with a 12 or 24-hour clock.
- A date like `03/04/2026` can mean two days. If another date in the file settles it, such as `15/04/2026`, the app uses that order and shows it. If nothing does, it asks whether the day or the month comes first: it never guesses, because reading it wrong could blame the wrong party. Excel date cells are read directly.
- In Excel, the app uses the first table it finds and skips a summary above it.

**Trip.** Product, ports, and four dates: loading, handover to the carrier, departure and delivery. Choose the time zone they are written in.

**What the carrier promised.** The booked departure, the agreed delivery and the longest transit in the contract. Leave blank what was never agreed.

**References and documents.** Optional. The app never uploads a document: it keeps only its fingerprint, its number and its date.

**Allowed temperature.** The set point and tolerance of your contract. When you choose a product, the app shows its published range as a reference. From −10 °C down, the cargo counts as frozen and only warming is a failure.

## Write the notice

![The notice to the carrier, ready to complete](images/notice.png)

The app chooses damage, delay or both, and fills in the shipment and the facts found in your files. You add the carrier, who signs and a description of the damage. Then copy it, or print it or save it as PDF. The app does not send it.

The app compares the deadlines with today's date. If the one for visible damage has passed, a red notice says so and gives the last day for damage that was not visible. A missed deadline for damage does not end the claim: the law presumes that the cargo was delivered as documented, unless you prove otherwise. A missed deadline for delay does end that right.

Article 1027 speaks of a notice given by the **consignee**, usually the buyer. Ask them to sign it, or sign on their behalf with their authorization. Have a lawyer review the text.

## Compare the pulp temperature

If the buyer measured the pulp on arrival, type it to see it next to the allowed range, the recorder's peak and what the recorder showed at delivery. A pulp in range does not rule out an earlier deviation, and a large difference from the recorder at delivery will need an explanation. The figure is neither saved nor added to the notice.

## Estimate the claim

Enter what the cargo should have sold for, what it sold for, and the figures that set the legal limit. The limit uses the SDR, the unit of account of the International Monetary Fund: type its current value in your currency. A link next to the field opens the Fund's own table; use the part titled *Currency units per SDR*. Nothing you enter here is saved.

## Seal and share

1. Sign in or create an account. A new account is activated with a six-digit code sent to your email. Then choose **Save and seal**. The database stores the files, computes their SHA-256 fingerprints and sets the date.
2. A sealed case can be opened again or deleted, never edited. An account holds up to 20. With two or more, you can search them by text or by alert.
3. **Create a link** lets one person see the evidence. Write their email, create the link and send it to them yourself. When they open it, the app sends a six-digit PIN to that address, and only that PIN opens the case. They need no password. If you open your own link while signed in, it opens without a PIN and a note says so. The link lasts 90 days and you can disable it before then. To give it to someone else, disable it and create another.

The shared page shows the files, dates, references and document details, including the contract number. It leaves out your email, your alerts, your weak points and the amounts, but anyone with the files can analyze them. The person who opens it can also check that a file they received separately is identical to the sealed one.

**Verify a fingerprint**, in the samples and in shared cases, lets the carrier, the insurer or an adjuster paste a SHA-256 fingerprint and see whether it matches. Use the one received by another route on the day of delivery: copying the one on the page proves nothing.
