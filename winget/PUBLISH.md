# Publishing Glitch Script on winget

1. **Host the installer.** On GitHub, open your repo `dae212-lang/Glitch-Script` -> Releases -> "Draft a new release". Tag: `v2.1.0`. Attach `GlitchScript-2.1.0-full.msi` (125 MB; GitHub allows up to 2 GB, but the repo itself cannot hold files over 100 MB). Publish. The address must be exactly:
   https://github.com/dae212-lang/Glitch-Script/releases/download/v2.1.0/GlitchScript-2.1.0-full.msi
2. **The fingerprint** in the installer manifest is for exactly this file. If you rebuild the installer, the SHA-256 changes: update `InstallerSha256` (and re-upload).
3. **Test on a Windows PC** (in an admin terminal):
   winget validate --manifest .\manifests\g\GlitchGameX\GlitchScript\2.1.0
   winget settings --enable LocalManifestFiles
   winget install --manifest .\manifests\g\GlitchGameX\GlitchScript\2.1.0
   then open a NEW terminal and run:  glitch new hello  /  glitch run hello.glsc
4. **Submit.** Fork https://github.com/microsoft/winget-pkgs, copy the `manifests` folder into your fork, open a pull request. Their bot installs it in a clean Windows machine and scans it. Or use their tool:  wingetcreate submit
5. After it is approved (usually days), everyone can run:  winget install GlitchGameX.GlitchScript

Things their review checks: the installer must install silently, the download must be public and unchanged, and malware scanners must not flag it. An unsigned installer that bundles a compiler (zig.exe) can be flagged by Microsoft Defender as a false positive; if that happens, code-signing the .msi fixes most cases.
