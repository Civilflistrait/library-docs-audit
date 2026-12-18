import { mkdtempSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isPublicApiId } from "./check-reference.mjs";

const usage = "Usage: node scripts/export-typescript.mjs --project TSCONFIG --entry MODULE=FILE [--entry MODULE=FILE ...] [--out FILE]";

function readEntries(items, projectPath) {
  const entries = new Map();
  for (const item of items) {
    const separator = item.indexOf("=");
    const publicName = item.slice(0, separator);
    const file = item.slice(separator + 1);
    if (separator <= 0 || !isPublicApiId(publicName + "#export") || !file.trim()) {
      throw new Error(`An entry must specify MODULE=FILE. Received ${item}`);
    }
    if (entries.has(publicName)) throw new Error(`The entry point ${publicName} is listed twice.`);
    entries.set(publicName, resolve(dirname(projectPath), file));
  }
  return entries;
}

function assertNoErrors(ts, diagnostics, projectPath) {
  const errors = diagnostics.filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    throw new Error(ts.formatDiagnostics(errors, {
      getCurrentDirectory: () => dirname(projectPath),
      getCanonicalFileName: (fileName) => fileName,
      getNewLine: () => "\n",
    }).trimEnd());
  }
}

export function extractInventory(ts, projectPath, entrySpecs) {
  const entries = readEntries(entrySpecs, projectPath);
  const config = ts.getParsedCommandLineOfConfigFile(projectPath, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => assertNoErrors(ts, [diagnostic], projectPath),
  });
  if (!config) throw new Error(`Could not load the TypeScript project at ${projectPath}.`);
  assertNoErrors(ts, config.errors, projectPath);

  const program = ts.createProgram({
    rootNames: [...new Set([...config.fileNames, ...entries.values()])],
    options: config.options,
    projectReferences: config.projectReferences,
  });
  assertNoErrors(ts, ts.getPreEmitDiagnostics(program), projectPath);
  const checker = program.getTypeChecker();

  const inventory = [];
  for (const [publicName, file] of entries) {
    const source = program.getSourceFile(file);
    const module = source && checker.getSymbolAtLocation(source);
    if (!module) throw new Error(`${publicName} has no ES module declaration in ${file}.`);
    if (source.statements.some((statement) => ts.isExportAssignment(statement) && statement.isExportEquals)) {
      throw new Error(`${publicName} uses export =. Supply its public API inventory from the package's export tooling.`);
    }
    for (const symbol of checker.getExportsOfModule(module)) {
      const id = publicName + "#" + symbol.getName();
      if (!isPublicApiId(id)) throw new Error(`The export cannot be represented as module#name: ${id}`);
      inventory.push(id);
    }
  }
  if (inventory.length === 0) throw new Error("The selected entry points expose no ES module exports.");
  return inventory.sort();
}

function writeInventory(output, json) {
  const stagingDirectory = mkdtempSync(join(dirname(output), ".docs-api-"));
  const temporary = join(stagingDirectory, "inventory.json");
  try {
    writeFileSync(temporary, json, { flag: "wx" });
    renameSync(temporary, output);
  } finally {
    try {
      unlinkSync(temporary);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    rmdirSync(stagingDirectory);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({
      options: {
        project: { type: "string" },
        entry: { type: "string", multiple: true },
        out: { type: "string" },
        help: { type: "boolean" },
      },
    });
    if (values.help) {
      console.log(usage);
    } else {
      if (!values.project || !values.entry?.length) throw new Error(usage);
      const projectPath = resolve(values.project);
      const require = createRequire(projectPath);
      let ts;
      try {
        ts = require("typescript");
      } catch (error) {
        if (error.code !== "MODULE_NOT_FOUND") throw error;
        throw new Error("Install the project's TypeScript dependency to use the export inventory generator.");
      }
      if (typeof ts.createProgram !== "function" || typeof ts.getParsedCommandLineOfConfigFile !== "function") {
        throw new Error("This generator needs TypeScript's JavaScript compiler API. An existing JSON inventory works with the checker.");
      }
      const json = JSON.stringify(extractInventory(ts, projectPath, values.entry), null, 2) + "\n";
      if (values.out) writeInventory(resolve(values.out), json);
      else process.stdout.write(json);
    }
  } catch (error) {
    console.error(`Could not inventory TypeScript exports. ${error.message}`);
    process.exitCode = 2;
  }
}
