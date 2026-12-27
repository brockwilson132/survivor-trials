/** art/folk.bin is stored gzipped (tools/folk-make.mjs); a file that isn't comes back as it is. Used by the page and by the body worker. */
export const unpack = async buf => { const b = new Uint8Array(buf); return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buf; };
