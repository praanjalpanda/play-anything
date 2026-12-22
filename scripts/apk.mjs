// Builds dist/play-anything.apk. Needs JDK 17+, and ANDROID_HOME with platforms/android-35 and build-tools/35.0.0.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const sdk = process.env.ANDROID_HOME, tools = join(sdk, "build-tools/35.0.0"), platform = join(sdk, "platforms/android-35/android.jar"), exe = process.platform === "win32" ? ".exe" : "";
const work = "out-android", apk = "dist/play-anything.apk", { version } = JSON.parse(readFileSync("package.json", "utf8")), [major, minor, patch] = version.split(".").map(Number);
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" }), java = (jar, main, ...args) => run("java", "-cp", join(tools, "lib", jar), main, ...args);

execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, APK: "1" } });
rmSync(work, { recursive: true, force: true });
mkdirSync(join(work, "pack"), { recursive: true });
mkdirSync("dist", { recursive: true });
cpSync("out", join(work, "pack/assets/site"), { recursive: true });

run(join(tools, "aapt2" + exe), "compile", "--dir", "android/res", "-o", join(work, "res.zip"));
run(join(tools, "aapt2" + exe), "link", "-I", platform, "--manifest", "android/AndroidManifest.xml", "--java", work, "--min-sdk-version", "26", "--target-sdk-version", "34",
  "--version-code", String(major * 10000 + minor * 100 + patch), "--version-name", version, "-o", join(work, "base.apk"), join(work, "res.zip"));
run("javac", "--release", "11", "-cp", platform, "-d", join(work, "classes"), "android/MainActivity.java", join(work, "io/github/praanjalpanda/playanything/R.java"));
run("jar", "cf", join(work, "classes.jar"), "-C", join(work, "classes"), ".");
java("d8.jar", "com.android.tools.r8.D8", "--release", "--min-api", "26", "--lib", platform, "--output", join(work, "pack"), join(work, "classes.jar"));
run("jar", "ufM", join(work, "base.apk"), "-C", join(work, "pack"), ".");
run(join(tools, "zipalign" + exe), "-f", "4", join(work, "base.apk"), apk);

// Android only installs an update signed with the same key as the copy already on the phone
const key = process.env.APK_KEYSTORE ?? join(homedir(), ".android/debug.keystore");
if (!existsSync(key)) throw new Error(`no signing key at ${key}`);
java("apksigner.jar", "com.android.apksigner.ApkSignerTool", "sign", "--ks", key, "--ks-pass", process.env.APK_KEYSTORE_PASS ? "env:APK_KEYSTORE_PASS" : "pass:android", apk);
