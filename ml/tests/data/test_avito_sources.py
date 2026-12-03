"""Loaders of the avito sources: French values -> canonical columns."""

import pandas as pd

from fleetsense_ml.data.sources.avito2025 import load as load25
from fleetsense_ml.data.sources.avito2026 import load as load26


def _write_csv(path, rows, header):
    pd.DataFrame(rows, columns=header).to_csv(path, index=False)


AVITO25_HEADER = [
    "Prix",
    "Année",
    "BoiteàV",
    "Carburant",
    "kilometrage",
    "Marque",
    "Model",
    "NBporte",
    "Origine",
    "Première main",
    "Puissance fiscale",
    "Etat",
    "équipements",
]


def test_avito2025_load(tmp_path):
    _write_csv(
        tmp_path / "avito_pfm1.csv",
        [
            [
                "155 000 DH",
                "2023",
                "Manuelle",
                "Diesel",
                "40 000 - 44 999",
                "Renault",
                "Express",
                "5",
                "WW au Maroc",
                "Non",
                "6 CV",
                "Bon",
                "[]",
            ],
            [
                "180 000 DH",
                "2022",
                "Automatique",
                "Essence",
                "100 000 - 109 999",
                "Dacia",
                "Duster",
                "5",
                "Dédouanée",
                "Oui",
                "8 CV",
                "Très bon",
                "[]",
            ],
        ],
        AVITO25_HEADER,
    )
    df = load25.load_raw(tmp_path)
    assert len(df) == 2
    row = df.iloc[0]
    assert row["price_mad"] == 155_000
    assert row["gearbox"] == "Manual"
    assert row["condition"] == "Good"
    assert row["origin"] == "WW in Morocco"
    assert row["first_owner"] == "No"
    assert row["km"] == 42_499.5
    assert pd.isna(row["city"])  # this source has no city
    assert row["listing_year"] == 2025
    assert row["source"] == "avito2025"
    second = df.iloc[1]
    assert second["fuel"] == "Petrol"
    assert second["condition"] == "Very Good"
    assert second["origin"] == "Customs-cleared car"


AVITO26_HEADER = [
    "ref_id",
    "url",
    "price_dh",
    "city",
    "neighborhood",
    "year",
    "mileage_km",
    "transmission",
    "fuel_type",
    "brand",
    "model",
    "doors",
    "origin",
    "first_owner",
    "fiscal_power_cv",
    "condition",
]


def test_avito2026_load(tmp_path):
    _write_csv(
        tmp_path / "cars_raw.csv",
        [
            [
                "1",
                "http://x",
                "265000",
                "Casablanca",
                "Hay Hassani",
                "2014",
                "170000",
                "Automatique",
                "Diesel",
                "Land Rover",
                "Sport",
                "5",
                "WW au Maroc",
                "Oui",
                "8",
                "Excellent",
            ],
            [
                "2",
                "http://y",
                "95000",
                "Fès",
                "",
                "2010",
                "220000",
                "Manuelle",
                "Hybride",
                "Dacia",
                "Logan",
                "5",
                "Importée neuve",
                "Non",
                "6",
                "Pour Pièces",
            ],
        ],
        AVITO26_HEADER,
    )
    df = load26.load_raw(tmp_path)
    assert len(df) == 2
    row = df.iloc[0]
    assert row["price_mad"] == 265_000
    assert row["km"] == 170_000
    assert row["city"] == "Casablanca"
    assert row["sector"] == "Hay Hassani"
    assert row["gearbox"] == "Automatic"
    assert row["listing_year"] == 2026
    assert df.iloc[1]["condition"] == "For Parts"
    assert df.iloc[1]["fuel"] == "Hybrid"


def test_french_maps_cover_all_sources():
    from fleetsense_ml.data.cleaning import FRENCH_MAPS

    assert FRENCH_MAPS["gearbox"]["Manuelle"] == "Manual"
    assert FRENCH_MAPS["fuel"]["Essence"] == "Petrol"
    assert FRENCH_MAPS["condition"]["Pour Pièces"] == "For Parts"
    assert FRENCH_MAPS["first_owner"]["Oui"] == "Yes"
