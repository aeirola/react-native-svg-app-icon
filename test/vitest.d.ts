import "vitest";
import type { ImageInput, ImageMatchOptions } from "./matchers/image";
import type { AssetDirOptions } from "./matchers/asset-dir";

declare module "vitest" {
  interface Matchers<R, T> {
    toMatchAssetDir: (options?: AssetDirOptions) => Promise<void>;
    toMatchAssetDirSnapshot: (options?: AssetDirOptions) => Promise<void>;
    toMatchImage: (expectedImage: ImageInput, options?: ImageMatchOptions) => Promise<void>;
  }
}
