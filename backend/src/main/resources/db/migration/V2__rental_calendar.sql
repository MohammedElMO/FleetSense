CREATE EXTENSION IF NOT EXISTS btree_gist;

-- One calendar for all exclusive uses. A vehicle can be picked up at the exact return time.
CREATE TABLE reservations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    vehicle_id uuid NOT NULL,
    customer_id uuid,
    pickup_branch_id uuid,
    return_branch_id uuid,
    kind text NOT NULL DEFAULT 'RENTAL' CHECK (kind IN ('RENTAL','MAINTENANCE','BLOCK')),
    status text NOT NULL DEFAULT 'CONFIRMED'
        CHECK (status IN ('PENDING','CONFIRMED','ACTIVE','COMPLETED','CANCELLED','EXPIRED')),
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
    quoted_mad numeric(14,2) CHECK (quoted_mad >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((kind = 'RENTAL') = (customer_id IS NOT NULL)),
    UNIQUE (agency_id,id),
    UNIQUE (agency_id,id,kind),
    FOREIGN KEY (agency_id,vehicle_id) REFERENCES vehicles(agency_id,id),
    FOREIGN KEY (agency_id,customer_id) REFERENCES customer_profiles(agency_id,id),
    FOREIGN KEY (agency_id,pickup_branch_id) REFERENCES branches(agency_id,id),
    FOREIGN KEY (agency_id,return_branch_id) REFERENCES branches(agency_id,id),
    CONSTRAINT vehicle_calendar_no_overlap EXCLUDE USING gist
        (vehicle_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)
        WHERE (status IN ('PENDING','CONFIRMED','ACTIVE'))
);
CREATE INDEX calendar_agency ON reservations(agency_id,starts_at);
CREATE INDEX customer_bookings ON reservations(agency_id,customer_id,starts_at);

CREATE TABLE rental_contracts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    reservation_id uuid NOT NULL UNIQUE,
    kind text NOT NULL DEFAULT 'RENTAL' CHECK (kind='RENTAL'),
    signed_at timestamptz,
    total_mad numeric(14,2) NOT NULL CHECK (total_mad >= 0),
    UNIQUE (agency_id,id),
    FOREIGN KEY (agency_id,reservation_id,kind) REFERENCES reservations(agency_id,id,kind)
);
CREATE TABLE payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    contract_id uuid NOT NULL,
    amount_mad numeric(14,2) NOT NULL CHECK (amount_mad > 0),
    reference text NOT NULL,
    status text NOT NULL CHECK (status IN ('PENDING','PAID','FAILED','REFUNDED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (agency_id,reference),
    FOREIGN KEY (agency_id,contract_id) REFERENCES rental_contracts(agency_id,id)
);
CREATE INDEX payments_contract ON payments(agency_id,contract_id);
CREATE TABLE deposits (
    contract_id uuid PRIMARY KEY,
    agency_id uuid NOT NULL,
    amount_mad numeric(14,2) NOT NULL CHECK (amount_mad >= 0),
    status text NOT NULL CHECK (status IN ('HELD','RELEASED','RETAINED')),
    FOREIGN KEY (agency_id,contract_id) REFERENCES rental_contracts(agency_id,id)
);
CREATE TABLE vehicle_returns (
    contract_id uuid PRIMARY KEY,
    agency_id uuid NOT NULL,
    returned_at timestamptz NOT NULL,
    mileage_km integer NOT NULL CHECK (mileage_km >= 0),
    notes text,
    FOREIGN KEY (agency_id,contract_id) REFERENCES rental_contracts(agency_id,id)
);
CREATE TABLE vehicle_inspections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    contract_id uuid NOT NULL,
    stage text NOT NULL CHECK (stage IN ('PICKUP','RETURN')),
    inspected_at timestamptz NOT NULL DEFAULT now(),
    notes text,
    UNIQUE (contract_id,stage),
    FOREIGN KEY (agency_id,contract_id) REFERENCES rental_contracts(agency_id,id)
);
CREATE TABLE reviews (
    contract_id uuid PRIMARY KEY,
    agency_id uuid NOT NULL,
    stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment text,
    FOREIGN KEY (agency_id,contract_id) REFERENCES rental_contracts(agency_id,id)
);
