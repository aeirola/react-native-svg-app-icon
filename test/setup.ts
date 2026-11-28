import { toMatchAssetDir, toMatchAssetDirSnapshot } from "./matchers/asset-dir";
import { expect } from "vitest";
import { toMatchImage } from "./matchers/image";

expect.extend({ toMatchAssetDir, toMatchAssetDirSnapshot, toMatchImage });
