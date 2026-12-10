import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error plain ESM repo script, no type declarations
import { diffDiscovery, formatDrift } from "../../../scripts/discovery-drift.mjs";

const script = fileURLToPath(new URL("../../../scripts/discovery-drift.mjs", import.meta.url));

// Hand-cut from the androidpublisher v3 discovery doc: one nested resource,
// one schema with an enum, top-level revision.
function baseDoc() {
  return {
    id: "androidpublisher:v3",
    revision: "20261203",
    resources: {
      edits: {
        methods: {
          insert: {
            id: "androidpublisher.edits.insert",
            httpMethod: "POST",
            path: "androidpublisher/v3/applications/{packageName}/edits",
            parameters: {
              packageName: { type: "string", location: "path", required: true },
            },
            response: { $ref: "AppEdit" },
          },
        },
        resources: {
          tracks: {
            methods: {
              get: {
                id: "androidpublisher.edits.tracks.get",
                httpMethod: "GET",
                description: "Gets a track.",
                parameters: {
                  track: { type: "string", location: "path", required: true },
                },
              },
            },
          },
        },
      },
    },
    schemas: {
      Grant: {
        id: "Grant",
        type: "object",
        properties: {
          appLevelPermissions: {
            type: "array",
            items: { type: "string", enum: ["CAN_ACCESS_APP", "CAN_VIEW_FINANCIAL_DATA"] },
          },
          name: { type: "string", description: "Resource name." },
        },
      },
    },
  };
}

type Doc = ReturnType<typeof baseDoc>;
function changed(edit: (d: Doc) => void): Doc {
  const d = baseDoc();
  edit(d);
  return d;
}

describe("diffDiscovery", () => {
  it("reports nothing when only the revision moved", () => {
    const next = changed((d) => (d.revision = "20261210"));
    expect(diffDiscovery(baseDoc(), next)).toEqual([]);
  });

  it("ignores object key order (Google reorders keys between revisions)", () => {
    const next = changed((d) => {
      const { parameters, httpMethod, ...rest } = d.resources.edits.methods.insert;
      d.resources.edits.methods.insert = { ...rest, parameters, httpMethod };
    });
    expect(diffDiscovery(baseDoc(), next)).toEqual([]);
  });

  it("reports a new nested method once, not leaf by leaf", () => {
    const next = changed((d) => {
      (d.resources.edits.resources.tracks.methods as Record<string, unknown>).patch = {
        id: "androidpublisher.edits.tracks.patch",
        httpMethod: "PATCH",
        parameters: { track: { type: "string", location: "path" } },
      };
    });
    expect(diffDiscovery(baseDoc(), next)).toEqual([
      { entity: "method androidpublisher.edits.tracks.patch", kind: "added", details: [] },
    ]);
  });

  it("reports a removed method", () => {
    const next = changed(
      (d) => delete (d.resources.edits.methods as Record<string, unknown>).insert,
    );
    expect(diffDiscovery(baseDoc(), next)).toEqual([
      { entity: "method androidpublisher.edits.insert", kind: "removed", details: [] },
    ]);
  });

  it("reports a new parameter and a changed description inside a method", () => {
    const next = changed((d) => {
      const get = d.resources.edits.resources.tracks.methods.get;
      get.description = "Gets a track by name.";
      (get.parameters as Record<string, unknown>).view = { type: "string", location: "query" };
    });
    expect(diffDiscovery(baseDoc(), next)).toEqual([
      {
        entity: "method androidpublisher.edits.tracks.get",
        kind: "changed",
        details: [
          {
            path: "description",
            kind: "changed",
            before: "Gets a track.",
            after: "Gets a track by name.",
          },
          { path: "parameters.view", kind: "added", before: undefined, after: undefined },
        ],
      },
    ]);
  });

  it("reports schema fields added and removed, and whole new schemas", () => {
    const next = changed((d) => {
      const props = d.schemas.Grant.properties as Record<string, unknown>;
      delete props.name;
      props.packageName = { type: "string" };
      (d.schemas as Record<string, unknown>).TransitionTargetConfig = { id: "X", type: "object" };
    });
    expect(diffDiscovery(baseDoc(), next)).toEqual([
      {
        entity: "schema Grant",
        kind: "changed",
        details: [
          { path: "properties.name", kind: "removed", before: undefined, after: undefined },
          { path: "properties.packageName", kind: "added", before: undefined, after: undefined },
        ],
      },
      { entity: "schema TransitionTargetConfig", kind: "added", details: [] },
    ]);
  });

  it("reports an enum change as the array before and after", () => {
    const next = changed((d) => {
      d.schemas.Grant.properties.appLevelPermissions.items.enum.push("CAN_VIEW_CONNECTED_APPS");
    });
    const [change] = diffDiscovery(baseDoc(), next);
    expect(change.details).toEqual([
      {
        path: "properties.appLevelPermissions.items.enum",
        kind: "changed",
        before: ["CAN_ACCESS_APP", "CAN_VIEW_FINANCIAL_DATA"],
        after: ["CAN_ACCESS_APP", "CAN_VIEW_FINANCIAL_DATA", "CAN_VIEW_CONNECTED_APPS"],
      },
    ]);
  });
});

