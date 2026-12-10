---
outline: deep
---

<CommandHeader
  name="gpc tracks"
  description="Manage release tracks — internal, alpha, beta, production, and custom tracks."
  usage="gpc tracks <subcommand> [options]"
  :badges="['--json']"
/>

## Commands

| Command                           | Description                          |
| --------------------------------- | ------------------------------------ |
| [`tracks list`](#tracks-list)     | List all tracks with status          |
| [`tracks create`](#tracks-create) | Create a custom closed testing track |
| [`tracks update`](#tracks-update) | Update track configuration           |

## `tracks list`

List all tracks for the app, showing the current status and active release for each.

### Synopsis

```bash
gpc tracks list [options]
```

### Example

```bash
gpc tracks list --app com.example.myapp
```

```json
{
  "tracks": [
    { "track": "internal", "releases": 1, "latestStatus": "completed", "latestVersion": "42" },
    { "track": "alpha", "releases": 0, "latestStatus": "none", "latestVersion": "-" },
    { "track": "beta", "releases": 1, "latestStatus": "completed", "latestVersion": "41" },
    { "track": "production", "releases": 1, "latestStatus": "completed", "latestVersion": "40" }
  ],
  "nextPageToken": null,
  "meta": { "count": 4 }
}
```

::: tip List output shape (v0.9.87+)
`tracks list --json` returns the unified list envelope `{ tracks, nextPageToken, meta.count }`. Each row is a summary: `releases` is the release **count** (a number), and `latestStatus` / `latestVersion` describe the most recent release. Use `gpc releases status --track <track>` for the full release objects (`versionCodes`, `userFraction`, etc.).
:::

---

## `tracks create`

Create a custom closed testing track.

### Synopsis

```bash
gpc tracks create <name> [options]
```

### Options

| Flag                            | Short | Type | Default | Description                           |
| ------------------------------- | ----- | ---- | ------- | ------------------------------------- |
| `--changes-not-sent-for-review` |       | flag |         | Commit without sending for review     |
| `--error-if-in-review`          |       | flag |         | Fail if changes are already in review |

### Example

```bash
gpc tracks create my-qa-track --app com.example.myapp
```

---

## `tracks update`

Update a track's configuration from a JSON file. This sets releases, status, and rollout fraction.

### Synopsis

```bash
gpc tracks update <track> --file <path> [options]
```

### Options

| Flag                            | Short | Type      | Default        | Description                           |
| ------------------------------- | ----- | --------- | -------------- | ------------------------------------- |
| `--file`                        |       | `string`  | **(required)** | Path to JSON track configuration      |
| `--dry-run`                     |       | `boolean` | `false`        | Preview changes without applying      |
| `--changes-not-sent-for-review` |       | flag      |                | Commit without sending for review     |
| `--error-if-in-review`          |       | flag      |                | Fail if changes are already in review |

### Example

```bash
gpc tracks update beta --app com.example.myapp --file track-config.json
```

Preview without applying:

```bash
gpc tracks update beta --app com.example.myapp --file track-config.json --dry-run
```

The file is either a flat release or a track-shaped object whose first `releases[]` entry is used:

```json
{ "versionCodes": ["142"], "userFraction": 0.1 }
```

`status` and `userFraction` follow the same rules as `releases upload --rollout`, checked before any edit is opened:

- A `userFraction` below 1 with no `status` is a staged rollout (`inProgress`). A numeric string such as `"0.1"` is read as a number.
- A `userFraction` of `1` is a full release: GPC sends `completed` with no fraction, because Google rejects a fraction of 1.
- No `userFraction` (or `0`) and no `status` means `completed`.
- `versionCodes` must list at least one version (`TRACK_MISSING_VERSION_CODES`).
- A conflicting pair (for example `"status": "inProgress"` with `"userFraction": 1`) fails with `RELEASE_STATUS_CONFLICT`. A fraction above 1, below 0, or not a number fails with `RELEASE_INVALID_FRACTION`. Both exit 2.

`--dry-run` does not read the file, so it does not run these checks.

## Errors

| Exit Code | Meaning                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------- |
| 2         | Invalid track name or missing required arguments                                                          |
| 2         | `RELEASE_STATUS_CONFLICT`, `RELEASE_INVALID_FRACTION` or `TRACK_MISSING_VERSION_CODES` from the JSON file |
| 3         | Authentication failure                                                                                    |
| 4         | API error (e.g., track not found, edit conflict)                                                          |

## Related

- [releases](./releases) -- Create, upload, and manage releases
- [publish](./publish) -- Upload + release in one command
