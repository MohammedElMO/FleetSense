# Feature 5 — Cincinnati maintenance data review

15 December 2026

**Decision.** Exclude this source from the Moroccan rental profitability calculator. The public inventory identifies too few passenger vehicles to estimate annual maintenance by model.

## Sources and matching

The City of Cincinnati marks both [work orders](https://data.cincinnati-oh.gov/d/2a8x-bxjm) and [inventory](https://data.cincinnati-oh.gov/d/m8ba-xmjz) as public domain. The audit used all rows from the Socrata CSV endpoints for these IDs, with limits of 500,000 and 50,000 respectively. Keep equipment IDs as strings to preserve leading zeros. Match on exact `eq_equip_no` with a many-to-one join to inventory.

| Stage | Work orders | Equipment IDs |
| --- | ---: | ---: |
| All unique orders, 2007–2023 | 332,420 | 8,353 |
| Matched to the 240 inventory entries | 362 | 82 |
| Recognizable passenger sedans and SUVs | 82 | 18 |
| Closed orders with positive cost and meter reading | 73 | — |

Only 0.11% of orders matched inventory. Of those, 137 lacked a model. Inventory maintenance classes were blank. Manual review of distinct make/model pairs identified Ford Crown Victoria (36 orders), Lexus LS460 (26), Ford Escape (8), Ford Explorer (5), Ford Taurus (5) and Dodge Neon (2). Excluded commercial vans, pickups, specialized equipment and ambiguous entries. Unmatched orders may include additional cars. The monthly cost and fuel tables lack model identifiers, and procurement lists replacement models against equipment being replaced.

## Data quality

- 254,888 repairs and 77,532 preventive maintenance orders. All 332,420 order IDs were distinct.
- No missing total costs or meter readings. 3,664 costs were zero or negative, including 48 negative entries. 21,185 readings were zero. 2,089 orders lacked a closing timestamp.
- All matched records lacked meter class descriptions. Positive readings alone cannot establish distance units.
- The 82 candidate orders include 56 repairs and 26 preventive visits. Police accounted for 33 orders. One Lexus accounted for 26. Each of eight Escapes had a single order.

## Implications for FleetSense

An order describes one workshop visit. Annual cost requires observation time, including months without repairs, and verified mileage. The remaining orders provide neither representative fleet coverage nor local labor and parts prices. No model was trained or deployed.

Use editable annual maintenance expenses in MAD for the first version. For future validation, collect one record per vehicle per month from Moroccan agencies, including anonymized vehicle ID, make, model, year, distance in km, days in service, rental days, repair and preventive costs in MAD, including confirmed zero-cost months.
