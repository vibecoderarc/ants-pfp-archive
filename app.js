const ants = [
  {
    id: "the-original", name: "The Original", crew: "Day crew", color: "#ffb877",
    alt: "The orange ant in an ivory sweater rests a hand at its chin and gives a knowing smile.",
    tags: "base og original thinker thinking white sweater classic",
    caption: "Has an opinion. Keeping it to himself for now."
  },
  {
    id: "dead-air", name: "Dead Air", crew: "Night crew", color: "#c4b5eb",
    alt: "An orange ant in purple sunglasses and an indigo jacket holds a vinyl record.",
    tags: "radio music dj vinyl record shades sunglasses purple",
    caption: "Broadcasting to three listeners. Two are also ants."
  },
  {
    id: "rain-check", name: "Rain Check", crew: "Day crew", color: "#86d3e4",
    alt: "An orange ant in a red hood and teal raincoat watches the rain roll off its collar.",
    tags: "weather storm raincoat blue red hood slicker",
    caption: "The forecast said a ten percent chance. He was the ten percent."
  },
  {
    id: "spore-scout", name: "Spore Scout", crew: "Wildcards", color: "#c9de96",
    alt: "A green-jacketed ant studies a large orange mushroom covered in cream spots.",
    tags: "forest mushroom nature explorer scout green camping",
    caption: "Found one mushroom. Made it his whole personality."
  },
  {
    id: "noodle-break", name: "Noodle Break", crew: "Night crew", color: "#a0dcca",
    alt: "A relaxed orange ant lifts noodles from a takeaway cup with chopsticks.",
    tags: "ramen lunch food noodles hungry mint takeaway",
    caption: "Went out for a quick bite. The meeting ended an hour ago."
  },
  {
    id: "flash-mob", name: "Flash Mob", crew: "Day crew", color: "#f4b2bc",
    alt: "A yellow-vested ant holds a black camera with a bright pink flash.",
    tags: "photo photographer camera press flash pink",
    caption: "One blurry photo and suddenly he’s the press."
  },
  {
    id: "moon-mail", name: "Moon Mail", crew: "Wildcards", color: "#acc4eb",
    alt: "An ant in a lilac space jacket holds up a sealed envelope against a periwinkle sky.",
    tags: "space astronaut planet stars post letter courier moon mail",
    caption: "Same-day delivery. Different planet."
  },
  {
    id: "breadwinner", name: "Breadwinner", crew: "Day crew", color: "#f4d880",
    alt: "A flour-dusted orange ant in a navy apron proudly cradles a baguette.",
    tags: "baker bakery bread baguette crumbs lunch yellow",
    caption: "Paid entirely in crumbs."
  },
  {
    id: "high-score", name: "High Score", crew: "Night crew", color: "#8ad6d2",
    alt: "An ant in a magenta tracksuit concentrates on a mint handheld game console.",
    tags: "arcade games gaming gamer handheld console high score",
    caption: "Said “last game” four games ago."
  },
  {
    id: "moth-hour", name: "Moth Hour", crew: "Night crew", color: "#ddb4ce",
    alt: "A moth flutters beside a glowing camping lantern held by an orange ant in a dark jacket.",
    tags: "lantern moth lamp bugs night camping light",
    caption: "Left one light on. Now he’s hosting."
  },
  {
    id: "static-cling", name: "Static Cling", crew: "Wildcards", color: "#cfe081",
    alt: "An ant with a screwdriver tucked beside an earpiece carries a tiny television full of static.",
    tags: "tv analogue television repair tech mechanic static retro",
    caption: "Gets every channel except the one you want."
  },
  {
    id: "cloud-nine", name: "Cloud Nine", crew: "Wildcards", color: "#a5cdec",
    alt: "A sleepy ant in blue polka-dot pajamas hugs a cloud-shaped pillow.",
    tags: "sleep sleepy cloud pillow pajamas dreaming bed",
    caption: "Read your message. Went back to sleep."
  }
];

