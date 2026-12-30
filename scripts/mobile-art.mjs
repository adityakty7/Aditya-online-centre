// Keep source sheets for editing. Deliver just the tile a visitor scrolls to.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const out = 'public/assets/tiles';
await mkdir(out, {recursive:true});
async function slice(sheet, columns, rows, indices, size, inset = 0) {
  const source = sharp('public/assets/paper-studio/' + sheet + '.webp');
  const {width,height} = await source.metadata();
  const side = Math.floor(Math.min(width/columns,height/rows)) - 2*inset;
  for (const i of indices) {
    const tile = source.clone().extract({
      left: Math.round((i%columns+.5)*width/columns-side/2),
      top: Math.round((Math.floor(i/columns)+.5)*height/rows-side/2),
      width:side, height:side,
    });
    const name = out + '/' + sheet + '-' + i;
    await tile.clone().resize(size).webp({quality:82}).toFile(name+'.webp');
    if (columns===4) await tile.resize(144).webp({quality:80}).toFile(name+'-small.webp');
  }
}
for (const sheet of ['catalog-icons','catalog-bihar','catalog-digital','catalog-public']) {
  await slice(sheet,4,4,Array.from({length:16},(_,i)=>i),310,1);
}
await slice('explore',3,2,[0,1,2,3,4,5],320,2);
await slice('service-art',3,2,[0],320,2);
await slice('identity-development',2,2,[2,3],448,2);

// Keep the original URLs as fallbacks and avoid upscaling or shipping larger variants.
async function smaller(input, output, width) {
  const source = sharp(input);
  const { width: original } = await source.metadata();
  if (!original || original <= width) throw Error('Invalid source width for ' + input);
  await source.resize({ width }).webp({ quality: 80 }).toFile(out + '/' + output + '.webp');
}
for (const name of ['digital-shop', 'centre-site']) {
  for (const width of [480, 768])
    await smaller('public/assets/paper-studio/' + name + '.webp', name + '-' + width, width);
}
for (const name of ['certificate','identity','scholarship','resume','land','pension','household','voter','pdf-photo','exam','vehicle'])
  await smaller('public/assets/services/' + name + '-cover.webp', name + '-cover-360', 360);
await smaller('public/assets/owner/aditya-kumar-blazer.jpg', 'founder-360', 360);
