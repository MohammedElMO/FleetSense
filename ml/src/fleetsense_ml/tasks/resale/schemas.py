"""Pydantic I/O for the resale task, shared by the API and the predictor.

Every prediction returns a range — never a bare number.
"""

from typing import Any

from pydantic import BaseModel, Field

_EXAMPLE_CAR: dict[str, Any] = {
    "make": "Dacia",
    "model": "Sandero",
    "year": 2019,
    "km": 85000,
    "fuel": "Diesel",
    "gearbox": "Manual",
    "fiscal_hp": 6,
    "city": "Casablanca",
}


class ResaleRequest(BaseModel):
    """One car to value. Optional fields fall back to documented defaults."""

    make: str = Field(examples=["Dacia"])
    model: str = Field(examples=["Sandero"])
    year: int = Field(ge=1980, le=2030, examples=[2019])
    km: float = Field(ge=0, le=1_500_000, examples=[85000])
    fuel: str = Field(examples=["Diesel"])
    gearbox: str = Field(examples=["Manual"])
    fiscal_hp: int = Field(ge=1, le=60, examples=[6])
    city: str = Field(examples=["Casablanca"])
    condition: str | None = Field(default=None, examples=["Good"])  # default: "Good"
    origin: str | None = None  # default: "WW in Morocco"
    first_owner: str | None = None  # default: "No"
    doors: float | None = Field(default=None, ge=2, le=6)  # default: 5
    km_per_year: int | None = Field(default=None, gt=0, le=200_000)  # default: config
    years_ahead: int | None = Field(default=None, ge=0, le=10)  # default: config (5)

    model_config = {"json_schema_extra": {"examples": [_EXAMPLE_CAR]}}


class ValueRange(BaseModel):
    value: float = Field(description="predicted price in MAD")
    low: float = Field(description="lower bound of the 90% interval, MAD")
    high: float = Field(description="upper bound of the 90% interval, MAD")


class CurvePoint(ValueRange):
    years_ahead: int
    age: int = Field(description="age of the car at that point")
    km: int = Field(description="odometer at that point")


class ResaleResponse(BaseModel):
    model_version: str = Field(examples=["20261203T150000Z-a1b2c3d/lightgbm"])
    currency: str = "MAD"
    current: ValueRange
    curve: list[CurvePoint]
    warnings: list[str] = []


class ResaleOptions(BaseModel):
    """Valid dropdown values, from the model card."""

    makes: list[str]
    models_by_make: dict[str, list[str]]
    fuels: list[str]
    gearboxes: list[str]
    cities: list[str]
    conditions: list[str]
    origins: list[str]
    first_owner: list[str]
    defaults: dict[str, object]


class ModelCardResponse(BaseModel):
    """model_card.json without large fields (options live in /options)."""

    model_config = {"extra": "allow"}
