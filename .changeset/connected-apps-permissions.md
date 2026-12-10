---
"@gpc-cli/api": patch
---

`DeveloperLevelPermission` gains Google's `CAN_VIEW_CONNECTED_APPS_GLOBAL` and `CAN_EDIT_CONNECTED_APPS_GLOBAL`, so `gpc users invite|update --role` docs can list them. The users docs and examples now use `CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL` instead of `CAN_SEE_ALL_APPS`, which Google has deprecated.