describe("formatDrift", () => {
  it("shows enum values added and removed, not the whole list", () => {
    const next = changed((d) => {
      d.schemas.Grant.properties.appLevelPermissions.items.enum = [
        "CAN_VIEW_FINANCIAL_DATA",
        "CAN_VIEW_CONNECTED_APPS",
      ];
    });
    const text = formatDrift(diffDiscovery(baseDoc(), next));
    expect(text).toContain("~ schema Grant");
    expect(text).toContain(
      "properties.appLevelPermissions.items.enum: +CAN_VIEW_CONNECTED_APPS -CAN_ACCESS_APP",
    );
  });
});

describe("discovery-drift script", () => {
  const dirs: string[] = [];
  afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

  function dirWith(doc: object | null): string {
    const dir = mkdtempSync(join(tmpdir(), "gpc-drift-"));
    dirs.push(dir);
    if (doc) writeFileSync(join(dir, "androidpublisher-v3.json"), JSON.stringify(doc));
    return dir;
  }
  function run(...args: string[]) {
    return spawnSync(process.execPath, [script, "--apis", "androidpublisher-v3", ...args], {
      encoding: "utf-8",
    });
  }

  it("exits 0 when the docs match apart from the revision", () => {
    const res = run(
      "--baseline",
      dirWith(baseDoc()),
      "--against",
      dirWith(changed((d) => (d.revision = "20261210"))),
    );
    expect(res.stdout).toContain("androidpublisher-v3: no changes (rev 20261203 -> 20261210)");
    expect(res.status).toBe(0);
  });

  it("exits 1 and prints the drift when anything changed", () => {
    const next = changed(
      (d) => delete (d.resources.edits.methods as Record<string, unknown>).insert,
    );
    const res = run("--baseline", dirWith(baseDoc()), "--against", dirWith(next));
    expect(res.stdout).toContain("- method androidpublisher.edits.insert");
    expect(res.status).toBe(1);
  });

  it("exits 2 when a baseline file is missing", () => {
    const res = run("--baseline", dirWith(null), "--against", dirWith(baseDoc()));
    expect(res.stderr).toContain("androidpublisher-v3.json");
    expect(res.status).toBe(2);
  });

  it("keeps comparing the other APIs after one fails, and --update then writes nothing", () => {
    const baseline = dirWith(baseDoc());
    writeFileSync(join(baseline, "playcustomapp-v1.json"), JSON.stringify({ revision: "1" }));
    const against = dirWith(null); // androidpublisher-v3 missing here
    writeFileSync(join(against, "playcustomapp-v1.json"), JSON.stringify({ revision: "2" }));
    const res = spawnSync(
      process.execPath,
      [
        script,
        "--apis",
        "androidpublisher-v3,playcustomapp-v1",
        "--baseline",
        baseline,
        "--against",
        against,
        "--update",
      ],
      { encoding: "utf-8" },
    );
    expect(res.stderr).toContain("androidpublisher-v3");
    expect(res.stdout).toContain("playcustomapp-v1: no changes (rev 1 -> 2)");
    expect(res.stdout).not.toContain("baseline written");
    expect(res.status).toBe(2);
    const kept = JSON.parse(readFileSync(join(baseline, "playcustomapp-v1.json"), "utf-8"));
    expect(kept.revision).toBe("1");
  });

  it("--update writes the compared docs into the baseline", () => {
    const baseline = dirWith(baseDoc());
    const next = changed((d) => (d.revision = "20261210"));
    const res = run("--baseline", baseline, "--against", dirWith(next), "--update");
    expect(res.status).toBe(0);
    const saved = JSON.parse(readFileSync(join(baseline, "androidpublisher-v3.json"), "utf-8"));
    expect(saved.revision).toBe("20261210");
  });
});
