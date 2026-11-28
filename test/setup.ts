import { expect } from "vitest";
import { toMatchAssetDir } from "./matchers/asset-dir";

expect.extend({ toMatchAssetDir });
