# Generated images

All icon images are generated from a single source file, with an optional background, but are processed in different ways to produce optimal results for each platform and device.

This document describes how the different images are being produced.

## Android

Android icons consist of the newer [adaptive icons](https://developer.android.com/guide/practices/ui_guidelines/icon_design_adaptive) for Android 8.0+, and the [legacy](https://material.io/design/iconography/product-icons.html) round and square icons for older versions of the platform.

### Adaptive icon

Adaptive icons consist of a partially transparent foreground layer and solid background layer, which are rendered on top of each other to produce a final icon. This enables interesting parallax effects in Android launchers which support it.

This foreground and background layers are generated as vector drawable icons when possible, with fallback to PNG images in case the SVG source images contains incompatible content.

Regardless of the generated layer formats, adaptive icon files are produced that specify the correct background and foreground layers:

`mipmap-anydpi-v26/ic_launcher.xml` & `mipmap-anydpi-v26/ic_launcher_round.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
```

#### Vector drawable layers

The foreground and background layers are generated as a [vector drawable](https://developer.android.com/guide/topics/graphics/vector-drawable-resources) for simple SVG input where all the visual content can be represented as vector drawable elements. For a full list of supported elements in the vector drawable specification, see the [reference](https://developer.android.com/reference/android/graphics/drawable/VectorDrawable.html) documentation.

Vector drawable icons are generated using the thorough [svg-vectordrawable](https://github.com/IBRAHIMDANS/svg-vectordrawable) library. In case there are problems with the output vector drawable, please check for information in that library.

`drawable-anydpi-v26/ic_launcher_foreground.xml`

```xml
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M58.83 53.83a4..."/>
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M80 53.83c0-3...."/>
</vector>
```

`drawable-anydpi-v26/ic_launcher_background.xml`

```xml
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#FF222222"
        android:pathData="M0 0h108v108H0V0z"/>
</vector>
```

#### PNG fallback

In case the input SVG contains elements not supported by vector drawable, such as `<text>`, then the foreground is rendered as a normal PNG image for each density.

### Legacy icons

Traditional Android launcher icons have lacked enforced design guidelines, and are allowed to have basically any shape. Here, the icons are generated similarly to the [Image asset studio](https://developer.android.com/studio/write/image-asset-studio) with cropping and shading applied according to the [Material design](https://material.io/design/iconography/) guidelines. This means that there is an appropriate transparent margin around the icons, with drop shadows added to mimic

PNG icons are generated for all different [densities](https://developer.android.com/training/multiscreen/screendensities.html#TaskProvideAltBmp), from `mdpi` to `xxxhdpi`.

#### Square

Normal legacy icons supported by all Android versions.

`mipmap-*dpi/ic_launcher.png`

![Android xxxhdpi legacy square](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png)
![Android xxhdpi legacy square](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png)
![Android xhdpi legacy square](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xhdpi/ic_launcher.png)
![Android hdpi legacy square](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-hdpi/ic_launcher.png)
![Android mdpi legacy square](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-mdpi/ic_launcher.png)

#### Round

Android 7.1 included support for defining specifically circular launcher icons. These are rendered separately from the square format for consistent style on all platforms.

`mipmap-*dpi/ic_launcher_round.png`

![Android xxxhdpi legacy round](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png)
![Android xxhdpi legacy round](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png)
![Android xhdpi legacy round](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png)
![Android hdpi legacy round](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png)
![Android mdpi legacy round](../test/integration/assets/normal/expected/android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png)

### Google Play Store icon

Single 512x512 PNG file for the Google Play listing. The background and
foreground are combined and cropped according to Google Play design guidelines.

`android/app/src/main/ic_launcher-playstore.png`

## iOS

All iOS images follow the same square cropped shape without any transparency, with rounder corners produced by the platform. The source image is cropped according to the Android adaptive icon viewport (center 2/3), providing consistent icons across all platforms.

Launcher, settings, spotlight and notification icons are generated for iPhone and iPad as a universal "All Sizes" app icon set, matching the format created by Xcode 14 and later. Each size is rasterized separately from the SVG instead of being scaled from a single image.

![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-60x60@3x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-60x60@2x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-83.5x83.5@2x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-76x76@2x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-68x68@2x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-64x64@3x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-40x40@3x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-38x38@3x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-29x29@3x.png)
![iOS icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-20x20@3x.png)

### Marketing icon

![iOS marketing icon](../test/integration/assets/normal/expected/ios/normal/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png)
