#!/bin/sh
# tools/player-body.sh out.jpg "MODE='stand',WHO=1" [systems]
cd "$(dirname "$0")/.." && node tools/shot.mjs "seed=3${3-&only=items,bodies,player,combat}" "$1" "var defs=(k,v)=>window[k]=v; window.WHO=1;$(echo "$2" | sed 's/\([A-Z][A-Z0-9]*\)=/window.\1=/g');
$(cat tools/player-body.js)" 2>&1 | grep -vE "agent-proxy|404|^- acc|^If a|^Allow|^Use the" | cut -c1-900
