import * as input from "../../util/input";
import * as output from "../../util/output";
import * as path from "node:path";
import type { Context } from "../../util/context";
import type { ResolvedConfig } from "../config";
import { launcherName } from "../resources";
import { prepareForInlining } from "../../util/svg";

/**
 * Size of the Google Play Store icon.
 *
 * @see https://developer.android.com/distribute/google-play/resources/icon-design-specifications
 */
const playstoreIconSize = 512;

/**
 * Map the adaptive icon's 52dp circular keyline to the Play Store's 75% keyline
 * grid. This is a design choice; the specifications do not require this mapping.
 *
 * @see https://medium.com/google-design/designing-adaptive-icons-515af294c783
 * @see https://developer.android.com/distribute/google-play/resources/icon-design-specifications
 */
const playstoreContentSize = 52 / 0.75;
const playstoreContentMargin = (input.inputImageSize - playstoreContentSize) / 2;

/**
 * Builds a wrapper SVG that composites background and foreground into a Google
 * Play Store icon.
 */
function buildPlaystoreIconSvg(background: Buffer, foreground: Buffer): Buffer {
  return Buffer.from(
    `<svg version="1.1" xmlns="http://www.w3.org/2000/svg"
    viewBox="${playstoreContentMargin} ${playstoreContentMargin} ${playstoreContentSize} ${playstoreContentSize}"
    width="${playstoreIconSize}" height="${playstoreIconSize}">
    ${prepareForInlining(background, "background")}
    ${prepareForInlining(foreground, "foreground")}
</svg>`,
    "utf-8",
  );
}

export async function* generatePlaystoreIcon(
  fileInput: input.FileInput,
  context: Context<ResolvedConfig>,
): AsyncIterable<string> {
  yield* output.generatePngs(
    {
      image: input.mapInput(fileInput, (inputData) => ({
        ...inputData.backgroundImageData,
        data: buildPlaystoreIconSvg(
          inputData.backgroundImageData.data,
          inputData.foregroundImageData.data,
        ),
        metadata: {
          ...inputData.backgroundImageData.metadata,
          width: playstoreIconSize,
          height: playstoreIconSize,
        },
      })),
    },
    [
      {
        filePath: path.join(
          context.config.androidOutputPath,
          "..",
          `${launcherName}-playstore.png`,
        ),
        outputSize: playstoreIconSize,
      },
    ],
    context,
  );
}
