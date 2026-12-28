export function groupPhotos(files) {
  const folders = new Map();
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const parts = file.webkitRelativePath.split('/').slice(0,-1);
    const name = parts.at(-1) || file.name.replace(/\.[^.]+$/, '');
    const path = parts.join('/') || file.name;
    if (!folders.has(path)) folders.set(path, {path, name, photos: []});
    folders.get(path).photos.push(file);
  }
  return [...folders.values()];
}

export async function importFolders(groups, upload, progress) {
  const results = [];
  for (const group of groups) {
    let status;
    try {
      if (group.photos.length > 8) throw Error('Select up to eight photos and choose the folder again.');
      const response = await upload(group);
      status = response.duplicate ? 'Already imported' : 'Private draft created';
    } catch (error) {
      status = 'Failed: ' + error.message;
    }
    results.push({path: group.path, status});
    progress([...results]);
  }
  return results;
}
