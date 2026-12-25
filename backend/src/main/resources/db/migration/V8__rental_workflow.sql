ALTER TABLE reservations DROP CONSTRAINT reservations_status_check,
  ADD CONSTRAINT reservations_status_check CHECK (status IN ('PENDING','CONFIRMED','ACTIVE','COMPLETED','CANCELLED','EXPIRED','REJECTED'));
ALTER TABLE rental_contracts ADD COLUMN pdf bytea,
  ADD COLUMN deposit_due numeric(14,2) NOT NULL DEFAULT 0 CHECK(deposit_due>=0);
ALTER TABLE payments ADD COLUMN method text CHECK(method IN ('CASH','TRANSFER','DEMO'));
CREATE UNIQUE INDEX rental_payment_once ON payments(contract_id) WHERE method IS NOT NULL;
ALTER TABLE deposits ADD COLUMN deduction numeric(14,2) CHECK(deduction BETWEEN 0 AND amount_mad),
  ADD COLUMN reason text, ADD COLUMN settled_at timestamptz;
ALTER TABLE vehicle_inspections ADD COLUMN mileage_km integer CHECK(mileage_km>=0),
  ADD COLUMN fuel_percent smallint CHECK(fuel_percent BETWEEN 0 AND 100);
CREATE TABLE rental_documents (
  reservation_id uuid REFERENCES reservations ON DELETE CASCADE,
  kind text CHECK(kind IN ('CIN','LICENCE')),
  encrypted bytea NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(reservation_id,kind)
);
