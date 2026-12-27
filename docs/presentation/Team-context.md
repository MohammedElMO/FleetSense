# Team briefing · FleetSense

Read Slide-plan.md first. Build the deck around the Casablanca decision. Use one main figure per slide. The supplied captures come from isolated demo accounts.

## Speaker handoffs
Amine opens with the MAD 800,000 question, names the three Moroccan data sources and explains the architecture. Hand over with “Can we estimate what a car will still be worth after three years?”

Mohammed follows the Sandero through resale, depreciation, pricing, seasonality, operating costs and Monte Carlo risk. Hand over with “How do we choose a whole fleet when several vehicles compete for the same budget?”

Oussama presents the six-vehicle allocation, the separate smaller-budget benchmark, the three user roles, Copilot and damage detection. Close with the need for observed agency outcomes.

## Questions to rehearse
- Is the return guaranteed? Profit is simulated and depends especially on 240 rented days per vehicle per year.
- Did we train the LLM? Groq provides optional generation. FleetSense trained tabular predictors and retrieves scoped evidence. ColCar is a third-party pretrained vision model.
- Are all data Moroccan? The resale listings are Moroccan. The rental model uses US Turo factors and Moroccan city benchmarks. The demand proxy uses UK–Morocco flights.
- How was the system tested? Consult FINAL_TEST_REPORT.md for the Phase 10 run and the vision report for subsequent tests.
- How to demonstrate? Show the investment result first. Open an eligible agency booking in Calendar → Pickup inspection → AI damage review. Use a screenshot if time is short.

## Supporting files
The English thesis covers methods, results, workflows and limitations. AI_FEATURES.md describes the seven decision tools. DEMO_GUIDE.md gives the reproducible scenario. RUN.md explains Docker setup.
