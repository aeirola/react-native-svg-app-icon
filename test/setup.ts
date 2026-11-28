import { toMatchAssetDir, toMatchAssetDirSnapshot } from "./matchers/asset-dir";
import { expect } from "vitest";

expect.extend({ toMatchAssetDir, toMatchAssetDirSnapshot });
