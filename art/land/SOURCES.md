# Where the landscape's surfaces come from

Every photograph is from Poly Haven (polyhaven.com) and is CC0: free for any use, no credit needed. They were taken from two npm packages that carry the original files.

| Layer | Surface | Photograph | Package |
| --- | --- | --- | --- |
| 0, 9 | bark | bark_brown_02 | aframe-enviropacks 0.10.0 |
| 1 | moss | the green parts of aerial_grass_rock | aframe-enviropacks |
| 2 | fallen needles | forrest_ground_03 | aframe-enviropacks |
| 3, 12 | mud, bare earth | the bare parts of aerial_grass_rock | aframe-enviropacks |
| 4 | concrete | smooth_concrete_floor, over the drawn pits | fitout-assets 1.2.0 |
| 5 | boards | brown_planks_04 | aframe-enviropacks |
| 7 | rock | mossy_rock | aframe-enviropacks |
| 8 | old walls | blocks cut from rock_05 and mossy_rock | aframe-enviropacks |
| 6 | rusty steel | drawn, with the grain of rock_05 | aframe-enviropacks |
| 13 | beach sand | coast_sand_01 | polyhaven.com itself |
| 10, 11 | rope, panels | drawn in js/look-tex.js | |

To make them again: put the package's 2k pictures and the concrete's colour picture (as `concrete.webp`) in one folder, then
`node tools/look-bake.mjs /tmp/bake` and `python3 tools/look-photo.py <pictures> /tmp/bake`. The sand alone: the same with ` 13` at the end; it needs no bake.

# The skies in art/sky.bin

Also Poly Haven, CC0, from aframe-enviropacks 0.10.0 (its `backstops` pictures): clear day abandoned_tank_farm_02, winter day and grey cloud winter_lake_01, red evening the_sky_is_on_fire.
Houses, trees and wires are painted over. To make it again: `python3 tools/look-sky.py <folder with the backstops>`.

# The leaves in art/leaf.webp

Also Poly Haven, CC0, from polyhaven.com itself (the 2k colour and cut-out pictures of its plant models): fronds fern_02, needles fir_tree_01 (its twig pictures), bushes shrub_04 and shrub_01, clover shrub_sorrel_01, grass grass_medium_02.
Hanging lichen and bare twigs are drawn in js/look-tex.js. To make it again: `node tools/look-bake.mjs /tmp/bake`, then `python3 tools/look-leaf.py <pictures> /tmp/bake`.
