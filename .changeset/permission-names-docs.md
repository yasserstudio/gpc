---
"@gpc-cli/cli": patch
---

Docs and help taught permission names Google does not accept. `gpc users invite/update --role` takes Google's developer-level values (`CAN_SEE_ALL_APPS`, `CAN_VIEW_FINANCIAL_DATA_GLOBAL`, ...; there is no `ADMIN`), and `--grant` and `gpc grants --permissions` take the app-level values (`CAN_ACCESS_APP`, `CAN_MANAGE_TRACK_APKS`, ...). The users and grants pages, the `grants create --help` example and the llms files now list the real values, and the docs check rejects any other value. GPC still sends the values as given.
