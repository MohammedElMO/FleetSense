ALTER TABLE vehicles
  ADD COLUMN seats smallint CHECK (seats BETWEEN 1 AND 20),
  ADD COLUMN doors smallint CHECK (doors BETWEEN 1 AND 8),
  ADD COLUMN purchase_date date;

INSERT INTO vehicle_categories(name) VALUES ('Economy'),('Compact'),('Sedan'),('SUV'),
 ('Luxury'),('Van'),('Pickup'),('Other') ON CONFLICT DO NOTHING;

