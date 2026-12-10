# gpc grants

Manage per-app permission grants for developer account users. Grants control which users can perform specific actions on specific apps, independent of their global account role.

## Synopsis

```sh
gpc grants [--developer-id <id>] <subcommand>
```

## Subcommands

### `grants list <email>`

List all per-app grants for a user.

```sh
gpc grants list user@example.com
gpc grants list user@example.com --developer-id 123456789
```

### `grants create <email>`

Grant app-level permissions to a user.

```sh
gpc grants create user@example.com \
  --package com.example.app \
  --permissions CAN_MANAGE_TRACK_APKS,CAN_VIEW_NON_FINANCIAL_DATA
```

**Options:**

| Option                 | Description                                 |
| ---------------------- | ------------------------------------------- |
| `--package <name>`     | App package name (required)                 |
| `--permissions <list>` | Comma-separated permission names (required) |

**Available permissions** (Google's `AppLevelPermission` values, sent as given):

- `CAN_VIEW_FINANCIAL_DATA`
- `CAN_MANAGE_PERMISSIONS`
- `CAN_REPLY_TO_REVIEWS`
- `CAN_MANAGE_PUBLIC_APKS`
- `CAN_MANAGE_TRACK_APKS`
- `CAN_MANAGE_TRACK_USERS`
- `CAN_MANAGE_PUBLIC_LISTING`
- `CAN_MANAGE_DRAFT_APPS`
- `CAN_MANAGE_ORDERS`
- `CAN_MANAGE_APP_CONTENT`
- `CAN_VIEW_NON_FINANCIAL_DATA`
- `CAN_VIEW_APP_QUALITY`
- `CAN_MANAGE_DEEPLINKS`
- `CAN_ACCESS_APP` (deprecated by Google: grant a narrower permission, or `CAN_VIEW_NON_FINANCIAL_DATA` for read-only access)

### `grants update <email>`

Update app-level permissions for a user.

```sh
gpc grants update user@example.com \
  --package com.example.app \
  --permissions CAN_MANAGE_TRACK_APKS,CAN_REPLY_TO_REVIEWS
```

### `grants delete <email>`

Remove a per-app grant from a user. Prompts for confirmation.

```sh
gpc grants delete user@example.com --package com.example.app
```

## Global Options

| Option                | Description                             |
| --------------------- | --------------------------------------- |
| `--developer-id <id>` | Developer account ID (overrides config) |

## See Also

- [`gpc users`](/commands/users) — manage account-level users
