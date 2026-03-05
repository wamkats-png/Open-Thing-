# CLAUDE.md

## Project Overview

Open Thing Plugin Marketplace — a CLI tool and library for discovering, installing, and managing plugins/skills for the Open Thing platform. Written in TypeScript, compiled to CommonJS, and distributed as an npm package with a `plugin` CLI binary.

## Repository Structure

```
src/
├── types.ts          # Core type definitions (PluginManifest, InstalledPlugin, MarketplacePlugin, etc.)
├── config.ts         # Configuration constants (marketplace URL, plugin directory paths)
├── registry.ts       # Local plugin registry CRUD (JSON file at ~/.open-thing/plugins/registry.json)
├── marketplace.ts    # Marketplace API client (search, fetch manifest, parse plugin refs)
├── installer.ts      # Install/uninstall logic (marketplace download + extract, local copy, validation)
├── loader.ts         # Runtime skill loader (requires plugin handler modules, resolves execute functions)
├── cli.ts            # CLI entry point using Commander.js
├── index.ts          # Barrel re-export of all modules
└── __tests__/
    ├── registry.test.ts     # Registry CRUD tests
    ├── marketplace.test.ts  # Plugin ref parsing tests
    └── installer.test.ts    # Local install/uninstall tests
```

## Build & Development Commands

```bash
npm run build          # Compile TypeScript (tsc) → dist/
npm test               # Run Jest test suite
npm run test:coverage  # Run tests with coverage report
npm run dev            # Run CLI directly via ts-node (no build needed)
npm run lint           # ESLint on src/**/*.ts
npm start              # Run compiled CLI (dist/cli.js)
```

## Key Architecture Decisions

- **Plugin identification**: Marketplace plugins use `org/plugin-name` format; local plugins are prefixed as `local/plugin-name`.
- **Plugin manifest**: Plugins declare metadata in `plugin.json` with required fields: `name`, `version`, `description`, `author`, `main`. Plugin names must match `/^[a-z0-9-_]+$/`.
- **Registry**: A single `registry.json` file in `~/.open-thing/plugins/` tracks all installed plugins. Configurable via `PLUGINS_DIR` env var.
- **Marketplace API**: Base URL defaults to `https://marketplace.open-thing.dev/api/v1`, configurable via `PLUGIN_MARKETPLACE_URL` env var.
- **Skill loading**: Skills are loaded via `require()` and must export a `default` or `execute` function. Failed skill loads are silently skipped to avoid crashing the plugin system.
- **Tarball extraction**: Marketplace plugins are downloaded as tarballs and extracted with `strip: 1`.

## Testing Conventions

- Tests live in `src/__tests__/*.test.ts` and use Jest with `ts-jest`.
- Tests mock `../config` to use temp directories (`os.tmpdir()`) instead of the real plugin directory.
- External HTTP calls (axios) are mocked in installer tests.
- Each test file cleans up its temp directory in `beforeEach`/`afterAll`.
- The CLI (`src/cli.ts`) is excluded from coverage collection.

## Code Style & Conventions

- TypeScript with `strict: true`, targeting ES2020/CommonJS.
- Async/await throughout; no callbacks.
- Errors are thrown as plain `Error` instances with descriptive messages.
- CLI uses `chalk` for colored output, `ora` for spinners, and `commander` for argument parsing.
- Imports use named exports; barrel re-exports from `index.ts`.
- No default exports in library modules (only skill handlers use default exports).

## CLI Commands

```
plugin marketplace add <org/name>     # Install from marketplace (--force, --plugin-version)
plugin marketplace search <query>     # Search marketplace (--limit)
plugin add <path>                     # Install from local directory (--force)
plugin remove <name>                  # Uninstall a plugin (alias: uninstall)
plugin list                           # List installed plugins (alias: ls)
```
