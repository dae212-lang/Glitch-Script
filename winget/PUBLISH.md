# Publishing Glitch Script on winget

0. **Easiest way to get the installer:** push a tag. In this repo run  `git tag v2.1.0 && git push origin v2.1.0`  (or create the tag on GitHub). The workflow in `.github/workflows` builds the installers, tests them on a real Windows machine, and attaches them (with `sha256.txt`) to a Release automatically. Then skip step 1.
1. **Host the installer by hand (only if you do not use the workflow).** On GitHub, open your repo `dae212-lang/Glitch-Script` -> Releases -> "Draft a new release". Tag: `v2.1.0`. Attach `GlitchScript-2.1.0-full.msi` (125 MB; GitHub allows up to 2 GB, but the repo itself cannot hold files over 100 MB). Publish. The address must be exactly:
   https://github.com/dae212-lang/Glitch-Script/releases/download/v2.1.0/GlitchScript-2.1.0-full.msi
2. **The fingerprint.** Open `sha256.txt` on the Release, copy the SHA-256 of `GlitchScript-2.1.0-full.msi` (uppercase) and paste it over `REPLACE_WITH_SHA256_FROM_THE_RELEASE` in the installer manifest. Every rebuild gives a new fingerprint.
3. **Test on a Windows PC** (in an admin terminal):
   winget validate --manifest .\manifests\g\GlitchGameX\GlitchScript\2.1.0
   winget settings --enable LocalManifestFiles
   winget install --manifest .\manifests\g\GlitchGameX\GlitchScript\2.1.0
   then open a NEW terminal and run:  glitch new hello  /  glitch run hello.glsc
4. **Submit.** Fork https://github.com/microsoft/winget-pkgs, copy the `manifests` folder into your fork, open a pull request. Their bot installs it in a clean Windows machine and scans it. Or use their tool:  wingetcreate submit
5. After it is approved (usually days), everyone can run:  winget install GlitchGameX.GlitchScript

Things their review checks: the installer must install silently, the download must be public and unchanged, and malware scanners must not flag it. An unsigned installer that bundles a compiler (zig.exe) can be flagged by Microsoft Defender as a false positive; if that happens, code-signing the .msi fixes most cases.
