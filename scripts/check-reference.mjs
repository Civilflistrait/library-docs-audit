import { readFileSync, readdirSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const qualifiedId = /^[^#\s]+#[^#\s]+$/u;
const markdownExtensions = new Set([".md", ".mdx"]);

export function isPublicApiId(id) {
  return typeof id === "string" && id === id.trim() && qualifiedId.test(id);
}

function markdownFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...markdownFiles(path));
    if (entry.isFile() && markdownExtensions.has(extname(entry.name).toLowerCase())) {
      files.push(path);
    }
  }
  return files;
}

function markersInFile(source, file) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  const endFrontmatter = lines[0]?.trim() === "---"
    ? lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)\s*$/.test(line))
    : -1;
  const markers = [];
  let fence;
  let commentEnd;
  for (let index = endFrontmatter + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (commentEnd) {
      if (line.includes(commentEnd)) commentEnd = undefined;
      continue;
    }

    const fenceLine = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (fenceLine && fenceLine[1][0] === fence[0] &&
          fenceLine[1].length >= fence.length && !fenceLine[2].trim()) {
        fence = undefined;
      }
      continue;
    }
    if (fenceLine && !(fenceLine[1][0] === "`" && fenceLine[2].includes("`"))) {
      fence = fenceLine[1];
      continue;
    }

    const comment = line.match(/^ {0,3}(<!--|\{\/\*)(.*)$/);
    if (!comment) continue;
    const closing = comment[1] === "<!--" ? "-->" : "*/}";
    const end = comment[2].indexOf(closing);
    if (end === -1) {
      commentEnd = closing;
      continue;
    }
    if (comment[2].slice(end + closing.length).trim()) continue;
    const body = comment[2].slice(0, end).trim();
    if (body.startsWith("public-api:")) {
      markers.push({ id: body.slice("public-api:".length).trim(), file, line: index + 1 });
    }
  }
  return markers;
}

export function auditReference(inventory, docsDirectory) {
  if (!Array.isArray(inventory) || inventory.length === 0 || !inventory.every(isPublicApiId)) {
    throw new Error("The API inventory must be a nonempty JSON array of module#export strings.");
  }
  const exports = new Set(inventory);
  if (exports.size !== inventory.length) throw new Error("The API inventory has duplicate IDs.");

  const root = resolve(docsDirectory);
  const files = markdownFiles(root).sort();
  if (files.length === 0) throw new Error("The reference directory contains no Markdown or MDX files.");

  const locationsById = new Map();
  const malformed = [];
  for (const file of files) {
    const label = relative(root, file).split(sep).join("/");
    for (const marker of markersInFile(readFileSync(file, "utf8"), label)) {
      if (!isPublicApiId(marker.id)) {
        malformed.push(marker);
        continue;
      }
      if (!locationsById.has(marker.id)) locationsById.set(marker.id, []);
      locationsById.get(marker.id).push({ file: marker.file, line: marker.line });
    }
  }

  const markerIds = [...locationsById.keys()].sort();
  const missing = [...exports].filter((id) => !locationsById.has(id)).sort();
  const stale = markerIds.filter((id) => !exports.has(id))
    .map((id) => ({ id, locations: locationsById.get(id) }));
  const duplicate = markerIds.filter((id) => locationsById.get(id).length > 1)
    .map((id) => ({ id, locations: locationsById.get(id) }));

  return {
    ok: [missing, stale, duplicate, malformed].every((findings) => findings.length === 0),
    filesRead: files.length,
    publicExports: exports.size,
    coveredExports: exports.size - missing.length,
    missing,
    stale,
    duplicate,
    malformed,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log("Usage: node scripts/check-reference.mjs PUBLIC-API.json REFERENCE-DIRECTORY");
  } else if (args.length !== 2) {
    console.error("Usage: node scripts/check-reference.mjs PUBLIC-API.json REFERENCE-DIRECTORY");
    process.exitCode = 2;
  } else {
    try {
      const inventory = JSON.parse(readFileSync(args[0], "utf8").replace(/^\uFEFF/, ""));
      const result = auditReference(inventory, args[1]);
      console.log(JSON.stringify(result, null, 2));
      process.exitCode = result.ok ? 0 : 1;
    } catch (error) {
      console.error(`Could not audit reference coverage. ${error.message}`);
      process.exitCode = 2;
    }
  }
}
