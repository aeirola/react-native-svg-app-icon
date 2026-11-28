import type { MatcherState, SyncMatcherResult } from "vitest";
import sharpmatch from "../utils/sharpmatch";

export type ImageInput = Parameters<typeof sharpmatch>[0];
export type ImageMatchOptions = NonNullable<Parameters<typeof sharpmatch>[2]>;

export async function toMatchImage(
  this: MatcherState,
  generatedImage: ImageInput,
  expectedImage: ImageInput,
  options: ImageMatchOptions = {},
): Promise<SyncMatcherResult> {
  const { threshold = 0, diffOutputPath } = options;
  const { mismatchRatio } = await sharpmatch(generatedImage, expectedImage, {
    ...options,
    threshold,
  });

  return {
    pass: mismatchRatio <= threshold,
    message: () =>
      this.isNot
        ? `Expected images not to match (mismatch: ${(mismatchRatio * 100).toFixed(2)}%, threshold: ${(threshold * 100).toFixed(2)}%)`
        : `Image mismatch: ${(mismatchRatio * 100).toFixed(2)}% of pixels differ (threshold: ${(threshold * 100).toFixed(2)}%).${diffOutputPath ? ` See diff at ${diffOutputPath}` : ""}`,
  };
}
