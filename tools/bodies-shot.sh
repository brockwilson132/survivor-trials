#!/bin/sh
# tools/bodies-shot.sh out.jpg "<js using look(), R, T, G>" [systems]
cd "$(dirname "$0")/.." && node tools/shot.mjs "only=${3:-fx,items,bodies}" "$1" "$(cat tools/bodies-view.js)
$2"
