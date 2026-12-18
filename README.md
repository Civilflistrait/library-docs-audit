# Library Docs Audit

Audit a library's docs against the public surface readers actually install. The skill keeps quick starts, learning material, task guides, and API reference aligned with the implementation and published URLs.

> “The public API changed. Find entries that still describe removed exports, list new exports that lack documentation, and run the checks we already have.”

Give your coding agent the [skill](SKILL.md) and the project to review. The checker reads a public API inventory and finds matching Markdown or MDX markers. The TypeScript adapter can build that inventory directly from the package's entry points. Both commands run with Node.js 20 or newer. [Coverage guide](references/coverage.md)

Try a small reference page from this directory.

```sh
node scripts/check-reference.mjs assets/example/public-api.json assets/example/reference
```

For a TypeScript project, generate the input before running the checker. The project needs its TypeScript dependency for this command.

```sh
node scripts/export-typescript.mjs --project assets/example/tsconfig.json --entry "@atlas/sdk=src/index.ts" --entry "@atlas/sdk/format=src/format.ts" --out public-api.json
node scripts/check-reference.mjs public-api.json assets/example/reference
```

Remove or rename an entry in your own reference and the report identifies the missing public ID. A marker for a removed export, a duplicate entry, or a malformed ID also produces a finding. Review compiled examples and rendered URLs using the project's own tooling. [Review guide](references/review.md)

## Origin and license

This independent MIT-licensed adaptation of Matt Pocock's `perfect-docs` adds a local API coverage check and a TypeScript inventory generator tied to the source version. [Original skill](https://github.com/mattpocock/skills/tree/0cf239c83ccd814b53e8d526dd7bef0e9a49aca3/skills/in-progress/perfect-docs) · [MIT license](LICENSE)
