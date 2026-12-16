-- Store a normalized cover next to the vehicle, included in database backups.
ALTER TABLE vehicle_images ADD COLUMN jpeg bytea CHECK (octet_length(jpeg) <= 5242880);

