// Shrinks camera photos before storing them: a 12MP photo (~4MB) becomes ~200-400KB.
export async function resizeImage(file, maxSize = 1600, quality = 0.82) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

export async function processPhoto(file) {
  const [photo, thumb] = await Promise.all([resizeImage(file, 1600, 0.82), resizeImage(file, 320, 0.7)]);
  return { photo, thumb };
}

// Object URLs for Blobs, cleaned up automatically when the element goes away.
// Inside Claude saved photos are already addresses ("/_blob/..."): those are used as they are.
export function blobSrc(node, blob) {
  let url;
  const set = (b) => {
    if (url) URL.revokeObjectURL(url);
    url = b instanceof Blob ? URL.createObjectURL(b) : '';
    node.src = url || (typeof b === 'string' ? b : '');
  };
  set(blob);
  return { update: set, destroy: () => url && URL.revokeObjectURL(url) };
}
