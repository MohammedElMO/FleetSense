# Conversational retrieval
Move optional Groq understanding ahead of retrieval. Test multilingual search, context carryover, date validation, role boundaries and local fallback. Keep data access and business calculations on the server. No training.

## Verification
Tested a Groq-enabled synthetic QA customer without passing any account records to the provider. The initial date follow-up was misrouted to trips. Updated the prompt, enforced date-only search continuity and normalized precise limits. A repeat with "Bghit tomobil automatique f Casa ma tfoutch 400 dh" and "From 10 January 2027 until 15 January 2027" returned catalog, Casablanca, Automatic and a 400 MAD ceiling on both turns. The second applied 2027-01-10 to 2027-01-15. Both reported semantic retrieval and a generated summary. These checks cover routing and presence of summaries, not their factual quality. Scope checks passed without external generation. The staff investment path was not exercised with live generation.
