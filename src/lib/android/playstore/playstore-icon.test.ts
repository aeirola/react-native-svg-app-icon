import * as fse from "fs-extra";
import * as input from "../../util/input";
import * as path from "node:path";
import { it as base, beforeAll, beforeEach, describe, expect } from "vitest";
import type { ResolvedConfig } from "../config";

import { cleanupTestOutput } from "../../../../test/utils/cleanup";
import { generatePlaystoreIcon } from "./playstore-icon";
import { makeContext } from "../../../../test/utils/context";
import { tmpDir } from "../../../../test/utils/tmp-dir";

const it = base.extend({ tmpDir });

describe("android/playstore/playstore-icon", () => {
  const baseDir = path.join(__dirname, "playstore-icon.test.assets");
  const testAssetsPath = path.join(__dirname, "..", "..", "..", "..", "test", "assets");

  let fileInput: input.FileInput;

  beforeAll(async () => {
    await cleanupTestOutput(baseDir);
  });

  beforeEach(async () => {
    fileInput = await input.readIcon(
      {
        projectRoot: baseDir,
        backgroundPath: path.join(testAssetsPath, "square-icon-background.svg"),
        foregroundPath: path.join(testAssetsPath, "square-icon-foreground.svg"),
      },
      undefined,
    );
  });

  it("generates playstore icon matching reference image", async () => {
    const context = makeContext<ResolvedConfig>({
      androidOutputPath: path.join(baseDir, "output", "res"),
      playstoreIconOutputPath: path.join(baseDir, "output", "ic_launcher-playstore.png"),
      projectRoot: baseDir,
    });

    for await (const _file of generatePlaystoreIcon(fileInput, context)) {
      // Files are generated and written to disk
    }

    await expect(baseDir).toMatchAssetDir();
  });

  it("writes the icon to a custom path", async ({ tmpDir }) => {
    const filePath = path.join(tmpDir, "custom-output", "icon.png");
    const context = makeContext<ResolvedConfig>({
      androidOutputPath: path.join(tmpDir, "android", "res"),
      playstoreIconOutputPath: filePath,
      projectRoot: tmpDir,
    });

    for await (const _file of generatePlaystoreIcon(fileInput, context)) {
      // Files are generated and written to disk
    }

    expect(await fse.pathExists(filePath)).toBe(true);
  });

  it("does not generate the icon when its path is false", async () => {
    const outputPath = path.join(baseDir, "disabled-output", "ic_launcher-playstore.png");
    const context = makeContext<ResolvedConfig>({
      androidOutputPath: path.join(baseDir, "disabled-output", "res"),
      playstoreIconOutputPath: false,
      projectRoot: baseDir,
    });

    for await (const _file of generatePlaystoreIcon(fileInput, context)) {
      // No files should be generated
    }

    expect(await fse.pathExists(outputPath)).toBe(false);
  });
});
