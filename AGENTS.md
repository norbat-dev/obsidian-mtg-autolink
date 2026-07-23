# AGENTS.md

Guidance for AI coding agents working in this Obsidian plugin repository.

## Project Snapshot
- Type: Obsidian community plugin.
- Entry point: [main.ts](main.ts).
- Built output consumed by Obsidian: [main.js](main.js).
- Metadata: [manifest.json](manifest.json).
- Styles: [styles.css](styles.css).

## Build And Validation
- Install deps: `npm install`
- Dev build (inline sourcemap): `npm run dev`
- Production build (minified): `npm run build`
- Notes: no test or lint scripts are currently defined in [package.json](package.json).

## Architecture Boundaries
- Keep plugin logic inside `MtgAutolinkPlugin` in [main.ts](main.ts).
- Main feature flow in [main.ts](main.ts):
  1. Markdown post-processor scans rendered text for `[mtg: ...]`.
  2. Matches are replaced with styled links and hover listeners.
  3. Hover triggers Scryfall card image fetch and tooltip rendering.
- Tooltip styling must stay in [styles.css](styles.css), with `.mtg-` prefixed classes.

## Repository Conventions
- Use Obsidian APIs where available:
  - Use `requestUrl` for HTTP requests.
  - Use `this.registerDomEvent(...)` for event listeners so unload cleanup is automatic.
- Preserve the card image cache pattern (`cardCache`) to avoid duplicate API calls.
- Keep CSS compatible with Obsidian theme variables (for example `--background-secondary`, `--border-color`).
- Existing inline comments are partly in Polish; preserve intent when editing and avoid unnecessary rewrites.

## Pitfalls To Avoid
- Regex reuse in text-walk loops must reset `lastIndex` before each node scan.
- Tooltip lifecycle must always remove old DOM nodes (`hideTooltip`) before creating a new one.
- Do not bundle the `obsidian` package into output; keep it external in build commands.

## Typical Change Workflow
1. Edit [main.ts](main.ts) and/or [styles.css](styles.css).
2. Run `npm run dev` while iterating.
3. Run `npm run build` before finalizing.
4. Confirm [manifest.json](manifest.json) remains consistent with plugin behavior/version updates.

## Reference Links
- Obsidian API docs: https://docs.obsidian.md/Obsidian+API
- Scryfall API docs: https://scryfall.com/docs/api
