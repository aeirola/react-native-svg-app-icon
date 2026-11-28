import * as fse from "fs-extra";
import * as path from "node:path";
import type { MatcherState, SyncMatcherResult } from "vitest";
import sharpmatch from "../utils/sharpmatch";

export type AssetDirOptions = {
  imageThreshold?: number;
  generatedAfter?: Date;
  filter?: RegExp;
};

export async function toMatchAssetDir(
  this: MatcherState,
  baseDir: string,
  options: AssetDirOptions = {},
): Promise<SyncMatcherResult> {
  const { imageThreshold = 0, generatedAfter, filter } = options;
  const outputDir = path.join(baseDir, "output");
  const expectedDir = path.join(baseDir, "expected");
  const diffDir = path.join(baseDir, "diff");

  let generatedFiles = await listDirectoryFiles(outputDir);
  const expectedFiles = await listDirectoryFiles(expectedDir);

  if (filter) {
    generatedFiles = generatedFiles.filter((file) => filter.test(file.split(path.sep).join("/")));
  }

  if (generatedAfter) {
    const recentFiles: string[] = [];
    for (const file of generatedFiles) {
      const stats = await fse.stat(path.join(outputDir, file));
      if (stats.mtime > generatedAfter) {
        recentFiles.push(file);
      }
    }
    generatedFiles = recentFiles;
  }

  if (!this.equals(generatedFiles, expectedFiles)) {
    return {
      pass: false,
      message: () => "Generated files do not match expected files",
      actual: generatedFiles,
      expected: expectedFiles,
    };
  }

  for (const relativePath of expectedFiles) {
    const outputPath = path.join(outputDir, relativePath);
    const expectedPath = path.join(expectedDir, relativePath);
    const diffPath = path.join(diffDir, relativePath);

    switch (path.extname(relativePath).toLowerCase()) {
      case ".png": {
        const { mismatchRatio } = await sharpmatch(outputPath, expectedPath, {
          threshold: imageThreshold,
          diffOutputPath: diffPath,
        });
        if (!(mismatchRatio <= imageThreshold)) {
          return {
            pass: false,
            message: () =>
              `Image mismatch: ${(mismatchRatio * 100).toFixed(2)}% of pixels differ (threshold: ${(imageThreshold * 100).toFixed(2)}%). See diff at ${diffPath}`,
          };
        }
        break;
      }
      case ".json": {
        const outputContent = await fse.readFile(outputPath, "utf-8");
        const expectedContent = await fse.readFile(expectedPath, "utf-8");
        const filename = path.basename(outputPath);
        const outputJson: unknown = JSON.parse(outputContent);
        const expectedJson: unknown = JSON.parse(expectedContent);
        if (!this.equals(outputJson, expectedJson)) {
          return {
            pass: false,
            message: () => `JSON content mismatch in ${filename}`,
            actual: outputJson,
            expected: expectedJson,
          };
        }
        break;
      }
      default: {
        const outputContent = await fse.readFile(outputPath, "utf-8");
        const expectedContent = await fse.readFile(expectedPath, "utf-8");
        const filename = path.basename(outputPath);
        if (outputContent !== expectedContent) {
          return {
            pass: false,
            message: () => `Text mismatch in ${filename}`,
            actual: outputContent,
            expected: expectedContent,
          };
        }
      }
    }
  }

  return {
    pass: true,
    message: () => `Expected ${baseDir} not to match its asset directory`,
  };
}

async function listDirectoryFiles(directory: string): Promise<string[]> {
  const entries = await fse.readdir(directory, {
    withFileTypes: true,
    recursive: true,
  });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(path.relative(directory, entry.parentPath), entry.name));
}
