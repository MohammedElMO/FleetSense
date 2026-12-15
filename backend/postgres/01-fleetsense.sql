-- Only executed when the local PostgreSQL data volume is first initialized.
\getenv app_password DB_PASSWORD
CREATE ROLE fleetsense LOGIN PASSWORD :'app_password';
GRANT CREATE ON DATABASE fleetsense TO fleetsense;
GRANT USAGE, CREATE ON SCHEMA public TO fleetsense;
