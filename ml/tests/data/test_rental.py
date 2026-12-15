import pandas as pd
import pytest

from fleetsense_ml.data.rental import benchmarks, convert_prices, turo_prices


def test_turo_mad():
    prices = pd.DataFrame({"daily_usd": [10, 64]})
    fx = {"mad_per_usd": "10.2075", "date": "2026-12-11"}
    assert convert_prices(prices, fx).daily_mad.astype(str).tolist() == ["102.08", "653.28"]
    with pytest.raises(ValueError):
        convert_prices(prices, dict(fx, mad_per_usd="0"))


def test_turo_keeps_one_quote_per_listing():
    car = dict(id=1, make="A", model="B", year=2018, type="SUV", automaticTransmission=True)
    price = dict(amount=40, currencyCode="USD")
    location = dict(country="US", city="Miami", state="FL", address="private")
    row = dict(vehicle=car, location=location, rate=dict(averageDailyPriceWithCurrency=price))
    result = turo_prices([row, row])
    assert result.daily_usd.tolist() == [40]
    assert "address" not in result
    price["currencyCode"] = "MAD"
    with pytest.raises(ValueError):
        turo_prices([row])


PAGE = """
Annonces actives le 3 août 2026.
<table><tr><th>Ville</th><th>Voitures</th><th>Agences</th>
<th>Dès / jour</th><th>Prix médian / jour</th></tr>
<tr><td><a>Test</a></td><td>8</td><td>2</td><td>200 DH</td><td>1&nbsp;100 DH</td></tr></table>
"""


def test_city_summary():
    assert benchmarks(PAGE).iloc[0].tolist() == ["2026-08-03", "Test", 8, 2, 200, 1100]


@pytest.mark.parametrize("bad", ["100 DH", "300 EUR"])
def test_bad_median(bad):
    with pytest.raises(ValueError):
        benchmarks(PAGE.replace("1&nbsp;100 DH", bad))
