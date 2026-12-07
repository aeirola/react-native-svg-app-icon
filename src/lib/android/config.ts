import * as path from "node:path";
import { BaseConfig } from "../config/base";
import { launcherName } from "./resources";
import { type } from "arktype";

export const AndroidConfig = type.merge(
  BaseConfig,
  type({
    androidOutputPath: "string = './android/app/src/main/res'",
    "playstoreIconOutputPath?": "string | false",
  }),
);

export type AndroidConfig = typeof AndroidConfig.infer;
export type ResolvedConfig = Pick<AndroidConfig, "androidOutputPath"> & {
  playstoreIconOutputPath: string | false;
};

export function getConfig(config: AndroidConfig): ResolvedConfig {
  const androidOutputPath = path.resolve(config.projectRoot, config.androidOutputPath);
  let playstoreIconOutputPath: ResolvedConfig["playstoreIconOutputPath"];
  switch (typeof config.playstoreIconOutputPath) {
    case "string":
      playstoreIconOutputPath = path.resolve(config.projectRoot, config.playstoreIconOutputPath);
      break;
    case "boolean":
      playstoreIconOutputPath = false;
      break;
    case "undefined":
      playstoreIconOutputPath = path.resolve(
        config.projectRoot,
        path.join(path.dirname(androidOutputPath), `${launcherName}-playstore.png`),
      );
      break;
  }

  return {
    androidOutputPath,
    playstoreIconOutputPath,
  };
}
