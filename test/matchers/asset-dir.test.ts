import * as fse from "fs-extra";
import * as path from "node:path";
import { it as base, expect } from "vitest";
import sharp from "sharp";
import { tmpDir } from "../utils/tmp-dir";

const it = base.extend({ tmpDir });

async function writeAsset(
  baseDir: string,
  dir: "output" | "expected",
  name: string,
  data: string | Buffer,
) {
  const file = path.join(baseDir, dir, name);
  await fse.ensureDir(path.dirname(file));
  await fse.writeFile(file, data);
}

it("compares nested file names, JSON content, and exact text", async ({ tmpDir: baseDir }) => {
  for (const dir of ["output", "expected"] as const) {
    await writeAsset(baseDir, dir, "nested/icon.xml", "<icon />");
    await writeAsset(baseDir, dir, "manifest.json", dir === "output" ? '{"a":1}' : '{ "a": 1 }');
  }
  await expect(baseDir).toMatchAssetDir();
  await expect(expect(baseDir).not.toMatchAssetDir()).rejects.toThrow();

  await writeAsset(baseDir, "output", "manifest.json", '{"a":2}');
  await expect(expect(baseDir).toMatchAssetDir()).rejects.toThrow(
    "JSON content mismatch in manifest.json",
  );
  await expect(baseDir).not.toMatchAssetDir();

  await writeAsset(baseDir, "output", "manifest.json", '{"a":1}');
  await writeAsset(baseDir, "output", "nested/icon.xml", "<icon/>");
  await expect(expect(baseDir).toMatchAssetDir()).rejects.toThrow("Text mismatch in icon.xml");

  await writeAsset(baseDir, "output", "extra.txt", "extra");
  await expect(expect(baseDir).toMatchAssetDir()).rejects.toThrow("Generated files do not match");
});

it("filters output paths and modification times before comparing file names", async ({
  tmpDir: baseDir,
}) => {
  await writeAsset(baseDir, "expected", "nested/icon.xml", "icon");
  await writeAsset(baseDir, "output", "nested/icon.xml", "icon");
  await writeAsset(baseDir, "output", "nested/old.xml", "old");
  await writeAsset(baseDir, "output", "unrelated.txt", "unrelated");
  const cutoff = new Date("2020-01-02T00:00:00Z");
  await fse.utimes(path.join(baseDir, "output", "nested", "old.xml"), new Date(0), new Date(0));
  await fse.utimes(path.join(baseDir, "output", "nested", "icon.xml"), cutoff, cutoff);

  await expect(expect(baseDir).toMatchAssetDir({ filter: /^nested\// })).rejects.toThrow();
  await expect(
    expect(baseDir).toMatchAssetDir({ filter: /^nested\//, generatedAfter: cutoff }),
  ).rejects.toThrow();

  const recent = new Date("2020-01-03T00:00:00Z");
  await fse.utimes(path.join(baseDir, "output", "nested", "icon.xml"), recent, recent);
  await expect(baseDir).toMatchAssetDir({ filter: /^nested\//, generatedAfter: cutoff });
});

it("writes PNG diffs and applies the image threshold to the mismatch ratio", async ({
  tmpDir: baseDir,
}) => {
  const expected = Buffer.alloc(10 * 10 * 3);
  const output = Buffer.from(expected);
  for (let y = 0; y < 5; y++) {
    output.fill(255, y * 30, y * 30 + 15);
  }
  const image = (data: Buffer) =>
    sharp(data, { raw: { width: 10, height: 10, channels: 3 } })
      .png()
      .toBuffer();
  await writeAsset(baseDir, "expected", "nested/icon.png", await image(expected));
  await writeAsset(baseDir, "output", "nested/icon.png", await image(output));

  const diffPath = path.join(baseDir, "diff", "nested", "icon.png");
  await expect(expect(baseDir).toMatchAssetDir()).rejects.toThrow("Image mismatch: 25.00%");
  await expect(expect(baseDir).toMatchAssetDir({ imageThreshold: 0.2 })).rejects.toThrow(
    `Image mismatch: 25.00% of pixels differ (threshold: 20.00%). See diff at ${diffPath}`,
  );
  expect(await fse.pathExists(diffPath)).toBe(true);
  await expect(baseDir).toMatchAssetDir({ imageThreshold: 0.25 });
});

it("propagates filesystem and JSON parsing errors", async ({ tmpDir: baseDir }) => {
  await expect(expect(baseDir).not.toMatchAssetDir()).rejects.toThrow();
  await writeAsset(baseDir, "expected", "manifest.json", "{}");
  await writeAsset(baseDir, "output", "manifest.json", "{");
  await expect(expect(baseDir).not.toMatchAssetDir()).rejects.toThrow(SyntaxError);
});
