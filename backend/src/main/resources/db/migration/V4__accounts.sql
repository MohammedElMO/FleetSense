INSERT INTO roles VALUES ('ADMIN','platform'),('AGENCY','agency');
UPDATE user_roles SET role_code='ADMIN' WHERE role_code='SUPER_ADMIN';
UPDATE agency_members SET role_code='AGENCY' WHERE role_code='MANAGER';
-- Never silently promote legacy employees to agency owners.
DELETE FROM roles WHERE code IN ('SUPER_ADMIN','MANAGER','EMPLOYEE')
  AND NOT EXISTS (SELECT FROM agency_members WHERE role_code=roles.code);
ALTER TABLE users ADD COLUMN verification_hash text UNIQUE, ADD COLUMN verify_until timestamptz;
ALTER TABLE agencies ADD COLUMN approved boolean NOT NULL DEFAULT false;
CREATE INDEX reservations_customer ON reservations(customer_id);

