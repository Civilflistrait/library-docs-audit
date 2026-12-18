# Review examples and published URLs

## Examples

Give each quick start one observable outcome. Match commands and imports to the supported package version. Test from the published entry point with the runtime or compiler readers are expected to use.

- Use the project's existing doctest, example extractor, or compiled fixture as evidence. Inclusion from a real tested source file helps when a docs renderer makes extraction fragile.
- Apply compiler checks to copyable source blocks and expected-error checks where examples teach an error. Identify console output, illustrative snippets and omitted setup clearly in the rendered page.
- If an example has an observable runtime result, exercise it with local fixtures when possible. Check network-dependent examples only with the credentials and environment needed for that request.
- For a large site, check the changed quick starts and the highest-traffic examples first. Record the wider coverage as pending unless the docs build exercised it.

## Reading order and reference

Have the first page explain which problem the library solves and what readers need to know to run the first example. Move a prerequisite earlier when later pages already depend on it. Put task-specific variations in guides. Keep parameter constraints, outputs, errors, and version-specific behavior alongside the API they describe.

## Links and moves

Use the rendered routes and anchors to check links. Compare published URLs with the previous version while renaming or deleting pages. Set a redirect for a moved path and retain an alias for a moved fragment on its destination page. Verify the old path and fragment in a browser when the site uses client routing or custom anchor generation.

Add a CI check when it uses build output or a compiler as evidence and gives a maintainer a file, identifier or URL to fix. Use editorial review for reading order, terminology and whether a cross-link helps the reader.
