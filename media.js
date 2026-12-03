'use strict';

async function clipboardPng(blob) {
  if (blob.type === 'image/png') return blob;
  const image = new Image();
  const source = URL.createObjectURL(blob);
  try {
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('The image could not be copied');
    return png;
  } finally {
    URL.revokeObjectURL(source);
  }
}

function writePngToClipboard(url) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Image clipboard unavailable');
  }
  const data = fetch(url).then(async response => {
    if (!response.ok) throw new Error('The image could not be loaded');
    return clipboardPng(await response.blob());
  });
  // Start the write in the click gesture, before the PNG finishes loading.
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': data })]);
}
