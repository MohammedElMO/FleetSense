CREATE TABLE favorite_vehicles (
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 vehicle_id uuid NOT NULL REFERENCES vehicles ON DELETE CASCADE,
 saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id, vehicle_id)
);
ALTER TABLE branches ADD COLUMN latitude double precision CHECK(latitude BETWEEN -90 AND 90),
 ADD COLUMN longitude double precision CHECK(longitude BETWEEN -180 AND 180),
 ADD CONSTRAINT coordinate_pair CHECK ((latitude IS NULL)=(longitude IS NULL));
ALTER TABLE reservations ADD COLUMN extension_of uuid REFERENCES reservations(id),
 ADD COLUMN proposed_start date, ADD COLUMN proposed_end date, ADD COLUMN proposed_total numeric(14,2);
CREATE UNIQUE INDEX one_live_extension ON reservations(extension_of)
 WHERE extension_of IS NOT NULL AND status IN ('PENDING','CONFIRMED','ACTIVE');
CREATE INDEX profile_rentals ON reservations(customer_id,status,ends_at);
