-- Support completed rentals without a signed contract. Preserve older contract reviews.
ALTER TABLE reviews ADD COLUMN reservation_id uuid;
UPDATE reviews r SET reservation_id=c.reservation_id FROM rental_contracts c WHERE r.contract_id=c.id;
ALTER TABLE reviews DROP CONSTRAINT reviews_pkey,
    ADD PRIMARY KEY (reservation_id), ADD UNIQUE (contract_id),
    ADD FOREIGN KEY (agency_id,reservation_id) REFERENCES reservations(agency_id,id);
ALTER TABLE reviews ALTER COLUMN contract_id DROP NOT NULL;
