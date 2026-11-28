import * as fse from "fs-extra";
import * as path from "node:path";
import { it as base, expect } from "vitest";
import sharp from "sharp";
import { tmpDir } from "../utils/tmp-dir";

const it = base.extend({ tmpDir });

async function image(data: Buffer) {
  return sharp(data, { raw: { width: 10, height: 10, channels: 3 } })
    .png()
    .toBuffer();
}

it("compares paths and Sharp instances, with negation", async ({ tmpDir: baseDir }) => {
  const png = await image(Buffer.alloc(10 * 10 * 3));
  const imagePath = path.join(baseDir, "image.png");
  await fse.writeFile(imagePath, png);

  await expect(imagePath).toMatchImage(imagePath);
  await expect(sharp(png)).toMatchImage(imagePath);
  await expect(imagePath).toMatchImage(sharp(png));
  await expect(sharp(png)).toMatchImage(sharp(png));
  await expect(expect(imagePath).not.toMatchImage(imagePath)).rejects.toThrow(
    "Expected images not to match",
  );
});

it("uses the threshold for pixel sensitivity and the allowed mismatch ratio", async () => {
  const black = Buffer.alloc(10 * 10 * 3);
  const partiallyWhite = Buffer.from(black);
  for (let y = 0; y < 5; y++) {
    partiallyWhite.fill(255, y * 30, y * 30 + 15);
  }
  const blackPng = await image(black);
  const changedPng = await image(partiallyWhite);
  const grayPng = await image(Buffer.alloc(10 * 10 * 3, 10));

  await expect(expect(sharp(changedPng)).toMatchImage(sharp(blackPng))).rejects.toThrow(
    "Image mismatch: 25.00%",
  );
  await expect(
    expect(sharp(changedPng)).toMatchImage(sharp(blackPng), { threshold: 0.2 }),
  ).rejects.toThrow("Image mismatch: 25.00%");
  await expect(sharp(changedPng)).toMatchImage(sharp(blackPng), { threshold: 0.25 });
  await expect(sharp(changedPng)).not.toMatchImage(sharp(blackPng));

  await expect(expect(sharp(grayPng)).toMatchImage(sharp(blackPng))).rejects.toThrow(
    "Image mismatch: 100.00%",
  );
  await expect(sharp(grayPng)).toMatchImage(sharp(blackPng), { threshold: 0.1 });
});

it("writes a visual diff with the specified pixelmatch options", async ({ tmpDir: baseDir }) => {
  const expected = Buffer.alloc(10 * 10 * 3);
  const output = Buffer.from(expected);
  output.fill(255, 0, 3);
  const outputPng = await image(output);
  const expectedPng = await image(expected);
  const diffPath = path.join(baseDir, "diff", "icon.png");

  await expect(
    expect(sharp(outputPng)).toMatchImage(sharp(expectedPng), {
      alpha: 1,
      diffOutputPath: diffPath,
    }),
  ).rejects.toThrow(`See diff at ${diffPath}`);
  const diff = await sharp(diffPath).raw().toBuffer();

  const otherDiffPath = path.join(baseDir, "diff", "other.png");
  await expect(
    expect(sharp(outputPng)).toMatchImage(sharp(expectedPng), {
      alpha: 0,
      diffOutputPath: otherDiffPath,
    }),
  ).rejects.toThrow("Image mismatch");
  expect(await sharp(otherDiffPath).raw().toBuffer()).not.toEqual(diff);
});

it("propagates image read and dimension errors", async ({ tmpDir: baseDir }) => {
  const png = await image(Buffer.alloc(10 * 10 * 3));
  await expect(
    expect(path.join(baseDir, "missing.png")).toMatchImage(sharp(png)),
  ).rejects.toThrow();

  const smaller = await sharp({
    create: { width: 1, height: 1, channels: 3, background: "#000000" },
  })
    .png()
    .toBuffer();
  await expect(expect(sharp(png)).toMatchImage(sharp(smaller))).rejects.toThrow(
    "Image sizes do not match",
  );
});
