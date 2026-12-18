---
name: library-docs-audit
description: Write, restructure, or audit a library's developer documentation using its public API, working examples, and published URLs. Use for gaps in reference coverage, stale quick starts, duplicated explanations, and docs changes that need CI checks.
license: MIT
metadata:
  version: "1.1.0"
---

# Library docs audit

Use the library version, published entry points, supported runtimes, and audience in scope. Review the existing navigation and build before proposing changes. For an audit, collect findings with file paths, impact, and the smallest useful repair. For a requested rewrite, retain accurate content and verify the edited kind of evidence.

## Give each fact a home

| Reader need | Home |
| --- | --- |
| Install and get a first result | A tested quick start for each meaningfully different way to use the library |
| Understand a concept | Learn, starting with the problem and introducing prerequisites in sequence |
| Complete a task | A guide with the needed starting state, steps, and a visible outcome |
| Look up a callable, option, type, or command | Reference with a signature or invocation, behavior, errors, and a link to related concepts |

Map these homes to the existing site. A small project can use sections within a page. Link a repeated, version-sensitive fact to its authoritative home. Cross-link an API mention when readers need the contract to continue.

## Verify against the source

1. Identify public entry points from package metadata or the language's tooling. Include relevant subpaths and conditional entry points. Use an existing inventory or generate one from ES module exports with the [TypeScript adapter](references/coverage.md#generate-an-inventory-with-typescript). Match API names to actual reference entries in both directions with the project's check or [the bundled checker](references/coverage.md).
2. Run the existing docs build and example checks. Compile or type-check code examples against the source in scope, then run representative commands when the example requires runtime behavior. Record the checks that ran and examples still to verify. Use [the review guide](references/review.md) for deciding what belongs in CI.
3. Check rendered URLs and anchors when a page moves. Test the old address, its destination, and any old fragment that needs an alias. Keep redirects in the project's existing format and use the rendered site as evidence.

Report the coverage source and version, actionable gaps with locations, and the commands and results that support them. Prioritize a broken first run or misleading API contract ahead of navigation and prose changes.
