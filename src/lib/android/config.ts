import * as path from "node:path";
import { BaseConfig } from "../config/base";
import { launcherName } from "./resources";
import { type } from "arktype";

export const AndroidConfig = type.merge(
  BaseConfig,
  type({
    androidOutputPath: "string = './android/app/src/main/res'",
    "playstoreIconPath?": "string | false",
  }),
);

export type AndroidConfig = typeof AndroidConfig.infer;
export type ResolvedConfig = Pick<AndroidConfig, "androidOutputPath"> & {
  playstoreIconPath: string | false;
};

export function getConfig(config: AndroidConfig): ResolvedConfig {
  const androidOutputPath = path.resolve(config.projectRoot, config.androidOutputPath);
  let playstoreIconPath: ResolvedConfig["playstoreIconPath"];
  switch (typeof config.playstoreIconPath) {
    case "string":
      playstoreIconPath = path.resolve(config.projectRoot, config.playstoreIconPath);
      break;
    case "boolean":
      playstoreIconPath = false;
      break;
    case "undefined":
      playstoreIconPath = path.resolve(
        config.projectRoot,
        path.join(path.dirname(androidOutputPath), `${launcherName}-playstore.png`),
      );
      break;
  }

  return {
    androidOutputPath,
    playstoreIconPath,
  };
}
