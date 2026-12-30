#!/bin/sh
# The only build script. Needs Emscripten (emcc).
set -e
cd "$(dirname "$0")"
emcc c/matrix.c -O2 --no-entry -sSTANDALONE_WASM \
  -sEXPORTED_FUNCTIONS=_run,_count,_rows,_cols,_pa,_pb,_pt,_pi,_result -o wasm/matrix.wasm
