import * as input from "../util/input";
import * as output from "../util/output";
import * as path from "node:path";
import { type IosConfig, type ResolvedConfig, getConfig } from "./config";
import type { Context } from "../util/context";
import { prepareForInlining } from "../util/svg";

// Matches the "All Sizes" iOS app icon set Xcode generates (Xcode 14 and later).
const iosIconSizes: IosIconSize[] = [
  { size: 20, scales: [2, 3] },
  { size: 29, scales: [2, 3] },
  { size: 38, scales: [2, 3] },
  { size: 40, scales: [2, 3] },
  { size: 60, scales: [2, 3] },
  { size: 64, scales: [2, 3] },
  { size: 68, scales: [2] },
  { size: 76, scales: [2] },
  { size: 83.5, scales: [2] },
  { size: 1024 },
];

type IosIconSize = { size: number; scales?: number[] };

const iosIconFiles = getIconFiles(iosIconSizes);

export { IosConfig } from "./config";

export async function* generate(
  context: Context<IosConfig>,
  fileInput: input.FileInput,
): AsyncIterable<string> {
  const resolvedContext: Context<ResolvedConfig> = {
    ...context,
    config: await getConfig(context.config, context.logger),
  };

  yield* generateImages(resolvedContext, fileInput);
  yield* generateManifest(resolvedContext);
}

/**
 * Builds a wrapper SVG that composites background and foreground into an iOS
 * icon by inlining both SVGs.
 */
function buildIosIconSvg(background: Buffer, foreground: Buffer): Buffer {
  return Buffer.from(
    `<svg version="1.1" xmlns="http://www.w3.org/2000/svg"
  viewBox="${[
    input.inputImageMargin,
    input.inputImageMargin,
    input.inputContentSize,
    input.inputContentSize,
  ].join(" ")}"
  width="${input.inputContentSize}" height="${input.inputContentSize}">
  ${prepareForInlining(background, "background")}
  ${prepareForInlining(foreground, "foreground")}
</svg>`,
    "utf-8",
  );
}

async function* generateImages(
  context: Context<ResolvedConfig>,
  fileInput: input.FileInput,
): AsyncIterable<string> {
  yield* output.generatePngs(
    {
      image: input.mapInput(fileInput, (inputData) => ({
        ...inputData.backgroundImageData,
        data: buildIosIconSvg(
          inputData.backgroundImageData.data,
          inputData.foregroundImageData.data,
        ),
        metadata: {
          ...inputData.backgroundImageData.metadata,
          width: input.inputContentSize,
          height: input.inputContentSize,
        },
      })),
      removeAlpha: true,
    },
    iosIconFiles.map((icon) => ({
      filePath: path.join(context.config.iosOutputPath, icon.filename),
      outputSize: icon.size * (icon.scale ?? 1),
    })),
    context,
  );
}

async function* generateManifest(context: Context<ResolvedConfig>): AsyncIterable<string> {
  const fileName = path.join(context.config.iosOutputPath, "Contents.json");
  yield* output.generateFile(
    fileName,
    () => ({
      images: iosIconFiles.map((icon) => ({
        filename: icon.filename,
        idiom: "universal",
        platform: "ios",
        ...(icon.scale === undefined ? {} : { scale: `${icon.scale}x` }),
        size: `${icon.size}x${icon.size}`,
      })),
      info: {
        author: "react-native-svg-app-icon",
        version: 1,
      },
    }),
    context,
  );
}

function getIconFiles(
  icons: IosIconSize[],
): Array<{ size: number; scale: number | undefined; filename: string }> {
  return icons.flatMap((icon) =>
    (icon.scales ?? [undefined]).map((scale) => ({
      size: icon.size,
      scale,
      filename: getIconFilename(icon.size, scale),
    })),
  );
}

/**
 * Uses the same filename convention as Expo's iOS icon plugin:
 * https://github.com/expo/expo/blob/main/packages/%40expo/prebuild-config/src/plugins/icons/withIosIcons.ts#L169
 */
function getIconFilename(size: number, scale = 1): string {
  return `App-Icon-${size}x${size}@${scale}x.png`;
}
