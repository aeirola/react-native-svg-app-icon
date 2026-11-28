# react-native-svg-app-icon

## Project Overview

CLI tool that generates iOS and Android app launcher icons from SVG source files for React Native projects. Converts a single 108x108 SVG into platform-specific assets: iOS PNGs, Android adaptive icons (vector drawable with PNG fallback), and legacy square/round icons.

## Key Design Patterns

**Async Iterables for Output**: All generators use `async function*` to yield file paths as they're written:

```typescript
export async function* generate(config: Config): AsyncIterable<string> {
  yield* android.generate(config, iconInput);
  yield* ios.generate(config, iconInput);
}
```

**Lazy Loading**: Input files are read, and sharp library is loaded only when needed (expensive import).

**Incremental Builds**: Output files are skipped if their cached content hash matches the current input (unless `force: true`). Hashes are stored in a temporary cache file and compared on each run.

## Development Workflow

```bash
npm install           # Install dependencies
npm run prepare       # Build TypeScript → dist/ (runs automatically on install)
npm run test:fix      # Auto-fix lint/format issues first, then run all checks
npm run test:unit     # Run vitest tests only
```

### Testing

Tests use **Vitest** and are organized into two categories:

- **Unit tests** (`src/**/*.test.ts`): Co-located with source files, test individual modules. Fixture assets live in adjacent `*.test.assets/` directories (e.g., `adaptive-icons.test.assets/`).
- **Integration tests** (`test/integration/`): End-to-end CLI tests that run the full generation pipeline via `runCli()` helper.

**Test utilities** in `test/utils/` — see [test/AGENTS.md](test/AGENTS.md) for details.

**Fixture directory convention**: Each test case directory contains:

- `input/` — Source files (SVG icons, `app.json`)
- `expected/` — Reference output files to compare against
- `output/` — Generated during tests (cleaned up by `beforeAll`)
- `diff/` — Visual diff images for PNG comparison (auto-generated)

Shared test SVG inputs are in `test/assets/`.

**tmpDir fixture pattern** for tests needing a working directory:

```typescript
import { it as base } from "vitest";
import { tmpDir } from "../../test/utils/tmp-dir";

const it = base.extend({ tmpDir });

it("my test", async ({ tmpDir: _tmpDir }) => {
  // cwd is now a temp directory, cleaned up after test
});
```

**Output verification pattern** for fixture-based tests:

```typescript
beforeAll(async () => {
  await cleanupTestOutputs(assetsPath, ["test-case-1", "test-case-2"]);
});

it("generates expected output", async () => {
  // ... run generation into baseDir/output/ ...
  await expect(baseDir).toMatchAssetDirSnapshot({ imageThreshold: 0.1 });
});
```

**Updating generated output snapshots**: When an intentional change affects generated assets, update the affected tests with `npx vitest run <test-file> --update` and review the resulting `expected/` changes. Build first with `npm run prepare` for integration tests. The snapshot matcher replaces the affected `expected/` directories; do not overwrite external reference images such as the Android legacy icon fixtures, which use `toMatchAssetDir` instead.

### Build Artifacts

- Source: `src/*.ts` → Compiled: `dist/*.js` (CommonJS)
- Published files: `dist/` and `assets/`
- Two tsconfig files: `tsconfig.json` (type checking, noEmit) and `tsconfig.build.json` (actual build)

### Commit, Branch, and Pull Request Conventions

- Agent commit messages must follow the Conventional Commits specification (for example: `feat: ...`, `fix: ...`, `chore: ...`).
- Agent pull request titles must also follow the same Conventional Commits format.
- Pull request branch names must use Conventional Commits-style prefixes (for example: `feat/...`, `fix/...`, `chore/...`).

### Publishing

1. `npm version <patch|minor|major>` — bumps version and creates a git tag
2. `git push --follow-tags` — pushes the tag to GitHub
3. `.github/workflows/publish.yml` triggers automatically and publishes to npm

The workflow uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) — no npm token needed in repository secrets.

## Code Style

- **Oxlint** and **Oxfmt** for linting/formatting
- Run `npx oxlint && npx oxfmt --check` or use IDE integration
- Example directories (`example-rn/`, `example-expo/`) are excluded from linting
- **Strict TypeScript**: Rely on precise, strict types throughout. Avoid `any` and `as` type assertions, prefer narrow types, and leverage TypeScript's type system fully.
- **Input validation with arktype**: All external input (CLI args, `app.json` config, file contents) must be validated using [arktype](https://arktype.io). Use Context7 library documentation `/arktypeio/arktype` for API and docs.

## Key Dependencies

- **sharp**: SVG → PNG rasterization (handles density/DPI scaling). Context7 docs at `/lovell/sharp`
- **svg-vectordrawable**: SVG → Android vector drawable XML conversion
- **svgo**: SVG transformations
- **commander**: CLI argument parsing. Context7 docs at `/tj/commander.js`
- **arktype**: Input data validation. Context7 docs at `/arktypeio/arktype`

Always use Context7 MCP when library/API documentation, code generation, setup, or configuration steps are needed, without requiring an explicit request.

## Configuration

Read from `app.json` under `svgAppIcon` key, or CLI flags. See README for full options.
