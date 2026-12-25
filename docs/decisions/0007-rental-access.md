# Rental accounts and inventory

Spring Boot checks the role and account status from PostgreSQL for each authenticated request. V4 maps existing super admins to ADMIN and managers to AGENCY. Review legacy memberships explicitly. Existing agencies require approval, and legacy employee membership grants no access. The initial UI supports one membership and one main branch per agency.

Public registration allows CUSTOMER or AGENCY. Customers verify a one-time code through Mailpit. Agencies need administrator approval. The first administrator is created at startup when both administrator settings are provided. Passwords use BCrypt. All mutations require the X-FleetSense header with value 1. Keep cross-origin requests disabled. The frontend forwards HttpOnly cookies through its same-origin proxy.

Access JWTs expire after 15 minutes. The signing key is ephemeral for a single backend instance. Refresh cookies rotate on use and are stored as hashes with a seven-day expiry. Logout revokes the current session. Keep database and ML ports private. The local ML developer port bypasses Spring access controls. Production needs HTTPS, secure cookies, SMTP, throttling, account recovery and secret management.

Agency inventory access is scoped by authenticated membership. Administrators choose an approved agency. Customers see listed vehicles and only their own rentals. Archiving retains historical references. Customer requests hold dates pending approval. Staff bookings are confirmed immediately. The server compares the submitted daily rate with the locked vehicle row, then calculates a fixed MAD quote from calendar days in Africa/Casablanca. Pickup is inclusive and return exclusive. PostgreSQL rejects overlapping live rentals and maintenance. See [the rental workflow](../../RUN.md) for payment simulation, external receipts, deposit handling and identity file retention.

## Integration check

Use a separate disposable Compose project with ADMIN_EMAIL and ADMIN_PASSWORD set in the shell. Run `node backend/tests/rentals.mjs` with Node 22+. TEST_URL and TEST_MAIL default to http://localhost:13000 and http://localhost:18025. The script creates temporary accounts, vehicles and reservations. Never run it on production data.
