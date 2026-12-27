# Role-aware retrieval
Combine live parameterized SQL, a curated multilingual evidence library and constrained generation. Resolve role on the server and never send account records or private financial data to a generator. Keep a fully local retrieval fallback. Verify with synthetic requests and role separation checks. No recommendation-model training.

## Implementation and local evidence

The optional Compose overlay runs multilingual MiniLM and a disposable pgvector database. Retrieval indexes 10 guidance passages of 384 dimensions. The rental and historical catalogs stay in their existing SQL tables. Client offers use explicit catalog filters and dates. Staff records respect the authenticated account scope. The investment screen uses the historical shortlist with a per-listing cap. Generation is opt-in and supports a qualitative summary of retrieved guidance. Numerical evidence is attached by server code.

The isolated checks through the dashboard assertions in backend/tests/rentals.mjs verified the catalog response, the empty budget result, agency separation, customer restrictions, and the extension answer in English. Repeated with MiniLM and pgvector enabled, including an Arabic extension request and a database dimension check. An initial keyword tie between rental and extension was fixed. These are functional tests, not a retrieval-quality benchmark. Live provider summaries and narrative accuracy remain unverified.

Customer price questions with a currency marker take priority over semantic intent ranking. Strict upper bounds use a one-centime decrement for the existing inclusive SQL filter. Keep tighter catalog limits and return the effective cap and total count. Regression tests include the mixed English/French typo “mois de 400 dh”.

## Expanded question coverage
The guide now contains 23 role-filtered passages. Signed-in customers can ask about the last five bookings, deposits and payment status, plus document upload, contracts, cancellation, pickup, comparison and reviews. Only a fixed set of booking fields is displayed. Staff can retrieve booking counts within their existing access scope. This is a status breakdown, not historical forecasting. Vehicle questions extract named cities, makes and models, fuel, transmission, seats and upper price limits. Dates still come from the catalog. The displayed filters show the actual query. No unrestricted SQL, general web retrieval or model training is involved.
