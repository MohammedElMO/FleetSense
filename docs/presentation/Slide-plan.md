# FleetSense · 14-slide presentation plan

15 minutes. Suggested speakers: Amine (1–4), Mohammed (5–8), Oussama (9–14). Rehearse to 13:45 and reserve 1:15 for transitions.

## 1. FleetSense (30 seconds)

**Which cars should a Moroccan rental agency buy with MAD 800,000?**

Amine Bouaouda · Mohammed El Amrani · Oussama Ouabbad
Supervisor · Dr. Ibrahim Guelzim
ENSAM Casablanca · Master’s Programme in Big Data & IoT

Suggested visual: captures/public-accueil.png

## 2. The agency’s investment decision (45 seconds)

**Purchase price is only the first cash flow.**

Compare rental income, operating costs and residual value over the same holding period.
Select a fleet within the agency’s budget and vehicle limit.

Suggested visual: captures/agence-investissement.png

## 3. The Moroccan reference market (60 seconds)

**87,542 cleaned asking-price listings**

MUCars 2024 · 63,521 retained
Avito 2025 · 11,843 retained · city missing
Avito 2026 · 12,178 retained
Agency inventory and simulated listings are labelled separately.

Suggested visual: captures/agence-marche.png

## 4. How FleetSense works (55 seconds)

**One rental platform, three roles and seven decision tools**

Next.js → Spring Boot → PostgreSQL and FastAPI.
Resale and depreciation → rental price and seasonal demand → profitability and risk → budget allocation.
Docker Compose runs the services. Models are trained offline.

Suggested visual: captures/agence-simulations.png

## 5. Predicting a resale price (65 seconds)

**LightGBM achieved a test MAE of MAD 25,815.**

Five methods used the same evaluation split. Median baseline MAE was MAD 28,322.
The nominal 90% interval covered 89.5% of test listings.
CatBoost performed better on grouped validation for unfamiliar models.

Suggested visual: captures/agence-revente.png

## 6. Following one car over time (55 seconds)

**Dacia Sandero · diesel · manual · model year 2019**

At 85,000 km, estimated value is MAD 94,894.
After three years at 30,000 km per year, estimated value is MAD 82,844.
Projected depreciation is MAD 12,050.

Suggested visual: captures/agence-courbe.png

## 7. Estimating rental income (65 seconds)

**Daily rate × booked days drives revenue.**

CatBoost learns vehicle price differences from US Turo data. TipCar city benchmarks anchor estimates in MAD.
UK–Morocco passenger traffic describes seasonal patterns in six cities. Agencies supply the booked-days assumption.

Suggested visual: captures/agence-demande.png

## 8. Profitability and downside risk (65 seconds)

**Cumulative profit = rental revenue − expenses − depreciation.**

HCP price indices inform cost projections.
In an individual 10,000-draw simulation, median profit is MAD 36,785. The central 90% spans MAD 17,991 to 56,925.
Results depend on the chosen inputs.

Suggested visual: captures/agence-risques.png

## 9. The Casablanca portfolio (100 seconds)

**6 vehicles selected · MAD 783,000 invested · MAD 17,000 left**

Three years · 240 rental days per car per year · seven-car limit · 30 candidates.
Geely GX3 Pro, Dacia Sandero, Chery Tiggo 2 Pro, Citroën C-Elysée, Volkswagen Caddy and Citroën Berlingo.
Projected cumulative profit · MAD 999,161.

Suggested visual: captures/agence-allocation.png

## 10. Comparing investment strategies (55 seconds)

**Separate benchmark · MAD 500,000 budget · 30 candidates**

Projected profit by strategy
Lowest purchase price first · MAD 216,949
Highest individual ROI first · MAD 252,100
Optimized portfolio · MAD 254,219
Highest-ROI selection used less capital.

Suggested visual: captures/agence-portefeuille.png

## 11. One booking across three roles (65 seconds)

**Four rental days at MAD 350 produce a MAD 1,400 booking.**

Customer · search, save, check availability and request dates.
Agency · approve, issue the PDF contract, record payment, inspect and track the deposit.
Admin · approve agencies and manage accounts.
The demo payment creates no bank debit.

Suggested visual: captures/agence-contrats.png

## 12. Copilot and personalised suggestions (55 seconds)

**“Which automatic cars in Casablanca cost under MAD 400 per day?”**

SQL applies catalogue filters. MiniLM and pgvector retrieve role-specific guidance. Groq can interpret and summarise with consent.
Similarity to a completed rental supports personalised suggestions.

Suggested visual: captures/client-reponse.png

## 13. Computer vision at pickup and return (65 seconds)

**Staff review six types of possible vehicle damage.**

ColCar YOLO11m runs locally on CPU. Photos from matching sides help compare recorded categories.
In six public test examples, one case was missed and one flat tyre was labelled a dent.
The agent confirms findings and decides any deposit action.

Suggested visual: captures/agence-vision.png

## 14. What the agency can conclude (45 seconds)

**The proposed fleet fits the budget. Realised profit needs field validation.**

The case leaves MAD 17,000 available after purchase.
Collect actual booked days, expenses and disposal prices from partner agencies. Compare realised profit with the baseline strategies under equal budgets.
Questions

Suggested visual: captures/agence-performance.png
