---
"@gpc-cli/core": minor
"@gpc-cli/cli": minor
---

`gpc verify checklist` gains a dated `trader-status-declared` item: Google Play requires every developer to declare trader or non-trader status in Play Console by February 1, 2027, because Play becomes an online marketplace in the EEA and the UK on March 1, 2027. There is no Play API for the declaration, so the item is a reminder with Google's help link. Core exports `TRADER_STATUS` with the dates.
