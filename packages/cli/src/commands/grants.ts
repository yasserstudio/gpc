import type { Command } from "commander";
import type { GpcConfig } from "@gpc-cli/config";
import { loadConfig } from "@gpc-cli/config";
import { resolveAuth } from "@gpc-cli/auth";
import { createUsersClient } from "@gpc-cli/api";
import {
  listGrants,
  createGrant,
  updateGrant,
  deleteGrant,
  formatOutput,
  annotateListResult,
  GpcError,
} from "@gpc-cli/core";
import { getOutputFormat } from "../format.js";
import { isDryRun, printDryRun } from "../dry-run.js";
import { requireConfirm } from "../prompt.js";

function resolveDeveloperId(devIdArg: string | undefined, config: GpcConfig): string {
  const id = devIdArg || config.developerId;
  if (!id) {
    throw new GpcError(
      "No developer ID. Use --developer-id <id> or gpc config set developerId <id>",
      "MISSING_DEVELOPER_ID",
      2,
      "gpc config set developerId <id>",
    );
  }
  return id;
}

async function getClient(config: GpcConfig) {
  const auth = await resolveAuth({ serviceAccountPath: config.auth?.serviceAccount });
  return createUsersClient({ auth });
}

export function registerGrantsCommands(program: Command): void {
  const grants = program
    .command("grants")
    .description("Manage per-app permission grants for developer account users")
    .option("--developer-id <id>", "Developer account ID");

  grants
    .command("list <email>")
    .description("List all per-app grants for a user")
    .action(async (email: string) => {
      const config = await loadConfig();
      const developerId = resolveDeveloperId(grants.opts()["developerId"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await listGrants(client, developerId, email);
      if (format === "json") {
        console.log(
          formatOutput(
            annotateListResult({ grants: result }, "grants", `No grants found for ${email}.`),
            format,
          ),
        );
      } else if (result.length === 0) {
        console.log(`No grants found for ${email}.`);
      } else {
        console.log(formatOutput(result, format));
      }
    });

  grants
    .command("create <email>")
    .description("Grant app-level permissions to a user")
    .requiredOption("--package <packageName>", "App package name")
    .requiredOption(
      "--permissions <list>",
      "Comma-separated permissions (e.g. CAN_MANAGE_TRACK_APKS,CAN_REPLY_TO_REVIEWS)",
    )
    .action(async (email: string, options) => {
      const config = await loadConfig();
      const developerId = resolveDeveloperId(grants.opts()["developerId"], config);
      const format = getOutputFormat(program, config);
      const perms = (options.permissions as string).split(",").map((p: string) => p.trim());

      if (isDryRun(program)) {
        printDryRun(
          {
            command: "grants create",
            action: "grant permissions",
            target: `${email}/${options.package}`,
            details: { permissions: perms },
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      const result = await createGrant(client, developerId, email, options.package, perms);
      console.log(formatOutput(result, format));
    });

  grants
    .command("update <email>")
    .description("Update app-level permissions for a user")
    .requiredOption("--package <packageName>", "App package name")
    .requiredOption("--permissions <list>", "New comma-separated permissions")
    .action(async (email: string, options) => {
      const config = await loadConfig();
      const developerId = resolveDeveloperId(grants.opts()["developerId"], config);
      const format = getOutputFormat(program, config);
      const perms = (options.permissions as string).split(",").map((p: string) => p.trim());

      if (isDryRun(program)) {
        printDryRun(
          {
            command: "grants update",
            action: "update permissions",
            target: `${email}/${options.package}`,
            details: { permissions: perms },
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      const result = await updateGrant(client, developerId, email, options.package, perms);
      console.log(formatOutput(result, format));
    });

  grants
    .command("delete <email>")
    .description("Remove a per-app grant from a user")
    .requiredOption("--package <packageName>", "App package name")
    .action(async (email: string, options) => {
      const config = await loadConfig();
      const developerId = resolveDeveloperId(grants.opts()["developerId"], config);
      const format = getOutputFormat(program, config);

      await requireConfirm(`Remove grant for "${email}" on ${options.package}?`, program);

      if (isDryRun(program)) {
        printDryRun(
          {
            command: "grants delete",
            action: "remove grant",
            target: `${email}/${options.package}`,
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      await deleteGrant(client, developerId, email, options.package);
      console.log(`Grant removed for ${email} on ${options.package}.`);
    });
}
