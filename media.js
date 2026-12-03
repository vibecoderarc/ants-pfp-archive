'use strict';

function writePngToClipboard(url) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Image clipboard unavailable');
  }
  const data = fetch(url).then(async response => {
    if (!response.ok) throw new Error('The image could not be loaded');
    const blob = await response.blob();
    return blob.type === 'image/png' ? blob : blob.slice(0, blob.size, 'image/png');
  });
  // Start the write in the click gesture, before the PNG finishes loading.
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': data })]);
}
