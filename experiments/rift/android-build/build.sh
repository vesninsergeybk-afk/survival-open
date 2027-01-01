#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${BUILD_TOOLS:-android-15}
platform=${ANDROID_JAR:-android-35/android.jar}
mkdir -p out/{java,dex} assets private
chmod 700 private
python3 prepare.py
"$sdk/aapt2" compile --dir res -o out/res.zip
"$sdk/aapt2" link -I "$platform" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip -0 mp3 -0 webp -0 woff
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -cp "$platform" -d out/java src/GameActivity.java
java -cp "$sdk/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --release --lib "$platform" --output out/dex out/java/ru/vesninmed/survivor/delta/*.class
(cd out/dex; zip -q -0 ../base.apk classes.dex)
"$sdk/zipalign" -f -P 16 4 out/base.apk out/aligned.apk
(
umask 077
if ! test -s private/delta.p12; then
  openssl rand -hex 32 >private/password
  keytool -genkeypair -keystore private/delta.p12 -alias delta -storetype PKCS12 -keyalg RSA -keysize 3072 -dname "CN=Survivor Delta Android, O=Survivor Delta" -validity 12000 -storepass:file private/password -startdate "2026/01/01 00:00:00" -noprompt
fi
)
apk=../Survivor-0.9.8.apk
java -jar "$sdk/lib/apksigner.jar" sign --ks private/delta.p12 --ks-key-alias delta --ks-pass file:private/password --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out "$apk" out/aligned.apk
java -jar "$sdk/lib/apksigner.jar" verify --verbose --print-certs "$apk"
"$sdk/zipalign" -c -P 16 4 "$apk"
"$sdk/aapt2" dump badging "$apk" | head -28
ls -lh "$apk"
