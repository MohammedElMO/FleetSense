# Customer booking changes

The customer selects local pickup and exclusive return dates. PostgreSQL's calendar exclusion is authoritative. The calendar exposes only dates. A signed-in owner may exclude the reservation currently being edited. The server locks the reservation and car, checks ownership, live rate and overlaps, and computes totals. Pending future requests are edited in place. An agency reviews changes to future unpaid, unsigned confirmed reservations while the original dates remain held. Proposals do not hold the new dates. Acceptance rechecks availability and price, updates the unsigned contract total and invalidates the old generated PDF. Payment is blocked during review.

An extension starts at the existing return time and creates a separate pending reservation with its own approval, contract, inspections and payment. It cannot change the original contract. Customers must resolve live extensions before cancelling the parent. Existing payments are never silently increased.

Favorites are scoped by user ID. The optional recommendation panel uses the latest completed rental, weighting matching brand and category by three each, gearbox by two and model by one. Break ties by price proximity and vehicle ID. This is a deterministic ranking, not a trained preference model. With no completed rental show regular search only.

Agency or admin staff can publish exact branch coordinates. No automated geocoding of customer addresses. The interactive map loads OpenStreetMap on demand. When coordinates are missing, use an explicitly marked city view where supported, or a city search. References: https://www.geonames.org/MA/largest-cities-in-morocco.html and https://www.openstreetmap.org/copyright.
