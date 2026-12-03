'use strict';

const byId = id => document.getElementById(id);
const grid = byId('portrait-grid');
const tiles = [...grid.querySelectorAll('[data-skin]')];
const files = new Map(tiles.map(tile => [tile.dataset.skin, tile]));
const families = { all: 'All PFPs', costumes: 'Costume collection', desk: 'Desk crew', chain: 'On-chain', after: 'After hours', alt: 'Alt skins' };
const pathNames = { costumes: 'costumes', desk: 'desk-crew', chain: 'on-chain', after: 'after-hours', alt: 'alt-skins' };
const detail = byId('skin-dialog');
const galleryRoot = new URL('./', location.href);
let active = null;
let returnFocus = null;
let noticeTimer;

function filterFiles() {
  const family = byId('family').value;
  const query = byId('find-pfp').value.trim().toLowerCase();
  let count = 0;
  for (const tile of tiles) {
    const matchesFamily = family === 'all' || tile.dataset.family === family;
    const words = [tile.textContent, tile.dataset.skin, families[tile.dataset.family], tile.dataset.description].join(' ').toLowerCase();
    tile.hidden = !(matchesFamily && words.includes(query));
    if (!tile.hidden) count++;
  }
  byId('gallery-path').textContent = 'A:\\colony\\pfps' + (family === 'all' ? '' : '\\' + pathNames[family]);
  byId('file-count').textContent = count + (count === 1 ? ' file' : ' files');
  byId('gallery-status').textContent = count + (count === 1 ? ' PFP' : ' PFPs') + ' · Select a file to copy or download';
  byId('empty-files').hidden = count > 0;
}

function galleryUrl() {
  const url = new URL(galleryRoot);
  const folder = byId('family').value;
  if (folder !== 'all') url.searchParams.set('folder', folder);
  return url;
}

function selectFolder() {
  history.replaceState(null, '', galleryUrl());
  filterFiles();
}

function fileUrl(tile) {
  const url = galleryUrl();
  url.hash = 'pfp/' + tile.dataset.skin;
  return url.href;
}

function displayFile(tile) {
  active = tile;
  const name = tile.textContent.trim();
  byId('skin-name').textContent = name;
  byId('skin-family').textContent = families[tile.dataset.family];
  const filename = new URL(tile.href).pathname.split('/').pop();
  const format = filename.split('.').pop().toUpperCase();
  const side = Number(tile.dataset.side || 600);
  byId('skin-filename').textContent = filename;
  byId('skin-dimensions').textContent = side + ' × ' + side + ' px · ' + format;
  byId('save-skin-label').textContent = 'Download ' + format;
  const portrait = byId('skin-image');
  portrait.width = side;
  portrait.height = side;
  portrait.alt = tile.dataset.description;
  portrait.src = tile.href;
  byId('skin-crop').style.backgroundImage = 'url("' + tile.href + '")';
  const download = byId('save-skin');
  download.href = tile.href;
  download.download = 'ants-pfp-' + filename;
  byId('skin-feedback').textContent = '';
  document.title = name + ' · ANTS PFPs';
  if (!detail.open) detail.showModal();
}

function syncFile() {
  const requested = new URL(location.href).searchParams.get('folder');
  const folder = Object.hasOwn(families, requested) ? requested : 'all';
  if (byId('family').value !== folder) {
    byId('family').value = folder;
    filterFiles();
  }
  const match = location.hash.match(/^#pfp\/([a-z0-9-]+)$/);
  const tile = match ? files.get(match[1]) : undefined;
  if (tile) {
    if (active !== tile || !detail.open) displayFile(tile);
    return;
  }
  const previous = active;
  active = null;
  document.title = 'ANTS · PFP Explorer';
  if (detail.open) {
    detail.close();
    const target = returnFocus || previous;
    if (target && !target.hidden) target.focus({ preventScroll: true });
  }
  returnFocus = null;
}

function dismissFile() {
  if (history.state?.antsPfp) {
    history.back();
  } else {
    history.replaceState(null, '', galleryUrl());
    syncFile();
  }
}

function stepFile(offset) {
  if (!active) return;
  const visible = tiles.filter(tile => !tile.hidden);
  const items = visible.includes(active) ? visible : tiles;
  const index = (items.indexOf(active) + offset + items.length) % items.length;
  history.replaceState(history.state, '', fileUrl(items[index]));
  displayFile(items[index]);
}

function announce(message) {
  if (detail.open) {
    byId('skin-feedback').textContent = message;
    return;
  }
  clearTimeout(noticeTimer);
  byId('notice').textContent = message;
  noticeTimer = setTimeout(() => { byId('notice').textContent = ''; }, 3500);
}

async function copyLink(url, label) {
  try {
    await navigator.clipboard.writeText(url);
    announce(label + ' link copied.');
  } catch {
    const input = byId('link-value');
    input.value = url;
    byId('link-dialog').showModal();
    input.focus();
    input.select();
  }
}

grid.addEventListener('click', event => {
  const tile = event.target.closest('[data-skin]');
  if (!tile || event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  returnFocus = tile;
  history.pushState({ antsPfp: true }, '', fileUrl(tile));
  displayFile(tile);
});
byId('find-pfp').addEventListener('input', filterFiles);
byId('family').addEventListener('change', selectFolder);
byId('reset-filters').addEventListener('click', () => {
  byId('family').value = 'all';
  byId('find-pfp').value = '';
  selectFolder();
  byId('find-pfp').focus();
});
const sizes = [...document.querySelectorAll('[data-size]')];
for (const button of sizes) button.addEventListener('click', () => {
  document.body.dataset.density = button.dataset.size;
  for (const choice of sizes) choice.setAttribute('aria-pressed', String(choice === button));
});
byId('skin-close').addEventListener('click', dismissFile);
detail.addEventListener('cancel', event => { event.preventDefault(); dismissFile(); });
byId('previous-skin').addEventListener('click', () => stepFile(-1));
byId('next-skin').addEventListener('click', () => stepFile(1));
detail.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepFile(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
byId('copy-skin').addEventListener('click', async () => {
  const tile = active;
  if (!tile) return;
  try {
    await writePngToClipboard(tile.href);
    if (active === tile) announce(tile.textContent.trim() + ' copied as an image.');
  } catch {
    if (active === tile) announce('Press and hold the portrait, or right-click it, then choose Copy Image.');
  }
});
byId('share-gallery').addEventListener('click', () => copyLink(galleryUrl().href, 'Gallery'));
byId('share-skin').addEventListener('click', () => { if (active) copyLink(fileUrl(active), 'PFP'); });
byId('about-open').addEventListener('click', () => byId('about-dialog').showModal());
for (const button of document.querySelectorAll('[data-dismiss]')) {
  button.addEventListener('click', () => byId(button.dataset.dismiss).close());
}
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom) return;
  if (dialog === detail) dismissFile();
  else dialog.close();
});
window.addEventListener('popstate', syncFile);
window.addEventListener('hashchange', syncFile);
filterFiles();
syncFile();
