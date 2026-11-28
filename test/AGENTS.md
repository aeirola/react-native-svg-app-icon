# Test Infrastructure

Tests use **Vitest** with extended timeouts (`testTimeout: 60s`) for resource-intensive image processing.

## Structure

- `test/utils/` - Shared test utilities
- `test/integration/` - End-to-end CLI tests
- `test/assets/` - Shared SVG fixture inputs (e.g., `react-icon.svg`, `text-icon.svg`)
- `src/**/*.test.ts` - Unit tests co-located with source files
- `test/matchers/*.test.ts` - Custom matcher tests
- `src/**/*.test.assets/` - Fixture directories for unit tests

## Matchers (`test/matchers/`)

- [asset-dir.ts](matchers/asset-dir.ts) - `await expect(baseDir).toMatchAssetDir(options)`: compares files in `output/` against `expected/`. PNGs use pixelmatch and generate visual diffs; JSON is compared by content and other files as exact text. Options include `imageThreshold`, `generatedAfter`, and `filter` (matched independently against forward-slash relative paths in `output/`, without modifying the regexp).
- `await expect(baseDir).toMatchAssetDirSnapshot(options)` performs the same comparisons and follows Vitest snapshot update mode: `new` creates the expected directory only if it is missing, `all` replaces it with the selected output files, and `none` does not write expected files. Negation is not supported. These asset files are not tracked in Vitest's snapshot summary.
- [image.ts](matchers/image.ts) - `await expect(generated).toMatchImage(expected, options)` compares image paths or Sharp instances. Options are passed to pixelmatch and may include `diffOutputPath`; `threshold` defaults to 0 and is both the pixel sensitivity and maximum mismatch ratio.

## Test Utilities (`test/utils/`)

- [sharpmatch.ts](utils/sharpmatch.ts) - Pixel-by-pixel image comparison using Sharp and pixelmatch. Generates diff PNG when `diffOutputPath` provided.
- [command-runner.ts](utils/command-runner.ts) - `runCommand(command, args, options)`: runs a child process and captures stdout, stderr, and exit code.
- [cli-runner.ts](utils/cli-runner.ts) - `runCli(args, options)`: spawns CLI as a separate Node process. Returns `{ stdout, stderr, exitCode }`.
- [expo-runner.ts](utils/expo-runner.ts) - `runExpo(args, options)`: runs the installed Expo CLI with CI-friendly environment settings.
- [tmp-dir.ts](utils/tmp-dir.ts) - Vitest fixture providing a temp directory per test with auto-`chdir()` and cleanup.
- [context.ts](utils/context.ts) - `makeContext<C>(config)`: factory for test `Context` with silent logger and forced cache session.
- [cleanup.ts](utils/cleanup.ts) - `cleanupTestOutputs(basePath, testCases)`: removes `output/` and `diff/` directories before test runs.

## Fixture Directory Convention

Each test case directory follows:

```
{test-case}/
  input/     - Source files (SVG icons, app.json)
  expected/  - Reference output files to compare against
  output/    - Generated during tests (cleaned before each run)
  diff/      - Visual diff images for PNG mismatches (auto-generated)
```

## Integration Tests

[integration/integration.test.ts](integration/integration.test.ts) runs end-to-end CLI tests using fixture directories in `integration/assets/`. Since the tests execute the build output, the project needs to be built before running integration tests.

Each test copies input files to an output directory, runs the CLI, then verifies generated files match expected output. The `cache-test` fixture specifically validates incremental build behavior (skip on cache hit, regenerate with `--force`).

## Running Tests

```bash
npm test              # All checks: lint + types + unit + integration tests
npm run test:fix      # Auto-fix lint/format first, then run all checks
npm run test:unit     # Unit and matcher tests
npm run test:integration  # Build + integration tests (test/integration/)
```
