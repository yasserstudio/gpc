---
outline: deep
---

<CommandHeader
  name="gpc users"
  description="Manage developer account users, permissions, and grants."
  usage="gpc users <subcommand> [options]"
  :badges="['--json', '--dry-run', '--developer-id']"
/>

::: warning Permission Propagation
Permission changes can take up to 48 hours to propagate across Google Play systems. All mutation commands display this warning.
:::

## Commands

| Command                         | Description                              |
| ------------------------------- | ---------------------------------------- |
| [`users list`](#users-list)     | List all users in the developer account  |
| [`users get`](#users-get)       | Get user details                         |
| [`users invite`](#users-invite) | Invite a user to the developer account   |
| [`users update`](#users-update) | Update user permissions                  |
| [`users remove`](#users-remove) | Remove a user from the developer account |

## Developer Account ID

All user commands require a developer account ID. Provide it via:

1. `--developer-id <id>` flag on the `users` parent command
2. `GPC_DEVELOPER_ID` environment variable
3. `developerId` in `.gpcrc.json` config file

```bash
# Flag
gpc users list --developer-id 1234567890

# Environment variable
export GPC_DEVELOPER_ID=1234567890
gpc users list

# Config file
gpc config set developerId 1234567890
gpc users list
```

## `users list`

List all users in the developer account.

### Synopsis

```bash
gpc users list [options]
```

### Options

| Flag             | Short | Type     | Default | Description                                      |
| ---------------- | ----- | -------- | ------- | ------------------------------------------------ |
| `--developer-id` |       | `string` |         | Developer account ID (on parent `users` command) |
| `--limit`        |       | `number` |         | Maximum total results                            |
| `--next-page`    |       | `string` |         | Unused: Google returns all users in one page     |

Google Play does not paginate the users list: it returns every user in one response, so `--limit` trims that response and `nextPageToken` is always `null`. Versions before v0.9.98 did not ask Google for the full list, and `users list` and `users get` failed with `Pagination is not currently available`.

### Example

```bash
gpc users list --developer-id 1234567890
```

```json
{
  "users": [
    {
      "email": "admin@example.com",
      "developerAccountPermissions": [
        "CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL",
        "CAN_MANAGE_PERMISSIONS_GLOBAL"
      ],
      "name": "Admin User"
    },
    {
      "email": "reviewer@example.com",
      "developerAccountPermissions": ["CAN_REPLY_TO_REVIEWS_GLOBAL"],
      "grants": [
        {
          "packageName": "com.example.myapp",
          "appLevelPermissions": ["CAN_MANAGE_PUBLIC_LISTING", "CAN_REPLY_TO_REVIEWS"]
        }
      ]
    }
  ],
  "nextPageToken": null,
  "meta": { "count": 2 }
}
```

::: info List output shape (v0.9.83+)
`list` commands return a JSON envelope: items under their named key, a `nextPageToken` (`null` when there are no more pages), a `meta.count`, and a `message` when empty. Earlier versions returned a bare array — switch `jq '.[]'` to `jq '.users[]'`.
:::

---

## `users get`

Get detailed information about a specific user.

### Synopsis

```bash
gpc users get <email>
```

### Options

| Flag             | Short | Type     | Default | Description                                      |
| ---------------- | ----- | -------- | ------- | ------------------------------------------------ |
| `--developer-id` |       | `string` |         | Developer account ID (on parent `users` command) |

### Example

```bash
gpc users get reviewer@example.com --developer-id 1234567890
```

---

## `users invite`

Invite a new user to the developer account with specified permissions.

### Synopsis

```bash
gpc users invite <email> [options]
```

### Options

| Flag             | Short | Type       | Default | Description                                            |
| ---------------- | ----- | ---------- | ------- | ------------------------------------------------------ |
| `--developer-id` |       | `string`   |         | Developer account ID (on parent `users` command)       |
| `--role`         |       | `string[]` |         | Developer-level permissions (space-separated)          |
| `--grant`        |       | `string[]` |         | Per-app grants (format: `com.example.app:PERM1,PERM2`) |

Developer-level permissions are Google's `DeveloperLevelPermission` values, sent as given: `CAN_SEE_ALL_APPS`, `CAN_VIEW_FINANCIAL_DATA_GLOBAL`, `CAN_MANAGE_PERMISSIONS_GLOBAL`, `CAN_EDIT_GAMES_GLOBAL`, `CAN_PUBLISH_GAMES_GLOBAL`, `CAN_REPLY_TO_REVIEWS_GLOBAL`, `CAN_MANAGE_PUBLIC_APKS_GLOBAL`, `CAN_MANAGE_TRACK_APKS_GLOBAL`, `CAN_MANAGE_TRACK_USERS_GLOBAL`, `CAN_MANAGE_PUBLIC_LISTING_GLOBAL`, `CAN_MANAGE_DRAFT_APPS_GLOBAL`, `CAN_CREATE_MANAGED_PLAY_APPS_GLOBAL`, `CAN_CHANGE_MANAGED_PLAY_SETTING_GLOBAL`, `CAN_MANAGE_ORDERS_GLOBAL`, `CAN_MANAGE_APP_CONTENT_GLOBAL`, `CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL`, `CAN_VIEW_APP_QUALITY_GLOBAL`, `CAN_MANAGE_DEEPLINKS_GLOBAL`, `CAN_VIEW_CONNECTED_APPS_GLOBAL`, `CAN_EDIT_CONNECTED_APPS_GLOBAL`. Google marks `CAN_SEE_ALL_APPS` (use `CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL`) and `CAN_CHANGE_MANAGED_PLAY_SETTING_GLOBAL` as deprecated. There is no `ADMIN` value: an admin is a user with the permissions they need.

Per-app grants (`--grant`) use the app-level names, the same names without `_GLOBAL`, minus the account-only ones (see all apps, games, Managed Play, connected apps), for example `CAN_VIEW_NON_FINANCIAL_DATA`, `CAN_REPLY_TO_REVIEWS`, `CAN_MANAGE_PUBLIC_LISTING`. Google marks the app-level `CAN_ACCESS_APP` as deprecated: grant the narrower permission the user needs, or `CAN_VIEW_NON_FINANCIAL_DATA` for read-only access.

### Example

Invite with developer-level roles:

```bash
gpc users invite user@example.com \
  --developer-id 1234567890 \
  --role CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL CAN_VIEW_FINANCIAL_DATA_GLOBAL
```

Invite with per-app grants:

```bash
gpc users invite user@example.com \
  --developer-id 1234567890 \
  --grant "com.example.myapp:CAN_MANAGE_PUBLIC_LISTING,CAN_REPLY_TO_REVIEWS"
```

Invite with both roles and grants:

```bash
gpc users invite user@example.com \
  --developer-id 1234567890 \
  --role CAN_VIEW_FINANCIAL_DATA_GLOBAL \
  --grant "com.example.app1:CAN_MANAGE_PUBLIC_LISTING" \
  --grant "com.example.app2:CAN_REPLY_TO_REVIEWS"
```

Preview without sending:

```bash
gpc users invite user@example.com \
  --developer-id 1234567890 \
  --role CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL \
  --dry-run
```

---

## `users update`

Update permissions for an existing user.

### Synopsis

```bash
gpc users update <email> [options]
```

### Options

| Flag             | Short | Type       | Default | Description                                            |
| ---------------- | ----- | ---------- | ------- | ------------------------------------------------------ |
| `--developer-id` |       | `string`   |         | Developer account ID (on parent `users` command)       |
| `--role`         |       | `string[]` |         | Developer-level permissions (space-separated)          |
| `--grant`        |       | `string[]` |         | Per-app grants (format: `com.example.app:PERM1,PERM2`) |

### Example

Update developer-level permissions:

```bash
gpc users update user@example.com \
  --developer-id 1234567890 \
  --role CAN_VIEW_FINANCIAL_DATA_GLOBAL CAN_REPLY_TO_REVIEWS_GLOBAL
```

Update per-app grants:

```bash
gpc users update user@example.com \
  --developer-id 1234567890 \
  --grant "com.example.myapp:CAN_MANAGE_PUBLIC_LISTING,CAN_MANAGE_TRACK_USERS"
```

---

## `users remove`

Remove a user from the developer account.

### Synopsis

```bash
gpc users remove <email>
```

### Options

| Flag             | Short | Type     | Default | Description                                      |
| ---------------- | ----- | -------- | ------- | ------------------------------------------------ |
| `--developer-id` |       | `string` |         | Developer account ID (on parent `users` command) |

### Example

```bash
gpc users remove user@example.com --developer-id 1234567890
```

Preview without removing:

```bash
gpc users remove user@example.com --developer-id 1234567890 --dry-run
```

## Related

- [testers](./testers) -- Tester management by track
- [auth](./auth) -- Authentication and profiles
