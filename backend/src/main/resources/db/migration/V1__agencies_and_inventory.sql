CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (btrim(email) <> '' AND email = btrim(email)),
    password_hash text NOT NULL CHECK (password_hash <> ''),
    display_name text NOT NULL,
    enabled boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

CREATE TABLE roles (code text PRIMARY KEY, scope text NOT NULL,
    UNIQUE (code, scope), CHECK (scope IN ('platform', 'agency')));
INSERT INTO roles VALUES ('SUPER_ADMIN','platform'), ('CUSTOMER','platform'),
    ('MANAGER','agency'), ('EMPLOYEE','agency');

CREATE TABLE user_roles (
    user_id uuid REFERENCES users ON DELETE CASCADE,
    role_code text NOT NULL,
    scope text NOT NULL DEFAULT 'platform' CHECK (scope = 'platform'),
    PRIMARY KEY (user_id, role_code),
    FOREIGN KEY (role_code, scope) REFERENCES roles(code, scope)
);
CREATE TABLE refresh_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE CHECK (length(token_hash) >= 32),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
    revoked_at timestamptz
);
CREATE INDEX refresh_tokens_user ON refresh_tokens(user_id);

CREATE TABLE agencies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (btrim(name) <> ''),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE agency_members (
    agency_id uuid REFERENCES agencies,
    user_id uuid REFERENCES users,
    role_code text NOT NULL,
    scope text NOT NULL DEFAULT 'agency' CHECK (scope = 'agency'),
    PRIMARY KEY (agency_id, user_id),
    FOREIGN KEY (role_code, scope) REFERENCES roles(code, scope)
);
CREATE INDEX agency_members_user ON agency_members(user_id);
CREATE TABLE branches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL REFERENCES agencies,
    name text NOT NULL,
    city text NOT NULL,
    address text,
    UNIQUE (agency_id,id),
    UNIQUE (agency_id,name)
);
CREATE TABLE customer_profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL REFERENCES agencies,
    user_id uuid REFERENCES users,
    full_name text NOT NULL,
    phone text,
    UNIQUE (agency_id,id),
    UNIQUE (agency_id,user_id)
);

CREATE TABLE vehicle_brands (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE);
CREATE TABLE vehicle_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE);
CREATE TABLE vehicle_models (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id uuid NOT NULL REFERENCES vehicle_brands,
    name text NOT NULL,
    UNIQUE (brand_id,name)
);
CREATE TABLE vehicles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL REFERENCES agencies,
    branch_id uuid NOT NULL,
    model_id uuid NOT NULL REFERENCES vehicle_models,
    category_id uuid REFERENCES vehicle_categories,
    registration text NOT NULL CHECK (btrim(registration) <> ''),
    model_year smallint NOT NULL CHECK (model_year BETWEEN 1900 AND 2200),
    mileage_km integer NOT NULL CHECK (mileage_km >= 0),
    fuel text NOT NULL,
    gearbox text NOT NULL,
    fiscal_hp smallint CHECK (fiscal_hp > 0),
    purchase_mad numeric(14,2) CHECK (purchase_mad > 0),
    daily_rate_mad numeric(12,2) NOT NULL CHECK (daily_rate_mad >= 0),
    active boolean NOT NULL DEFAULT true,
    UNIQUE (agency_id,id),
    FOREIGN KEY (agency_id,branch_id) REFERENCES branches(agency_id,id)
);
CREATE UNIQUE INDEX vehicle_plate ON vehicles(agency_id, upper(btrim(registration)));
CREATE INDEX vehicles_branch ON vehicles(agency_id,branch_id);
CREATE TABLE vehicle_images (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id uuid NOT NULL,
    vehicle_id uuid NOT NULL,
    object_key text NOT NULL UNIQUE,
    position integer NOT NULL DEFAULT 0 CHECK (position >= 0),
    FOREIGN KEY (agency_id,vehicle_id) REFERENCES vehicles(agency_id,id),
    UNIQUE (vehicle_id,position)
);
