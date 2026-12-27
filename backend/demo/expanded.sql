-- Bootstrap the original seed first. Neither import overwrites a vehicle.
\ir import.sql
BEGIN;
CREATE TEMP TABLE extended(listing integer PRIMARY KEY,city text,category text,rate integer CHECK(rate>0),
 reference text,method text,basis integer) ON COMMIT DROP;
\copy extended FROM '/market/simulation.csv' CSV HEADER
DO $$ BEGIN
 IF (SELECT count(*) FROM extended) <> 87421 OR EXISTS(
     SELECT FROM extended e LEFT JOIN demo.market m USING(listing)
     LEFT JOIN demo.origins o USING(listing) WHERE m.gearbox IS NULL OR o.vehicle IS NOT NULL)
 THEN
   RAISE EXCEPTION 'Snapshot or simulation mismatch';
 END IF;
END $$;
INSERT INTO vehicle_brands(name) SELECT DISTINCT make FROM demo.market ON CONFLICT DO NOTHING;
INSERT INTO vehicle_models(brand_id,name)
 SELECT DISTINCT b.id,s.model FROM demo.market s JOIN vehicle_brands b ON b.name=s.make ON CONFLICT DO NOTHING;
INSERT INTO vehicles(id,agency_id,branch_id,model_id,registration,model_year,mileage_km,fuel,gearbox,
 daily_rate_mad,category_id,seats,doors,purchase_mad,simulation_listing,simulation_rate,rate_city,rate_year)
 SELECT md5('fs-expanded-'||e.listing)::uuid,md5('fs-demo-agency-'||e.city)::uuid,
 md5('fs-demo-branch-'||e.city)::uuid,m.id,(e.listing+1)||'-Z-99',s.year,round(s.km),s.fuel,s.gearbox,
 e.rate,c.id,5,5,s.price,e.listing,e.method,e.reference,nullif(e.basis,0)
 FROM extended e JOIN demo.market s USING(listing) JOIN vehicle_brands b ON b.name=s.make
 JOIN vehicle_models m ON m.brand_id=b.id AND m.name=s.model
 LEFT JOIN vehicle_categories c ON c.name=e.category ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN
 IF (SELECT count(*) FROM vehicles v JOIN extended e ON v.simulation_listing=e.listing)<>87421 THEN
   RAISE EXCEPTION 'Incomplete simulation';
 END IF;
END $$;
SELECT simulation_rate,count(*) FROM vehicles GROUP BY 1;
COMMIT;
ANALYZE vehicles;
