# Manifest fixtures

Protobuf `AndroidManifest.xml` files cut from real AABs (`base/manifest/AndroidManifest.xml`),
so parser tests run on the exact encoding aapt2 writes rather than a hand-built one.

- `flutter-library-portrait-activity.pb`: a release Flutter AAB (targetSdk 36) reduced to
  `<uses-sdk>`, `<application>` and one library activity,
  `vn.hunghd.flutter.plugins.imagecropper.CmUCropActivity`, which sets
  `android:screenOrientation="portrait"` (raw value "portrait", compiled enum 1, resource id
  0x0101001e). The package name was replaced with `com.example.app`; nothing else was rewritten.
