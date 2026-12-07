import * as path from "node:path";
import { it as base, describe, expect } from "vitest";
import { getConfig } from "./config";

import { tmpDir } from "../../../test/utils/tmp-dir";

const it = base.extend({ tmpDir });

describe("android/config", () => {
  describe("getConfig", () => {
    it("resolves androidOutputPath relative to projectRoot", async ({ tmpDir }) => {
      const config = getConfig({
        androidOutputPath: path.join("android", "app", "src", "main", "res"),
        projectRoot: tmpDir,
      });

      expect(config.androidOutputPath).toBe(
        path.join(tmpDir, "android", "app", "src", "main", "res"),
      );
    });

    it("keeps absolute androidOutputPath unchanged", async ({ tmpDir }) => {
      const androidOutputPath = path.resolve("/custom", "android", "res");
      const config = getConfig({
        androidOutputPath,
        projectRoot: tmpDir,
      });

      expect(config.androidOutputPath).toBe(androidOutputPath);
    });

    it("resolves the default playstoreIconOutputPath next to androidOutputPath", async ({
      tmpDir,
    }) => {
      const config = getConfig({
        androidOutputPath: path.join("android", "app", "src", "main", "res"),
        projectRoot: tmpDir,
      });

      expect(config.playstoreIconOutputPath).toBe(
        path.join(tmpDir, "android", "app", "src", "main", "ic_launcher-playstore.png"),
      );
    });

    it("resolves a custom playstoreIconOutputPath relative to projectRoot", async ({ tmpDir }) => {
      const config = getConfig({
        androidOutputPath: "./android/app/src/main/res",
        playstoreIconOutputPath: "./fastlane/metadata/android/en-US/images/icon.png",
        projectRoot: tmpDir,
      });

      expect(config.playstoreIconOutputPath).toBe(
        path.join(tmpDir, "fastlane", "metadata", "android", "en-US", "images", "icon.png"),
      );
    });

    it("preserves false to disable playstore icon generation", async ({ tmpDir }) => {
      const config = getConfig({
        androidOutputPath: "./android/app/src/main/res",
        playstoreIconOutputPath: false,
        projectRoot: tmpDir,
      });

      expect(config.playstoreIconOutputPath).toBe(false);
    });
  });
});
