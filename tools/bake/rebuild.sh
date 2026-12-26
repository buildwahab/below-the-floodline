#!/usr/bin/env bash
# Optional, only necessary after geometric changes to static station meshes.
# From the project root: bash tools/bake/rebuild.sh ./bake-work 16 32 1
set -eu
dir="${1:-bake-work}"
mkdir -p "$dir"
node tools/bake/export.mjs "$dir"
g++ -std=c++17 -O3 -march=native -ffast-math -fopenmp tools/bake/bake.cpp -o "$dir/bake"
OMP_NUM_THREADS=${OMP_NUM_THREADS:-4} "$dir/bake" "$dir" "${2:-8}" "${3:-16}" "${4:-1}"
python3 tools/bake/pack.py "$dir"
