// Look: light and colour over one match. KEYS replaces the table in weather.js (same columns):
// t, sun elevation, azimuth, sun rgb + power, sky rgb, ground rgb, hemi power, fog rgb (display), fog density, mist, zenith rgb (display), glow rgb, glow strength, rain, wind, cold, dark
// A warm key against a cool, weaker sky gives the contrast. Sky and bounce light are high enough by day and dusk to read ground, holds and people in deep shade. Fog is darker and thinner, so near trunks read dark and far ones pale.
// Night keeps a pale mist low between black trunks: shapes move against it, details do not.
export const KEYS = [
  [0, 38, 205, 1, 0.92, 0.77, 8.2, .50, .68, .90, 0.50, 0.45, 0.30, 3.9, .60, .69, .74, .0082, .022, 0.4, 0.5, 0.57, .46, .34, .16, .85, 0, .18, .2, 0],
  [.2, 50, 225, 1, 0.94, 0.82, 8.4, .52, .70, .92, 0.56, 0.51, 0.31, 3.9, .61, .70, .75, .0074, .016, 0.41, 0.52, 0.59, .42, .33, .18, .8, 0, .22, .15, 0],
  [.33, 23, 262, 1, 0.8, 0.55, 8.0, .48, .56, .74, 0.62, 0.46, 0.28, 3.8, .66, .61, .56, .0090, .024, 0.42, 0.49, 0.55, .60, .32, .08, 1.05, 0, .28, .25, .12],
  [.42, 9, 278, 1, 0.55, 0.28, 7.0, .44, .44, .64, 0.58, 0.40, 0.36, 3.9, .56, .42, .40, .0104, .030, .22, .24, .40, .66, .24, .04, 1.2, 0, .38, .4, .35],
  [.5, 18, 300, .46, .60, .92, 1.6, .28, .42, .64, 0.22, 0.27, 0.31, 3.4, .165, .235, .30, .0125, .034, .075, .11, .18, .10, .13, .16, .35, .25, .55, .6, .7],
  [.58, 32, 150, .50, .68, 1, 2.2, .22, .36, .60, 0.18, 0.23, 0.29, 5.0, .115, .180, .235, .0135, .036, .022, .042, .075, .07, .11, .15, .45, 1, 1, .85, 1],
  [.76, 36, 130, .50, .68, 1, 2.2, .22, .36, .60, 0.18, 0.23, 0.29, 5.0, .115, .180, .235, .0135, .038, .022, .042, .075, .07, .11, .15, .45, .95, .95, .95, 1],
  [.85, 12, 100, .72, .74, .92, 2.2, .42, .54, .74, 0.35, 0.39, 0.35, 3.6, .33, .39, .45, .0118, .044, .17, .25, .36, .24, .20, .16, .7, .3, .5, .9, .5],
  [.93, 10, 92, 1, .62, .34, 7.0, .52, .60, .76, 0.59, 0.47, 0.34, 3.6, .66, .57, .55, .0100, .046, .32, .44, .58, .60, .36, .15, 1.1, 0, .25, .7, .15],
  [1, 22, 98, 1, 0.88, 0.7, 7.8, .52, .67, .86, 0.56, 0.49, 0.31, 3.8, .62, .66, .67, .0088, .036, 0.42, 0.5, 0.56, .46, .33, .17, .9, 0, .15, .45, 0]];
// The frozen valley. Snow throws back most of what falls on it, so sun and sky are weaker and the light from below is almost as strong as the light from above. The rain column is snowfall here.
export const WINTER = KEYS.map((k, i) => { const r = k.slice(), night = k[29], fall = [.12, .08, .2, .12, .35, .8, 1, .45, .12, .1][i], cold = [.4, .36, .46, .56, .68, .82, .88, .82, .66, .5][i]; r[1] = k[1] * (night > .6 ? 1 : .62); r[4] = Math.min(1, k[4] * 1.06); r[5] = Math.min(1, k[5] * 1.25); r[6] = k[6] * .47; r[7] *= .95; r[9] = Math.min(1, k[9] * 1.12); r[10] = .5 - night * .28; r[11] = .56 - night * .26; r[12] = .66 - night * .22; r[13] = k[13] * (night > .6 ? .62 : .58); r[14] = k[14] * .9 + .1 * (1 - night); r[15] = k[15] * .92 + .08 * (1 - night); r[16] = k[16] * .85 + .17 * (1 - night * .6); r[17] = k[17] * 1.05; r[18] = k[18] * .5; r[26] = fall; r[27] = Math.min(1, k[27] * .8 + .05); r[28] = cold; return r; });
