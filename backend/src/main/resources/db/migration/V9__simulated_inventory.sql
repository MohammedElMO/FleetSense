ALTER TABLE vehicles ADD COLUMN simulation_listing integer UNIQUE,
 ADD COLUMN simulation_rate text CHECK (simulation_rate IN ('model','near','median','manual')),
 ADD COLUMN rate_city text, ADD COLUMN rate_year integer;
CREATE INDEX vehicles_branch_rate ON vehicles(branch_id,daily_rate_mad,id) WHERE active;
CREATE INDEX vehicles_model ON vehicles(model_id);
CREATE INDEX vehicles_operational ON vehicles(agency_id,id) WHERE simulation_listing IS NULL;
CREATE INDEX booking_window ON reservations(vehicle_id,starts_at,ends_at)
 WHERE status IN ('PENDING','CONFIRMED','ACTIVE');
