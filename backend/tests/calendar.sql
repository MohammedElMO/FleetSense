-- Run with psql -v ON_ERROR_STOP=1. No test data is retained.
BEGIN;
DO $$
DECLARE
    a uuid;
    b uuid;
    branch uuid;
    customer uuid;
    brand uuid;
    model uuid;
    car uuid;
    booking uuid;
    t timestamptz := '2027-01-01 10:00:00+00';
BEGIN
    INSERT INTO agencies(name) VALUES ('Test A') RETURNING id INTO a;
    INSERT INTO agencies(name) VALUES ('Test B') RETURNING id INTO b;
    INSERT INTO branches(agency_id,name,city) VALUES (a,'Central','Rabat') RETURNING id INTO branch;
    INSERT INTO customer_profiles(agency_id,full_name) VALUES (a,'Demo') RETURNING id INTO customer;
    INSERT INTO vehicle_brands(name) VALUES (gen_random_uuid()::text) RETURNING id INTO brand;
    INSERT INTO vehicle_models(brand_id,name) VALUES (brand,'Sample') RETURNING id INTO model;
    INSERT INTO vehicles(agency_id,branch_id,model_id,registration,model_year,mileage_km,
        fuel,gearbox,daily_rate_mad) VALUES (a,branch,model,'TEST',2024,200,'Diesel','Manual',250)
        RETURNING id INTO car;
    INSERT INTO reservations(agency_id,vehicle_id,customer_id,starts_at,ends_at)
        VALUES (a,car,customer,t,t+interval '1 day') RETURNING id INTO booking;
    BEGIN
        INSERT INTO reservations(agency_id,vehicle_id,customer_id,starts_at,ends_at)
            VALUES (a,car,customer,t,t+interval '1 day');
        RAISE EXCEPTION 'Double booking accepted';
    EXCEPTION WHEN exclusion_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO reservations(agency_id,vehicle_id,kind,starts_at,ends_at)
            VALUES (a,car,'MAINTENANCE',t+interval '2 hours',t+interval '3 hours');
        RAISE EXCEPTION 'Overlapping service accepted';
    EXCEPTION WHEN exclusion_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO reservations(agency_id,vehicle_id,kind,starts_at,ends_at)
            VALUES (b,car,'BLOCK',t+interval '5 days',t+interval '6 days');
        RAISE EXCEPTION 'Cross-agency assignment accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    INSERT INTO reservations(agency_id,vehicle_id,kind,starts_at,ends_at)
        VALUES (a,car,'BLOCK',t+interval '1 day',t+interval '2 days');
    UPDATE reservations SET status='CANCELLED' WHERE id=booking;
    INSERT INTO reservations(agency_id,vehicle_id,kind,starts_at,ends_at)
        VALUES (a,car,'MAINTENANCE',t,t+interval '1 day');
END $$;
ROLLBACK;
