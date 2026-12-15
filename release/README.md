# FleetSense seven-feature demo

From the repository root run `docker compose up -d --build` with Docker Compose 2.24 or newer. Open [the lab](http://localhost:3000/lab). The demo does not require a local .env or a training run. Use only trusted revisions because the Python service deserializes joblib models.

| Screen | Included result | Training or calculation details |
| --- | --- | --- |
| [Resale](http://localhost:3000/lab/resale) | LightGBM on the merged Moroccan listing split | [Report](../docs/reports/feature-1-resale.md) |
| [Depreciation](http://localhost:3000/lab/depreciation) | Resale scenarios | [Report](../docs/reports/feature-2-depreciation.md) |
| [Rental price](http://localhost:3000/lab/rental-price) | CatBoost and TipCar reference cities | [Report](../docs/reports/feature-3-rental.md) |
| [Demand](http://localhost:3000/lab/demand) | UK–Morocco travel index and separate Turin hourly replay | [Seasonality](../docs/reports/feature-4-demand.md) and [replay](../docs/reports/feature-4-turin.md) |
| [Profitability](http://localhost:3000/lab/profitability) | HCP cost projections and financial scenarios | [Report](../docs/reports/feature-5-profitability.md) |
| [Risk](http://localhost:3000/lab/risk) | 10,000 conditional simulations using the HCP panel | [Report](../docs/reports/feature-6-risk.md) |
| [Optimizer](http://localhost:3000/lab/optimizer) | Budget and risk constrained fleet planning | [Report](../docs/reports/feature-7-optimizer.md) |

The API reads the frozen [models](models/) if a task has no local champion directory. Training writes to ignored ml/artifacts. Restart ml-api after local promotion. Keep the corresponding Turin run alongside its champion. Model cards, selected run metadata, comparison metrics and hourly predictions are included. The resale snapshot is the local LightGBM run on 87,542 total listings. The research report also describes experiments beyond this particular run.

## Data and attribution

See the [catalog](../data/catalog.yaml) for sources and checksums. Included files are deliberate exceptions to the usual local-data policy.

- [MUCars 2024](https://doi.org/10.17632/vjrbcb2rrt.2), Essaadia Tabarnoust, Mohammed Mghari and Youssef Zaz, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original cars_dataframe.csv in data/raw/mucars.
- [Turin trips](https://doi.org/10.17632/drtn5499j2.1), Luca Vassio, Danilo Giordano, Marco Mellia and Michele Cocca, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original anonymized archive in data/raw/demand_research. The replay aggregates trips by hour.
- [HCP Morocco monthly CPI](https://data.gov.ma/data/fr/dataset/data_i4166), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Original workbook in data/raw/hcp. The extracted index panel is available under the same license.
- [Turo Rental Car Pricing Info](https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info), theriley106, CC0 per Kaggle. The training CSV in data/processed/rental contains deduplicated listings converted to MAD. Raw owner and image fields are excluded.
- [TipCar](https://tipcar.ma/presse), 14 December 2026. Only five city aggregates are included in data/processed/rental.

## Optional reproduction

Use Make and uv in a development checkout. See the Makefile and individual reports for prerequisites. The original Avito scrapes have no stated redistribution license. The UK CAA source tables require a separate reuse check. These inputs remain at their sources. The demo already includes derived predictions. To reproduce training, obtain the inputs under the relevant source terms.

- Run `make data` to fetch missing Avito inputs and prepare the merged resale data. Use `make train SUBMODELS=lightgbm TRIALS=1` to repeat the local training configuration.
- Run `make train-rental` for pricing, `make demand` for UK CAA travel data, and `make train-turin` for the historical experiment.
- Run `make train-inflation` for the shared profitability and risk projections. This target uses Docker. Risk simulation requires no additional training.

Excluded files include private environment settings, local experiment caches, discarded research datasets and unselected candidate model binaries.