const byId = (id) => document.getElementById(id);
const imagePath = (ant) => "./art/" + ant.id + ".png";
const thumbPath = (ant) => "./art/thumbs/" + ant.id + ".jpg";
const filters = Array.from(document.querySelectorAll(".filter"));
const search = byId("search");
const count = byId("collection-count");
const grid = byId("card-grid");
const cardTemplate = byId("ant-card-template");
const dialog = byId("portrait-dialog");
const help = byId("copy-help");
const toast = byId("toast");
const copyButton = byId("copy-portrait");
const cards = new Map();
const feedbackTimers = new WeakMap();
let crew = "all";
let visibleAnts = ants;
let previewList = ants;
let currentAnt = null;
let lastRandom = null;
let toastTimer;

function resetCopyButton(button) {
  clearTimeout(feedbackTimers.get(button));
  button.classList.remove("copied");
  button.querySelector("use").setAttribute("href", "#i-copy");
  button.querySelector("span").textContent = button === copyButton ? "Copy image" : "Copy";
}

function copied(button, ant) {
  if (button === copyButton && currentAnt !== ant) return;
  resetCopyButton(button);
  button.classList.add("copied");
  button.querySelector("use").setAttribute("href", "#i-check");
  button.querySelector("span").textContent = "Copied!";
  feedbackTimers.set(button, setTimeout(() => resetCopyButton(button), 2200));
  if (!dialog.open) {
    clearTimeout(toastTimer);
    toast.textContent = ant.name + " copied to your clipboard.";
    toast.classList.add("visible");
    toastTimer = setTimeout(() => { toast.classList.remove("visible"); }, 2400);
  }
}

async function loadPNG(ant) {
  const response = await fetch(imagePath(ant));
  if (!response.ok) throw new Error("Portrait unavailable");
  return new Blob([await response.arrayBuffer()], {type: "image/png"});
}

async function copyImage(ant, button) {
  try {
    if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error("Clipboard unavailable");
    // Give Safari the clipboard request during the tap, while the PNG is being fetched.
    const item = new ClipboardItem({"image/png": loadPNG(ant)});
    await navigator.clipboard.write([item]);
    if (dialog.open && currentAnt === ant) help.hidden = true;
    copied(button, ant);
  } catch {
    if (!dialog.open || currentAnt !== ant) openPortrait(ant, visibleAnts.includes(ant) ? visibleAnts : ants);
    help.textContent = matchMedia("(pointer: coarse)").matches
      ? "To copy on this device, touch and hold the portrait and choose Copy. You can also download the PNG."
      : "To copy here, right-click the portrait and choose Copy image. You can also download the PNG.";
    help.hidden = false;
  }
}

function buildCard(ant, index) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);
  const open = card.querySelector(".art-button");
  const thumbnail = open.querySelector("img");
  const copy = card.querySelector(".card-copy");
  const save = card.querySelector(".card-save");
  card.dataset.ant = ant.id;
  card.style.setProperty("--tile-color", ant.color);
  open.setAttribute("aria-label", "Preview " + ant.name);
  open.addEventListener("click", () => openPortrait(ant, visibleAnts));
  thumbnail.loading = index < 4 ? "eager" : "lazy";
  thumbnail.alt = ant.alt;
  thumbnail.src = thumbPath(ant);
  card.querySelector(".card-title").textContent = ant.name;
  card.querySelector(".card-crew").textContent = ant.crew;
  copy.setAttribute("aria-label", "Copy " + ant.name + " image");
  copy.addEventListener("click", () => copyImage(ant, copy));
  save.href = imagePath(ant);
  save.download = "ants-" + ant.id + ".png";
  save.setAttribute("aria-label", "Download " + ant.name + " PNG");
  cards.set(ant.id, card);
  return card;
}

