# Customer booking journey

Deliver a dedicated vehicle view, date-based availability, saved vehicles, transparent history-based suggestions, step-by-step requests, controlled changes, branch maps and French, English and Arabic customer controls. Verify database ownership, availability conflicts, quote integrity and responsive behavior.

## Verification

The isolated PostgreSQL integration suite covered account isolation, saved vehicles, public calendar privacy, pickup coordinates, pending edits, review of confirmed date changes, separate extensions, payment restrictions and suggestions after a completed trip. In Edge, increasing a test rental at 350 MAD/day from three days to four produced a stored quote of 1,400 MAD. Favorites and vehicle details rendered right-to-left at 390 px without horizontal overflow. The map check verifies iframe creation, not availability of external map tiles.

## Scope

The language selector covers customer search, details, checkout and reservation controls. Some existing server messages, staff tools, contracts and Model Lab content retain their original language. The recommender ranks similar cars using the latest completed trip. See decision 0010 for scoring, map attribution and the approval rules.

The final production image passed the Edge journey from guest vehicle page through sign-in, saving a car, checkout, opening My reservations, modifying the booking and visiting mobile favorites. Frontend unit tests, ESLint and type checking passed.
