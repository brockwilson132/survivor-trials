#!/bin/sh
# tools/items-sheet.sh out.jpg "id id id" cols blood : items side-on, scaled to fit
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "sheet('$2'.split(' '),${3:-5},.5,${4:-0})" | grep -E "calls|rror" | grep -v 404