function filterGallery() {
  const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  visibleAnts = ants.filter((ant) => {
    const words = [ant.name, ant.crew, ant.tags].join(" ").toLowerCase();
    return (crew === "all" || ant.crew === crew) && terms.every((term) => words.includes(term));
  });
  const matches = new Set(visibleAnts.map((ant) => ant.id));
  for (const [id, card] of cards) card.hidden = !matches.has(id);
  filters.forEach((filter) => filter.setAttribute("aria-pressed", String(filter.dataset.crew === crew)));
  count.textContent = matches.size === ants.length ? ants.length + " PFPs" : matches.size + " of " + ants.length;
  byId("results-status").textContent = matches.size + (matches.size === 1 ? " portrait" : " portraits") + " shown.";
  byId("empty-state").hidden = matches.size !== 0;
}

function displayPortrait(ant) {
  currentAnt = ant;
  byId("portrait-image").src = imagePath(ant);
  byId("portrait-image").alt = ant.alt;
  byId("portrait-crew").textContent = ant.crew;
  byId("portrait-title").textContent = ant.name;
  byId("portrait-caption").textContent = ant.caption;
  byId("save-portrait").href = imagePath(ant);
  byId("save-portrait").download = "ants-" + ant.id + ".png";
  byId("portrait-position").textContent = (previewList.indexOf(ant) + 1) + " / " + previewList.length;
  byId("previous-ant").disabled = previewList.length < 2;
  byId("next-ant").disabled = previewList.length < 2;
  dialog.style.setProperty("--stage-color", ant.color);
  help.hidden = true;
  resetCopyButton(copyButton);
}

function openPortrait(ant, list, updateAddress = true) {
  const alreadyOpen = dialog.open;
  previewList = list.includes(ant) ? list : ants;
  displayPortrait(ant);
  if (!alreadyOpen) {
    dialog.showModal();
    document.body.classList.add("dialog-open");
  }
  if (!updateAddress) return;
  const target = "#ant/" + ant.id;
  if (alreadyOpen) {
    history.replaceState(history.state, "", target);
  } else {
    history.pushState({antsPreview: true}, "", target);
  }
}

function syncAddress() {
  const ant = ants.find((item) => location.hash === "#ant/" + item.id);
  if (ant) {
    openPortrait(ant, dialog.open ? previewList : ants, false);
  } else if (dialog.open) {
    dialog.close();
  }
}

function closePortrait() {
  if (history.state?.antsPreview) {
    history.back();
    return;
  }
  // A directly shared portrait can be closed without leaving the site.
  history.replaceState(null, "", "#archive");
  dialog.close();
  byId("archive").scrollIntoView({block: "start", behavior: "instant"});
}

function stepPortrait(offset) {
  if (!currentAnt || previewList.length < 2) return;
  const next = (previewList.indexOf(currentAnt) + offset + previewList.length) % previewList.length;
  openPortrait(previewList[next], previewList);
}

grid.append(...ants.map(buildCard));
filters.forEach((filter) => filter.addEventListener("click", () => {
  crew = filter.dataset.crew;
  filterGallery();
}));
search.addEventListener("input", filterGallery);
byId("reset-filters").addEventListener("click", () => {
  crew = "all";
  search.value = "";
  filterGallery();
  search.focus();
});
byId("random-ant").addEventListener("click", () => {
  const choices = ants.filter((ant) => ant !== lastRandom);
  lastRandom = choices[Math.floor(Math.random() * choices.length)];
  openPortrait(lastRandom, ants);
});
byId("close-portrait").addEventListener("click", closePortrait);
copyButton.addEventListener("click", () => { if (currentAnt) copyImage(currentAnt, copyButton); });
byId("previous-ant").addEventListener("click", () => stepPortrait(-1));
byId("next-ant").addEventListener("click", () => stepPortrait(1));
dialog.addEventListener("cancel", (event) => { event.preventDefault(); closePortrait(); });
dialog.addEventListener("click", (event) => { if (event.target === dialog) closePortrait(); });
dialog.addEventListener("close", () => {
  currentAnt = null;
  document.body.classList.remove("dialog-open");
});
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    stepPortrait(event.key === "ArrowLeft" ? -1 : 1);
  }
});
window.addEventListener("hashchange", syncAddress);
filterGallery();
syncAddress();
