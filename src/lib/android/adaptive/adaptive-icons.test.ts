import * as input from "../../util/input";
import * as path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ResolvedConfig } from "../config";

import { cleanupTestOutputs } from "../../../../test/utils/cleanup";
import { generateAdaptiveIcons } from "./adaptive-icons";
import { makeContext } from "../../../../test/utils/context";

describe("android/adaptive-icons", () => {
  const assetsPath = path.join(__dirname, "adaptive-icons.test.assets");
  const testAssetsPath = path.join(__dirname, "..", "..", "..", "..", "test", "assets");

  beforeAll(async () => {
    // Clean up output directories from previous test runs
    await cleanupTestOutputs(assetsPath, ["vector-drawable", "png-fallback"]);
  });

  describe("generateAdaptiveIcons", () => {
    it("generates vector drawable adaptive icons", async () => {
      const baseDir = path.join(assetsPath, "vector-drawable");
      const outputPath = path.join(baseDir, "output");

      // Load test icons
      const fileInput = await input.readIcon(
        {
          projectRoot: baseDir,
          backgroundPath: path.join(testAssetsPath, "react-icon-background.svg"),
          foregroundPath: path.join(testAssetsPath, "react-icon.svg"),
        },
        undefined,
      );

      const context = makeContext<ResolvedConfig>({
        androidOutputPath: outputPath,
        playstoreIconOutputPath: false,
        projectRoot: baseDir,
      });

      // Generate adaptive icons
      for await (const _file of generateAdaptiveIcons(fileInput, context)) {
        // Files are generated and written to disk
      }

      // Verify XML files (vector drawables and adaptive icon manifests)
      await expect(baseDir).toMatchAssetDirSnapshot();
    });

    it("falls back to PNG when vector drawable conversion fails", async () => {
      const baseDir = path.join(assetsPath, "png-fallback");
      const outputPath = path.join(baseDir, "output");

      // Load SVG with unsupported elements (text) that will force PNG fallback
      const unsupportedFileInput = await input.readIcon(
        {
          projectRoot: baseDir,
          foregroundPath: path.join(testAssetsPath, "text-icon.svg"),
        },
        undefined,
      );

      const context = makeContext<ResolvedConfig>({
        androidOutputPath: outputPath,
        playstoreIconOutputPath: false,
        projectRoot: baseDir,
      });

      // Generate adaptive icons
      for await (const _file of generateAdaptiveIcons(unsupportedFileInput, context)) {
        // Files are generated and written to disk
      }

      // Verify all generated files against expected
      // The expected directory contains both XML (for background vector drawable + manifests)
      // and PNG files (for foreground that failed vector conversion)
      await expect(baseDir).toMatchAssetDirSnapshot({
        imageThreshold: 0.1,
      });
    });
  });
});
