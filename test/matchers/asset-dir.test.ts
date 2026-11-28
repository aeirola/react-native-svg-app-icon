import * as fse from "fs-extra";
import * as path from "node:path";
import { afterEach, it as base, describe, expect, vi } from "vitest";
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

async function writeDifferingImages(baseDir: string) {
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
}

describe("toMatchAssetDir", () => {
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

  it("matches each path independently without changing the filter state", async ({
    tmpDir: baseDir,
  }) => {
    for (const name of ["nested/a.xml", "nested/b.xml"]) {
      await writeAsset(baseDir, "expected", name, name);
      await writeAsset(baseDir, "output", name, name);
    }
    await writeAsset(baseDir, "output", "ignored.xml", "ignored");

    for (const filter of [/^nested\//g, /^nested\//y]) {
      filter.lastIndex = 3;
      await expect(baseDir).toMatchAssetDir({ filter });
      await expect(baseDir).toMatchAssetDir({ filter });
      expect(filter.lastIndex).toBe(3);
    }
  });

  it("writes PNG diffs and applies the image threshold to the mismatch ratio", async ({
    tmpDir: baseDir,
  }) => {
    await writeDifferingImages(baseDir);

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
});

describe("toMatchAssetDirSnapshot", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("compares images using the configured threshold", async ({ tmpDir: baseDir }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("none");
    await writeDifferingImages(baseDir);
    await expect(expect(baseDir).toMatchAssetDirSnapshot({ imageThreshold: 0.2 })).rejects.toThrow(
      "Image mismatch: 25.00%",
    );
    await expect(baseDir).toMatchAssetDirSnapshot({ imageThreshold: 0.25 });
  });

  it("uses the configured Vitest snapshot update mode", async ({ tmpDir: baseDir }) => {
    await writeAsset(baseDir, "output", "icon.xml", "generated");
    const expectedPath = path.join(baseDir, "expected", "icon.xml");

    if (expect.getState().snapshotState.snapshotUpdateState === "none") {
      await expect(expect(baseDir).toMatchAssetDirSnapshot()).rejects.toThrow();
      expect(await fse.pathExists(expectedPath)).toBe(false);
    } else {
      await expect(baseDir).toMatchAssetDirSnapshot({ filter: /icon\.xml$/g });
      expect(await fse.readFile(expectedPath, "utf-8")).toBe("generated");
    }
  });

  it("does not add or change files in an existing snapshot in new mode", async ({
    tmpDir: baseDir,
  }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("new");
    await writeAsset(baseDir, "output", "nested/new.txt", "new");
    await writeAsset(baseDir, "output", "existing.txt", "changed");
    await writeAsset(baseDir, "expected", "existing.txt", "original");

    await expect(expect(baseDir).toMatchAssetDirSnapshot()).rejects.toThrow(
      "Generated files do not match",
    );
    expect(await fse.pathExists(path.join(baseDir, "expected", "nested/new.txt"))).toBe(false);
    expect(await fse.readFile(path.join(baseDir, "expected", "existing.txt"), "utf-8")).toBe(
      "original",
    );

    await fse.remove(path.join(baseDir, "output", "nested", "new.txt"));
    await expect(expect(baseDir).toMatchAssetDirSnapshot()).rejects.toThrow(
      "Text mismatch in existing.txt",
    );
    expect(await fse.readFile(path.join(baseDir, "expected", "existing.txt"), "utf-8")).toBe(
      "original",
    );
  });

  it("does not populate an existing empty snapshot directory in new mode", async ({
    tmpDir: baseDir,
  }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("new");
    await writeAsset(baseDir, "output", "icon.xml", "icon");
    await fse.ensureDir(path.join(baseDir, "expected"));

    await expect(expect(baseDir).toMatchAssetDirSnapshot()).rejects.toThrow(
      "Generated files do not match",
    );
    expect(await fse.readdir(path.join(baseDir, "expected"))).toEqual([]);
  });
  it("creates a missing expected directory in new mode", async ({ tmpDir: baseDir }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("new");
    await writeAsset(baseDir, "output", "nested/icon.xml", "icon");
    await writeAsset(baseDir, "output", "nested/icon2.xml", "icon2");

    await expect(baseDir).toMatchAssetDirSnapshot({ filter: /^nested\/icon/g });
    expect(await fse.readFile(path.join(baseDir, "expected", "nested/icon.xml"), "utf-8")).toBe(
      "icon",
    );
    expect(await fse.readFile(path.join(baseDir, "expected", "nested/icon2.xml"), "utf-8")).toBe(
      "icon2",
    );
  });

  it("replaces expected files with selected output in all mode", async ({ tmpDir: baseDir }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("all");
    await writeAsset(baseDir, "expected", "nested/obsolete.txt", "obsolete");
    await writeAsset(baseDir, "expected", "nested/updated.txt", "old");
    await writeAsset(baseDir, "output", "nested/updated.txt", "updated");
    await writeAsset(baseDir, "output", "nested/stale.txt", "stale");
    await writeAsset(baseDir, "output", "ignored.txt", "ignored");
    const png = await sharp({
      create: { width: 1, height: 1, channels: 3, background: "#123456" },
    })
      .png()
      .toBuffer();
    await writeAsset(baseDir, "output", "nested/icon.png", png);
    const cutoff = new Date("2020-01-02T00:00:00Z");
    const recent = new Date("2020-01-03T00:00:00Z");
    await fse.utimes(path.join(baseDir, "output", "nested/stale.txt"), new Date(0), new Date(0));
    await fse.utimes(path.join(baseDir, "output", "nested/updated.txt"), recent, recent);
    await fse.utimes(path.join(baseDir, "output", "nested/icon.png"), recent, recent);

    await expect(baseDir).toMatchAssetDirSnapshot({
      filter: /^nested\//,
      generatedAfter: cutoff,
    });
    expect(await fse.readdir(path.join(baseDir, "expected", "nested"))).toEqual([
      "icon.png",
      "updated.txt",
    ]);
    expect(await fse.readFile(path.join(baseDir, "expected", "nested/icon.png"))).toEqual(png);
    expect(await fse.readFile(path.join(baseDir, "expected", "nested/updated.txt"), "utf-8")).toBe(
      "updated",
    );
  });

  it("does not write snapshots in none mode or for negated assertions", async ({
    tmpDir: baseDir,
  }) => {
    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("none");
    await writeAsset(baseDir, "output", "icon.xml", "generated");
    await writeAsset(baseDir, "expected", "icon.xml", "original");

    await expect(expect(baseDir).toMatchAssetDirSnapshot()).rejects.toThrow("Text mismatch");
    expect(await fse.readFile(path.join(baseDir, "expected", "icon.xml"), "utf-8")).toBe(
      "original",
    );

    vi.spyOn(expect.getState().snapshotState, "snapshotUpdateState", "get").mockReturnValue("all");
    await expect(expect(baseDir).not.toMatchAssetDirSnapshot()).rejects.toThrow(
      "toMatchAssetDirSnapshot cannot be used with .not",
    );
    expect(await fse.readFile(path.join(baseDir, "expected", "icon.xml"), "utf-8")).toBe(
      "original",
    );
  });
});
