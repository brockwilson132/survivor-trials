"""python3 tools/motion-fetch.py <folder> <clip> [clip ...] : takes recordings of people running out of DeepMind's copy of the CMU motion capture database
(storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5, 477 MB, saved as <folder>/cmu.h5) and writes <folder>/dm/<clip>.json for tools/motion-build.mjs. Needs h5py."""
import h5py, json, os, sys
folder = sys.argv[1]; f = h5py.File(os.path.join(folder, 'cmu.h5'), 'r'); os.makedirs(os.path.join(folder, 'dm'), exist_ok=True)
for c in sys.argv[2:]:
    w = f['CMU_' + c + '/walkers/walker_0']; n = w['body_positions'].shape[1]
    json.dump({'dt': float(f['CMU_' + c].attrs['dt']), 'p': w['body_positions'][:].T.round(4).tolist(), 'q': w['body_quaternions'][:].T.round(5).tolist()}, open(os.path.join(folder, 'dm', c + '.json'), 'w'))
