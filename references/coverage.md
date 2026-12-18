# Check reference coverage

Use the language's tooling, package entry points, or an API extractor to emit a JSON inventory for the source revision under review. Generate it again after changing the implementation. For a meaningful check, the inventory comes from the source build and the markers come from the reference pages.

Each ID combines a public entry point and the exact exported name. Keep subpaths to distinguish names that happen to match, and choose a stable convention for CLI flags and config fields if you include them in the inventory.

```json
["@atlas/sdk#parse", "@atlas/sdk#ParseOptions", "@atlas/sdk/format#parse"]
```

## Generate an inventory with TypeScript

Identify the exported module specifiers in the package manifest and pair them with their implementation entry files. For packages that transform or filter declarations, use the public declaration files from the build. The adapter resolves the TypeScript compiler from the project directory and requires its JavaScript compiler API.

```sh
node scripts/export-typescript.mjs --project path/to/tsconfig.build.json --entry "@atlas/sdk=src/index.ts" --entry "@atlas/sdk/format=src/format.ts" --out public-api.json
```

Each file in `--entry MODULE=FILE` is relative to the project file unless given as an absolute path. Aliases, type-only exports, default exports, and re-exports are included under the public module name. If conditional exports publish different surfaces, inventory each condition with the build configuration used for it. For CommonJS `export =` or projects without the JavaScript compiler API, use the package's existing extractor to produce the same JSON format.

A compiler error exits with code `2` before the output is written. Without `--out`, the adapter prints the sorted inventory to standard output. [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)

## Mark and check the reference

Place a standalone coverage marker next to the canonical reference entry for each ID. Use a Markdown or MDX comment to keep it invisible in the rendered reference.

```md
<!-- public-api: @atlas/sdk#parse -->
## parse
```

```mdx
{/* public-api: @atlas/sdk#ParseOptions */}
## ParseOptions
```

For intentional aliases or re-exports, put a marker for each corresponding public ID beside the same entry. Keep the markers at the top level, outside examples and frontmatter. A repeated marker for the same ID is reported with all source locations.

Run the check with Node.js 20 or newer. Point it at the reference directory in use by the site.

```sh
node scripts/check-reference.mjs public-api.json docs/reference
```

The JSON result reports missing IDs, stale markers, duplicates, and malformed markers. Exit code `0` means coverage matched the supplied inventory. Exit code `1` means there are findings. Exit code `2` means the audit could not run, for example because the inventory is empty, the directory is wrong, or an input cannot be read. The check reads Markdown and MDX files in the chosen directory tree. Use the site build for link, heading, and redirect verification.
