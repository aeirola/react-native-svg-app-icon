import * as input from "../../util/input";
import * as path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ResolvedConfig } from "../config";

import { cleanupTestOutput } from "../../../../test/utils/cleanup";
import { generatePlaystoreIcon } from "./playstore-icon";
import { makeContext } from "../../../../test/utils/context";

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
      projectRoot: baseDir,
    });

    for await (const _file of generatePlaystoreIcon(fileInput, context)) {
      // Files are generated and written to disk
    }

    await expect(baseDir).toMatchAssetDir();
  });
});
