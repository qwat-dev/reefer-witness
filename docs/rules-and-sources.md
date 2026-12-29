# Rules and sources

## Findings

| Finding | Rule | Effect |
| --- | --- | --- |
| Excursion | Readings outside the range for 2 hours or more. A gap over 90 minutes ends it | Basis of the rest |
| Before handover | Any part of it happened before the carrier received the cargo | Weakens, serious |
| Out of range at handover | The first reading in the carrier's custody is outside the range | Weakens, serious |
| Container confirms | The container's log also left the range, the same way, at the same time | Supports |
| Container contradicts | The log covers the period and shows no lasting change | Weakens |
| Container data missing | The log does not cover the period | Weakens |
| Recorder gap or incomplete coverage | More than 90 minutes without readings while the carrier had the cargo | Weakens |
| No failure in carrier custody | The recorder stayed in range from handover to delivery | Weakens |
| Late delivery, departure or transit | More than 24 hours over what was agreed | Supports |
| Handed over late | The cargo arrived after the booked departure, which was missed | Weakens |
| Failure in the extra days | An excursion after the cargo should have arrived | Supports |

## Law

All articles are from the Chilean Commercial Code. They were read on [leyes-cl.com](https://leyes-cl.com/codigo_de_comercio.htm), an unofficial copy; check the official text before relying on them.

| Topic | Article | Use in the app |
| --- | --- | --- |
| Carrier's liability during custody | 984 | Splits every failure by custody |
| What counts as delay | 985 | Late delivery and transit |
| Limit for loss or damage: 835 units of account per package, or 2.5 per gross kilogram, whichever is higher | 992 | Estimate |
| Limit for delay: 2.5 times the freight of the delayed goods, up to the freight of the contract | 993 | Estimate |
| Interest and court costs are separate | 995 | Note in the estimate |
| Packages count one by one only if the transport document lists them | 996 | Estimate |
| The parties may agree higher limits | 997 | Note in the estimate |
| No limit for intent or recklessness | 1001 | Note in the estimate |
| Notice of damage: next working day if visible, 15 consecutive days if not | 1027 | Deadlines and notice |
| Access to electronic records about the cargo | 1028 | Documents |
| Notice of delay: 60 consecutive days | 1029 | Deadlines and notice |

Saturday counts as a working day, and holidays without a fixed date are left out. If either is wrong, the date shown is early, never late.

The estimate does not combine damage and delay. Article 994 caps the total of both.

**Customs.** The Chilean customs rules (Compendio de Normas Aduaneras, chapter 4) say that the bill of lading with its on-board date certifies the shipment. The DUS shows that the cargo was accepted for export, not that the ship left.

**Container numbers.** The check digit follows ISO 6346.

## Temperatures

| Food | Source |
| --- | --- |
| Chilled | USDA, [Agriculture Handbook 669](https://ageconsearch.umn.edu/record/321862/files/AH669rev.pdf), "Protecting Perishable Foods During Transport by Truck" |
| Frozen | Codex Alimentarius, [CAC/RCP 8-1976](https://www.fisheries.noaa.gov/s3/2023-12/CXP-CAC-RCP8.pdf): −18 °C or colder |

The samples use these ranges as their limits. In a person's own case they are only shown as a reference, and the limits of the contract apply. Handbook 669 dates from 1995 and is about trucks, so validate the range of your product with a specialist.

## Certificates

In Chile, the [SAG](https://www.sag.gob.cl/ambitos-de-accion/exportaciones) certifies exports of plant and animal products, and [Sernapesca](https://www.chileatiende.gob.cl/fichas/4638-certificados-oficiales-de-productos-pesqueros-y-acuicolas-via-neppex-siscomex) certifies fish and seafood.

## Message formats

"Replay the trip" simulates two sources. The recorder's messages follow the payload that [Tive documents](https://developers.tive.com/docs/data-structures); this project is not affiliated with Tive. The container's messages use a neutral format of this project (`src/feeds/messages.ts`), because carriers share theirs only with contract customers. Each message is sealed together with the one before it (`src/feeds/seal.ts`).

## Voyage times of the samples

The sailings are invented. Their length, from departure to delivery, follows published transits where one was found (consulted on 29 December 2026). Real transits change with the carrier, the season and the ports of call. These times never affect the analysis of your own container.

| Destination from Chile | In the samples | Basis |
| --- | --- | --- |
| Shanghai | 23–24 days | [CMA CGM Cherry Express](https://www.portalfruticola.com/noticias/2025/09/25/cma-cgm-cherry-express/): 23 days |
| Hong Kong | 23 days | [ONE Cherry Express](https://www.portalfruticola.com/?p=609253): 23 days |
| Rotterdam | 28 days | [Fluent Cargo](https://fluentcargo.com/routes/santiago-cl/rotterdam-nl): about 26 days on a direct service |
| Philadelphia | 18 days | [SeaLand](https://www.freshplaza.com/article/9190192/sealand-reduces-transit-time-between-chile-and-the-us-for-table-grapes): 18 days. [Fluent Cargo](https://www.fluentcargo.com/routes/santiago-cl/philadelphia-us): about 20 |
| Yokohama, Busan, Veracruz, Balboa, Buenaventura, Callao | 28–32, 30, 15, 8, 7 and 5 days | Estimates. No published transit was confirmed |
