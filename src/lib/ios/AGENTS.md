# iOS Icon Generation

iOS generation in [index.ts](index.ts) produces PNGs for all required sizes/scales, plus a `Contents.json` manifest for Xcode asset catalogs.

## Files

- [config.ts](config.ts) - Output path auto-discovery and resolution
- [index.ts](index.ts) - Icon generation: composite SVG building, PNG rasterization, Contents.json manifest

## Output Path Auto-Discovery

[config.ts](config.ts) resolves the iOS output directory:

1. If `appName` provided, checks `ios/{appName}/Images.xcassets` first
2. Otherwise scans all `ios/*/Images.xcassets` directories
3. Appends `AppIcon.appiconset` to the selected directory
4. Throws if no `.xcassets` directory is found

## Icon Sizes

16 universal variants matching the "All Sizes" icon set Xcode 14+ generates (`idiom: universal`, `platform: ios`):

- 20, 29, 38, 40, 60, 64 at 2× and 3× scales
- 68, 76, 83.5 at 2× scale
- App Store: 1024 (no `scale` key in the manifest)

Filename format: `App-Icon-{size}x{size}@{scale}x.png` (e.g., `App-Icon-60x60@3x.png`)

## Generation Process

1. Builds composite SVG with background + foreground layers
2. Generates PNGs at each required size/scale
3. Generates `Contents.json` manifest with filename, idiom, platform, scale, and size metadata for Xcode

## Reference Documentation

https://developer.apple.com/documentation/Xcode/configuring-your-app-icon
