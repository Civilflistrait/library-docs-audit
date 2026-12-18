import assert from "node:assert/strict";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditReference } from "../scripts/check-reference.mjs";

function referenceFixture(context, name, content) {
  const directory = mkdtempSync(join(tmpdir(), "docs-reference-test-"));
  const file = join(directory, name);
  writeFileSync(file, content);
  context.after(() => {
    unlinkSync(file);
    rmdirSync(directory);
  });
  return directory;
}

test("subpath exports with the same name can have separate homes", (context) => {
  const docs = referenceFixture(context, "parse.mdx", [
    "# Parse",
    "{/* public-api: @atlas/sdk#parse */}",
    "## Parse source",
    "<!-- public-api: @atlas/sdk/format#parse -->",
    "## Parse format",
  ].join("\n"));
  const result = auditReference(["@atlas/sdk#parse", "@atlas/sdk/format#parse"], docs);

  assert.equal(result.ok, true);
  assert.equal(result.coveredExports, 2);
});

test("missing, stale, duplicate, and malformed markers have actionable locations", (context) => {
  const docs = referenceFixture(context, "reference.md", [
    "<!-- public-api: atlas#keep -->",
    "<!-- public-api: atlas#removed -->",
    "<!-- public-api: atlas#keep -->",
    "<!-- public-api: malformed -->",
  ].join("\r\n"));
  const result = auditReference(["atlas#keep", "atlas#added"], docs);

  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, ["atlas#added"]);
  assert.deepEqual(result.stale, [{ id: "atlas#removed", locations: [{ file: "reference.md", line: 2 }] }]);
  assert.deepEqual(result.duplicate[0].locations.map((location) => location.line), [1, 3]);
  assert.deepEqual(result.malformed, [{ id: "malformed", file: "reference.md", line: 4 }]);
});

test("frontmatter, fenced examples, and multiline comments cannot satisfy coverage", (context) => {
  const docs = referenceFixture(context, "reference.mdx", [
    "---",
    "example: |",
    "  <!-- public-api: atlas#embedded -->",
    "---",
    "~~~~mdx",
    "{/* public-api: atlas#fenced */}",
    "~~~",
    "<!-- public-api: atlas#fenced -->",
    "~~~~",
    "<!--",
    "<!-- public-api: atlas#commented -->",
    "<!-- public-api: atlas#real -->",
  ].join("\n"));
  const result = auditReference(["atlas#embedded", "atlas#fenced", "atlas#commented", "atlas#real"], docs);

  assert.deepEqual(result.missing, ["atlas#commented", "atlas#embedded", "atlas#fenced"]);
  assert.equal(result.coveredExports, 1);
});

test("an empty or ambiguous source inventory is invalid", (context) => {
  const docs = referenceFixture(context, "reference.md", "<!-- public-api: atlas#parse -->");

  assert.throws(() => auditReference([], docs), /nonempty JSON array/);
  assert.throws(() => auditReference(["atlas#parse", "atlas#parse"], docs), /duplicate IDs/);
});
