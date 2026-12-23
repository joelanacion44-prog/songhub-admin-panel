// Gives the brand of the owner to the editor of the cloud, where the page finds it as on the owner's own device.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// brand: from the inbox. Without the owner's own beginning or end the rest of the brand is still used.
export async function fetchBrand(brand, folder) {
  const { urls = {}, ...kept } = brand;
  for (const which of ['intro', 'outro']) {
    if (kept[which] !== 'file') continue;
    try {
      const response = await fetch(urls[which]);
      if (!response.ok) throw new Error(response.status);
      const path = join(folder, `brand-${which}.${kept.files[which].type.split('/')[1].replace('quicktime', 'mov').replace(/[^a-z0-9]/g, '')}`);
      await writeFile(path, Buffer.from(await response.arrayBuffer()));
      kept.files[which].path = path;
    } catch (error) { console.error(`Tatak: hindi makuha ang ${which} (${error.message}).`); kept[which] = ''; }
  }
  return kept;
}

// page: on a page of the site that does not use the project.
export async function plantBrand(page, brand) {
  for (const which of ['intro', 'outro']) {
    if (brand[which] !== 'file') continue;
    await page.evaluate((id) => document.body.append(Object.assign(document.createElement('input'), { type: 'file', id })), `plant-${which}`);
    await page.setInputFiles(`#plant-${which}`, { name: brand.files[which].name, mimeType: brand.files[which].type, buffer: await readFile(brand.files[which].path) });
  }
  await page.evaluate(async ({ files, logo, ...kept }) => {
    const { write } = await import('./store.js');
    const { fromText } = await import('./brand.js');
    const file = (which) => document.getElementById(`plant-${which}`)?.files[0] || null;
    await write('brand', { ...kept, logo: logo ? fromText(logo) : null, introFile: file('intro'), outroFile: file('outro') });
  }, brand);
}
