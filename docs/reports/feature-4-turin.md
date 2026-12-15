# Feature 4 research — Turin hourly car-sharing trips

## 1. What was asked
Compare three regressors against weekly persistence for one-hour-ahead trip starts.
Keep the experiment independent of the Moroccan travel index.

## 2. Data
[Turin trips, Mendeley Data v1](https://doi.org/10.17632/drtn5499j2.1), CC BY 4.0.
Aggregate anonymized trip start timestamps into hourly counts. Discard partial
boundary days and preserve the repeated hour at the autumn clock change.

The archive contained 122,016 trips. From September 6 through November 1,
2017, 120,669 starts remained in 1,369 hourly bins, including nine with no
recorded starts. The first 168 hours supplied lag history. The next 696
hours were used for training, 168 for calibration and 337 for testing.
The test period spanned October 19 through November 1 in Europe/Rome time.

## 3. Models
Use identical chronological partitions and fixed parameters. Choose by mean
absolute error across expanding validation folds before calibration and testing.

Run `make train-turin` from the repository root. The target uses trip starts
within the upcoming hour. Calendar inputs include hour, cyclical time,
weekday and weekend. Features include the last three hourly counts, counts at
the same local hour one day and one week ago, and trailing 3, 24 and 168 hour
means. Each forecast uses the actual counts available up to that hour.
This is rolling one-step evaluation, not a two-week forecast made all at once.

Run `20261214T210343Z-nogit` used five expanding folds of 72 validation hours
each, with no hyperparameter search. Errors are measured in trips per hour.

| Method | Validation MAE | Test MAE | Test RMSE | Test interval coverage |
|---|---:|---:|---:|---:|
| Same local hour last week | 17.44 | 21.24 | 30.66 | 71.2% |
| LightGBM | 13.96 | 12.73 | 17.96 | 84.0% |
| Random forest | 14.09 | 13.58 | 19.70 | 82.2% |
| XGBoost | 14.48 | 13.91 | 20.09 | 87.2% |

## 4. What the model learned
LightGBM had the lowest validation MAE. Test MAE was 40.1% below weekly
persistence, on a test sample averaging 93.92 starts an hour. The five-fold
Friedman comparison yielded p = 0.178. The ranking is tentative. None of the
split-conformal ranges reached the 90% target on the held-out period.

## 5. Serving
Training remains offline. On the [Demand Forecaster](http://localhost:3000/lab/demand)
select **Hourly Demand Lab**. Choose a test day and method, then move the hour
slider to compare the forecast, actual starts and absolute error. The chart
displays a day at a time. The comparison table covers all 337 hours.
Times retain the local offset, including both occurrences of 02:00 on 29 October.

The read-only endpoint `GET /api/ai/demand/hourly` follows the run ID in
`champion/model_card.json` to `runs/<run_id>/comparison.json` and
`runs/<run_id>/predictions.csv`. Deploy all three files together. The API
does not train or load XGBoost. Missing or incomplete results return 503
in this view only. Run `make train-turin` to regenerate them.
The champion is stored under `ml/artifacts/turin/champion/`. Each run contains
`comparison.json`, `run.json`, per-model artifacts and `predictions.csv`
with timestamps, actuals, predicted trip counts and interval endpoints.
The saved LightGBM model reproduced all test predictions when reloaded.

## 6. Limits
This short Italian car-sharing sample cannot establish annual seasonality or
Moroccan rental demand. Empty hours may include collection gaps.

## 7. Next
Repeat on longer data from a rental partner, including fleet availability.
