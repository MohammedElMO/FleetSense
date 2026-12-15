CREATE TABLE vehicle_expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    vehicle_id uuid NOT NULL,
    category text NOT NULL,
    incurred_on date NOT NULL,
    amount_mad numeric(14,2) NOT NULL CHECK (amount_mad >= 0),
    UNIQUE (agency_id,id),
    FOREIGN KEY (agency_id,vehicle_id) REFERENCES vehicles(agency_id,id)
);
CREATE INDEX expenses_by_vehicle ON vehicle_expenses(agency_id,vehicle_id,incurred_on);
CREATE TABLE maintenance_records (
    expense_id uuid PRIMARY KEY,
    agency_id uuid NOT NULL,
    mileage_km integer CHECK (mileage_km >= 0),
    description text NOT NULL,
    FOREIGN KEY (agency_id,expense_id) REFERENCES vehicle_expenses(agency_id,id)
);
-- One versioned record shape for forecasts, profitability, risk and fleet planning.
CREATE TABLE analysis_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL REFERENCES agencies,
    vehicle_id uuid,
    created_by uuid NOT NULL,
    feature text NOT NULL CHECK (feature IN
        ('resale','depreciation','rental-price','demand','profitability','risk','optimizer')),
    version text NOT NULL,
    inputs jsonb NOT NULL CHECK (jsonb_typeof(inputs) = 'object'),
    results jsonb NOT NULL CHECK (jsonb_typeof(results) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (agency_id,id,feature),
    FOREIGN KEY (agency_id,vehicle_id) REFERENCES vehicles(agency_id,id),
    FOREIGN KEY (agency_id,created_by) REFERENCES agency_members(agency_id,user_id)
);
CREATE INDEX analysis_history ON analysis_runs(agency_id,feature,created_at DESC);
CREATE TABLE optimization_items (
    agency_id uuid NOT NULL,
    run_id uuid NOT NULL,
    feature text NOT NULL DEFAULT 'optimizer' CHECK (feature = 'optimizer'),
    model_id uuid NOT NULL REFERENCES vehicle_models,
    model_year smallint NOT NULL,
    units integer NOT NULL CHECK (units > 0),
    unit_price_mad numeric(14,2) NOT NULL CHECK (unit_price_mad > 0),
    PRIMARY KEY (run_id,model_id,model_year),
    FOREIGN KEY (agency_id,run_id,feature) REFERENCES analysis_runs(agency_id,id,feature)
);
