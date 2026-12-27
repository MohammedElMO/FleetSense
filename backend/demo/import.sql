BEGIN;
CREATE SCHEMA IF NOT EXISTS demo;
CREATE TABLE IF NOT EXISTS demo.market (
 listing integer PRIMARY KEY, make text, model text, year numeric, km numeric,
 fuel text, gearbox text, city text, price numeric, source text
);
CREATE TEMP TABLE incoming (LIKE demo.market INCLUDING ALL) ON COMMIT DROP;
\copy incoming FROM '/market/market.csv' CSV HEADER
CREATE TEMP TABLE sample (listing integer PRIMARY KEY,city text,category text,photo integer,rate integer,reference text,matched boolean) ON COMMIT DROP;
\copy sample FROM '/market/fleet.csv' CSV HEADER
DO $$ BEGIN
 IF (SELECT count(*) FROM incoming) <> 87542 OR
    (SELECT count(*) FROM sample JOIN incoming USING(listing)) <> 120 THEN
   RAISE EXCEPTION 'Unexpected demo snapshot';
 END IF;
END $$;
INSERT INTO demo.market SELECT * FROM incoming ON CONFLICT DO NOTHING;
DO $check$ BEGIN
 IF EXISTS(SELECT * FROM incoming EXCEPT SELECT * FROM demo.market) THEN
   RAISE EXCEPTION 'Existing snapshot differs';
 END IF;
END $check$;
CREATE TEMP VIEW selected AS
 SELECT i.*,s.city rental_city,s.category,s.photo,s.rate,s.reference,s.matched,
 md5('fs-demo-agency-'||s.city)::uuid aid,md5('fs-demo-branch-'||s.city)::uuid bid,
 md5('fs-demo-vehicle-'||i.listing)::uuid vid
 FROM incoming i JOIN sample s USING(listing);
INSERT INTO agencies(id,name,approved)
 SELECT DISTINCT aid,'FleetSense Démo · '||rental_city,true FROM selected ON CONFLICT DO NOTHING;
INSERT INTO branches(id,agency_id,name,city)
 SELECT DISTINCT bid,aid,'Centre',rental_city FROM selected ON CONFLICT DO NOTHING;
INSERT INTO vehicle_brands(name) SELECT DISTINCT make FROM selected ON CONFLICT DO NOTHING;
INSERT INTO vehicle_models(brand_id,name)
 SELECT DISTINCT b.id,s.model FROM selected s JOIN vehicle_brands b ON b.name=s.make ON CONFLICT DO NOTHING;
INSERT INTO vehicles(id,agency_id,branch_id,model_id,registration,model_year,mileage_km,fuel,gearbox,daily_rate_mad,category_id,seats,doors,purchase_mad)
 SELECT s.vid,s.aid,s.bid,m.id,(80000+row_number() over(order by s.listing))||'-D-6',s.year,round(s.km),s.fuel,s.gearbox,s.rate,c.id,5,5,s.price
 FROM selected s JOIN vehicle_brands b ON b.name=s.make JOIN vehicle_models m ON m.brand_id=b.id AND m.name=s.model
 JOIN vehicle_categories c ON c.name=s.category ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS demo.origins(vehicle uuid PRIMARY KEY REFERENCES vehicles ON DELETE CASCADE,
 listing integer REFERENCES demo.market, photo integer, reference text, matched boolean);
INSERT INTO demo.origins SELECT vid,listing,photo,reference,matched FROM selected ON CONFLICT DO NOTHING;
SELECT count(*) AS rental_cars FROM demo.origins;
GRANT USAGE ON SCHEMA demo TO fleetsense;
GRANT SELECT ON demo.market TO fleetsense;
COMMIT;
