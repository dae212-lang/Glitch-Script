#!/bin/sh
# Builds the self-contained Windows installer: bundles Node.js (node-win-x64 from npm) and Zig's C++ compiler (ziglang from PyPI).
set -e
cd "$(dirname "$0")"; W=$(mktemp -d)
( cd "$W" && npm pack node-win-x64 --silent && mkdir node && tar xzf node-win-x64-*.tgz -C node )
python3 -m pip download ziglang --platform win_amd64 --only-binary=:all: --no-deps -d "$W/z" -q
( cd "$W" && mkdir zig && cd zig && unzip -q ../z/ziglang-*.whl )
# keep only what C++ for Windows needs (drops C libraries for other systems, about 100 MB)
L="$W/zig/ziglang/lib"; rm -rf "$L/libc/glibc" "$L/libc/musl" "$L/libc/wasi" "$L/libc/darwin" "$L/libc/netbsd" "$L/libc/freebsd" "$L/libc/openbsd" "$L/libtsan" "$L/docs" "$L/lldb" "$L/build-web"
python3 make_msi.py --node "$W/node/package/bin/node.exe" --zig "$W/zig/ziglang" --out GlitchScript-2.1.0-full.msi
