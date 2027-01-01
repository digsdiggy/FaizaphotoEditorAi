// FAIZA — LOAD OPENCV
/*const opencvScript = document.createElement("script");

opencvScript.src =
  "https://cdn.jsdelivr.net/gh/digsdiggy/FaizaphotoEditorAi@main/libraries/opencv.js";

opencvScript.onload = () => {
  console.log(
    "FAIZA AI: OpenCV script downloaded. Checking runtime..."
  );
};

opencvScript.onerror = () => {
  console.error(
    "FAIZA AI: OpenCV script failed to download."
  );
};

document.head.appendChild(opencvScript);
console.log("FAIZA AI: OpenCV loader added to page.");
*/
const canvas = document.getElementById("photoCanvas");
// Select the photo as an editable layer.
const textLayer = document.getElementById("textLayer");
textLayer.addEventListener("click", event => {
  if (!imageLoaded) return;

  // Only select the photo when clicking empty overlay space.
  if (event.target !== textLayer) return;

  selectedLayer = "photo";
  selectedCreativeId = null;
  selectedTextId = null;
  selectedShapeId = null;

  document.querySelectorAll(
    ".text-box, .shape-box, .creative-box"
  ).forEach(box => {
    box.classList.remove("selected");
  });
});
const ctx = canvas.getContext("2d", { willReadFrequently: true });

const source = document.createElement("canvas");
const sourceCtx = source.getContext("2d", { willReadFrequently: true });
// Stores the fully edited photograph for layer rendering.
const processedPhoto = document.createElement("canvas");
const processedPhotoCtx = processedPhoto.getContext("2d");

const original = document.createElement("canvas");
const originalCtx = original.getContext("2d");

const upload = document.getElementById("upload");
const uploadScreen = document.getElementById("uploadScreen");

let imageLoaded = false;
let activeFilter = "original";
let history = [];
let future = [];
let isComparing = false;
// TEXT STUDIO DATA
// TEXT STUDIO DATA
let textItems = [];
let selectedTextId = null;
let nextTextId = 1;
let includeTextInRender = false;


const canvasWrap = document.getElementById("canvasWrap");

const defaults = {
  brightness: 100,
  contrast: 100,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  saturation: 100,
  warmth: 0,
  tint: 0,
  fade: 0,
  softening: 0,
  vignette: 0,
  glow: 0,
  brushSize: 30
};

let settings = { ...defaults };

const $ = id => document.getElementById(id);

function cloneCanvas(input) {
  const copy = document.createElement("canvas");
  copy.width = input.width;
  copy.height = input.height;
  copy.getContext("2d").drawImage(input, 0, 0);
  return copy;
}


function snapshot() {
  if (!imageLoaded) return;

  history.push({
    image: cloneCanvas(source),
    settings: { ...settings },
    manualSettings: { ...manualSettings },
    filter: activeFilter,
    filterStrength: filterStrength
  });

  if (history.length > 20) history.shift();

  future = [];
}



function restoreState(item) {
  source.width = item.image.width;
  source.height = item.image.height;
  sourceCtx.drawImage(item.image, 0, 0);

  settings = { ...item.settings };
  manualSettings = item.manualSettings
    ? { ...item.manualSettings }
    : { ...defaults };

  activeFilter = item.filter || "original";
filterStrength = item.filterStrength ?? 100;
  syncControls();
  render();
}



function undo() {
  if (!history.length) return;

  future.push({
    image: cloneCanvas(source),
    settings: { ...settings },
    manualSettings: { ...manualSettings },
    filter: activeFilter,
filterStrength: filterStrength
  });

  restoreState(history.pop());
}



function redo() {
  if (!future.length) return;

  history.push({
    image: cloneCanvas(source),
    settings: { ...settings },
    manualSettings: { ...manualSettings },
   filter: activeFilter,
filterStrength: filterStrength
  });

  restoreState(future.pop());
}


$("undo").onclick = undo;
$("redo").onclick = redo;

// PHOTO UPLOAD

upload.addEventListener("change", e => {
  const file = e.target.files[0];

  if (!file || !file.type.startsWith("image/")) return;

  const reader = new FileReader();

  reader.onload = event => {
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(
        2400 / img.width,
        2400 / img.height,
        1
      );

      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      source.width = width;
      source.height = height;

      original.width = width;
      original.height = height;
      // Reset the photo layer for the newly uploaded image.
photoLayer.x = 0;
photoLayer.y = 0;
photoLayer.width = width;
photoLayer.height = height;

      sourceCtx.drawImage(img, 0, 0, width, height);
      originalCtx.drawImage(img, 0, 0, width, height);

      settings = { ...defaults };
manualSettings = { ...defaults };
activeFilter = "original";
      filterStrength = 100;
$("filterStrength").value = 100;
$("filterStrengthOut").textContent = "100%";
      history = [];
      future = [];

      imageLoaded = true;
      generateFilterThumbnails();

      canvas.width = width;
      canvas.height = height;
      canvas.style.display = "block";
syncTextLayer();
      uploadScreen.style.display = "none";

      $("imageStatus").textContent = "IMAGE LOADED";
      $("hint").textContent = "Your editing workspace is ready.";

      syncControls();
      render();
    };

    img.onerror = () => alert("Unable to load this image.");

    img.src = event.target.result;
  };

  reader.readAsDataURL(file);
});

// SETTINGS AND CONTROLS

const settingIds = Object.keys(defaults);

function syncControls() {
  settingIds.forEach(id => {
    const element = $(id);
    if (!element) return;

    element.value = settings[id];

    const output = $(id + "Out");
    if (output) output.textContent = settings[id];
  });

  const filterStrengthSlider = $("filterStrength");
  const filterStrengthOut = $("filterStrengthOut");

  if (filterStrengthSlider) {
    filterStrengthSlider.value = filterStrength;
  }

  if (filterStrengthOut) {
    filterStrengthOut.textContent = filterStrength + "%";
  }

  document.querySelectorAll(".filter").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.filter === activeFilter
    );
  });
}
//////////////
const filterStrengthSlider = $("filterStrength");
const filterStrengthOut = $("filterStrengthOut");
const resetFilterButton = $("resetFilter");

function applySelectedFilter() {
  if (!imageLoaded) return;

  settings = { ...manualSettings };

  const filterSettings = presets[activeFilter] || {};
  const strength = filterStrength / 100;

  Object.keys(filterSettings).forEach(key => {
    settings[key] = manualSettings[key] +
      (filterSettings[key] - defaults[key]) * strength;
  });

  syncControls();
  render();
}

document.querySelectorAll(".filter").forEach(button => {
  button.onclick = () => {
    if (!imageLoaded) return;

    snapshot();
    activeFilter = button.dataset.filter;
    applySelectedFilter();
  };
});

filterStrengthSlider.addEventListener("pointerdown", () => {
  if (imageLoaded) snapshot();
});

filterStrengthSlider.addEventListener("input", () => {
  filterStrength = Number(filterStrengthSlider.value);
  filterStrengthOut.textContent = filterStrength + "%";
  applySelectedFilter();
});

resetFilterButton.addEventListener("click", () => {
  if (!imageLoaded) return;

  snapshot();

  activeFilter = "original";
  filterStrength = 100;

  filterStrengthSlider.value = 100;
  filterStrengthOut.textContent = "100%";

  applySelectedFilter();
});
/////////
settingIds.forEach(id => {
  const element = $(id);

  if (!element) return;

  element.addEventListener("pointerdown", snapshot);

  element.addEventListener("input", () => {
    manualSettings[id] = Number(element.value);

const filterValue = presets[activeFilter]?.[id];

settings[id] = filterValue === undefined
  ? manualSettings[id]
  : manualSettings[id] + (filterValue - defaults[id]);

    const output = $(id + "Out");
    if (output) output.textContent = element.value;

    render();
  });
});

// EDITING TABS

document.querySelectorAll(".tab").forEach(tab => {
  tab.onclick = () => {

    document.querySelectorAll(".tab").forEach(item => {
      item.classList.remove("active");
    });

    document.querySelectorAll(".tool-content").forEach(content => {
      content.classList.add("hidden");
      content.classList.remove("active");
    });

    const panel = $(tab.dataset.tab);

    if (!panel) {
      console.error("FAIZA: Panel not found:", tab.dataset.tab);
      return;
    }

    tab.classList.add("active");
    panel.classList.remove("hidden");
    panel.classList.add("active");
  };
});


// FILTER PRESETS
let filterStrength = 100;

const presets = {
  original: {},

  // NATURAL
  pure:       { brightness: 104, contrast: 112, saturation: 115, sharpness: 25 },
  essence:    { brightness: 108, contrast: 108, saturation: 125, warmth: 12 },
  clarity:    { contrast: 128, saturation: 118, sharpness: 45 },
  bloom:      { brightness: 115, contrast: 88, saturation: 120, glow: 35 },
  true:       { brightness: 103, contrast: 110, saturation: 108 },
  radiance:   { brightness: 118, contrast: 112, saturation: 130, glow: 40 },

  // WARM
  golden:     { brightness: 112, contrast: 118, saturation: 140, warmth: 48 },
  honey:      { brightness: 110, contrast: 108, saturation: 130, warmth: 38, tint: 12 },
  sunset:     { brightness: 106, contrast: 125, saturation: 145, warmth: 55, tint: 18 },
  amber:      { contrast: 120, saturation: 125, warmth: 60, fade: 8 },
  sunkiss:    { brightness: 120, contrast: 105, saturation: 135, warmth: 42, glow: 28 },
  sol:        { brightness: 115, contrast: 120, saturation: 125, warmth: 32 },

  // COOL
  arctic:     { brightness: 112, contrast: 125, saturation: 105, warmth: -55, tint: -12 },
  frost:      { brightness: 120, contrast: 112, saturation: 90, warmth: -42, tint: -20 },
  ocean:      { contrast: 125, saturation: 130, warmth: -35, tint: -35 },
  azure:      { brightness: 108, contrast: 120, saturation: 145, warmth: -48, tint: -18 },
  slate:      { contrast: 135, saturation: 65, warmth: -25, fade: 18 },
  glacier:    { brightness: 125, contrast: 125, saturation: 105, warmth: -65, tint: -25 },

  // SOFT
  velvet:     { brightness: 112, contrast: 82, saturation: 112, softening: 45 },
  petal:      { brightness: 118, contrast: 88, saturation: 120, warmth: 22, tint: 30, softening: 30 },
  blush:      { brightness: 115, contrast: 85, saturation: 125, warmth: 30, tint: 42, softening: 22 },
  cloud:      { brightness: 128, contrast: 75, saturation: 95, fade: 25, softening: 40 },
  serenity:   { brightness: 115, contrast: 88, saturation: 90, warmth: -18, softening: 25 },
  whisper:    { brightness: 122, contrast: 78, saturation: 82, fade: 32, softening: 50 },

  // VINTAGE
  nostalgia:  { contrast: 85, saturation: 72, warmth: 38, fade: 35, vignette: 22 },
  heritage:   { contrast: 125, saturation: 82, warmth: 28, fade: 18, vignette: 15 },
  retro:      { contrast: 92, saturation: 78, warmth: 42, fade: 28 },
  faded:      { contrast: 75, saturation: 60, fade: 55 },
  analog:     { contrast: 135, saturation: 90, warmth: 25, fade: 15, vignette: 35 },
  timeless:   { contrast: 112, saturation: 78, warmth: 20, fade: 25, vignette: 28 },

  // MONO
  classic:    { saturation: 0, contrast: 115 },
  noir:       { saturation: 0, contrast: 165, shadows: -30, vignette: 45 },
  silver:     { saturation: 0, contrast: 90, brightness: 118 },
  eclipse:    { saturation: 0, contrast: 185, shadows: -45, vignette: 55 },
  ink:        { saturation: 0, contrast: 195, brightness: 92 },
  editorial:  { saturation: 0, contrast: 140, brightness: 108, fade: 18 }
};
//////////
function generateFilterThumbnails() {
  if (!imageLoaded) return;

  document.querySelectorAll(".filter").forEach(button => {
    const thumb = button.querySelector(".filter-thumb");
    if (!thumb) return;

    const preset = presets[button.dataset.filter] || {};

    const preview = document.createElement("canvas");
    preview.width = 100;
    preview.height = 65;

    const pctx = preview.getContext("2d", {
      willReadFrequently: true
    });

    // Always display the full-strength filter.
    pctx.filter =
      `brightness(${(preset.brightness ?? 100) / 100}) ` +
      `contrast(${(preset.contrast ?? 100) / 100}) ` +
      `saturate(${(preset.saturation ?? 100) / 100})`;

    pctx.drawImage(source, 0, 0, 100, 65);
    pctx.filter = "none";

    // Colour grading.
    const imageData = pctx.getImageData(0, 0, 100, 65);
    const pixels = imageData.data;

    const warmth = preset.warmth || 0;
    const tint = preset.tint || 0;
    const fade = (preset.fade || 0) / 100;
    const shadows = preset.shadows || 0;
    const highlights = preset.highlights || 0;

    for (let i = 0; i < pixels.length; i += 4) {
      let r = pixels[i];
      let g = pixels[i + 1];
      let b = pixels[i + 2];

      r += warmth * 0.85 + tint * 0.6;
      g += tint * 0.2;
      b -= warmth * 0.85 - tint * 0.6;

      const light = (r + g + b) / 3;

      if (light < 128) {
        const amount = (128 - light) / 128;
        r += shadows * amount;
        g += shadows * amount;
        b += shadows * amount;
      } else {
        const amount = (light - 128) / 127;
        r += highlights * amount;
        g += highlights * amount;
        b += highlights * amount;
      }

      r = r * (1 - fade) + 128 * fade;
      g = g * (1 - fade) + 128 * fade;
      b = b * (1 - fade) + 128 * fade;

      pixels[i] = Math.max(0, Math.min(255, r));
      pixels[i + 1] = Math.max(0, Math.min(255, g));
      pixels[i + 2] = Math.max(0, Math.min(255, b));
    }

    pctx.putImageData(imageData, 0, 0);

    // Softening.
    const softening = preset.softening || 0;

    if (softening > 0) {
      const blurred = document.createElement("canvas");
      blurred.width = 100;
      blurred.height = 65;

      const bctx = blurred.getContext("2d");
      bctx.filter = `blur(${softening / 25}px)`;
      bctx.drawImage(preview, 0, 0);

      pctx.globalAlpha = Math.min(0.7, softening / 100);
      pctx.drawImage(blurred, 0, 0);
      pctx.globalAlpha = 1;
      pctx.filter = "none";
    }

    // Glow.
    const glow = preset.glow || 0;

    if (glow > 0) {
      const glowCanvas = document.createElement("canvas");
      glowCanvas.width = 100;
      glowCanvas.height = 65;

      const gctx = glowCanvas.getContext("2d");
      gctx.filter = "blur(5px) brightness(1.4)";
      gctx.drawImage(preview, 0, 0);

      pctx.globalCompositeOperation = "screen";
      pctx.globalAlpha = Math.min(0.45, glow / 100);
      pctx.drawImage(glowCanvas, 0, 0);
      pctx.globalAlpha = 1;
      pctx.globalCompositeOperation = "source-over";
      pctx.filter = "none";
    }

    // Vignette.
    if (preset.vignette > 0) {
      const gradient = pctx.createRadialGradient(
        50, 32, 10,
        50, 32, 55
      );

      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(
        1,
        `rgba(0,0,0,${preset.vignette / 100})`
      );

      pctx.fillStyle = gradient;
      pctx.fillRect(0, 0, 100, 65);
    }

    const thumbCtx = thumb.getContext("2d");
    thumbCtx.clearRect(0, 0, 100, 65);
    thumbCtx.drawImage(preview, 0, 0);
  });
}
///////////////:

// Keep manual adjustments separate from filter effects.
let manualSettings = { ...defaults };

// PIXEL PROCESSING

function clamp(value) {
  return Math.max(0, Math.min(255, value));
}

function render() {
  if (!imageLoaded || isComparing) return;

  const w = source.width;
  const h = source.height;

  canvas.width = w;
  canvas.height = h;
  ctx.clearRect(0, 0, w, h);

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;

  const workCtx = work.getContext("2d", {
    willReadFrequently: true
  });

  const brightness = settings.brightness / 100;
  const contrast = settings.contrast / 100;
  const saturation = settings.saturation / 100;

  workCtx.filter =
    `brightness(${brightness}) ` +
    `contrast(${contrast}) ` +
    `saturate(${saturation})`;

  workCtx.drawImage(source, 0, 0);

  workCtx.filter = "none";

  let pixels = workCtx.getImageData(0, 0, w, h);
  const data = pixels.data;

  // Unsharp mask reference image
  let blurred = null;

  if (settings.sharpness > 0) {
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;

    const tctx = temp.getContext("2d", {
      willReadFrequently: true
    });

    tctx.filter = "blur(2px)";
    tctx.drawImage(work, 0, 0);
    tctx.filter = "none";

    blurred = tctx.getImageData(0, 0, w, h).data;
  }

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const luminance = (r + g + b) / 3;

    // Highlights and shadows
    const shadowAmount =
      Math.max(0, 128 - luminance) / 128;

    const highlightAmount =
      Math.max(0, luminance - 128) / 127;

    const adjustment =
      settings.shadows * shadowAmount * 0.45 +
      settings.highlights * highlightAmount * 0.45;

    r += adjustment;
    g += adjustment;
    b += adjustment;

    // Temperature and tint
    r += settings.warmth * 0.65;
    b -= settings.warmth * 0.65;

    g += settings.tint * 0.45;
    r -= settings.tint * 0.15;

    // Unsharp mask
    if (blurred) {
      const amount = settings.sharpness / 100;

      r += (r - blurred[i]) * amount;
      g += (g - blurred[i + 1]) * amount;
      b += (b - blurred[i + 2]) * amount;
    }

    // Fade
    const fade = settings.fade / 100;

    r = r * (1 - fade) + 128 * fade;
    g = g * (1 - fade) + 128 * fade;
    b = b * (1 - fade) + 128 * fade;

    data[i] = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(b);
  }

  workCtx.putImageData(pixels, 0, 0);

  // Softening blend
  if (settings.softening > 0) {
    const soft = document.createElement("canvas");
    soft.width = w;
    soft.height = h;

    const sctx = soft.getContext("2d");

    sctx.filter = "blur(2px)";
    sctx.drawImage(work, 0, 0);

    workCtx.globalAlpha = settings.softening / 150;
    workCtx.drawImage(soft, 0, 0);
    workCtx.globalAlpha = 1;
    workCtx.filter = "none";
  }

// Save the fully adjusted photo before adding visual effects.
processedPhoto.width = w;
processedPhoto.height = h;

processedPhotoCtx.clearRect(0, 0, w, h);
processedPhotoCtx.drawImage(work, 0, 0);

// Initialise the photo's position and size.
if (!photoLayer.width) photoLayer.width = w;
if (!photoLayer.height) photoLayer.height = h;
  
  // Glow effect
  if (settings.glow > 0) {
    const glow = document.createElement("canvas");
    glow.width = w;
    glow.height = h;

    const gctx = glow.getContext("2d");

    gctx.filter = "blur(12px)";
    gctx.drawImage(work, 0, 0);

    processedPhotoCtx.save();
processedPhotoCtx.globalCompositeOperation = "screen";
processedPhotoCtx.globalAlpha = settings.glow / 300;
processedPhotoCtx.drawImage(glow, 0, 0);
processedPhotoCtx.restore();
  }

   // Vignette
  if (settings.vignette > 0) {
    const gradient = processedPhotoCtx.createRadialGradient(
      w / 2, h / 2, Math.min(w, h) * 0.2,
      w / 2, h / 2, Math.max(w, h) * 0.72
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(
      1,
      `rgba(0,0,0,${settings.vignette / 100})`
    );

    processedPhotoCtx.fillStyle = gradient;
    processedPhotoCtx.fillRect(0, 0, w, h);
  }
  
// Draw the complete edited photo at its layer position.
// Draw photo, text, shapes and decorations in shared order.
drawSharedLayers();
 
  
}
////////////////////////////////////////////////////////////////////////////
function drawPhotoLayer() {
  if (!imageLoaded) return;

  const w = source.width;
  const h = source.height;

  if (!photoLayer.width) photoLayer.width = w;
  if (!photoLayer.height) photoLayer.height = h;

  ctx.drawImage(
    source,
    photoLayer.x,
    photoLayer.y,
    photoLayer.width,
    photoLayer.height
  );
}
//////////////////////////////////////////////////////////////////////////////////////
// TEXT STUDIO


// TEXT AND SHAPES STUDIO

let shapeItems = [];
let selectedShapeId = null;
let nextShapeId = 1;

// CREATIVE STUDIO DATA

let creativeItems = [];
let selectedCreativeId = null;
let nextCreativeId = 1;
// Shared layer order for all canvas objects.
let layerOrder = [];
let selectedLayer = null;

// Photo position and size within the canvas.
let photoLayer = {
  x: 0,
  y: 0,
  width: 0,
  height: 0
};
// Keep the shared layer list in sync with editor objects.
function syncLayerOrder() {
  const available = [];

  if (imageLoaded) available.push("photo");

  textItems.forEach(item => {
    available.push("text-" + item.id);
  });

  shapeItems.forEach(item => {
    available.push("shape-" + item.id);
  });

  creativeItems.forEach(item => {
    available.push("creative-" + item.id);
  });

  // Preserve existing positions and add any new objects at the front.
  layerOrder = layerOrder.filter(key => available.includes(key));

  available.forEach(key => {
    if (!layerOrder.includes(key)) {
      layerOrder.push(key);
    }
  });
}

// Move any selected object within the shared layer order.
function moveLayerPosition(direction) {
  if (!selectedLayer) {
    alert("Please select an object first.");
    return;
  }

  syncLayerOrder();

  const index = layerOrder.indexOf(selectedLayer);

  if (index === -1) return;

  const item = layerOrder.splice(index, 1)[0];

  if (direction === "forward") {
    layerOrder.splice(Math.min(index + 1, layerOrder.length), 0, item);
  } else if (direction === "backward") {
    layerOrder.splice(Math.max(index - 1, 0), 0, item);
  } else if (direction === "front") {
    layerOrder.push(item);
  } else if (direction === "back") {
    layerOrder.unshift(item);
  }

  render();
  syncTextLayer();
}

function makeCreativeSvg(svg) {
  return "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(svg);
}

const creativeStickerAssets = [
  {
    name: "Pink Rose",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <defs>
          <radialGradient id="r">
            <stop stop-color="#ffb5c5"/>
            <stop offset="1" stop-color="#d93669"/>
          </radialGradient>
        </defs>
        <path d="M100 105 Q55 150 75 190 Q100 165 110 130"
          fill="#43834d"/>
        <path d="M100 135 Q145 100 150 145 Q125 160 100 135"
          fill="#65a85e"/>
        <g fill="url(#r)" stroke="#a92d59" stroke-width="3">
          <ellipse cx="100" cy="72" rx="28" ry="48"/>
          <ellipse cx="100" cy="72" rx="28" ry="48" transform="rotate(60 100 100)"/>
          <ellipse cx="100" cy="72" rx="28" ry="48" transform="rotate(120 100 100)"/>
          <ellipse cx="100" cy="72" rx="28" ry="48" transform="rotate(180 100 100)"/>
          <ellipse cx="100" cy="72" rx="28" ry="48" transform="rotate(240 100 100)"/>
          <ellipse cx="100" cy="72" rx="28" ry="48" transform="rotate(300 100 100)"/>
        </g>
        <circle cx="100" cy="100" r="23" fill="#f6bd58"/>
        <path d="M88 100 Q100 80 112 100 Q100 120 88 100"
          fill="#e68a36"/>
      </svg>
    `)
  },
  {
    name: "Pink Butterfly",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <g stroke="#59304d" stroke-width="5" stroke-linejoin="round">
          <path d="M96 92 Q25 5 24 80 Q20 135 91 108 Z"
            fill="#ff91bd"/>
          <path d="M104 92 Q175 5 176 80 Q180 135 109 108 Z"
            fill="#ff91bd"/>
          <path d="M94 108 Q30 105 58 175 Q95 170 100 119 Z"
            fill="#f5b2d1"/>
          <path d="M106 108 Q170 105 142 175 Q105 170 100 119 Z"
            fill="#f5b2d1"/>
          <path d="M100 62 Q88 35 75 35 M100 62 Q112 35 125 35"
            fill="none"/>
          <ellipse cx="100" cy="108" rx="7" ry="36" fill="#59304d"/>
        </g>
        <circle cx="55" cy="80" r="9" fill="#fff1f7"/>
        <circle cx="145" cy="80" r="9" fill="#fff1f7"/>
      </svg>
    `)
  },
  {
    name: "Golden Star",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M100 10 L124 72 L190 76 L139 119 L155 185
          L100 148 L45 185 L61 119 L10 76 L76 72 Z"
          fill="#ffd45c" stroke="#bd8125" stroke-width="7"
          stroke-linejoin="round"/>
        <path d="M100 35 L112 80 L160 84 L123 111
          L135 158 L100 132 L65 158 L77 111 L40 84 L88 80 Z"
          fill="#fff0a8" opacity=".65"/>
      </svg>
    `)
  },
  {
    name: "Pink Heart",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M100 175 C80 150 18 111 18 65
          C18 12 82 8 100 53 C118 8 182 12 182 65
          C182 111 120 150 100 175 Z"
          fill="#f47da9" stroke="#c94375" stroke-width="7"/>
        <path d="M49 54 Q58 28 82 43"
          fill="none" stroke="#ffd8e7" stroke-width="9"
          stroke-linecap="round"/>
      </svg>
    `)
  }

  ,
  {
    name: "Lavender Bow",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M92 90 Q25 15 20 65 Q15 115 92 108 Z"
          fill="#c5a2e8" stroke="#815ca7" stroke-width="6"/>
        <path d="M108 90 Q175 15 180 65 Q185 115 108 108 Z"
          fill="#c5a2e8" stroke="#815ca7" stroke-width="6"/>
        <path d="M92 105 L70 180 L105 145 L130 180 L108 105"
          fill="#a982d1" stroke="#815ca7" stroke-width="5"/>
        <circle cx="100" cy="96" r="18" fill="#f6d8ef" stroke="#815ca7" stroke-width="5"/>
      </svg>
    `)
  },
  {
    name: "Daisy Flower",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <g fill="#fffaf0" stroke="#e8d8bc" stroke-width="3">
          <ellipse cx="100" cy="43" rx="19" ry="37"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(45 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(90 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(135 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(180 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(225 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(270 100 100)"/>
          <ellipse cx="100" cy="43" rx="19" ry="37" transform="rotate(315 100 100)"/>
        </g>
        <circle cx="100" cy="100" r="25" fill="#f5c94e"/>
      </svg>
    `)
  },
  {
    name: "Mint Leaf",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M25 165 Q20 35 175 25 Q180 155 25 165 Z"
          fill="#91bd91" stroke="#477e59" stroke-width="7"/>
        <path d="M25 165 Q95 95 175 25 M65 125 L55 75 M100 95 L95 45 M125 70 L160 75"
          fill="none" stroke="#477e59" stroke-width="5" stroke-linecap="round"/>
      </svg>
    `)
  },
  {
    name: "Pearl Crown",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M25 65 L65 110 L100 30 L135 110 L175 65 L160 160 L40 160 Z"
          fill="#f5cf72" stroke="#a77a35" stroke-width="7" stroke-linejoin="round"/>
        <path d="M43 140 H157" stroke="#fff0bd" stroke-width="7"/>
        <g fill="#fffaf0" stroke="#c8b18c" stroke-width="3">
          <circle cx="25" cy="55" r="12"/>
          <circle cx="100" cy="20" r="12"/>
          <circle cx="175" cy="55" r="12"/>
          <circle cx="65" cy="105" r="8"/>
          <circle cx="135" cy="105" r="8"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Blue Butterfly",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <g stroke="#355b8c" stroke-width="5">
          <path d="M95 95 Q20 10 25 85 Q25 125 92 112 Z" fill="#83c6ed"/>
          <path d="M105 95 Q180 10 175 85 Q175 125 108 112 Z" fill="#83c6ed"/>
          <path d="M95 112 Q30 105 60 170 Q95 170 100 120 Z" fill="#b4dcf2"/>
          <path d="M105 112 Q170 105 140 170 Q105 170 100 120 Z" fill="#b4dcf2"/>
          <path d="M100 70 Q80 35 70 40 M100 70 Q120 35 130 40"
            fill="none"/>
          <ellipse cx="100" cy="108" rx="7" ry="38" fill="#355b8c"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Golden Heart",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M100 175 C75 145 20 110 20 65 C20 15 80 10 100 50 C120 10 180 15 180 65 C180 110 125 145 100 175 Z"
          fill="#f5cc68" stroke="#b88732" stroke-width="7"/>
        <path d="M50 55 Q65 30 85 45" fill="none"
          stroke="#fff0bc" stroke-width="9" stroke-linecap="round"/>
      </svg>
    `)
  },
  {
    name: "Lavender Sprig",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <path d="M100 185 Q95 100 100 20" fill="none"
          stroke="#56845b" stroke-width="7"/>
        <path d="M100 145 Q45 105 45 135 Q65 160 100 145
          M100 120 Q150 80 155 110 Q135 140 100 120
          M100 95 Q50 55 48 85 Q70 110 100 95"
          fill="#8ebd83" stroke="#56845b" stroke-width="4"/>
        <g fill="#a98bd5" stroke="#775aa9" stroke-width="3">
          <ellipse cx="100" cy="25" rx="12" ry="20"/>
          <ellipse cx="82" cy="40" rx="12" ry="18"/>
          <ellipse cx="118" cy="45" rx="12" ry="18"/>
          <ellipse cx="84" cy="65" rx="12" ry="18"/>
          <ellipse cx="116" cy="70" rx="12" ry="18"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Sparkle Cluster",
    type: "sticker",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <g fill="#f5c95e" stroke="#bd8c36" stroke-width="3">
          <path d="M100 10 Q110 80 165 100 Q110 110 100 190 Q90 110 35 100 Q90 80 100 10 Z"/>
          <path d="M40 20 Q45 55 70 60 Q45 65 40 100 Q35 65 10 60 Q35 55 40 20 Z"/>
          <path d="M165 120 Q170 150 190 155 Q170 160 165 190 Q160 160 140 155 Q160 150 165 120 Z"/>
        </g>
      </svg>
      `)
  }
];


const creativeFloralFrameAssets = [
  {
    name: "Pink Rose Wreath",
    type: "floral-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <defs>
          <g id="rose">
            <circle r="20" fill="#d94e79"/>
            <path d="M-16 0 Q-18 -22 0 -17 Q18 -22 16 0 Q18 18 0 17 Q-18 18 -16 0"
              fill="#f18baa"/>
            <circle r="7" fill="#f8c45e"/>
          </g>
          <g id="leaf">
            <path d="M0 0 Q-35 -30 -40 0 Q-20 25 0 0"
              fill="#6c9c69" stroke="#47744e" stroke-width="3"/>
          </g>
        </defs>
        <g fill="none" stroke="#668c62" stroke-width="7">
          <rect x="34" y="34" width="332" height="432" rx="65"/>
          <path d="M60 90 Q90 40 130 60 M270 60 Q320 40 340 100
            M60 400 Q100 460 140 440 M260 440 Q320 460 340 400"/>
        </g>
        <g>
          <use href="#rose" transform="translate(55 60) scale(1.2)"/>
          <use href="#rose" transform="translate(345 60) scale(1.2)"/>
          <use href="#rose" transform="translate(55 440) scale(1.2)"/>
          <use href="#rose" transform="translate(345 440) scale(1.2)"/>
          <use href="#rose" transform="translate(200 35) scale(.85)"/>
          <use href="#rose" transform="translate(200 465) scale(.85)"/>
          <use href="#leaf" transform="translate(85 85) rotate(-35)"/>
          <use href="#leaf" transform="translate(315 85) rotate(145)"/>
          <use href="#leaf" transform="translate(85 415) rotate(35)"/>
          <use href="#leaf" transform="translate(315 415) rotate(-145)"/>
          <use href="#leaf" transform="translate(155 40) rotate(-20)"/>
          <use href="#leaf" transform="translate(245 40) rotate(200)"/>
          <use href="#leaf" transform="translate(155 460) rotate(20)"/>
          <use href="#leaf" transform="translate(245 460) rotate(160)"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Cream Blossom Frame",
    type: "floral-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="35" y="35" width="330" height="430" rx="25"
          fill="none" stroke="#c7a77b" stroke-width="5"/>
        <rect x="48" y="48" width="304" height="404" rx="18"
          fill="none" stroke="#ead6b7" stroke-width="3"/>
        <g fill="#fff4dc" stroke="#d8bd91" stroke-width="3">
          <g transform="translate(65 65)">
            <circle cy="-15" r="15"/><circle cx="15" r="15"/>
            <circle cy="15" r="15"/><circle cx="-15" r="15"/>
            <circle r="8" fill="#e7bd63"/>
          </g>
          <g transform="translate(335 65)">
            <circle cy="-15" r="15"/><circle cx="15" r="15"/>
            <circle cy="15" r="15"/><circle cx="-15" r="15"/>
            <circle r="8" fill="#e7bd63"/>
          </g>
          <g transform="translate(65 435)">
            <circle cy="-15" r="15"/><circle cx="15" r="15"/>
            <circle cy="15" r="15"/><circle cx="-15" r="15"/>
            <circle r="8" fill="#e7bd63"/>
          </g>
          <g transform="translate(335 435)">
            <circle cy="-15" r="15"/><circle cx="15" r="15"/>
            <circle cy="15" r="15"/><circle cx="-15" r="15"/>
            <circle r="8" fill="#e7bd63"/>
          </g>
        </g>
        <g fill="none" stroke="#78966d" stroke-width="5">
          <path d="M65 110 Q90 145 65 180 M335 110 Q310 145 335 180
            M65 390 Q90 355 65 320 M335 390 Q310 355 335 320"/>
        </g>
        <g fill="#8cad83">
          <ellipse cx="80" cy="140" rx="12" ry="23" transform="rotate(-35 80 140)"/>
          <ellipse cx="320" cy="140" rx="12" ry="23" transform="rotate(35 320 140)"/>
          <ellipse cx="80" cy="360" rx="12" ry="23" transform="rotate(35 80 360)"/>
          <ellipse cx="320" cy="360" rx="12" ry="23" transform="rotate(-35 320 360)"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Botanical Corner Frame",
    type: "floral-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="20" y="20" width="360" height="460" rx="12"
          fill="none" stroke="#b99b72" stroke-width="4"/>
        <g fill="none" stroke="#63875b" stroke-width="7" stroke-linecap="round">
          <path d="M25 150 Q80 100 105 25 M25 350 Q90 400 105 475
            M375 150 Q320 100 295 25 M375 350 Q310 400 295 475"/>
        </g>
        <g fill="#7fa779" stroke="#527b55" stroke-width="3">
          <ellipse cx="55" cy="100" rx="13" ry="28" transform="rotate(-45 55 100)"/>
          <ellipse cx="85" cy="65" rx="13" ry="28" transform="rotate(35 85 65)"/>
          <ellipse cx="55" cy="400" rx="13" ry="28" transform="rotate(45 55 400)"/>
          <ellipse cx="85" cy="435" rx="13" ry="28" transform="rotate(-35 85 435)"/>
          <ellipse cx="345" cy="100" rx="13" ry="28" transform="rotate(45 345 100)"/>
          <ellipse cx="315" cy="65" rx="13" ry="28" transform="rotate(-35 315 65)"/>
          <ellipse cx="345" cy="400" rx="13" ry="28" transform="rotate(-45 345 400)"/>
          <ellipse cx="315" cy="435" rx="13" ry="28" transform="rotate(35 315 435)"/>
        </g>
        <g fill="#d9859c" stroke="#a95773" stroke-width="3">
          <circle cx="42" cy="42" r="15"/><circle cx="358" cy="42" r="15"/>
          <circle cx="42" cy="458" r="15"/><circle cx="358" cy="458" r="15"/>
        </g>
        <g fill="#f4d48c">
          <circle cx="42" cy="42" r="6"/><circle cx="358" cy="42" r="6"/>
          <circle cx="42" cy="458" r="6"/><circle cx="358" cy="458" r="6"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Romantic Wildflower Frame",
    type: "floral-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="28" y="28" width="344" height="444" rx="40"
          fill="none" stroke="#d6b5a4" stroke-width="4"/>
        <g fill="none" stroke="#648d62" stroke-width="5">
          <path d="M45 130 Q90 55 160 45 M240 45 Q320 55 355 130
            M45 370 Q90 445 160 455 M240 455 Q320 445 355 370"/>
        </g>
        <g fill="#e8a0b7" stroke="#bd718e" stroke-width="3">
          <circle cx="70" cy="75" r="12"/><circle cx="95" cy="55" r="12"/>
          <circle cx="330" cy="75" r="12"/><circle cx="305" cy="55" r="12"/>
          <circle cx="70" cy="425" r="12"/><circle cx="95" cy="445" r="12"/>
          <circle cx="330" cy="425" r="12"/><circle cx="305" cy="445" r="12"/>
        </g>
        <g fill="#f6d78b">
          <circle cx="70" cy="75" r="4"/><circle cx="95" cy="55" r="4"/>
          <circle cx="330" cy="75" r="4"/><circle cx="305" cy="55" r="4"/>
          <circle cx="70" cy="425" r="4"/><circle cx="95" cy="445" r="4"/>
          <circle cx="330" cy="425" r="4"/><circle cx="305" cy="445" r="4"/>
        </g>
        <g fill="#8eb58a">
          <ellipse cx="125" cy="65" rx="9" ry="22" transform="rotate(55 125 65)"/>
          <ellipse cx="275" cy="65" rx="9" ry="22" transform="rotate(-55 275 65)"/>
          <ellipse cx="125" cy="435" rx="9" ry="22" transform="rotate(-55 125 435)"/>
          <ellipse cx="275" cy="435" rx="9" ry="22" transform="rotate(55 275 435)"/>
        </g>
      </svg>
    `)
  }
];


const creativeVintageFrameAssets = [
  {
    name: "Ornate Antique Gold",
    type: "vintage-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="20" y="20" width="360" height="460" rx="32"
          fill="none" stroke="#9b6d2d" stroke-width="20"/>
        <rect x="38" y="38" width="324" height="424" rx="22"
          fill="none" stroke="#f1d18a" stroke-width="9"/>
        <rect x="55" y="55" width="290" height="390" rx="16"
          fill="none" stroke="#b98a42" stroke-width="4"/>
        <g fill="#e8c16d" stroke="#96652d" stroke-width="3">
          <path d="M20 90 Q5 40 65 20 Q55 75 20 90Z"/>
          <path d="M380 90 Q395 40 335 20 Q345 75 380 90Z"/>
          <path d="M20 410 Q5 460 65 480 Q55 425 20 410Z"/>
          <path d="M380 410 Q395 460 335 480 Q345 425 380 410Z"/>
          <circle cx="45" cy="45" r="13"/>
          <circle cx="355" cy="45" r="13"/>
          <circle cx="45" cy="455" r="13"/>
          <circle cx="355" cy="455" r="13"/>
        </g>
        <g fill="none" stroke="#f8e5ae" stroke-width="5">
          <path d="M80 25 Q100 55 120 25 M280 25 Q300 55 320 25
            M80 475 Q100 445 120 475 M280 475 Q300 445 320 475"/>
        </g>
        <g fill="#f7d98d">
          <circle cx="200" cy="27" r="7"/>
          <circle cx="200" cy="473" r="7"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Victorian Dark Wood",
    type: "vintage-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="20" y="20" width="360" height="460" rx="18"
          fill="none" stroke="#56351f" stroke-width="24"/>
        <rect x="40" y="40" width="320" height="420" rx="12"
          fill="none" stroke="#a87543" stroke-width="10"/>
        <rect x="55" y="55" width="290" height="390"
          fill="none" stroke="#d2a36b" stroke-width="3"/>
        <g fill="none" stroke="#d1a36c" stroke-width="5">
          <path d="M35 100 Q75 100 75 40 M365 100 Q325 100 325 40
            M35 400 Q75 400 75 460 M365 400 Q325 400 325 460"/>
        </g>
        <g fill="#7c4d2d" stroke="#d4a66e" stroke-width="3">
          <circle cx="45" cy="45" r="13"/>
          <circle cx="355" cy="45" r="13"/>
          <circle cx="45" cy="455" r="13"/>
          <circle cx="355" cy="455" r="13"/>
        </g>
        <g fill="#d9b27b">
          <circle cx="200" cy="30" r="6"/>
          <circle cx="200" cy="470" r="6"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Cream and Gold",
    type: "vintage-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <rect x="24" y="24" width="352" height="452" rx="30"
          fill="none" stroke="#e9d8b8" stroke-width="25"/>
        <rect x="37" y="37" width="326" height="426" rx="22"
          fill="none" stroke="#c6a36c" stroke-width="5"/>
        <rect x="55" y="55" width="290" height="390" rx="14"
          fill="none" stroke="#f6eddb" stroke-width="7"/>
        <rect x="65" y="65" width="270" height="370" rx="10"
          fill="none" stroke="#d0ad77" stroke-width="2"/>
        <g fill="#caa56b" stroke="#98733e" stroke-width="2">
          <path d="M25 80 Q55 55 80 25 Q80 65 25 80Z"/>
          <path d="M375 80 Q345 55 320 25 Q320 65 375 80Z"/>
          <path d="M25 420 Q55 445 80 475 Q80 435 25 420Z"/>
          <path d="M375 420 Q345 445 320 475 Q320 435 375 420Z"/>
        </g>
        <g fill="#f8e5b8">
          <circle cx="50" cy="50" r="8"/>
          <circle cx="350" cy="50" r="8"/>
          <circle cx="50" cy="450" r="8"/>
          <circle cx="350" cy="450" r="8"/>
        </g>
      </svg>
    `)
  },
  {
    name: "Antique Oval",
    type: "vintage-frame",
    image: makeCreativeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
        <ellipse cx="200" cy="250" rx="165" ry="220"
          fill="none" stroke="#92682f" stroke-width="24"/>
        <ellipse cx="200" cy="250" rx="148" ry="203"
          fill="none" stroke="#edcf8a" stroke-width="9"/>
        <ellipse cx="200" cy="250" rx="132" ry="187"
          fill="none" stroke="#b88a47" stroke-width="4"/>
        <ellipse cx="200" cy="250" rx="120" ry="175"
          fill="none" stroke="#f5e2b2" stroke-width="3"/>
        <g fill="#e9c77e" stroke="#92682f" stroke-width="3">
          <path d="M200 8 Q165 38 200 62 Q235 38 200 8Z"/>
          <path d="M200 492 Q165 462 200 438 Q235 462 200 492Z"/>
          <path d="M25 250 Q55 215 80 250 Q55 285 25 250Z"/>
          <path d="M375 250 Q345 215 320 250 Q345 285 375 250Z"/>
          <circle cx="200" cy="42" r="8"/>
          <circle cx="200" cy="458" r="8"/>
        </g>
        <g fill="#f6e1a9">
          <circle cx="200" cy="22" r="5"/>
          <circle cx="200" cy="478" r="5"/>
          <circle cx="43" cy="250" r="5"/>
          <circle cx="357" cy="250" r="5"/>
        </g>
      </svg>
    `)
  }
];




const creativeLibrary = {
  stickers: creativeStickerAssets,

  
  "floral-frames": creativeFloralFrameAssets,

  "vintage-frames": creativeVintageFrameAssets,


  flowers: [
    { name: "Flower Corner", symbol: "🌸", type: "sticker" },
    { name: "Rose Corner", symbol: "🌹", type: "sticker" },
    { name: "Daisy", symbol: "🌼", type: "sticker" },
    { name: "Leaf", symbol: "🍃", type: "sticker" }
  ],

  backgrounds: [
    { name: "Soft Cream", type: "background", colour: "#f3ead7" },
    { name: "Blush Pink", type: "background", colour: "#f2d5dc" },
    { name: "Vintage Beige", type: "background", colour: "#d9c19c" },
    { name: "Soft Lavender", type: "background", colour: "#ddd5ed" },
    { name: "Warm Peach", type: "background", colour: "#f4d2bd" }
  ]
};

////////////////////////////////////////////////
// Keep text boxes and shapes aligned with the photograph.
function syncTextLayer() {
  if (!canvas || !textLayer || !canvasWrap) return;

  const canvasRect = canvas.getBoundingClientRect();
  const wrapRect = canvasWrap.getBoundingClientRect();

  if (!canvasRect.width || !canvasRect.height) return;

  textLayer.style.left = (canvasRect.left - wrapRect.left) + "px";
  textLayer.style.top = (canvasRect.top - wrapRect.top) + "px";
  textLayer.style.width = canvasRect.width + "px";
  textLayer.style.height = canvasRect.height + "px";

  const scaleX = canvasRect.width / canvas.width;
  const scaleY = canvasRect.height / canvas.height;

  textItems.forEach(item => {
    const box = document.getElementById("text-box-" + item.id);
    if (!box) return;

    Object.assign(box.style, {
      left: item.x * scaleX + "px",
      top: item.y * scaleY + "px",
      fontSize: item.fontSize + "px",
      color: item.colour,
      fontFamily: item.font,
      fontWeight: item.bold ? "bold" : "normal",
      fontStyle: item.italic ? "italic" : "normal",
      textTransform: item.case,
      textAlign: item.align,
      backgroundColor: item.backgroundTransparent ? "transparent" : item.background,
      borderColor: item.borderColour,
      borderWidth: item.borderWidth + "px",
      borderStyle: item.borderWidth > 0 ? item.borderStyle : "none",
      borderRadius: item.radius + "px"
    });
  });

 
  shapeItems.forEach(item => {
    const box = document.getElementById("shape-box-" + item.id);
    if (!box) return;

    const diameter = Math.min(item.width, item.height);
    const isCircle = item.type === "circle";

    const shapeWidth = isCircle ? diameter : item.width;
    const shapeHeight = isCircle ? diameter : item.height;

    const shapeLeft = isCircle
      ? item.x + (item.width - diameter) / 2
      : item.x;

    const shapeTop = isCircle
      ? item.y + (item.height - diameter) / 2
      : item.y;

    let clipPath = "none";
    let borderRadius = "0";

    if (item.type === "circle" || item.type === "ellipse") {
      borderRadius = "50%";
    } else if (item.type === "rounded" ||
               item.type === "rounded-rectangle") {
      borderRadius = item.radius + "px";
    } else if (item.type === "speech") {
      clipPath = "polygon(12% 0%, 88% 0%, 100% 15%, 100% 65%, 88% 80%, 42% 80%, 22% 100%, 25% 80%, 12% 80%, 0% 65%, 0% 15%)";
    } else if (item.type === "banner") {
      clipPath = "polygon(15% 20%, 85% 20%, 100% 0%, 94% 50%, 100% 100%, 85% 80%, 15% 80%, 0% 100%, 6% 50%, 0% 0%)";
    }

    Object.assign(box.style, {
      left: shapeLeft * scaleX + "px",
      top: shapeTop * scaleY + "px",
      width: shapeWidth * scaleX + "px",
      height: shapeHeight * scaleY + "px",
      backgroundColor: item.fill,
      borderColor: item.borderColour,
      borderWidth: item.borderWidth + "px",
      borderStyle: item.borderWidth > 0 ? item.borderStyle : "none",
      borderRadius: borderRadius,
      clipPath: clipPath,
      boxSizing: "border-box"
    });

    const editor = box.querySelector(".shape-editor");

    if (editor) {
      editor.style.color = item.textColour;
      editor.style.width = "100%";
      editor.style.height = "100%";
      editor.style.display = "flex";
      editor.style.alignItems = "center";
      editor.style.justifyContent = "center";
      editor.style.textAlign = "center";
      editor.style.boxSizing = "border-box";
    }
  });

   // Position built-in creative decorations.
  creativeItems.forEach(item => {
    const box = document.getElementById(
      "creative-box-" + item.id
    );

    if (!box) return;

    Object.assign(box.style, {
      left: item.x * scaleX + "px",
      top: item.y * scaleY + "px",
      width: item.width * scaleX + "px",
      height: item.height * scaleY + "px",
      transform: `rotate(${item.rotation}deg)`
    });
  }); 
}

// Select a text box.
function selectTextItem(id) {
  selectedTextId = id;
  selectedShapeId = null;

  document.querySelectorAll(".text-box, .shape-box").forEach(box => {
    box.classList.toggle("selected", box.id === "text-box-" + id);
  });

  const item = textItems.find(text => text.id === id);
  if (!item) return;

  $("textFont").value = item.font;
  $("textSize").value = item.fontSize;
  $("textColour").value = item.colour;
  $("textBold").checked = item.bold;
  $("textItalic").checked = item.italic;
  $("textCase").value = item.case;
  $("textAlign").value = item.align;
  $("textBackground").value = item.background;
  $("textBackgroundTransparent").checked = item.backgroundTransparent;
  $("textBorderColour").value = item.borderColour;
  $("textBorderWidth").value = item.borderWidth;
  $("textBorderStyle").value = item.borderStyle;
  $("textRadius").value = item.radius;
}

// Drag a box by dragging its area outside the editable text.
function enableBoxDragging(box, item, prefix) {
  box.addEventListener("pointerdown", event => {
    // Ignore right-clicks.
    if (event.button !== 0) return;
// Let resize handles handle their own pointer events.
if (event.target.closest(".shape-resize-handle")) return;
    if (prefix === "text") {
      selectTextItem(item.id);
    } else {
      selectShapeItem(item.id);
    }

    const startX = event.clientX;
    const startY = event.clientY;
    const originalX = item.x;
    const originalY = item.y;

    const scaleX = textLayer.clientWidth / canvas.width;
    const scaleY = textLayer.clientHeight / canvas.height;

    let dragging = false;

    function drag(e) {
      const distance = Math.hypot(
        e.clientX - startX,
        e.clientY - startY
      );

      // A small movement threshold separates dragging from clicking to edit.
      if (!dragging && distance > 5) {
        dragging = true;

        const editor = box.querySelector("[contenteditable='true']");
        if (editor) editor.blur();

        box.classList.add("dragging");
      }

      if (!dragging) return;

      e.preventDefault();

      item.x = Math.max(0, Math.min(
        canvas.width,
        originalX + (e.clientX - startX) / scaleX
      ));

      item.y = Math.max(0, Math.min(
        canvas.height,
        originalY + (e.clientY - startY) / scaleY
      ));

      syncTextLayer();
    }

    function stopDrag() {
      box.classList.remove("dragging");
      document.removeEventListener("pointermove", drag);
      document.removeEventListener("pointerup", stopDrag);
      document.removeEventListener("pointercancel", stopDrag);
    }

    document.addEventListener("pointermove", drag);
    document.addEventListener("pointerup", stopDrag);
    document.addEventListener("pointercancel", stopDrag);
  });
}
///////////////////////////////////////
// Add a new text box.
function addTextBox() {
  if (!imageLoaded) {
    alert("Please upload a photo before adding text.");
    return;
  }

  const item = {
    id: nextTextId++,
    text: $("photoText").value.trim() || "Your text",
    x: canvas.width * 0.1,
    y: canvas.height * 0.1,
    font: $("textFont").value,
    fontSize: Number($("textSize").value),
    colour: $("textColour").value,
    bold: $("textBold").checked,
    italic: $("textItalic").checked,
    case: $("textCase").value,
    align: $("textAlign").value,
    background: $("textBackground").value,
    backgroundTransparent: $("textBackgroundTransparent").checked,
    borderColour: $("textBorderColour").value,
    borderWidth: Number($("textBorderWidth").value),
    borderStyle: $("textBorderStyle").value,
    radius: Number($("textRadius").value)
  };

  textItems.push(item);

  const box = document.createElement("div");
  box.className = "text-box";
  box.id = "text-box-" + item.id;

  const editor = document.createElement("div");
  editor.className = "text-editor";
  editor.contentEditable = "true";
  editor.spellcheck = false;
  editor.textContent = item.text;

box.appendChild(editor);

// Add resize handles to the shape.
["nw", "ne", "sw", "se"].forEach(position => {
  const handle = document.createElement("div");
  handle.className = "shape-resize-handle " + position;
  handle.dataset.position = position;
  box.appendChild(handle);

  handle.addEventListener("pointerdown", event => {
    event.preventDefault();
    event.stopPropagation();

    selectShapeItem(item.id);

    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = item.width;
    const startHeight = item.height;
    const startLeft = item.x;
    const startTop = item.y;

    const scaleX = canvas.getBoundingClientRect().width / canvas.width;
    const scaleY = canvas.getBoundingClientRect().height / canvas.height;

    function resizeMove(e) {
      const dx = (e.clientX - startX) / scaleX;
      const dy = (e.clientY - startY) / scaleY;

      const minSize = 20;

      if (position.includes("e")) {
        item.width = Math.max(minSize, startWidth + dx);
      }

      if (position.includes("s")) {
        item.height = Math.max(minSize, startHeight + dy);
      }

      if (position.includes("w")) {
        const newWidth = Math.max(minSize, startWidth - dx);
        item.width = newWidth;
        item.x = startLeft + startWidth - newWidth;
      }

      if (position.includes("n")) {
        const newHeight = Math.max(minSize, startHeight - dy);
        item.height = newHeight;
        item.y = startTop + startHeight - newHeight;
      }

      syncTextLayer();
      drawTextOnCanvas();
    }

    function resizeEnd() {
      window.removeEventListener("pointermove", resizeMove);
      window.removeEventListener("pointerup", resizeEnd);
    }

    window.addEventListener("pointermove", resizeMove);
    window.addEventListener("pointerup", resizeEnd);
  });
});

textLayer.appendChild(box);

  editor.addEventListener("focus", () => selectTextItem(item.id));

  editor.addEventListener("input", () => {
    item.text = editor.innerText;
  });

  enableBoxDragging(box, item, "text");

  syncTextLayer();
  selectTextItem(item.id);
  editor.focus();
}

// Update the selected text box.
function updateSelectedText() {
  const item = textItems.find(text => text.id === selectedTextId);
  if (!item) return;

  item.font = $("textFont").value;
  item.fontSize = Number($("textSize").value);
  item.colour = $("textColour").value;
  item.bold = $("textBold").checked;
  item.italic = $("textItalic").checked;
  item.case = $("textCase").value;
  item.align = $("textAlign").value;
  item.background = $("textBackground").value;
  item.backgroundTransparent = $("textBackgroundTransparent").checked;
  item.borderColour = $("textBorderColour").value;
  item.borderWidth = Number($("textBorderWidth").value);
  item.borderStyle = $("textBorderStyle").value;
  item.radius = Number($("textRadius").value);

  syncTextLayer();
}

// Delete selected text.
function deleteSelectedText() {
  if (selectedTextId === null) return;

  const id = selectedTextId;
  textItems = textItems.filter(item => item.id !== id);

  document.getElementById("text-box-" + id)?.remove();

  selectedTextId = null;
}

// Select a shape.
function selectShapeItem(id) {
  selectedShapeId = id;
  selectedTextId = null;

  document.querySelectorAll(".text-box, .shape-box").forEach(box => {
    box.classList.toggle("selected", box.id === "shape-box-" + id);
  });

  const item = shapeItems.find(shape => shape.id === id);
  if (!item) return;

  $("shapeType").value = item.type;
  $("shapeFill").value = item.fill;
  $("shapeBorderColour").value = item.borderColour;
  $("shapeBorderWidth").value = item.borderWidth;
  $("shapeBorderStyle").value = item.borderStyle;
  $("shapeRadius").value = item.radius;
}


// Add a shape with editable text and resize handles.
function addShape() {
  if (!imageLoaded) {
    alert("Please upload a photo before adding a shape.");
    return;
  }

  const item = {
    id: nextShapeId++,
    type: $("shapeType").value,
    text: $("photoText").value.trim() || "Your text",
    x: canvas.width * 0.2,
    y: canvas.height * 0.2,
    width: canvas.width * 0.35,
    height: canvas.height * 0.2,
    fill: $("shapeFill").value,
    borderColour: $("shapeBorderColour").value,
    borderWidth: Number($("shapeBorderWidth").value),
    borderStyle: $("shapeBorderStyle").value,
    radius: Number($("shapeRadius").value),
    textColour: $("textColour").value
  };

  shapeItems.push(item);

  const box = document.createElement("div");
  box.className = "shape-box";
  box.id = "shape-box-" + item.id;

  const editor = document.createElement("div");
  editor.className = "shape-editor";
  editor.contentEditable = "true";
  editor.spellcheck = false;
  editor.textContent = item.text;

  box.appendChild(editor);

  editor.addEventListener("focus", () => selectShapeItem(item.id));

  editor.addEventListener("input", () => {
    item.text = editor.innerText;
  });

  // Create four resize handles.
  ["nw", "ne", "sw", "se"].forEach(position => {
    const handle = document.createElement("div");
    handle.className = "shape-resize-handle " + position;
    handle.dataset.position = position;

    handle.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      selectShapeItem(item.id);
      editor.blur();

      const startX = event.clientX;
      const startY = event.clientY;
      const startWidth = item.width;
      const startHeight = item.height;
      const startLeft = item.x;
      const startTop = item.y;

      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width / canvas.width;
      const scaleY = rect.height / canvas.height;

      function resizeMove(e) {
        e.preventDefault();

        const dx = (e.clientX - startX) / scaleX;
        const dy = (e.clientY - startY) / scaleY;
        const minSize = 20;

        if (position.includes("e")) {
          item.width = Math.max(minSize, startWidth + dx);
        }

        if (position.includes("s")) {
          item.height = Math.max(minSize, startHeight + dy);
        }

        if (position.includes("w")) {
          const newWidth = Math.max(minSize, startWidth - dx);
          item.width = newWidth;
          item.x = startLeft + startWidth - newWidth;
        }

        if (position.includes("n")) {
          const newHeight = Math.max(minSize, startHeight - dy);
          item.height = newHeight;
          item.y = startTop + startHeight - newHeight;
        }

       syncTextLayer();
      }

      function resizeEnd() {
        document.removeEventListener("pointermove", resizeMove);
        document.removeEventListener("pointerup", resizeEnd);
        document.removeEventListener("pointercancel", resizeEnd);
      }

      document.addEventListener("pointermove", resizeMove);
      document.addEventListener("pointerup", resizeEnd);
      document.addEventListener("pointercancel", resizeEnd);
    });

    box.appendChild(handle);
  });

  textLayer.appendChild(box);

  enableBoxDragging(box, item, "shape");

  syncTextLayer();
  selectShapeItem(item.id);
  editor.focus();
}


// Update the selected shape.
function updateSelectedShape() {
  const item = shapeItems.find(shape => shape.id === selectedShapeId);
  if (!item) return;

  item.type = $("shapeType").value;
  item.fill = $("shapeFill").value;
  item.borderColour = $("shapeBorderColour").value;
  item.borderWidth = Number($("shapeBorderWidth").value);
  item.borderStyle = $("shapeBorderStyle").value;
  item.radius = Number($("shapeRadius").value);

  syncTextLayer();
}

// Delete selected shape.
function deleteSelectedShape() {
  if (selectedShapeId === null) return;

  const id = selectedShapeId;
  shapeItems = shapeItems.filter(item => item.id !== id);

  document.getElementById("shape-box-" + id)?.remove();

  selectedShapeId = null;
}

// Draw text and shapes onto the exported photograph.
function drawTextOnCanvas(type = "all", itemId = null) {
  const scale = canvas.width / canvas.getBoundingClientRect().width;
  if (!scale || !Number.isFinite(scale)) return;

  function roundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.roundRect(x, y, width, height, r);
  }
  // Draw built-in Creative Studio decorations.
  creativeItems.filter(item =>
  (type === "all" || type === "creative") &&
  (itemId === null || item.id === itemId)
).forEach(item => {
    ctx.save();

    const centreX = item.x + item.width / 2;
    const centreY = item.y + item.height / 2;

    ctx.translate(centreX, centreY);
    ctx.rotate(item.rotation * Math.PI / 180);

    const x = -item.width / 2;
    const y = -item.height / 2;

if (item.image && item.loadedImage && item.loadedImage.complete &&
    item.loadedImage.naturalWidth > 0) {
  ctx.drawImage(
    item.loadedImage,
    x,
    y,
    item.width,
    item.height
  );
}

   if (item.type === "sticker" && !item.image) {
      ctx.font = `${item.width * 0.65}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.symbol, 0, 0);
    }

  if (item.type === "paper" || item.type === "background") {
  ctx.fillStyle = item.colour;
  ctx.fillRect(x, y, item.width, item.height);

  ctx.strokeStyle = "rgba(90,60,30,0.3)";
  ctx.lineWidth = 2 * scale;
  ctx.strokeRect(x, y, item.width, item.height);

  // Draw the user's typed text.
  if (item.text) {
    ctx.fillStyle = "#60472e";
    ctx.font = `${16 * scale}px Georgia`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const words = item.text.split(/\s+/);
    const lines = [];
    let line = "";

    words.forEach(word => {
      const testLine = line ? line + " " + word : word;

      if (
        ctx.measureText(testLine).width >
        item.width - 24 * scale && line
      ) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    });

    if (line) lines.push(line);

    lines.forEach((textLine, index) => {
      ctx.fillText(
        textLine,
        0,
        -item.height / 2 + 15 * scale +
          index * 21 * scale
      );
    });
  }
}
    if (item.type === "tape") {
      ctx.fillStyle = item.colour;
      ctx.fillRect(x, y, item.width, item.height);
    }

   if (item.type === "floral-frame" && !item.image) {
      ctx.strokeStyle = item.colour;
      ctx.lineWidth = 10 * scale;
      ctx.strokeRect(x, y, item.width, item.height);

      ctx.font = `${25 * scale}px Arial`;
      ctx.textAlign = "center";
      ctx.fillText("🌸", x, y);
      ctx.fillText("🌸", -x, y);
      ctx.fillText("🌸", x, -y);
      ctx.fillText("🌸", -x, -y);
    }

    if (item.type === "vintage-frame") {
      ctx.strokeStyle = item.colour;
      ctx.lineWidth = 9 * scale;
      ctx.strokeRect(x, y, item.width, item.height);

      ctx.strokeStyle = "#e2c28b";
      ctx.lineWidth = 2 * scale;
      ctx.strokeRect(
        x + 10 * scale,
        y + 10 * scale,
        item.width - 20 * scale,
        item.height - 20 * scale
      );
    }

    if (item.type === "polaroid") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, item.width, item.height);

      ctx.fillStyle = "#e9e5df";
      ctx.fillRect(
        x + 8 * scale,
        y + 8 * scale,
        item.width - 16 * scale,
        item.height - 45 * scale
      );
    }

    ctx.restore();
  });
  // Draw ordinary text boxes.
  textItems.filter(item =>
  (type === "all" || type === "text") &&
  (itemId === null || item.id === itemId)
).forEach(item => {
    ctx.save();

    const fontSize = item.fontSize * scale;
    const lines = item.text.split("\n");
    const weight = item.bold ? "bold " : "";
    const italic = item.italic ? "italic " : "";

    ctx.font = italic + weight + fontSize + "px " + item.font;
    ctx.textBaseline = "top";

    const lineHeight = fontSize * 1.2;
    const widths = lines.map(line => ctx.measureText(line).width);
    const contentWidth = Math.max(1, ...widths);
    const contentHeight = lines.length * lineHeight;
    const padding = 5 * scale;

    const boxWidth = contentWidth + padding * 2;
    const boxHeight = contentHeight + padding * 2;

    if (!item.backgroundTransparent) {
      roundedRect(
        item.x, item.y, boxWidth, boxHeight,
        item.radius * scale
      );
      ctx.fillStyle = item.background;
      ctx.fill();
    }

    if (item.borderWidth > 0) {
      roundedRect(
        item.x, item.y, boxWidth, boxHeight,
        item.radius * scale
      );

      ctx.strokeStyle = item.borderColour;
      ctx.lineWidth = item.borderWidth * scale;
      ctx.setLineDash(
        item.borderStyle === "dashed" ? [8 * scale, 5 * scale] :
        item.borderStyle === "dotted" ? [2 * scale, 4 * scale] : []
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = item.colour;
    ctx.textAlign = item.align;

    lines.forEach((line, index) => {
      const displayText = item.case === "uppercase" ?
        line.toUpperCase() :
        item.case === "lowercase" ? line.toLowerCase() : line;

      let textX = item.x + padding;

      if (item.align === "center") textX += contentWidth / 2;
      if (item.align === "right") textX += contentWidth;

      ctx.fillText(
        displayText,
        textX,
        item.y + padding + index * lineHeight
      );
    });

    ctx.restore();
  });


  // Draw shapes with their text.
  shapeItems.filter(item =>
    (type === "all" || type === "shape") &&
    (itemId === null || item.id === itemId)
  ).forEach(item => {
    ctx.save();

    const x = item.x;
    const y = item.y;
    const width = item.width;
    const height = item.height;
    const radius = Math.min(
      item.radius * scale,
      width / 2,
      height / 2
    );


ctx.beginPath();

if (item.type === "circle") {
  const radius = Math.min(width, height) / 2;
  ctx.arc(
    x + width / 2,
    y + height / 2,
    radius,
    0,
    Math.PI * 2
  );
  ctx.closePath();

} else if (item.type === "ellipse") {
  ctx.ellipse(
    x + width / 2,
    y + height / 2,
    width / 2,
    height / 2,
    0,
    0,
    Math.PI * 2
  );
  ctx.closePath();

} else if (item.type === "rectangle") {
  ctx.rect(x, y, width, height);

} else if (item.type === "rounded") {
  roundedRect(x, y, width, height, radius);

} else if (item.type === "speech") {
  // Speech bubble with an integrated pointed tail.
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height * 0.65);
  ctx.quadraticCurveTo(
    x + width, y + height * 0.65 + radius,
    x + width - radius, y + height * 0.65 + radius
  );
  ctx.lineTo(x + width * 0.42, y + height * 0.65 + radius);
  ctx.lineTo(x + width * 0.25, y + height);
  ctx.lineTo(x + width * 0.28, y + height * 0.65 + radius);
  ctx.lineTo(x + radius, y + height * 0.65 + radius);
  ctx.quadraticCurveTo(
    x, y + height * 0.65 + radius,
    x, y + height * 0.65
  );
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

} else if (item.type === "banner") {
  // Ribbon banner with pointed folded ends.
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width * 0.88, y + height / 2);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x + width * 0.12, y + height / 2);
  ctx.closePath();
}

ctx.fillStyle = item.fill;
ctx.fill();

if (item.borderWidth > 0) {
  ctx.strokeStyle = item.borderColour;
  ctx.lineWidth = item.borderWidth;
  ctx.setLineDash(
    item.borderStyle === "dashed" ? [8, 5] :
    item.borderStyle === "dotted" ? [2, 4] : []
  );
  ctx.stroke();
  ctx.setLineDash([]);
}


    // Draw editable shape text.
    ctx.fillStyle = item.textColour;
    ctx.font = (24 * scale) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lines = item.text.split("\n");
    const lineHeight = 28 * scale;
    const startY = y + height / 2 -
      ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
      ctx.fillText(
        line,
        x + width / 2,
        startY + index * lineHeight,
        width * 0.85
      );
    });

    ctx.restore();
  });

}
/////////////////////////////////////////////////////////////////
// Draw all objects in their shared layer order.
function drawSharedLayers() {
  if (!imageLoaded) return;

  syncLayerOrder();

  layerOrder.forEach(layer => {
    if (layer === "photo") {
      ctx.drawImage(
        processedPhoto,
        photoLayer.x,
        photoLayer.y,
        photoLayer.width,
        photoLayer.height
      );
    } else if (layer.startsWith("creative-")) {
      const id = Number(layer.replace("creative-", ""));
      drawTextOnCanvas("creative", id);
    } else if (layer.startsWith("text-")) {
      const id = Number(layer.replace("text-", ""));
      drawTextOnCanvas("text", id);
    } else if (layer.startsWith("shape-")) {
      const id = Number(layer.replace("shape-", ""));
      drawTextOnCanvas("shape", id);
    }
  });
}
//////////////////////////////////////////////////////////////////

// Connect Text Studio controls.
$("addText").addEventListener("click", addTextBox);
$("deleteText").addEventListener("click", deleteSelectedText);

[
  "textFont",
  "textSize",
  "textColour",
  "textBold",
  "textItalic",
  "textCase",
  "textAlign",
  "textBackground",
  "textBackgroundTransparent",
  "textBorderColour",
  "textBorderWidth",
  "textBorderStyle",
  "textRadius"
].forEach(id => {
  $(id).addEventListener("input", updateSelectedText);
  $(id).addEventListener("change", updateSelectedText);
});

// Connect Shapes Studio controls.
$("addShape").addEventListener("click", addShape);
$("deleteShape").addEventListener("click", deleteSelectedShape);

[
  "shapeType",
  "shapeFill",
  "shapeBorderColour",
  "shapeBorderWidth",
  "shapeBorderStyle",
  "shapeRadius"
].forEach(id => {
  $(id).addEventListener("input", updateSelectedShape);
  $(id).addEventListener("change", updateSelectedShape);
});
// SHOW BUILT-IN CREATIVE ASSETS




//////////////////////////////////////////////////////////
// ADD A CREATIVE DECORATION TO THE PHOTO


function addCreativeItem(asset) {
  if (!imageLoaded) {
    alert("Please upload a photo before adding decorations.");
    return;
  }

  const item = {
    ...asset,
    id: nextCreativeId++,
    x: canvas.width * 0.3,
    y: canvas.height * 0.3,
   width: ["floral-frame", "vintage-frame"].includes(asset.type) ? 220 :
  asset.image ? 120 :
  asset.type === "polaroid" ? 220 : 120,

height: ["floral-frame", "vintage-frame"].includes(asset.type) ? 275 :
  asset.image ? 120 :
  asset.type === "polaroid" ? 160 : 100,
    rotation: 0
  };

  creativeItems.push(item);

  const box = document.createElement("div");
  box.className = "creative-box";
  box.id = "creative-box-" + item.id;

  if (item.image) {
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name || "Decoration";
    img.draggable = false;
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "contain";
    img.style.pointerEvents = "none";
    box.appendChild(img);

    item.loadedImage = new Image();
    item.loadedImage.onload = () => render();
    item.loadedImage.onerror = () => {
      console.error("Could not load decoration:", item.image);
    };
    item.loadedImage.src = item.image;
  } else if (item.type === "paper" || item.type === "background") {
    item.text = item.text || "";

    const editor = document.createElement("div");
    editor.className = "creative-editor";
    editor.contentEditable = "true";
    editor.spellcheck = false;
    editor.textContent = item.text;
    editor.setAttribute("data-placeholder", "Click here and type...");

    Object.assign(editor.style, {
      width: "100%",
      height: "100%",
      padding: "12px",
      boxSizing: "border-box",
      outline: "none",
      overflow: "auto",
      color: "#60472e",
      fontFamily: "Georgia, serif",
      fontSize: "16px",
      textAlign: "center",
      cursor: "text"
    });

    editor.addEventListener("input", () => {
      item.text = editor.innerText;
    });

    editor.addEventListener("focus", () => {
      selectCreativeItem(item.id);
    });

    box.appendChild(editor);
  } else {
    box.textContent = item.symbol || (
      item.type === "tape" ? "" : item.name
    );
  }

  Object.assign(box.style, {
    position: "absolute",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    cursor: "move",
    pointerEvents: "auto",
    backgroundColor: item.colour || "transparent",
    color: "#ffffff",
    fontSize: "55px",
    border: "none"
  });

  if (item.type === "floral-frame" && !item.image) {
    box.style.border = "9px solid " + item.colour;
    box.style.background = "transparent";
    box.textContent = "🌸       🌸";
  }

 if (item.type === "vintage-frame" && !item.image) {
    box.style.border = "10px double " + item.colour;
    box.style.background = "transparent";
  }

  if (item.type === "polaroid") {
    box.style.border = "10px solid white";
    box.style.borderBottomWidth = "30px";
    box.style.background = "rgba(255,255,255,0.08)";
  }

  if (item.type === "tape") {
    box.style.height = "35px";
    box.style.opacity = "0.8";
  }

  if (item.type === "paper") {
    box.style.color = "#60472e";
    box.style.fontSize = "15px";
    box.style.padding = "10px";
    box.style.border = "1px solid rgba(90,60,30,0.25)";
  }

  if (["paper", "background", "tape"].includes(item.type)) {
    addCreativeResizeHandles(box, item);
  }

  textLayer.appendChild(box);

  box.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;

    selectCreativeItem(item.id);

    const startX = event.clientX;
    const startY = event.clientY;
    const originalX = item.x;
    const originalY = item.y;

    const scaleX = textLayer.clientWidth / canvas.width;
    const scaleY = textLayer.clientHeight / canvas.height;

    let dragging = false;

    function move(e) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5) {
        dragging = true;
      }

      if (!dragging) return;

      e.preventDefault();

      item.x = Math.max(0, Math.min(
        canvas.width,
        originalX + (e.clientX - startX) / scaleX
      ));

      item.y = Math.max(0, Math.min(
        canvas.height,
        originalY + (e.clientY - startY) / scaleY
      ));

      syncTextLayer();
    }

    function stop() {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
    }

    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
  });

  syncTextLayer();
  selectCreativeItem(item.id);
}

//////////////////////////////////////////////////
function addCreativeResizeHandles(box, item) {
  const positions = [
    ["n", "top: -5px; left: 50%; transform: translateX(-50%); cursor: ns-resize;"],
    ["s", "bottom: -5px; left: 50%; transform: translateX(-50%); cursor: ns-resize;"],
    ["e", "right: -5px; top: 50%; transform: translateY(-50%); cursor: ew-resize;"],
    ["w", "left: -5px; top: 50%; transform: translateY(-50%); cursor: ew-resize;"],
    ["ne", "right: -5px; top: -5px; cursor: nesw-resize;"],
    ["nw", "left: -5px; top: -5px; cursor: nwse-resize;"],
    ["se", "right: -5px; bottom: -5px; cursor: nwse-resize;"],
    ["sw", "left: -5px; bottom: -5px; cursor: nesw-resize;"]
  ];

  positions.forEach(([direction, position]) => {
    const handle = document.createElement("div");
    handle.className = "creative-resize-handle";
    handle.dataset.direction = direction;
    handle.style.cssText = position;

    handle.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      selectCreativeItem(item.id);

      const startX = event.clientX;
      const startY = event.clientY;

      const original = {
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height
      };

      const scaleX = textLayer.clientWidth / canvas.width;
      const scaleY = textLayer.clientHeight / canvas.height;

      function resize(e) {
        const dx = (e.clientX - startX) / scaleX;
        const dy = (e.clientY - startY) / scaleY;

        let left = original.x;
        let top = original.y;
        let width = original.width;
        let height = original.height;

        if (direction.includes("e")) width += dx;
        if (direction.includes("s")) height += dy;

        if (direction.includes("w")) {
          left += dx;
          width -= dx;
        }

        if (direction.includes("n")) {
          top += dy;
          height -= dy;
        }

        const minimum = 20;

        if (width < minimum) {
          if (direction.includes("w")) left -= minimum - width;
          width = minimum;
        }

        if (height < minimum) {
          if (direction.includes("n")) top -= minimum - height;
          height = minimum;
        }

        item.x = Math.max(0, left);
        item.y = Math.max(0, top);
        item.width = width;
        item.height = height;

        syncTextLayer();
      }

      function stopResize() {
        document.removeEventListener("pointermove", resize);
        document.removeEventListener("pointerup", stopResize);
        document.removeEventListener("pointercancel", stopResize);
      }

      document.addEventListener("pointermove", resize);
      document.addEventListener("pointerup", stopResize);
      document.addEventListener("pointercancel", stopResize);
    });

    box.appendChild(handle);
  });
}
////////////////////////////////////////////////////////////////////////
// SELECT A DECORATION

function selectCreativeItem(id) {
  selectedCreativeId = id;
  selectedLayer = "creative-" + id;
  selectedTextId = null;
  selectedShapeId = null;

  document.querySelectorAll(
    ".text-box, .shape-box, .creative-box"
  ).forEach(box => {
    box.classList.toggle(
      "selected",
      box.id === "creative-box-" + id
    );
  });

  const item = creativeItems.find(item => item.id === id);
  if (!item) return;

  $("creativeSize").value = item.width;
  $("creativeRotation").value = item.rotation;
}

// UPDATE SELECTED DECORATION

function updateCreativeItem() {
  const item = creativeItems.find(
    item => item.id === selectedCreativeId
  );

  if (!item) return;

  const newWidth = Number($("creativeSize").value);
  const ratio = item.height / item.width;

  item.width = newWidth;
  item.height = newWidth * ratio;
  item.rotation = Number($("creativeRotation").value);

  syncTextLayer();
}

// DELETE SELECTED DECORATION

function deleteCreativeItem() {
  if (selectedCreativeId === null) return;

  const id = selectedCreativeId;

  creativeItems = creativeItems.filter(
    item => item.id !== id
  );

  document.getElementById("creative-box-" + id)?.remove();

  selectedCreativeId = null;
}

// DUPLICATE SELECTED DECORATION

function duplicateCreativeItem() {
  const original = creativeItems.find(
    item => item.id === selectedCreativeId
  );

  if (!original) return;

  const copy = { ...original };
  copy.id = nextCreativeId++;
  copy.x += 25;
  copy.y += 25;

  creativeItems.push(copy);

  const asset = {
    name: copy.name,
    type: copy.type,
    symbol: copy.symbol,
    colour: copy.colour
  };

  // Create the duplicate using the same built-in design.
  creativeItems.pop();
  addCreativeItem(asset);

  const newItem = creativeItems[creativeItems.length - 1];
  newItem.width = copy.width;
  newItem.height = copy.height;
  newItem.rotation = copy.rotation;
  newItem.x = copy.x;
  newItem.y = copy.y;

  syncTextLayer();
  selectCreativeItem(newItem.id);
}
//////////////////////////////
// CREATIVE STUDIO - POSITION AND LAYERING

function updateCreativeOrder() {
  // Rebuild the visual decoration order.
  creativeItems.forEach(item => {
    const box = document.getElementById(
      "creative-box-" + item.id
    );

    if (box) {
      textLayer.appendChild(box);
    }
  });

  syncTextLayer();
}

function moveCreativePosition(direction) {
  if (selectedCreativeId === null) {
    alert("Please select a decoration first.");
    return;
  }

  const index = creativeItems.findIndex(
    item => item.id === selectedCreativeId
  );

  if (index === -1) return;

  const item = creativeItems[index];

  if (direction === "forward" && index < creativeItems.length - 1) {
    creativeItems.splice(index, 1);
    creativeItems.splice(index + 1, 0, item);
  }

  if (direction === "backward" && index > 0) {
    creativeItems.splice(index, 1);
    creativeItems.splice(index - 1, 0, item);
  }

  if (direction === "front") {
    creativeItems.splice(index, 1);
    creativeItems.push(item);
  }

  if (direction === "back") {
    creativeItems.splice(index, 1);
    creativeItems.unshift(item);
  }

  updateCreativeOrder();
  selectCreativeItem(item.id);
}

// Connect Position buttons.
// CREATIVE STUDIO POSITION BUTTONS

document.querySelector(".creative-section")?.addEventListener("click", function(event) {
  const button = event.target.closest("button");
  if (!button) return;

  const positions = {
    creativeForward: "forward",
    creativeBackward: "backward",
    creativeToFront: "front",
    creativeToBack: "back"
  };

  const direction = positions[button.id];

  if (direction) {
    event.preventDefault();
    moveCreativePosition(direction);
  }
});
///////////////////



window.addEventListener("resize", syncTextLayer);

//////////////////////////////////////////////////////////////////////////////////////////////////////////////


// ROTATE 90° CLOCKWISE
/*
$("rotate").onclick = () => {
  if (!imageLoaded) return;

  snapshot();
const maskTemp = subjectMaskCanvas
  ? cloneCanvas(subjectMaskCanvas)
  : null;
  const temp = cloneCanvas(source);

  // Change the working canvas dimensions.
  source.width = temp.height;
  source.height = temp.width;
  photoLayer.x = 0;
photoLayer.y = 0;
photoLayer.width = source.width;
photoLayer.height = source.height;
if (maskTemp) {
  subjectMaskCanvas.width = maskTemp.height;
  subjectMaskCanvas.height = maskTemp.width;

  const maskCtx = subjectMaskCanvas.getContext("2d");

  maskCtx.clearRect(
    0, 0,
    subjectMaskCanvas.width,
    subjectMaskCanvas.height
  );

  maskCtx.save();
  maskCtx.translate(
    subjectMaskCanvas.width / 2,
    subjectMaskCanvas.height / 2
  );
  maskCtx.rotate(Math.PI / 2);

  maskCtx.drawImage(
    maskTemp,
    -maskTemp.width / 2,
    -maskTemp.height / 2
  );

  maskCtx.restore();
}
  // Draw the rotated photograph.
  sourceCtx.save();

  sourceCtx.translate(source.width / 2, source.height / 2);
  sourceCtx.rotate(Math.PI / 2);

  sourceCtx.drawImage(
    temp,
    -temp.width / 2,
    -temp.height / 2
  );

  sourceCtx.restore();
photoLayer.x = 0;
photoLayer.y = 0;
photoLayer.width = source.width;
photoLayer.height = source.height;
  // Clear outdated editing bases.
  healingStrokeBase = null;
  reshapeBaseCanvas = null;

  render();
};
// FLIP

$("flip").onclick = () => {
  if (!imageLoaded) return;

  snapshot();

  const temp = cloneCanvas(source);
const maskTemp = subjectMaskCanvas
  ? cloneCanvas(subjectMaskCanvas)
  : null;
  sourceCtx.clearRect(0, 0, source.width, source.height);
  if (maskTemp) {
  const maskCtx = subjectMaskCanvas.getContext("2d");

  maskCtx.clearRect(
    0, 0,
    subjectMaskCanvas.width,
    subjectMaskCanvas.height
  );

  maskCtx.save();
  maskCtx.translate(subjectMaskCanvas.width, 0);
  maskCtx.scale(-1, 1);
  maskCtx.drawImage(maskTemp, 0, 0);
  maskCtx.restore();
}
  sourceCtx.save();
  sourceCtx.translate(source.width, 0);
  sourceCtx.scale(-1, 1);
  sourceCtx.drawImage(temp, 0, 0);
  sourceCtx.restore();
photoLayer.x = 0;
photoLayer.y = 0;
photoLayer.width = source.width;
photoLayer.height = source.height;

  healingStrokeBase = null;
  reshapeBaseCanvas = null;

  render();
  //refreshAfterTransform();
};
// VERTICAL FLIP

$("flipVertical").onclick = () => {
  if (!imageLoaded) return;

  snapshot();

  const temp = cloneCanvas(source);
const maskTemp = subjectMaskCanvas
  ? cloneCanvas(subjectMaskCanvas)
  : null;
  sourceCtx.clearRect(0, 0, source.width, source.height);
if (maskTemp) {
  const maskCtx = subjectMaskCanvas.getContext("2d");

  maskCtx.clearRect(
    0, 0,
    subjectMaskCanvas.width,
    subjectMaskCanvas.height
  );

  maskCtx.save();
  maskCtx.translate(0, subjectMaskCanvas.height);
  maskCtx.scale(1, -1);
  maskCtx.drawImage(maskTemp, 0, 0);
  maskCtx.restore();
}
  sourceCtx.save();
  sourceCtx.translate(0, source.height);
  sourceCtx.scale(1, -1);
  sourceCtx.drawImage(temp, 0, 0);
  sourceCtx.restore();
 

  healingStrokeBase = null;
  reshapeBaseCanvas = null;

  render();
  //refreshAfterTransform();
};*/

// CROP TO SELECTED RATIO
// This applies a centred crop; interactive crop selection
// will be added as a separate 
// FAIZA PHOTO EDITOR - INTERACTIVE CROP

const cropOverlay = document.getElementById("cropOverlay");

let cropBox = null;

let cropAction = null;
let cropStartX = 0;
let cropStartY = 0;
let cropStartBox = null;

const cropHandles = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right"
];
///////////////////////////////////////
function getCropBounds() {
  const canvasRect = canvas.getBoundingClientRect();
  const wrapRect = document.getElementById("canvasWrap").getBoundingClientRect();

  return {
    left: canvasRect.left - wrapRect.left,
    top: canvasRect.top - wrapRect.top,
    width: canvasRect.width,
    height: canvasRect.height
  };
}
//////////////////////////////
function showCropBox() {
  if (!cropBox) return;

  // Keep the overlay fixed over the canvas wrapper
  cropOverlay.style.left = "0px";
  cropOverlay.style.top = "0px";
  cropOverlay.style.width = "100%";
  cropOverlay.style.height = "100%";

  // Position the actual crop rectangle
  const boxElement = cropOverlay.querySelector(".crop-box");

  if (!boxElement) return;

  boxElement.style.left = cropBox.x + "px";
  boxElement.style.top = cropBox.y + "px";
  boxElement.style.width = cropBox.width + "px";
  boxElement.style.height = cropBox.height + "px";

  cropOverlay.classList.add("active");
}
////////////////////////////////////////
function closeCropPanel() {
  const cropPanel = document.querySelector(".crop-panel");

  if (cropPanel) {
    cropPanel.classList.remove("active");
    cropPanel.style.display = "none";
  }

  cropOverlay.classList.remove("active");
  cropOverlay.style.display = "none";

  cropBox = null;
  cropAction = null;
  cropStartBox = null;
}
////////////////////////////////////////////
function startCrop() {
  if (!imageLoaded) return;

  const bounds = getCropBounds();

  cropBox = {
    x: bounds.left,
    y: bounds.top,
    width: bounds.width,
    height: bounds.height
  };

  showCropBox();
}



cropOverlay.addEventListener("pointerdown", event => {
  if (!cropBox) return;

  event.preventDefault();

  const handle = event.target.closest(".crop-handle");

  cropAction = handle
    ? handle.className.replace("crop-handle ", "")
    : "move";

  cropStartX = event.clientX;
  cropStartY = event.clientY;
  cropStartBox = { ...cropBox };

  cropOverlay.setPointerCapture(event.pointerId);
});

cropOverlay.addEventListener("pointermove", event => {
  if (!cropAction || !cropStartBox) return;

  const dx = event.clientX - cropStartX;
  const dy = event.clientY - cropStartY;

  const bounds = getCropBounds();
  const next = { ...cropStartBox };

  const minSize = 30;
  const rightEdge = bounds.left + bounds.width;
  const bottomEdge = bounds.top + bounds.height;

  // Move the entire crop rectangle
  if (cropAction === "move") {
    next.x = Math.max(bounds.left,
      Math.min(rightEdge - next.width, cropStartBox.x + dx));

    next.y = Math.max(bounds.top,
      Math.min(bottomEdge - next.height, cropStartBox.y + dy));
  }

  // Free resizing when Original is selected
  else if (cropRatio === "free" || !Number.isFinite(Number(cropRatio))) {
    if (cropAction.includes("left")) {
      next.x = Math.max(bounds.left,
        Math.min(cropStartBox.x + cropStartBox.width - minSize,
        cropStartBox.x + dx));

      next.width = cropStartBox.x + cropStartBox.width - next.x;
    }

    if (cropAction.includes("right")) {
      next.width = Math.max(minSize,
        Math.min(cropStartBox.width + dx, rightEdge - cropStartBox.x));
    }

    if (cropAction.includes("top")) {
      next.y = Math.max(bounds.top,
        Math.min(cropStartBox.y + cropStartBox.height - minSize,
        cropStartBox.y + dy));

      next.height = cropStartBox.y + cropStartBox.height - next.y;
    }

    if (cropAction.includes("bottom")) {
      next.height = Math.max(minSize,
        Math.min(cropStartBox.height + dy, bottomEdge - cropStartBox.y));
    }
  }

  // Ratio-locked resizing
  else {
    const ratio = Number(cropRatio);

    const isLeft = cropAction.includes("left");
    const isRight = cropAction.includes("right");
    const isTop = cropAction.includes("top");
    const isBottom = cropAction.includes("bottom");

    if ((isLeft || isRight) && (isTop || isBottom)) {
      // Corner handles
      let width = Math.max(
        minSize,
        cropStartBox.width + (isLeft ? -dx : dx),
        (cropStartBox.height + (isTop ? -dy : dy)) * ratio
      );

      const anchorX = isLeft
        ? cropStartBox.x + cropStartBox.width
        : cropStartBox.x;

      const anchorY = isTop
        ? cropStartBox.y + cropStartBox.height
        : cropStartBox.y;

      const maxWidth = Math.min(
        isLeft ? anchorX - bounds.left : rightEdge - anchorX,
        (isTop ? anchorY - bounds.top : bottomEdge - anchorY) * ratio
      );

      width = Math.min(width, maxWidth);

      next.width = width;
      next.height = width / ratio;
      next.x = isLeft ? anchorX - width : anchorX;
      next.y = isTop ? anchorY - next.height : anchorY;
    }

    else if (isLeft || isRight) {
      // Left and right handles
      let width = cropStartBox.width + (isLeft ? -dx : dx);

      const centerY = cropStartBox.y + cropStartBox.height / 2;

      const maxWidth = Math.min(
        isLeft ? cropStartBox.x + cropStartBox.width - bounds.left
          : rightEdge - cropStartBox.x,
        2 * Math.min(centerY - bounds.top, bottomEdge - centerY) * ratio
      );

      width = Math.max(minSize, Math.min(width, maxWidth));

      next.width = width;
      next.height = width / ratio;
      next.x = isLeft
        ? cropStartBox.x + cropStartBox.width - width
        : cropStartBox.x;
      next.y = centerY - next.height / 2;
    }

    else if (isTop || isBottom) {
      // Top and bottom handles
      let height = cropStartBox.height + (isTop ? -dy : dy);

      const centerX = cropStartBox.x + cropStartBox.width / 2;

      const maxHeight = Math.min(
        isTop ? cropStartBox.y + cropStartBox.height - bounds.top
          : bottomEdge - cropStartBox.y,
        2 * Math.min(centerX - bounds.left, rightEdge - centerX) / ratio
      );

      height = Math.max(minSize / ratio, Math.min(height, maxHeight));

      next.height = height;
      next.width = height * ratio;
      next.x = centerX - next.width / 2;
      next.y = isTop
        ? cropStartBox.y + cropStartBox.height - height
        : cropStartBox.y;
    }
  }

  cropBox = next;
  showCropBox();
});
////////////////////////////////////////

cropOverlay.addEventListener("pointerup", () => {
  cropAction = null;
  cropStartBox = null;
});

cropOverlay.addEventListener("pointercancel", () => {
  cropAction = null;
  cropStartBox = null;
});
//////////////////////////////////
function stopCropDrag() {
  cropAction = null;
  cropStartBox = null;
}

cropOverlay.addEventListener("pointerup", stopCropDrag);
cropOverlay.addEventListener("pointercancel", stopCropDrag);

// APPLY CROP

document.getElementById("crop").onclick = () => {
  if (!imageLoaded) return;

  if (!cropBox) {
    startCrop();
    return;
  }

  const bounds = getCropBounds();

  // Convert the crop rectangle from wrapper coordinates
  // into canvas coordinates.
  const scaleX = source.width / bounds.width;
  const scaleY = source.height / bounds.height;

  const x = (cropBox.x - bounds.left) * scaleX;
  const y = (cropBox.y - bounds.top) * scaleY;
  const width = cropBox.width * scaleX;
  const height = cropBox.height * scaleY;

  const sx = Math.max(0, Math.round(x));
  const sy = Math.max(0, Math.round(y));
  const sw = Math.min(source.width - sx, Math.round(width));
  const sh = Math.min(source.height - sy, Math.round(height));

  if (sw < 1 || sh < 1) return;

  snapshot();

  const temp = cloneCanvas(source);

  source.width = sw;
  source.height = sh;

  sourceCtx.clearRect(0, 0, sw, sh);
  sourceCtx.drawImage(temp, sx, sy, sw, sh, 0, 0, sw, sh);

  cropBox = null;
  cropOverlay.classList.remove("active");

  render();
};

// BEFORE / AFTER

function showOriginal() {
  if (!imageLoaded) return;

  isComparing = true;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(original, 0, 0);
}

function showEdited() {
  if (!imageLoaded) return;

  isComparing = false;
  render();
}

$("compare").addEventListener("pointerdown", showOriginal);
$("compare").addEventListener("pointerup", showEdited);
$("compare").addEventListener("pointerleave", showEdited);
$("compare").addEventListener("pointercancel", showEdited);

// SPOT HEALING
// Replaces a small clicked patch with nearby pixels.
// This is a simple clone-style retouching operation,
// not semantic AI blemish removal.



// RESET ADJUSTMENTS


function resetAdjustments() {
  if (!imageLoaded) return;

  snapshot();

  // Reset the main photo adjustments.
  settings = { ...defaults };
  activeFilter = "original";

  // Reset face beauty adjustments.
  faceSettings = { skin: 0, teeth: 0, eyes: 0 };

  Object.values(faceIds).forEach(id => {
    $(id).value = 0;
    $(id + "Out").textContent = "0";
  });

  $("showLandmarks").checked = false;

  // Reset background effects.
  backgroundMode = "original";
  bgBlur.value = 0;
  bgBlurOut.textContent = "0";

  // Reset portrait reshaping.
  reshapeEnabled = false;
  reshapeBaseCanvas = null;

  Object.values(reshapeControls).forEach(control => {
    control.value = 0;
  });

  Object.values(reshapeOutputs).forEach(output => {
    output.textContent = "0";
  });

  $("reshapeStatus").textContent = "DISABLED";
  $("enableReshape").textContent = "✧ Enable Reshaping";

  // Clear all healing data.
  healingStrokes = [];
  healingUndoStack = [];
  activeHealingStroke = null;
  healingStrokeBase = null;

  healingEnabled.checked = false;
  healingStatus.textContent = "READY";

  // Update controls and redraw the image.
  syncControls();
  render();
}


$("resetAdjustments").onclick = resetAdjustments;

// RESET ENTIRE PHOTO


// RESET ENTIRE PHOTO TO ORIGINAL UPLOADED STATE

$("reset").onclick = () => {
  if (!imageLoaded) return;

  // Save current state so Undo can still work.
  snapshot();

  // 1. Restore the original uploaded image.
  source.width = original.width;
  source.height = original.height;

  sourceCtx.clearRect(0, 0, source.width, source.height);
  sourceCtx.drawImage(original, 0, 0);

  // 2. Reset all ordinary adjustments.
  settings = { ...defaults };
  manualSettings = { ...defaults };

  activeFilter = "original";
  filterStrength = 100;

  $("filterStrength").value = 100;
  $("filterStrengthOut").textContent = "100%";

  // 3. Reset face beauty.
  faceSettings = { skin: 0, teeth: 0, eyes: 0 };
  facePoints = [];
  faceDetected = false;

  Object.values(faceIds).forEach(id => {
    $(id).value = 0;
    $(id + "Out").textContent = "0";
  });

  $("showLandmarks").checked = false;
  $("faceStatus").textContent = "NOT ANALYSED";
  faceMessage("Upload a photo to begin face analysis.");

  // 4. Reset background editing.
  backgroundMode = "original";
  subjectMaskCanvas = null;

  bgBlur.value = 0;
  bgBlurOut.textContent = "0";

  bgStatus.textContent = "READY";
  bgMessage.textContent = "Detect a subject to begin.";

  // 5. Reset portrait reshaping.
  reshapeEnabled = false;
  reshapeBaseCanvas = null;

  Object.values(reshapeControls).forEach(control => {
    control.value = 0;
    control.disabled = true;
  });

  Object.values(reshapeOutputs).forEach(output => {
    output.textContent = "0";
  });

  $("reshapeStatus").textContent = "DISABLED";
  $("enableReshape").textContent = "✧ Enable Reshaping";
  $("enableReshape").disabled = true;

  // 6. Reset Healing Studio.
  healingStrokes = [];
  healingUndoStack = [];
  activeHealingStroke = null;
  healingStrokeBase = null;

  healingEnabled.checked = false;
  healingStatus.textContent = "READY";

  // 7. Reset Resize controls.
  resizeWidth.value = original.width;
  resizeHeight.value = original.height;
  resizeRatio = original.width / original.height;
  lockAspect.checked = true;

  // 8. Reset Straighten controls.
  straightenAngle.value = 0;
  straightenOut.textContent = "0°";
  straightenOriginalCanvas = null;

  // 9. Reset comparison mode.
  isComparing = false;

  // 10. Refresh all editor controls and canvas.
  syncControls();
  render();
};

// EXPORT FULL RESOLUTION EDIT

$("download").onclick = () => {
  if (!imageLoaded) {
    alert("Upload a photo before exporting.");
    return;
  }

  const output = document.createElement("canvas");
  const outputCtx = output.getContext("2d");

  const previousFlag = includeTextInRender;

  try {
    // Include all text and shapes in the exported photograph.
    includeTextInRender = true;
    render();

    output.width = canvas.width;
    output.height = canvas.height;

    outputCtx.drawImage(canvas, 0, 0);

  } catch (error) {
    alert("Export failed. Please try again.");
    console.error(error);
    return;

  } finally {
    // Restore the normal editing preview.
    includeTextInRender = previousFlag;
    render();
    syncTextLayer();
  }

  output.toBlob(blob => {
    if (!blob) {
      alert("Export failed. Please try again.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "FAIZA-photo.png";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
};


// INITIAL DISPLAY

syncControls();

/* =====================================
   FAIZA AI - FACE BEAUTY ENGINE
   ===================================== */

let faceLandmarker = null;
let facePoints = [];
let faceDetected = false;
// FAIZA — SEPARATE FACE SKIN SEGMENTATION
let skinSegmenter = null;
let faceSkinMaskCanvas = null;
let protectedFaceSkinMaskCanvas = null;
let faceSettings = {
  skin: 0,
  teeth: 0,
  eyes: 0
};

const faceIds = {
  skin: "skinRetouch",
  teeth: "teeth",
  eyes: "eyeBright"
};


// =====================================
// FAIZA — MAKEUP STUDIO CONTROLS
// =====================================

const makeupControls = {
  makeupIntensity: $("makeupIntensity"),
  foundationColour: $("foundationColour"),
foundationCoverage: $("foundationCoverage"),
foundationBlend: $("foundationBlend"),
  lipstickIntensity: $("lipstickIntensity"),
  lipstickColour: $("lipstickColour"),
  lipLinerColour: $("lipLinerColour"),
lipLinerIntensity: $("lipLinerIntensity"),
lipLinerThickness: $("lipLinerThickness"),
lipLinerBlend: $("lipLinerBlend"),
  eyeshadowIntensity: $("eyeshadowIntensity"),
  eyeshadowColour: $("eyeshadowColour"),
  eyelinerIntensity: $("eyelinerIntensity"),
  eyeLook: $("eyeLook"),
eyeLookIntensity: $("eyeLookIntensity"),
  eyelashIntensity: $("eyelashIntensity"),
  eyebrowIntensity: $("eyebrowIntensity"),
  eyebrowStyle: $("eyebrowStyle"),
eyebrowThickness: $("eyebrowThickness"),
eyebrowColour: $("eyebrowColour"),
eyebrowArch: $("eyebrowArch"),
  blushIntensity: $("blushIntensity"),
  blushColour: $("blushColour"),
  underEyeHighlight: $("underEyeHighlight"),
underEyeColour: $("underEyeColour"),
underEyeBlend: $("underEyeBlend")
  
};

const makeupOutputs = {
  makeupIntensity: $("makeupIntensityOut"),
  foundationCoverage: $("foundationCoverageOut"),
foundationBlend: $("foundationBlendOut"),
  lipstickIntensity: $("lipstickIntensityOut"),
  lipLinerIntensity: $("lipLinerIntensityOut"),
lipLinerThickness: $("lipLinerThicknessOut"),
lipLinerBlend: $("lipLinerBlendOut"),
  eyeshadowIntensity: $("eyeshadowIntensityOut"),
  eyelinerIntensity: $("eyelinerIntensityOut"),
  eyelashIntensity: $("eyelashIntensityOut"),
  eyebrowIntensity: $("eyebrowIntensityOut"),
  eyebrowThickness: $("eyebrowThicknessOut"),
eyebrowArch: $("eyebrowArchOut"),
  blushIntensity: $("blushIntensityOut"),
  underEyeHighlight: $("underEyeHighlightOut"),
underEyeBlend: $("underEyeBlendOut")
};

// FAIZA — FOUNDATION CONTROL LISTENERS

["foundationCoverage", "foundationBlend"].forEach(key => {
  const control = makeupControls[key];
  const output = makeupOutputs[key];

  control.addEventListener("input", () => {
    output.textContent = control.value + "%";

    if (faceDetected) {
      render();
    }
  });
});

makeupControls.foundationColour.addEventListener("input", () => {
  if (faceDetected) {
    render();
  }
});

// =====================================
// FAIZA — MAKEUP STUDIO SLIDER DISPLAYS
// =====================================

Object.keys(makeupControls).forEach(key => {
  const control = makeupControls[key];
  const output = makeupOutputs[key];

  if (!control) return;

  // Show the starting value.
  if (output) {
    output.textContent = control.value;
  }

  // Update the display whenever the control changes.
  control.addEventListener("input", () => {
    if (output) {
      output.textContent = control.value;
    }

    // Face detection remains under the AI Face tab.
    if (!faceDetected) {
      const message = $("makeupMessage");

if (message) {
  message.textContent =
    "Please analyse your face under AI Face first.";
}
    }
  });
});
// =====================================
// FAIZA — MAKEUP SETTINGS
// =====================================

let makeupSettings = {
  intensity: 50,
  lipstick: 0,
  lipstickColour: "#d94b70",
  lipLinerColour: "#8b3548",
lipLinerIntensity: 0,
lipLinerThickness: 35,
lipLinerBlend: 50,
  eyeshadow: 0,
  eyeshadowColour: "#9b65a8",
  eyeliner: 0,
  eyeLook: "natural",
eyeLookIntensity: 50,
  eyelashes: 0,
  eyebrowStyle: "natural",
eyebrowThickness: 50,
eyebrowColour: "#49302b",
eyebrowArch: 50,
  eyebrows: 0,
  blush: 0,
  blushColour: "#e87585",
  blushStyle: "cream",
blushPlacement: "apples",
blushBlend: 70,
blushFinish: "natural",
  underEyeHighlight: 0,
underEyeColour: "#f6d9c8",
underEyeBlend: 75
};
// =====================================
// FAIZA — CONNECT MAKEUP SETTINGS
// =====================================

const makeupSettingMap = {
  makeupIntensity: "intensity",
  lipstickIntensity: "lipstick",
  lipstickColour: "lipstickColour",
  lipLinerColour: "lipLinerColour",
lipLinerIntensity: "lipLinerIntensity",
lipLinerThickness: "lipLinerThickness",
lipLinerBlend: "lipLinerBlend",
  eyeshadowIntensity: "eyeshadow",
  eyeshadowColour: "eyeshadowColour",
  eyelinerIntensity: "eyeliner",
  eyeLook: "eyeLook",
eyeLookIntensity: "eyeLookIntensity",
  eyelashIntensity: "eyelashes",
  eyebrowIntensity: "eyebrows",
  eyebrowStyle: "eyebrowStyle",
eyebrowThickness: "eyebrowThickness",
eyebrowColour: "eyebrowColour",
eyebrowArch: "eyebrowArch",
  blushIntensity: "blush",
  blushColour: "blushColour",
  underEyeHighlight: "underEyeHighlight",
underEyeColour: "underEyeColour",
underEyeBlend: "underEyeBlend"
};

Object.entries(makeupSettingMap).forEach(([controlId, setting]) => {
  const control = makeupControls[controlId];

  if (!control) return;

  control.addEventListener("input", () => {
    makeupSettings[setting] =
      control.type === "range"
        ? Number(control.value)
        : control.value;

    if (faceDetected) {
  render();
}

const message = $("makeupMessage");

if (message) {
  message.textContent = faceDetected
    ? "Makeup settings updated."
    : "Please analyse your face under AI Face first.";
}
  if (controlId === "eyeLookIntensity") {
  const output = $("eyeLookIntensityOut");

  if (output) {
    output.textContent = control.value;
  }
}});
});
/////////////////////////////////////////////////////////////////////

  // =====================================
  // FAIZA — NATURAL AND GLAMOUR PRESETS
  // =====================================

function setMakeupPreset(preset) {
  const values = preset === "glamour"
    ? {
        makeupIntensity: 100,
        foundationCoverage: 100,
        foundationBlend: 70,
        lipstickIntensity: 85,
        eyeshadowIntensity: 80,
        eyelinerIntensity: 85,
        eyelashIntensity: 90,
        eyebrowIntensity: 70,
        blushIntensity: 20,
        lipstickColour: "#b51f50",
        eyeshadowColour: "#75416f",
        blushColour: "#e45b78"
      }
    : {
        makeupIntensity: 65,
        lipstickIntensity: 35,
        eyeshadowIntensity: 25,
        eyelinerIntensity: 20,
        eyelashIntensity: 30,
        eyebrowIntensity: 25,
        blushIntensity: 25,
        lipstickColour: "#d98288",
        eyeshadowColour: "#bd9a91",
        blushColour: "#e9a0a0"
      };

  // Update controls without dispatching extra input events.
  Object.entries(values).forEach(([id, value]) => {
    const control = makeupControls[id];
    if (!control) return;

    control.value = value;

    const output = makeupOutputs[id];
    if (output) {
      output.textContent = value;
    }
  });

  // Update skin retouch.
  const skinRetouchLevel =
    preset === "glamour" ? 85 : 25;

  const skinRetouchControl = $("skinRetouch");
  const skinRetouchOutput = $("skinRetouchOut");

  if (skinRetouchControl) {
    skinRetouchControl.value = skinRetouchLevel;
  }

  if (skinRetouchOutput) {
    skinRetouchOutput.textContent = skinRetouchLevel;
  }

  faceSettings.skin = skinRetouchLevel;
  makeupSettings.intensity = values.makeupIntensity;

  const message = $("makeupMessage");

  if (message) {
    message.textContent =
      preset === "glamour"
        ? "Glamour makeup selected."
        : "Natural makeup selected.";
  }

  // Render only once.
  if (faceDetected) {
    render();
  }
}

  $("makeupNatural").addEventListener("click", () => {
    setMakeupPreset("natural");
  });

  $("makeupGlamour").addEventListener("click", () => {
    setMakeupPreset("glamour");
  });
$("matchLipLiner").addEventListener("click", () => {
  const lipstickColour = makeupControls.lipstickColour;
  const lipLinerColour = makeupControls.lipLinerColour;

  if (!lipstickColour || !lipLinerColour) return;

  lipLinerColour.value = lipstickColour.value;

  lipLinerColour.dispatchEvent(
    new Event("input", { bubbles: true })
  );
});
// FAIZA — LIVE EYE MAKEUP UPDATES

const eyeLookSelect = $("eyeLook");
const eyeLookIntensity = $("eyeLookIntensity");

function updateEyeMakeupLive() {
  if (!imageLoaded || !eyeLookSelect || !eyeLookIntensity) return;

  makeupSettings.eyeLook = eyeLookSelect.value;
  makeupSettings.eyeLookIntensity = Number(eyeLookIntensity.value);

  render();
}

eyeLookSelect?.addEventListener("change", updateEyeMakeupLive);
eyeLookIntensity?.addEventListener("input", updateEyeMakeupLive);
////////////////////////////////////////////////////////////////



function faceMessage(message) {
  $("faceMessage").textContent = message;
}

function polygonPath(points, indices) {
  const path = new Path2D();

  indices.forEach((index, i) => {
    const p = points[index];

    if (!p) return;

    const x = p.x * canvas.width;
    const y = p.y * canvas.height;

    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });

  path.closePath();
  return path;
}

 // =====================================
 // FAIZA — EXPANDED FACIAL SKIN MASK
 // =====================================


function createExpandedSkinMask(face, w, h) {

  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = h;

  const maskCtx = mask.getContext("2d");

  // Original facial mask with soft edge expansion.
  const expansion = Math.max(3, w * 0.008);

  maskCtx.save();

  maskCtx.fillStyle = "#ffffff";
  maskCtx.shadowColor = "#ffffff";
  maskCtx.shadowBlur = expansion;
  maskCtx.shadowOffsetX = 0;
  maskCtx.shadowOffsetY = 0;

  maskCtx.fill(polygonPath(face, faceOval));

  maskCtx.restore();

  // FAIZA — ADDITIONAL UPPER FOREHEAD COVERAGE.
  // Follow the forehead contour and extend it gently upwards.

  const foreheadIndices = [
    234,127,162,21,54,103,67,109,
    10,
    338,297,332,284,251,389,356,454
  ];

  const foreheadPoints = foreheadIndices
    .map(index => face[index])
    .filter(Boolean);

  if (foreheadPoints.length === foreheadIndices.length) {

    const foreheadPath = new Path2D();
    const count = foreheadPoints.length;

    // Original forehead boundary, from one temple to the other.
    foreheadPoints.forEach((p, i) => {
      const x = p.x * w;
      const y = p.y * h;

      if (i === 0) foreheadPath.moveTo(x, y);
      else foreheadPath.lineTo(x, y);
    });

    // Return along a gently raised boundary.
    for (let i = count - 1; i >= 0; i--) {

      const p = foreheadPoints[i];

      const progress = i / (count - 1);
      const lift = Math.sin(progress * Math.PI) * h * 0.018;

      foreheadPath.lineTo(
        p.x * w,
        p.y * h - lift
      );
    }

    foreheadPath.closePath();

    maskCtx.save();
    maskCtx.fillStyle = "#ffffff";
    maskCtx.fill(foreheadPath);
    maskCtx.restore();
  }

  // Protect the eyes and mouth.
  maskCtx.save();

  maskCtx.globalCompositeOperation = "destination-out";
  maskCtx.fillStyle = "#000000";

  maskCtx.fill(polygonPath(face, leftEye));
  maskCtx.fill(polygonPath(face, rightEye));
  maskCtx.fill(polygonPath(face, innerMouth));

  maskCtx.restore();

  return mask;
}

const faceOval = [
  10,338,297,332,284,251,389,356,454,323,
  361,288,397,365,379,378,400,377,152,148,
  176,149,150,136,172,58,132,93,234,127,
  162,21,54,103,67,109,10
];

const leftEye = [
  263,249,390,373,374,380,381,382,362,398,
  384,385,386,387,388,466,263
];

const rightEye = [
  33,7,163,144,145,153,154,155,133,173,
  157,158,159,160,161,246,33
];

const innerMouth = [
  78,191,80,81,82,13,312,311,310,415,
  308,324,318,402,317,14,87,178,88,95,78
];

const leftEyeCentre = [468,469,470,471,472];
const rightEyeCentre = [473,474,475,476,477];

async function loadFaceEngine() {
  if (faceLandmarker) return true;

  faceMessage("Loading facial recognition model...");

  try {
    const visionModule = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs"
    );

    const vision = await visionModule.FilesetResolver
      .forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
      );

    faceLandmarker = await visionModule.FaceLandmarker
      .createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "IMAGE",
        numFaces: 5,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5
      });

    faceMessage("AI facial recognition ready.");
    return true;

  } catch (error) {
    console.error(error);
    faceMessage(
      "Could not load the AI model. Check your internet connection and try again."
    );
    return false;
  }
}

async function analyseFace(event) {
  if (!imageLoaded) {
    faceMessage("Upload a photo first.");
    return;
  }

const button = event.currentTarget;

  button.disabled = true;
  button.textContent = "Analysing...";

  try {
    const ready = await loadFaceEngine();

    if (!ready) return;

    const result = faceLandmarker.detect(source);

   facePoints = result.faceLandmarks || [];
faceDetected = facePoints.length > 0;

protectedFaceSkinMaskCanvas = null;
   
$("enableReshape").disabled = !faceDetected;
    if (!faceDetected) {
      $("faceStatus").textContent = "NO FACE FOUND";
      faceMessage("No face was detected. Try a clearer portrait.");
      return;
    }
// Prepare the protected AI facial skin mask.
try {
  protectedFaceSkinMaskCanvas =
    await createProtectedFaceSkinMask();

  console.log("FAIZA AI skin mask ready.");
} catch (error) {
  console.error("AI skin mask preparation failed:", error);
}
    $("faceStatus").textContent =
      facePoints.length + " FACE(S) FOUND";

    faceMessage(
      "Face landmarks detected. Your targeted beauty controls are ready."
    );

    render();

  } catch (error) {
    console.error(error);
    faceMessage("Face analysis failed. Please try another photo.");
  } finally {
    button.disabled = false;
    button.textContent = "✧ Analyse My Face";
  }
}
///////////////////////////////////////////
$("analyzeFace").addEventListener("click", analyseFace);

$("analyzeReshapeFace").addEventListener("click", analyseFace);

document
  .getElementById("previewSkinMask")
  .addEventListener("click", previewFaceSkinMask);
////////////////////////////////////////////



// FACE CONTROL INPUTS

Object.entries(faceIds).forEach(([key, id]) => {
  const input = $(id);
  const output = $(id + "Out");

  input.addEventListener("input", () => {
    faceSettings[key] = Number(input.value);

    output.textContent = input.value;
    render();
  });
});

$("showLandmarks").addEventListener("change", render);

// ===========================================
// FAIZA AI — NATURAL PERFECTION & GLAMOUR
// BEAUTY PRESETS


let beautyStyle = "natural";
let autoBeautyApplied = false;

const naturalBeauty = $("naturalBeauty");
const glamourBeauty = $("glamourBeauty");
const beautyIntensity = $("beautyIntensity");
const beautyIntensityOut = $("beautyIntensityOut");
const applyAutoBeauty = $("applyAutoBeauty");
const resetAutoBeauty = $("resetAutoBeauty");

// Maximum effect values for each style.
const beautyPresets = {
  natural: {
    skin: 55,
    teeth: 25,
    eyes: 20
  },

  glamour: {
    skin: 75,
    teeth: 55,
    eyes: 60
  }
};

// Select the Natural or Glamour style.
function selectBeautyStyle(style) {
  beautyStyle = style;

  naturalBeauty.classList.toggle(
    "active",
    style === "natural"
  );

  glamourBeauty.classList.toggle(
    "active",
    style === "glamour"
  );

  // Update the effects immediately if a preset
  // has already been applied.
  if (autoBeautyApplied) {
    applyBeautyPreset();
  }
}

naturalBeauty.addEventListener("click", () => {
  selectBeautyStyle("natural");
});

glamourBeauty.addEventListener("click", () => {
  selectBeautyStyle("glamour");
});

// Calculate and apply the selected beauty preset.
function applyBeautyPreset() {
  if (!faceDetected || !facePoints.length) {
    faceMessage("Please analyse your face before applying Auto Beauty.");
    return false;
  }

  const intensity = Number(beautyIntensity.value) / 100;
  const preset = beautyPresets[beautyStyle];

  faceSettings.skin = Math.round(preset.skin * intensity);
  faceSettings.teeth = Math.round(preset.teeth * intensity);
  faceSettings.eyes = Math.round(preset.eyes * intensity);

  // Keep the existing manual sliders in sync.
  Object.entries(faceIds).forEach(([key, id]) => {
    $(id).value = faceSettings[key];
    $(id + "Out").textContent = faceSettings[key];
  });

  autoBeautyApplied = true;

  faceMessage(
    beautyStyle === "natural"
      ? "Natural Perfection applied. Adjust the intensity to refine your look."
      : "Glamour applied. Adjust the intensity to refine your look."
  );

  render();

  return true;
}

// Apply button.
applyAutoBeauty.addEventListener("click", () => {
  applyBeautyPreset();
});

// Intensity slider.
beautyIntensity.addEventListener("input", () => {
  beautyIntensityOut.textContent = beautyIntensity.value;

  // Update the effect live after the preset is applied.
  if (autoBeautyApplied) {
    applyBeautyPreset();
  }
});

// Reset only the automatic beauty effects.
resetAutoBeauty.addEventListener("click", () => {
  faceSettings = {
    skin: 0,
    teeth: 0,
    eyes: 0
  };

  autoBeautyApplied = false;

  beautyIntensity.value = 50;
  beautyIntensityOut.textContent = "50";

  Object.values(faceIds).forEach(id => {
    $(id).value = 0;
    $(id + "Out").textContent = "0";
  });

  render();

  faceMessage("Beauty effects reset. Your original face appearance is restored.");
});

console.log("FAIZA AI Natural Perfection & Glamour loaded.");


// FACE-AWARE EFFECTS


function applyFaceEffects() {
  if (!faceDetected || !facePoints.length) return;

  const w = canvas.width;
  const h = canvas.height;
  const points = facePoints;

  const smooth = faceSettings.skin;
  const teeth = faceSettings.teeth;
  const eyes = faceSettings.eyes;
  
// Automatic blemish and spot repair.
if (smooth > 0) {
  applyAutomaticBlemishRepair(smooth);
}
  // =====================================
// FAIZA — NATURAL FULL-COVERAGE FOUNDATION
// =====================================

// =====================================
// FAIZA — FULL FACE FOUNDATION
// =====================================

const foundationCoverage =
  Number($("foundationCoverage").value) / 100;

const foundationBlend =
  Number($("foundationBlend").value) / 100;

const foundationColour =
  $("foundationColour").value;

if (foundationCoverage > 0) {

  points.forEach(face => {

    const foundationMask =
      document.createElement("canvas");

    foundationMask.width = w;
    foundationMask.height = h;

    const foundationCtx =
      foundationMask.getContext("2d");

    // Use the existing full-face boundary.
    // Use the improved AI facial skin mask.
foundationCtx.fillStyle = "#ffffff";

if (protectedFaceSkinMaskCanvas) {
  foundationCtx.drawImage(
    protectedFaceSkinMaskCanvas,
    0,
    0,
    w,
    h
  );
} else {
  foundationCtx.fill(
    polygonPath(face, faceOval)
  );
}
    // Protect eyes, eyebrows and lips.
    foundationCtx.globalCompositeOperation =
      "destination-out";

    foundationCtx.fill(polygonPath(face, leftEye));
    foundationCtx.fill(polygonPath(face, rightEye));
    foundationCtx.fill(polygonPath(face, innerMouth));

    foundationCtx.globalCompositeOperation =
      "source-over";

    // Soften the foundation boundary.
    const softenedMask =
      document.createElement("canvas");

    softenedMask.width = w;
    softenedMask.height = h;

    const softenedCtx =
      softenedMask.getContext("2d");

    softenedCtx.filter = "blur(4px)";
    softenedCtx.drawImage(foundationMask, 0, 0);
    softenedCtx.filter = "none";

    // Apply foundation colour only inside the face.
    const foundationLayer =
      document.createElement("canvas");

    foundationLayer.width = w;
    foundationLayer.height = h;

    const layerCtx =
      foundationLayer.getContext("2d");

    layerCtx.fillStyle = foundationColour;
    layerCtx.fillRect(0, 0, w, h);

    layerCtx.globalCompositeOperation =
      "destination-in";

    layerCtx.drawImage(softenedMask, 0, 0);

    // Blend with the original photograph.
    ctx.save();

    ctx.globalAlpha =
      foundationCoverage * (0.15 + foundationBlend * 0.45);

    ctx.drawImage(foundationLayer, 0, 0);

    ctx.restore();
  });
}

  // =====================================
  // 1. ADVANCED SKIN SMOOTHING
  // =====================================

  if (smooth > 0) {
    points.forEach(face => {
    const mask = protectedFaceSkinMaskCanvas
  ? protectedFaceSkinMaskCanvas
  : createExpandedSkinMask(face, w, h);
      // Smoothing increases with intensity.
      const intensity = smooth / 100;

      const blurAmount = 2 + intensity * 3.5;
      const blendAmount = 0.25 + intensity * 0.4;

      const softened = document.createElement("canvas");
      softened.width = w;
      softened.height = h;

      const softCtx = softened.getContext("2d");

      softCtx.filter = `blur(${blurAmount}px)`;
      softCtx.drawImage(canvas, 0, 0);
      softCtx.filter = "none";

      // Apply smoothing only inside the protected face mask.
      softCtx.globalCompositeOperation = "destination-in";
      softCtx.drawImage(mask, 0, 0);

      ctx.save();
      ctx.globalAlpha = blendAmount;
      ctx.drawImage(softened, 0, 0);
      ctx.restore();

      // =====================================
      // 2. SUBTLE SKIN TONE FINISH
      // =====================================

      const toneLayer = document.createElement("canvas");
      toneLayer.width = w;
      toneLayer.height = h;

      const toneCtx = toneLayer.getContext("2d");

      toneCtx.fillStyle = "#f5e5da";
      toneCtx.fillRect(0, 0, w, h);

      toneCtx.globalCompositeOperation = "destination-in";
      toneCtx.drawImage(mask, 0, 0);

      ctx.save();
      ctx.globalAlpha = intensity * 0.075;
      ctx.drawImage(toneLayer, 0, 0);
      ctx.restore();
    });
  }

  // =====================================
  // 3. NATURAL TEETH WHITENING
  // =====================================

  if (teeth > 0) {
    points.forEach(face => {
      const mouth = polygonPath(face, innerMouth);

      ctx.save();
      ctx.clip(mouth);

      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = teeth / 100 * 0.45;

      ctx.fillStyle = "#fff8eb";
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
    });
  }

  // =====================================
  // 4. EYE BRIGHTENING
  // =====================================

  if (eyes > 0) {
    points.forEach(face => {
      const centres = [
        leftEyeCentre,
        rightEyeCentre
      ];

      centres.forEach(indices => {
        const valid = indices
          .map(index => face[index])
          .filter(Boolean);

        if (!valid.length) return;

        const x = valid.reduce((sum, p) => sum + p.x, 0)
          / valid.length * w;

        const y = valid.reduce((sum, p) => sum + p.y, 0)
          / valid.length * h;

        const radius = Math.max(8, w * 0.014);

        const gradient = ctx.createRadialGradient(
          x, y, 1,
          x, y, radius
        );

        gradient.addColorStop(
          0,
          "rgba(255,255,245,0.32)"
        );

        gradient.addColorStop(
          1,
          "rgba(255,255,245,0)"
        );

        ctx.save();
        ctx.globalAlpha = eyes / 100;
        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });
    });
  }
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  
  // =====================================
  // FAIZA — COMPLETE VIRTUAL MAKEUP ENGINE
  // =====================================

  const overall = makeupSettings.intensity / 100;

  if (overall > 0) {
    points.forEach(face => {

      // Convert facial landmark indices into a canvas path.
      function makeupPath(indices) {
        const path = new Path2D();

        indices.forEach((index, i) => {
          const point = face[index];
          if (!point) return;

          const x = point.x * w;
          const y = point.y * h;

          if (i === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        });

        path.closePath();
        return path;
      }

      function makeupPoint(index) {
        const p = face[index];
        if (!p) return null;

        return {
          x: p.x * w,
          y: p.y * h
        };
      }

      // ---------------------------------
      // 1. LIPSTICK
      // ---------------------------------

      const lipAmount =
        makeupSettings.lipstick / 100 * overall;

      if (lipAmount > 0) {
        const outerLip = [
          61,185,40,39,37,0,267,269,270,409,
          291,375,321,405,314,17,84,181,91,146
        ];

        const innerLip = [
          78,191,80,81,82,13,312,311,310,415,
          308,324,318,402,317,14,87,178,88,95
        ];

        const lipPath = new Path2D();
        const outer = makeupPath(outerLip);
        const inner = makeupPath(innerLip);

        // Compound path: leaves the mouth opening clear.
        lipPath.addPath(outer);
        lipPath.addPath(inner);

        ctx.save();
        ctx.globalAlpha = lipAmount * 0.72;
        ctx.fillStyle = makeupSettings.lipstickColour;
        ctx.fill(lipPath, "evenodd");
        ctx.restore();
      }

      // ---------------------------------
      // 1B. FAIZA — LIP LINER
      // ---------------------------------

      const lipLinerAmount =
        makeupSettings.lipLinerIntensity / 100 * overall;

      if (lipLinerAmount > 0) {

        const outerLip = [
          61,185,40,39,37,0,267,269,270,409,
          291,375,321,405,314,17,84,181,91,146
        ];

        const linerPath = makeupPath(outerLip);

        const linerThickness =
          w * (0.0015 +
          (makeupSettings.lipLinerThickness / 100) * 0.005);

        const linerBlend =
          (makeupSettings.lipLinerBlend / 100) *
          w * 0.0015;

        ctx.save();

        ctx.globalAlpha = lipLinerAmount * 0.9;
        ctx.strokeStyle = makeupSettings.lipLinerColour;
        ctx.lineWidth = linerThickness;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Softens the liner according to the blending slider.
        ctx.filter = `blur(${linerBlend}px)`;

        ctx.stroke(linerPath);

        ctx.restore();
      }

      // ---------------------------------
      // 2. EYESHADOW
      // ---------------------------------

      // ---------------------------------
// FAIZA — CURVED UPPER EYELID EYESHADOW
// ---------------------------------

const shadowAmount =
  makeupSettings.eyeshadow / 100 * overall;

if (shadowAmount > 0) {

  // Upper eyelid contours.
  const shadowEyes = [
    [263, 466, 388, 387, 386, 385, 384, 398, 362],
    [33, 246, 161, 160, 159, 158, 157, 173, 133]
  ];

  shadowEyes.forEach(indices => {

    const eyePoints = indices
      .map(index => makeupPoint(index))
      .filter(Boolean);

    if (eyePoints.length < 5) return;

    // Position the shadow above the eyelid.
    const offset = h * 0.016;

    const shadowPoints = eyePoints.map(p => ({
      x: p.x,
      y: p.y - offset
    }));

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(shadowPoints[0].x, shadowPoints[0].y);

    // Smooth curved line through the upper eyelid.
    for (let i = 1; i < shadowPoints.length - 1; i++) {

      const current = shadowPoints[i];
      const next = shadowPoints[i + 1];

      ctx.quadraticCurveTo(
        current.x,
        current.y,
        (current.x + next.x) / 2,
        (current.y + next.y) / 2
      );
    }

    const last = shadowPoints[shadowPoints.length - 1];

    ctx.lineTo(last.x, last.y);

    ctx.strokeStyle = makeupSettings.eyeshadowColour;
    ctx.lineWidth = Math.max(3, h * 0.018);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = shadowAmount * 0.65;

    ctx.stroke();
    ctx.restore();
  });
}
      

// =============================================
// FAIZA — ANATOMICAL EYE MAKEUP ENGINE
// =============================================

const eyeLook = makeupSettings.eyeLook || "natural";
const eyeLookAmount = Math.max(
  0,
  Math.min(1, (makeupSettings.eyeLookIntensity || 0) / 100)
);

if (eyeLookAmount > 0) {

  const eyeDefinitions = [
    {
      upper: [263, 466, 388, 387, 386, 385, 384, 398, 362],
      brow: [336, 296, 334, 293, 300]
    },
    {
      upper: [33, 246, 161, 160, 159, 158, 157, 173, 133],
      brow: [70, 63, 105, 66, 107]
    }
  ];

  // Draw a smooth curve through facial landmarks.
  const drawSmoothCurve = (points, move = true) => {
    if (points.length < 2) return;

    if (move) {
      ctx.moveTo(points[0].x, points[0].y);
    }

    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;

      ctx.quadraticCurveTo(
        points[i].x,
        points[i].y,
        midX,
        midY
      );
    }

    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  eyeDefinitions.forEach(eye => {

    const upper = eye.upper
      .map(makeupPoint)
      .filter(Boolean);

    const brow = eye.brow
      .map(makeupPoint)
      .filter(Boolean);

    if (upper.length < 7 || brow.length < 3) return;

    const outer = upper[0];
    const inner = upper[upper.length - 1];

    const eyeCentre = {
      x: upper.reduce((s, p) => s + p.x, 0) / upper.length,
      y: upper.reduce((s, p) => s + p.y, 0) / upper.length
    };

    const browCentre = {
      x: brow.reduce((s, p) => s + p.x, 0) / brow.length,
      y: brow.reduce((s, p) => s + p.y, 0) / brow.length
    };

    const eyeWidth = Math.hypot(
      inner.x - outer.x,
      inner.y - outer.y
    );

    if (eyeWidth < 2) return;

    // Find the direction from eyelid towards eyebrow.
    const normalX = browCentre.x - eyeCentre.x;
    const normalY = browCentre.y - eyeCentre.y;
    const normalLength = Math.hypot(normalX, normalY) || 1;

    const nx = normalX / normalLength;
    const ny = normalY / normalLength;

    // Estimate the eyelid crease region from eye proportions.
    const creaseDistance = eyeWidth * 0.16;

    const crease = upper.map(p => ({
      x: p.x + nx * creaseDistance,
      y: p.y + ny * creaseDistance
    }));

    // Construct the actual upper eyelid makeup region.
    const lidPath = new Path2D();

    lidPath.moveTo(upper[0].x, upper[0].y);
    drawSmoothCurve(upper, false);

    const reversedCrease = [...crease].reverse();

    drawSmoothCurve(reversedCrease, false);
    lidPath.closePath();

    ctx.save();

    // Keep eyeshadow inside the fitted eyelid region.
    ctx.clip(lidPath);

    const fillLid = (colour, alpha) => {
      ctx.save();
      ctx.globalAlpha = eyeLookAmount * alpha;
      ctx.fillStyle = colour;
      ctx.fill(lidPath);
      ctx.restore();
    };

    const drawSoftCorner = (point, colour, opacity, radius) => {
      const gradient = ctx.createRadialGradient(
        point.x,
        point.y,
        1,
        point.x,
        point.y,
        radius
      );

      gradient.addColorStop(0, colour);
      gradient.addColorStop(1, "rgba(0,0,0,0)");

      ctx.save();
      ctx.globalAlpha = eyeLookAmount * opacity;
      ctx.fillStyle = gradient;
      ctx.fillRect(
        point.x - radius,
        point.y - radius,
        radius * 2,
        radius * 2
      );
      ctx.restore();
    };

    // -----------------------------------------
    // 1. NATURAL — SOFT NEUTRAL EYE SHADOW
    // -----------------------------------------

    if (eyeLook === "natural") {

      fillLid("rgba(157,119,99,0.48)", 0.48);

      // Subtle definition along the natural crease.
      ctx.save();
      ctx.beginPath();
      drawSmoothCurve(crease);

      ctx.strokeStyle = "rgba(110,78,67,0.45)";
      ctx.lineWidth = Math.max(1, eyeWidth * 0.018);
      ctx.lineCap = "round";
      ctx.globalAlpha = eyeLookAmount * 0.45;
      ctx.stroke();
      ctx.restore();
    }

    // -----------------------------------------
    // 2. SMOKY — GRADUATED DEEP EYE SHADOW
    // -----------------------------------------

    if (eyeLook === "smoky") {

      fillLid("rgba(76,53,78,0.72)", 0.72);

      // Deepen the outer corner.
      drawSoftCorner(
        outer,
        "rgba(36,25,42,0.85)",
        0.8,
        eyeWidth * 0.48
      );

      // Soft lash-line depth.
      ctx.save();
      ctx.beginPath();
      drawSmoothCurve(upper);

      ctx.strokeStyle = "rgba(35,25,40,0.85)";
      ctx.lineWidth = Math.max(2, eyeWidth * 0.055);
      ctx.lineCap = "round";
      ctx.globalAlpha = eyeLookAmount * 0.65;
      ctx.shadowColor = "rgba(35,25,40,0.7)";
      ctx.shadowBlur = eyeWidth * 0.08;
      ctx.stroke();
      ctx.restore();
    }

    // -----------------------------------------
    // 3. SHIMMER — LUMINOUS MOVABLE EYELID
    // -----------------------------------------

    if (eyeLook === "shimmer") {

      fillLid("rgba(174,130,157,0.42)", 0.55);

      const shimmer = ctx.createRadialGradient(
        eyeCentre.x,
        eyeCentre.y,
        1,
        eyeCentre.x,
        eyeCentre.y,
        eyeWidth * 0.42
      );

      shimmer.addColorStop(0, "rgba(255,229,238,0.95)");
      shimmer.addColorStop(0.45, "rgba(225,183,207,0.65)");
      shimmer.addColorStop(1, "rgba(205,160,185,0)");

      ctx.save();
      ctx.globalAlpha = eyeLookAmount * 0.8;
      ctx.fillStyle = shimmer;
      ctx.fill(lidPath);
      ctx.restore();
    }

    // -----------------------------------------
    // 4. CUT CREASE — DEFINED CREASE AND LID
    // -----------------------------------------

    if (eyeLook === "cutCrease") {

      // Soft colour on the eyelid.
      fillLid("rgba(218,185,202,0.65)", 0.7);

      // Defined crease following the fitted contour.
      ctx.save();

      ctx.beginPath();
      drawSmoothCurve(crease);

      ctx.strokeStyle = "rgba(91,54,85,0.9)";
      ctx.lineWidth = Math.max(1.5, eyeWidth * 0.035);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = eyeLookAmount * 0.85;
      ctx.shadowColor = "rgba(91,54,85,0.35)";
      ctx.shadowBlur = eyeWidth * 0.035;
      ctx.stroke();

      ctx.restore();
    }

    // -----------------------------------------
    // 5. HALO — DARK CORNERS, LUMINOUS CENTRE
    // -----------------------------------------

    if (eyeLook === "halo") {

      fillLid("rgba(112,76,112,0.55)", 0.55);

      // Darken both outer and inner corners.
      drawSoftCorner(
        outer,
        "rgba(65,39,75,0.9)",
        0.85,
        eyeWidth * 0.42
      );

      drawSoftCorner(
        inner,
        "rgba(65,39,75,0.9)",
        0.85,
        eyeWidth * 0.42
      );

      // Bright central lid highlight.
      const halo = ctx.createRadialGradient(
        eyeCentre.x,
        eyeCentre.y,
        1,
        eyeCentre.x,
        eyeCentre.y,
        eyeWidth * 0.34
      );

      halo.addColorStop(0, "rgba(255,224,237,0.95)");
      halo.addColorStop(0.55, "rgba(225,177,205,0.6)");
      halo.addColorStop(1, "rgba(225,177,205,0)");

      ctx.save();
      ctx.globalAlpha = eyeLookAmount * 0.85;
      ctx.fillStyle = halo;
      ctx.fill(lidPath);
      ctx.restore();
    }

    ctx.restore();

    // -----------------------------------------
    // 6. CAT-EYE — RETAIN IMPROVED WING
    // -----------------------------------------

    if (eyeLook === "catEye") {

      const upperPoints = upper;
      const next = upperPoints[1];

      const direction = outer.x < inner.x ? -1 : 1;

      const wingLength = eyeWidth * 0.24;
      const wingLift = eyeWidth * 0.10;

      const wingTip = {
        x: outer.x + direction * wingLength,
        y: outer.y - wingLift
      };

      ctx.save();

      ctx.strokeStyle = "#24151b";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = eyeLookAmount * 0.85;

      // Fine upper lash line.
      ctx.beginPath();
      drawSmoothCurve(upperPoints);

      ctx.lineWidth = Math.max(1.2, w * 0.0025);
      ctx.stroke();

      // Tapered outward wing.
      ctx.beginPath();
      ctx.moveTo(outer.x, outer.y);

      ctx.quadraticCurveTo(
        outer.x + direction * wingLength * 0.45,
        outer.y - wingLift * 0.05,
        wingTip.x,
        wingTip.y
      );

      ctx.lineWidth = Math.max(1.2, w * 0.0028);
      ctx.stroke();

      ctx.restore();
    }

  });
}

      // ---------------------------------
      // 3. EYELINER
      // ---------------------------------

      const linerAmount =
        makeupSettings.eyeliner / 100 * overall;

      if (linerAmount > 0) {
        [leftEye, rightEye].forEach(indices => {
          const valid = indices
            .map(index => face[index])
            .filter(Boolean);

          if (valid.length < 3) return;

          ctx.save();
          ctx.beginPath();

          valid.forEach((p, i) => {
            const x = p.x * w;
            const y = p.y * h;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });

          ctx.strokeStyle = "#24151b";
         ctx.lineWidth = Math.max(2, w * 0.0045);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.globalAlpha = linerAmount * 0.85;
          ctx.stroke();
          ctx.restore();
        });
      }

     
// ---------------------------------
// FAIZA — BALANCED UPPER AND LOWER EYELASHES
// ---------------------------------

const lashAmount =
  makeupSettings.eyelashes / 100 * overall;

if (lashAmount > 0) {

  const lashEyes = [
    {
      // Upper eyelid contour
      upper: [263, 466, 388, 387, 386, 385, 384, 398, 362],

      // Lower eyelid contour
      lower: [263, 249, 390, 373, 374, 380, 381, 382, 362]
    },
    {
      // Upper eyelid contour
      upper: [33, 246, 161, 160, 159, 158, 157, 173, 133],

      // Lower eyelid contour
      lower: [33, 7, 163, 144, 145, 153, 154, 155, 133]
    }
  ];

  lashEyes.forEach(eye => {
const drawLashes = (indices, isUpper) => {

  const pts = indices
    .map(index => makeupPoint(index))
    .filter(Boolean);

  if (pts.length < 5) return;

  const centreX =
    pts.reduce((sum, p) => sum + p.x, 0) / pts.length;

  ctx.save();

  ctx.strokeStyle = "#21151b";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.globalAlpha = isUpper
    ? lashAmount * 0.85
    : lashAmount * 0.65;

  ctx.lineWidth = isUpper
    ? Math.max(1.2, w * 0.002)
    : Math.max(1, w * 0.0013);

  pts.forEach((p, i) => {

    const outward = p.x < centreX ? -1 : 1;

    const length = isUpper
      ? h * (0.012 + lashAmount * 0.016)
      : h * (0.005 + lashAmount * 0.007);

    const vertical = isUpper ? -1 : 1;

    ctx.beginPath();

    ctx.moveTo(p.x, p.y);

    // Create a natural outward-curving lash.
    ctx.bezierCurveTo(
      p.x + outward * length * 0.15,
      p.y + vertical * length * 0.45,
      p.x + outward * length * 0.55,
      p.y + vertical * length * 0.65,
      p.x + outward * length * 0.75,
      p.y + vertical * length
    );

    ctx.stroke();
  });

  ctx.restore();
};

    // Enhance both lash lines using the same slider.
    drawLashes(eye.upper, true);
    drawLashes(eye.lower, false);
  });
}



// =====================================
// FAIZA — SCULPTED EYEBROW ENGINE V3
// =====================================

const browAmount =
  makeupSettings.eyebrows / 100 * overall;

if (browAmount > 0) {

  const browDefinitions = [
    [70, 63, 105, 66, 107],
    [336, 296, 334, 293, 300]
  ];

  const arch = makeupSettings.eyebrowArch / 100;
  const thickness = makeupSettings.eyebrowThickness / 100;
  const style = makeupSettings.eyebrowStyle;

  // Different arch profiles for each style.
  const profiles = {
    natural:    [0, 0.55, 1.0, 0.55, 0],
    highArch:   [0, 1.0, 2.0, 0.9, 0],
    rounded:    [0, 1.4, 1.5, 1.4, 0],
    softAngled: [0, 0.25, 1.8, 0.65, 0]
  };

  const profile = profiles[style] || profiles.natural;

  const noseCentre = makeupPoint(1);

  if (noseCentre) {

    browDefinitions.forEach(indices => {

      const browPoints = indices
        .map(index => makeupPoint(index))
        .filter(Boolean)
        .sort((a, b) =>
          Math.abs(a.x - noseCentre.x) -
          Math.abs(b.x - noseCentre.x)
        );

      if (browPoints.length !== 5) return;

      const upper = [];
      const lower = [];

      for (let i = 0; i < 5; i++) {

        const p = browPoints[i];
        const previous = browPoints[Math.max(0, i - 1)];
        const next = browPoints[Math.min(4, i + 1)];

        const dx = next.x - previous.x;
        const dy = next.y - previous.y;
        const length = Math.hypot(dx, dy) || 1;

        const normalX = -dy / length;
        const normalY = dx / length;

        const t = i / 4;

        // Stronger and more noticeable thickness control.
        const taper = 0.22 + Math.sin(Math.PI * t) * 0.78;

        const width =
          h * (0.002 + thickness * 0.026) * taper;

        // Make each eyebrow style visibly different.
        const lift =
          h * (0.004 + arch * 0.025) * profile[i];

        const centreY = p.y - lift;

        upper.push({
          x: p.x + normalX * width / 2,
          y: centreY + normalY * width / 2
        });

        lower.push({
          x: p.x - normalX * width / 2,
          y: centreY - normalY * width / 2
        });
      }

      // Smooth filled eyebrow shape.
      const browPath = new Path2D();

      browPath.moveTo(upper[0].x, upper[0].y);

      for (let i = 1; i < upper.length - 1; i++) {
        const midX = (upper[i].x + upper[i + 1].x) / 2;
        const midY = (upper[i].y + upper[i + 1].y) / 2;

        browPath.quadraticCurveTo(
          upper[i].x,
          upper[i].y,
          midX,
          midY
        );
      }

      browPath.lineTo(upper[4].x, upper[4].y);

      for (let i = 4; i > 1; i--) {
        const midX = (lower[i].x + lower[i - 1].x) / 2;
        const midY = (lower[i].y + lower[i - 1].y) / 2;

        browPath.quadraticCurveTo(
          lower[i].x,
          lower[i].y,
          midX,
          midY
        );
      }

      browPath.lineTo(lower[0].x, lower[0].y);
      browPath.closePath();

      ctx.save();

      // No shadow: remove the unwanted dark area underneath.
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      ctx.globalAlpha = browAmount * 0.85;
      ctx.fillStyle = makeupSettings.eyebrowColour;
      ctx.fill(browPath);

      // Fine hair-like details.
      ctx.clip(browPath);
      ctx.strokeStyle = makeupSettings.eyebrowColour;
      ctx.lineWidth = Math.max(0.7, w * 0.0008);
      ctx.lineCap = "round";
      ctx.globalAlpha = browAmount * 0.28;

      for (let i = 0; i < 36; i++) {

        const t = i / 35;
        const position = t * 4;
        const index = Math.min(3, Math.floor(position));
        const fraction = position - index;

        const topX =
          upper[index].x +
          (upper[index + 1].x - upper[index].x) * fraction;

        const topY =
          upper[index].y +
          (upper[index + 1].y - upper[index].y) * fraction;

        const bottomX =
          lower[index].x +
          (lower[index + 1].x - lower[index].x) * fraction;

        const bottomY =
          lower[index].y +
          (lower[index + 1].y - lower[index].y) * fraction;

        ctx.beginPath();
        ctx.moveTo(bottomX, bottomY);
        ctx.lineTo(topX, topY);
        ctx.stroke();
      }

      ctx.restore();
    });
  }
}
      // ---------------------------------
      // 6. BLUSH
      // ---------------------------------

      
      // ---------------------------------
      // 6. FAIZA — ADVANCED BLUSH STUDIO
      // ---------------------------------

      const blushAmount =
        makeupSettings.blush / 100 * overall;

      if (blushAmount > 0) {

        const style = makeupSettings.blushStyle || "cream";
        const placement = makeupSettings.blushPlacement || "apples";
        const blend = (makeupSettings.blushBlend ?? 70) / 100;
        const finish = makeupSettings.blushFinish || "natural";
        const blushColour = makeupSettings.blushColour;

        const leftCheek = makeupPoint(50);
        const rightCheek = makeupPoint(280);

        if (leftCheek && rightCheek) {

          let radius = w * 0.045;

          if (style === "powder") radius *= 1.05;
          if (style === "draping") radius *= 1.35;
          if (style === "underEye") radius *= 0.85;
          if (placement === "full") radius *= 1.35;

          let alpha = blushAmount * 0.42;

          if (style === "cream") alpha *= 1.05;
          if (style === "powder") alpha *= 0.85;
          if (style === "berry") alpha *= 1.2;

          if (finish === "matte") alpha *= 0.9;
          if (finish === "dewy") alpha *= 1.15;

          const cheekPositions = [
            { ...leftCheek },
            { ...rightCheek }
          ];

          cheekPositions.forEach((p, index) => {

            let x = p.x;
            let y = p.y;

            // Adjust blush placement.
            if (placement === "high") {
              y -= radius * 0.35;
            }

            if (placement === "temples" || style === "draping") {
              x += index === 0 ? -radius * 0.45 : radius * 0.45;
              y -= radius * 0.2;
            }

            if (placement === "underEye" || style === "underEye") {
              y -= radius * 0.65;
            }

            if (placement === "full") {
              y += radius * 0.12;
            }

            if (style === "sunset") {
              radius *= 1.05;
            }

            const gradient = ctx.createRadialGradient(
              x, y, radius * (0.1 + blend * 0.25),
              x, y, radius * (1.1 + blend * 0.9)
            );

            gradient.addColorStop(0, blushColour);
            gradient.addColorStop(
              0.55,
              blushColour + "99"
            );
            gradient.addColorStop(1, "rgba(0,0,0,0)");

            ctx.save();

            ctx.globalAlpha = Math.min(1, alpha);

            if (finish === "dewy") {
              ctx.globalCompositeOperation = "soft-light";
            } else if (finish === "matte") {
              ctx.globalCompositeOperation = "multiply";
            } else {
              ctx.globalCompositeOperation = "normal";
            }

            ctx.fillStyle = gradient;

            ctx.beginPath();
            ctx.ellipse(
              x,
              y,
              radius * 1.15,
              radius * 0.75,
              index === 0 ? -0.2 : 0.2,
              0,
              Math.PI * 2
            );
            ctx.fill();

            ctx.restore();
          });
        }
      }
      

      // ---------------------------------
// FAIZA — NATURAL UNDER-EYE HIGHLIGHT
// ---------------------------------

const highlightAmount =
  makeupSettings.underEyeHighlight / 100 * overall;

if (highlightAmount > 0) {

  const lowerEyeContours = [
    // Left eye lower contour
    [362, 382, 381, 380, 374, 373, 390, 249, 263],

    // Right eye lower contour
    [133, 155, 154, 153, 145, 144, 163, 7, 33]
  ];

  lowerEyeContours.forEach(indices => {

    const eyePoints = indices
      .map(index => makeupPoint(index))
      .filter(Boolean);

    if (eyePoints.length < 5) return;

    // Create a soft highlight band below the lower eyelid.
   const depth = h * 0.045;

    const highlightLayer =
      document.createElement("canvas");

    highlightLayer.width = w;
    highlightLayer.height = h;

    const highlightCtx =
      highlightLayer.getContext("2d");

    highlightCtx.beginPath();

    highlightCtx.moveTo(
      eyePoints[0].x,
 
      eyePoints[0].y + h * 0.014
    );

    eyePoints.slice(1).forEach(p => {
      highlightCtx.lineTo(
        p.x,
        p.y + h * 0.014
      );
    });

    for (let i = eyePoints.length - 1; i >= 0; i--) {
      highlightCtx.lineTo(
        eyePoints[i].x,
        eyePoints[i].y + depth
      );
    }

    highlightCtx.closePath();

    highlightCtx.fillStyle =
      makeupSettings.underEyeColour;

    highlightCtx.fill();

    // Apply adjustable soft blending.
    const blend =
      makeupSettings.underEyeBlend / 100;

    highlightCtx.globalCompositeOperation = "destination-in";

    highlightCtx.filter =
      `blur(${1 + blend * 5}px)`;

    highlightCtx.drawImage(highlightLayer, 0, 0);

    highlightCtx.filter = "none";

    ctx.save();

    ctx.globalAlpha = highlightAmount * 0.5;
    ctx.drawImage(highlightLayer, 0, 0);

    ctx.restore();
  });
}
    });
  }

  // =====================================
  // 5. FACIAL LANDMARK DISPLAY
  // =====================================

  if ($("showLandmarks").checked) {
    points.forEach(face => {
      ctx.save();

      ctx.fillStyle = "#e6bd91";

      face.forEach(point => {
        ctx.beginPath();

        ctx.arc(
          point.x * w,
          point.y * h,
          Math.max(1, w / 900),
          0,
          Math.PI * 2
        );

        ctx.fill();
      });

      ctx.strokeStyle = "rgba(217,182,140,0.45)";
      ctx.lineWidth = Math.max(1, w / 700);

      ctx.stroke(polygonPath(face, faceOval));

      ctx.restore();
    });
  } 
}
///////////////////////////////////////
// =====================================
// FAIZA — RESET AI FACE STUDIO
// =====================================

const resetFaceStudioButton =
  document.getElementById("resetFaceStudio");

if (resetFaceStudioButton) {
  resetFaceStudioButton.addEventListener("click", () => {

    // Reset makeup controls to their starting values.
    Object.entries(makeupControls).forEach(([key, control]) => {
      if (!control) return;

      if (control.type === "range") {
        control.value = key === "makeupIntensity" ? 50 :
          key === "foundationBlend" ? 70 : 0;
      }
    });

    // Reset colour controls.
    makeupControls.foundationColour.value = "#c99575";
    makeupControls.lipstickColour.value = "#c44768";
    makeupControls.eyeshadowColour.value = "#8b648f";
    makeupControls.blushColour.value = "#e88991";

    // Reset makeup settings.
    makeupSettings = {
      intensity: 50,
      lipstick: 0,
      lipstickColour: "#c44768",
      eyeshadow: 0,
      eyeshadowColour: "#8b648f",
      eyeliner: 0,
      eyelashes: 0,
      eyebrows: 0,
      blush: 0,
      blushColour: "#e88991"
    };

    // Update slider displays.
    Object.entries(makeupOutputs).forEach(([key, output]) => {
      const control = makeupControls[key];

      if (output && control) {
        output.textContent =
          control.value + (key.startsWith("foundation") ? "%" : "");
      }
    });

    // Reset skin and eye enhancement.
    $("skinRetouch").value = 0;
    $("eyeBright").value = 0;

    // Reset face effect settings.
    faceSettings.skin = 0;
    faceSettings.teeth = 0;
    faceSettings.eyes = 0;

    $("skinRetouchOut").textContent = "0";
    $("eyeBrightOut").textContent = "0";
    $("teeth").value = 0;
    $("teethOut").textContent = "0";

    // Restore natural makeup preset.
    if (typeof setMakeupPreset === "function") {
      setMakeupPreset("natural");
    }

    // Refresh the edited image.
    if (faceDetected) {
      render();
    }

    const message = $("faceMessage");
    if (message) {
      message.textContent = "AI Face Studio settings reset.";
    }
  });
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Extend the existing rendering function.

const originalRender = render;

render = function() {
  originalRender();
  applyFaceEffects();
};

// Reset face controls with the main reset button.


// Ensure exported image includes face effects.

console.log("FAIZA AI Beauty Engine loaded.");
// =====================================
// FAIZA AI — STAGE 3
// AI BACKGROUND STUDIO
// =====================================

let backgroundSegmenter = null;
let subjectMaskCanvas = null;
let backgroundMode = "original";
let bgReplacementImage = null;
// FAIZA — Movable foreground subject
let subjectX = 0;
let subjectY = 0;
let subjectScale = 1;

let subjectDragging = false;
let subjectDragStartX = 0;
let subjectDragStartY = 0;
let subjectStartX = 0;
let subjectStartY = 0;
let bgReplacementImageURL = null;
// FAIZA — Video background support
let bgReplacementVideo = null;
let bgReplacementVideoURL = null;
let bgVideoFrameRequest = null;
let bgImageFit = "cover";
const bgModelURL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite";

const bgWasmURL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";

const bgStatus = document.getElementById("bgStatus");
const bgMessage = document.getElementById("bgMessage");
const bgBlur = document.getElementById("bgBlur");
const bgBlurOut = document.getElementById("bgBlurOut");
const bgColour = document.getElementById("bgColour");
const bgTransparent = document.getElementById("bgTransparent");
const bgImageUpload = document.getElementById("bgImageUpload");
const bgImageButton = document.getElementById("bgImageButton");
const bgImageFitControl = document.getElementById("bgImageFit");

async function loadBackgroundAI() {
  if (backgroundSegmenter) return backgroundSegmenter;

  bgStatus.textContent = "LOADING AI...";
  bgMessage.textContent = "Loading the subject segmentation model. The first load may take a little while.";

  const vision = await import(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs"
  );

  const files = await vision.FilesetResolver.forVisionTasks(bgWasmURL);

  const options = {
    baseOptions: {
      modelAssetPath: bgModelURL,
      delegate: "GPU"
    },
    runningMode: "IMAGE",
    outputCategoryMask: true,
    outputConfidenceMasks: true
  };

  try {
    backgroundSegmenter =
      await vision.ImageSegmenter.createFromOptions(files, options);
  } catch (gpuError) {
    console.warn("GPU unavailable; trying CPU:", gpuError);

    options.baseOptions.delegate = "CPU";

    backgroundSegmenter =
      await vision.ImageSegmenter.createFromOptions(files, options);
  }

  return backgroundSegmenter;
}
///////////////////////////////////////////
// =====================================
// FAIZA — FACE SKIN MODEL
// Separate CPU instance for reliable category masks
// =====================================

async function loadSkinSegmentationAI() {
  if (skinSegmenter) return skinSegmenter;

  const vision = await import(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs"
  );

  const files = await vision.FilesetResolver.forVisionTasks(
    bgWasmURL
  );

  skinSegmenter =
    await vision.ImageSegmenter.createFromOptions(files, {
      baseOptions: {
        modelAssetPath: bgModelURL,
        delegate: "CPU"
      },
      runningMode: "IMAGE",
      outputCategoryMask: true,
      outputConfidenceMasks: false
    });

  return skinSegmenter;
}
////////////////////////////////////////////
// =====================================
// FAIZA — CREATE FACE SKIN MASK
// =====================================

async function createFaceSkinSegmentation() {
  if (!imageLoaded) {
    throw new Error("Upload a photo first.");
  }

  const segmenter = await loadSkinSegmentationAI();

  const result = segmenter.segment(source);

  try {
    if (!result.categoryMask) {
      throw new Error("Face skin mask was not returned.");
    }

    const categoryMask = result.categoryMask;
    const categories = categoryMask.getAsUint8Array();

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = categoryMask.width;
    maskCanvas.height = categoryMask.height;

    const maskContext = maskCanvas.getContext("2d");

    const pixels = maskContext.createImageData(
      maskCanvas.width,
      maskCanvas.height
    );

    let faceSkinPixels = 0;

    for (let i = 0; i < categories.length; i++) {
      const isFaceSkin =
  categories[i] === 2 || categories[i] === 3;
      const p = i * 4;

      pixels.data[p] = 255;
      pixels.data[p + 1] = 255;
      pixels.data[p + 2] = 255;
      pixels.data[p + 3] = isFaceSkin ? 255 : 0;

      if (isFaceSkin) faceSkinPixels++;
    }

    maskContext.putImageData(pixels, 0, 0);

    faceSkinMaskCanvas = maskCanvas;

    console.log(
      "FAIZA face skin segmentation:",
      faceSkinPixels,
      "skin pixels detected."
    );

    return faceSkinMaskCanvas;

  } finally {
    if (result.close) result.close();
  }
}
//////////////////////////////////////////
// =====================================
// FAIZA — PROTECT EYES AND MOUTH
// =====================================

// =====================================
// FAIZA — REFINED PROTECTED SKIN MASK
// =====================================

async function createProtectedFaceSkinMask() {

  const rawMask = await createFaceSkinSegmentation();

  const protectedMask = document.createElement("canvas");
  protectedMask.width = canvas.width;
  protectedMask.height = canvas.height;

  const maskContext = protectedMask.getContext("2d");

  // Start with the AI-detected skin.
  maskContext.drawImage(
    rawMask,
    0,
    0,
    protectedMask.width,
    protectedMask.height
  );

  // Create the permitted facial area.
  const faceArea = document.createElement("canvas");
  faceArea.width = canvas.width;
  faceArea.height = canvas.height;

  const faceAreaContext = faceArea.getContext("2d");

  facePoints.forEach(face => {

    // Main facial boundary: excludes ears.
    faceAreaContext.fillStyle = "#ffffff";
    faceAreaContext.fill(polygonPath(face, faceOval));
// FAIZA — EXTEND AI SKIN AREA TO BOTH EARS

    // Extend coverage across the upper forehead.
    const foreheadIndices = [
      234,127,162,21,54,103,67,109,
      10,
      338,297,332,284,251,389,356,454
    ];

    const foreheadPoints = foreheadIndices.map(
      index => face[index]
    );

    if (foreheadPoints.some(point => !point)) return;

    const foreheadPath = new Path2D();

    foreheadPoints.forEach((p, i) => {
      const x = p.x * canvas.width;
      const y = p.y * canvas.height;

      if (i === 0) foreheadPath.moveTo(x, y);
      else foreheadPath.lineTo(x, y);
    });

    for (let i = foreheadPoints.length - 1; i >= 0; i--) {

      const p = foreheadPoints[i];
      const progress = i / (foreheadPoints.length - 1);

      const lift =
        Math.sin(progress * Math.PI) *
        canvas.height * 0.015;

      foreheadPath.lineTo(
        p.x * canvas.width,
        p.y * canvas.height - lift
      );
    }

    foreheadPath.closePath();
    faceAreaContext.fill(foreheadPath);
  });

  // Restrict the AI skin mask to the facial area.
  maskContext.save();

  //maskContext.globalCompositeOperation = "destination-in";
  //maskContext.drawImage(faceArea, 0, 0);
// FAIZA — ADD MISSING UPPER FOREHEAD SKIN


  // Exclude both eyes.
  maskContext.globalCompositeOperation = "destination-out";

  facePoints.forEach(face => {

    maskContext.fill(polygonPath(face, leftEye));
    maskContext.fill(polygonPath(face, rightEye));

    // Exclude the complete lips and mouth.
    const outerLip = [
      61,185,40,39,37,0,267,269,270,409,
      291,375,321,405,314,17,84,181,91,146
    ];

    maskContext.fill(polygonPath(face, outerLip));
  });

  maskContext.restore();

  return protectedMask;
}
/////////////////////////////////////////////////////////////////////////
// =====================================
// FAIZA — PREVIEW FACE SKIN MASK
// =====================================

async function previewFaceSkinMask() {
  try {
    faceMessage("Detecting facial skin...");

    
const mask = await createProtectedFaceSkinMask();
    const preview = document.createElement("canvas");
    preview.width = canvas.width;
    preview.height = canvas.height;

    const previewContext = preview.getContext("2d");

    // Show the original photo.
    previewContext.drawImage(source, 0, 0, preview.width, preview.height);

    // Create a green overlay.
    const overlay = document.createElement("canvas");
    overlay.width = mask.width;
    overlay.height = mask.height;

    const overlayContext = overlay.getContext("2d");

    overlayContext.fillStyle = "#00ff66";
    overlayContext.fillRect(0, 0, overlay.width, overlay.height);

    // Keep green only where the AI detected facial skin.
    overlayContext.globalCompositeOperation = "destination-in";
    overlayContext.drawImage(mask, 0, 0);

    // Place the green skin mask over the original photo.
    previewContext.globalAlpha = 0.55;
    previewContext.drawImage(
      overlay, 0, 0, preview.width, preview.height
    );

    previewContext.globalAlpha = 1;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(preview, 0, 0);

    faceMessage("Green areas show detected facial skin.");

  } catch (error) {
    console.error("Skin preview failed:", error);
    faceMessage("Could not create the facial skin preview.");
  }
}
//////////////////////////////////////////////////////////////////////
async function detectBackgroundSubject() {
if (!imageLoaded) {
    bgMessage.textContent = "Upload a photo before detecting the subject.";
    return;
  }

  const button = document.getElementById("analyseBackground");
  button.disabled = true;
  button.textContent = "Analysing...";

  try {
    const segmenter = await loadBackgroundAI();
    const result = segmenter.segment(source);

    if (!result.categoryMask) {
      throw new Error("The AI did not return a subject mask.");
    }

    const mask = result.categoryMask;
    const maskData = mask.getAsUint8Array();

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = mask.width;
    maskCanvas.height = mask.height;

    const maskContext = maskCanvas.getContext("2d");
    const maskPixels = maskContext.createImageData(
      maskCanvas.width,
      maskCanvas.height
    );

    // Class 0 is background.
    // Classes 1–5 represent the person and associated regions.
    for (let i = 0; i < maskData.length; i++) {
      const isSubject = maskData[i] !== 0;
      const p = i * 4;

      maskPixels.data[p] = 255;
      maskPixels.data[p + 1] = 255;
      maskPixels.data[p + 2] = 255;
      maskPixels.data[p + 3] = isSubject ? 255 : 0;
    }

    maskContext.putImageData(maskPixels, 0, 0);

    subjectMaskCanvas = maskCanvas;
    backgroundMode = "original";
    

    bgStatus.textContent = "SUBJECT DETECTED";
    bgMessage.textContent =
      "Subject detected. Choose a background effect below.";

    render();

    if (result.close) result.close();

  } catch (error) {
    console.error("Background detection failed:", error);

    bgStatus.textContent = "ERROR";
    bgMessage.textContent =
      "Could not load or run the AI model. Check your browser console and internet connection.";

  } finally {
    button.disabled = false;
    button.textContent = "✧ Detect Subject";
  }
}


function applyBackgroundEffect() {
  if (!subjectMaskCanvas || backgroundMode === "original") return;

  const width = canvas.width;
  const height = canvas.height;

  if (!width || !height) return;

  // Preserve the edited foreground.
  const foreground = document.createElement("canvas");
  foreground.width = width;
  foreground.height = height;

  const foregroundContext = foreground.getContext("2d");
  foregroundContext.drawImage(canvas, 0, 0);

  // Prepare the new background.
  const background = document.createElement("canvas");
  background.width = width;
  background.height = height;

  const backgroundContext = background.getContext("2d");

  if (backgroundMode === "replace") {
    // Solid colour background.
    backgroundContext.fillStyle = bgColour.value;
    backgroundContext.fillRect(0, 0, width, height);

  } else if (backgroundMode === "image" && bgReplacementImage) {
    // Uploaded replacement image.
    const imageWidth = bgReplacementImage.width;
    const imageHeight = bgReplacementImage.height;

    let drawWidth;
    let drawHeight;

    if (bgImageFit === "contain") {
      const scale = Math.min(
        width / imageWidth,
        height / imageHeight
      );

      drawWidth = imageWidth * scale;
      drawHeight = imageHeight * scale;

    } else {
      const scale = Math.max(
        width / imageWidth,
        height / imageHeight
      );

      drawWidth = imageWidth * scale;
      drawHeight = imageHeight * scale;
    }

    const x = (width - drawWidth) / 2;
    const y = (height - drawHeight) / 2;

    backgroundContext.drawImage(
      bgReplacementImage,
      x,
      y,
      drawWidth,
      drawHeight
    );
  } else if (
    backgroundMode === "video" &&
    bgReplacementVideo &&
    bgReplacementVideo.readyState >= 2
  ) {
    // Draw the moving video background.
    const videoWidth = bgReplacementVideo.videoWidth;
    const videoHeight = bgReplacementVideo.videoHeight;

    let drawWidth;
    let drawHeight;

    if (bgImageFit === "contain") {
      const scale = Math.min(
        width / videoWidth,
        height / videoHeight
      );

      drawWidth = videoWidth * scale;
      drawHeight = videoHeight * scale;

    } else {
      const scale = Math.max(
        width / videoWidth,
        height / videoHeight
      );

      drawWidth = videoWidth * scale;
      drawHeight = videoHeight * scale;
    }

    const x = (width - drawWidth) / 2;
    const y = (height - drawHeight) / 2;

    backgroundContext.drawImage(
      bgReplacementVideo,
      x,
      y,
      drawWidth,
      drawHeight
    );
  } else if (backgroundMode === "blur") {
    // Blur only the background.
    const blurAmount = Number(bgBlur.value);

    backgroundContext.filter = `blur(${blurAmount}px)`;

    backgroundContext.drawImage(
      foreground,
      -blurAmount,
      -blurAmount,
      width + blurAmount * 2,
      height + blurAmount * 2
    );

    backgroundContext.filter = "none";
  }

  // Transparent mode intentionally leaves the background empty.

  // Resize and soften the subject mask.
  const scaledMask = document.createElement("canvas");
  scaledMask.width = width;
  scaledMask.height = height;

  const scaledMaskContext = scaledMask.getContext("2d");

  scaledMaskContext.filter = "blur(2px)";
  scaledMaskContext.drawImage(
    subjectMaskCanvas,
    0,
    0,
    width,
    height
  );
  scaledMaskContext.filter = "none";

  // Extract the foreground using the subject mask.
  const subject = document.createElement("canvas");
  subject.width = width;
  subject.height = height;

  const subjectContext = subject.getContext("2d");

  subjectContext.drawImage(foreground, 0, 0);

  subjectContext.globalCompositeOperation = "destination-in";
  subjectContext.drawImage(scaledMask, 0, 0);
  subjectContext.globalCompositeOperation = "source-over";

  // Composite the background and foreground.
  ctx.clearRect(0, 0, width, height);

  if (backgroundMode !== "transparent") {
    ctx.drawImage(background, 0, 0);
  }

// Draw the foreground subject with independent position and scale.
ctx.save();

ctx.translate(
  width / 2 + subjectX,
  height / 2 + subjectY
);

ctx.scale(subjectScale, subjectScale);

ctx.drawImage(
  subject,
  -width / 2,
  -height / 2,
  width,
  height
);

ctx.restore();
}

// Wrap the current render function so all existing edits are preserved.
const renderWithFaceAndBackground = render;

render = function () {
  renderWithFaceAndBackground();
  applyBackgroundEffect();
};

// Controls

// BACKGROUND STUDIO CONTROLS

document
  .getElementById("analyseBackground")
  .addEventListener("click", detectBackgroundSubject);

// Restore the original background.
bgOriginal.addEventListener("click", () => {
  backgroundMode = "original";
  render();
});

// Remove the background and keep transparency.
bgTransparent.addEventListener("click", () => {
  if (!subjectMaskCanvas) {
    bgMessage.textContent = "Detect the subject first.";
    return;
  }

  backgroundMode = "transparent";
  render();
});

// Replace with a solid colour.
bgReplace.addEventListener("click", () => {
  if (!subjectMaskCanvas) {
    bgMessage.textContent = "Detect the subject first.";
    return;
  }

  backgroundMode = "replace";
  render();
});

// Open the device's image picker.
bgImageButton.addEventListener("click", () => {
  if (!subjectMaskCanvas) {
    bgMessage.textContent = "Detect the subject first.";
    return;
  }

  bgImageUpload.click();
});
/////////////////////////
// Keep the video background moving in the preview.
function updateVideoBackgroundFrame() {
  if (
    !bgReplacementVideo ||
    backgroundMode !== "video"
  ) return;

  render();

  bgVideoFrameRequest =
    requestAnimationFrame(updateVideoBackgroundFrame);
}
/////////////////////////

// Load an image or video replacement background.
bgImageUpload.addEventListener("change", (event) => {
  const file = event.target.files[0];

  if (!file) return;

  // Stop any previously loaded video.
  if (bgReplacementVideo) {
    bgReplacementVideo.pause();
    bgReplacementVideo = null;
  }

  if (bgVideoFrameRequest) {
    cancelAnimationFrame(bgVideoFrameRequest);
    bgVideoFrameRequest = null;
  }

  // VIDEO BACKGROUND
  if (file.type.startsWith("video/")) {

    if (bgReplacementVideoURL) {
      URL.revokeObjectURL(bgReplacementVideoURL);
    }

    if (bgReplacementImageURL) {
      URL.revokeObjectURL(bgReplacementImageURL);
      bgReplacementImageURL = null;
    }

    bgReplacementImage = null;

    bgReplacementVideoURL = URL.createObjectURL(file);

    const video = document.createElement("video");

    video.src = bgReplacementVideoURL;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    video.onloadeddata = async () => {
      bgReplacementVideo = video;
      backgroundMode = "video";

      try {
        await video.play();

        bgMessage.textContent = "Video background loaded.";

        render();
        updateVideoBackgroundFrame();

      } catch (error) {
        bgMessage.textContent =
          "Tap again to start the video background.";
      }
    };

    video.onerror = () => {
      bgMessage.textContent = "Could not load that video.";

      URL.revokeObjectURL(bgReplacementVideoURL);
      bgReplacementVideoURL = null;
      bgReplacementVideo = null;
    };

    video.load();

  // IMAGE BACKGROUND
  } else if (file.type.startsWith("image/")) {

    if (bgReplacementImageURL) {
      URL.revokeObjectURL(bgReplacementImageURL);
    }

    if (bgReplacementVideoURL) {
      URL.revokeObjectURL(bgReplacementVideoURL);
      bgReplacementVideoURL = null;
    }

    bgReplacementVideo = null;

    bgReplacementImageURL = URL.createObjectURL(file);

    const newImage = new Image();

    newImage.onload = () => {
      bgReplacementImage = newImage;
      backgroundMode = "image";

      bgMessage.textContent = "Replacement background loaded.";
      render();
    };

    newImage.onerror = () => {
      bgMessage.textContent =
        "Could not load that background image.";

      URL.revokeObjectURL(bgReplacementImageURL);
      bgReplacementImageURL = null;
    };

    newImage.src = bgReplacementImageURL;

  } else {
    bgMessage.textContent =
      "Please choose an image or supported video.";
  }

  event.target.value = "";
});

// Change how the replacement image fits.
bgImageFitControl.addEventListener("change", () => {
  bgImageFit = bgImageFitControl.value;

  if (subjectMaskCanvas && backgroundMode === "image") {
    render();
  }
});

// Enable background blur.
bgBlurMode.addEventListener("click", () => {
  if (!subjectMaskCanvas) {
    bgMessage.textContent = "Detect the subject first.";
    return;
  }

  backgroundMode = "blur";
  render();
});

// Adjust background blur strength.
bgBlur.addEventListener("input", () => {
  bgBlurOut.textContent = bgBlur.value;

  if (subjectMaskCanvas) {
    backgroundMode = "blur";
    render();
  }
});

// Change solid background colour.
bgColour.addEventListener("input", () => {
  if (subjectMaskCanvas && backgroundMode === "replace") {
    render();
  }
});

const subjectSizeControl = document.getElementById("subjectSize");
const subjectSizeOutput = document.getElementById("subjectSizeOut");

subjectSizeControl.addEventListener("input", () => {
  subjectScale = Number(subjectSizeControl.value) / 100;

  subjectSizeOutput.textContent =
    subjectSizeControl.value + "%";

  if (subjectMaskCanvas && backgroundMode !== "original") {
    render();
  }
});

// =====================================
// FAIZA — MOVE THE EXTRACTED SUBJECT
// =====================================

let subjectPointerId = null;

function startSubjectDrag(event) {
  if (!imageLoaded) return;
  if (!subjectMaskCanvas) return;
  if (backgroundMode === "original") return;
  if (healingEnabled.checked) return;

  event.preventDefault();

  subjectDragging = true;
  subjectPointerId = event.pointerId;

  subjectDragStartX = getHealingPosition(event).x;
  subjectDragStartY = getHealingPosition(event).y;

  subjectStartX = subjectX;
  subjectStartY = subjectY;

  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }
}

function moveSubjectDrag(event) {
  if (!subjectDragging) return;
  if (event.pointerId !== subjectPointerId) return;

  event.preventDefault();

  const position = getHealingPosition(event);

  subjectX =
    subjectStartX + position.x - subjectDragStartX;

  subjectY =
    subjectStartY + position.y - subjectDragStartY;

  render();
}

function endSubjectDrag(event) {
  if (!subjectDragging) return;
  if (event.pointerId !== subjectPointerId) return;

  subjectDragging = false;
  subjectPointerId = null;
}

// Register subject movement controls.
canvas.addEventListener("pointerdown", startSubjectDrag);
canvas.addEventListener("pointermove", moveSubjectDrag);
canvas.addEventListener("pointerup", endSubjectDrag);
canvas.addEventListener("pointercancel", endSubjectDrag);
canvas.addEventListener("lostpointercapture", endSubjectDrag);

// ===========================================
// FAIZA AI — STAGE 4
// LANDMARK-BASED PORTRAIT RESHAPING
// ===========================================

const reshapeControls = {
  eyeSize: document.getElementById("eyeSize"),
  faceSlim: document.getElementById("faceSlim"),
  jaw: document.getElementById("jaw"),
  nose: document.getElementById("nose"),
  lipFullness: document.getElementById("lipFullness"),
  lipShape: document.getElementById("lipShape")
};
const reshapeOutputs = {
  eyeSize: document.getElementById("eyeSizeOut"),
  faceSlim: document.getElementById("faceSlimOut"),
  jaw: document.getElementById("jawOut"),
  nose: document.getElementById("noseOut"),
  lipFullness: document.getElementById("lipFullnessOut"),
  lipShape: document.getElementById("lipShapeOut")
};

let reshapeEnabled = false;
let reshapeBaseCanvas = null;

const reshapeSourceRender = render;

// Save the editor's normal output before reshaping.
function captureReshapeBase() {
  if (reshapeBaseCanvas) return;

  reshapeSourceRender();

  reshapeBaseCanvas = document.createElement("canvas");
  reshapeBaseCanvas.width = canvas.width;
  reshapeBaseCanvas.height = canvas.height;

  reshapeBaseCanvas
    .getContext("2d")
    .drawImage(canvas, 0, 0);
}
// Smooth radial displacement around a facial landmark.

function warpAroundPoint(
  sourceContext,
  destinationContext,
  centerX,
  centerY,
  radius,
  strength
) {
  const width = canvas.width;
  const height = canvas.height;

  const image = sourceContext.getImageData(
    0, 0, width, height
  );

  const output = destinationContext.createImageData(
    width, height
  );

  const src = image.data;
  const dst = output.data;

  const amount = strength / 100;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - centerX;
      const dy = y - centerY;
      const distance = Math.hypot(dx, dy);

      let sx = x;
      let sy = y;

      if (distance < radius) {
        const falloff = Math.pow(
          1 - distance / radius, 2
        );

        const displacement =
          amount * radius * falloff;

        sx = x - (dx / Math.max(distance, 0.001))
          * displacement;

        sy = y - (dy / Math.max(distance, 0.001))
          * displacement;
      }

      sx = Math.max(0, Math.min(width - 1, sx));
      sy = Math.max(0, Math.min(height - 1, sy));

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(width - 1, x0 + 1);
      const y1 = Math.min(height - 1, y0 + 1);

      const fx = sx - x0;
      const fy = sy - y0;

      const p00 = (y0 * width + x0) * 4;
      const p10 = (y0 * width + x1) * 4;
      const p01 = (y1 * width + x0) * 4;
      const p11 = (y1 * width + x1) * 4;

      const target = (y * width + x) * 4;

      for (let channel = 0; channel < 4; channel++) {
        const top =
          src[p00 + channel] * (1 - fx) +
          src[p10 + channel] * fx;

        const bottom =
          src[p01 + channel] * (1 - fx) +
          src[p11 + channel] * fx;

        dst[target + channel] =
          top * (1 - fy) + bottom * fy;
      }
    }
  }

  destinationContext.putImageData(output, 0, 0);
}

// Get a facial landmark in canvas pixel coordinates.
function getReshapePoint(face, index) {
  const point = face[index];

  if (!point) return null;

  return {
    x: point.x * canvas.width,
    y: point.y * canvas.height
  };
}

// Apply the current reshaping settings.

function applyPortraitReshape() {
  if (
    !reshapeEnabled ||
    !faceDetected ||
    !facePoints.length ||
    !reshapeBaseCanvas
  ) return;

  const face = facePoints[0];
  const width = canvas.width;
  const height = canvas.height;

  // Create two working canvases.
  const workA = document.createElement("canvas");
  const workB = document.createElement("canvas");

  workA.width = workB.width = width;
  workA.height = workB.height = height;

  let sourceContext = workA.getContext("2d");
  let destinationContext = workB.getContext("2d");

  sourceContext.drawImage(reshapeBaseCanvas, 0, 0);

  const eyeStrength = Number(reshapeControls.eyeSize.value);
  const slimStrength = Number(reshapeControls.faceSlim.value);
  const jawStrength = Number(reshapeControls.jaw.value);
  const noseStrength = Number(reshapeControls.nose.value);

  // Get facial landmarks in image pixels.
  const leftCheek = getReshapePoint(face, 234);
  const rightCheek = getReshapePoint(face, 454);

  if (!leftCheek || !rightCheek) return;

  const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
  const faceCentre = (leftCheek.x + rightCheek.x) / 2;

  // Apply an individual eye enlargement.
  function enlargeEye(firstIndex, secondIndex) {
    const first = getReshapePoint(face, firstIndex);
    const second = getReshapePoint(face, secondIndex);

    if (!first || !second || eyeStrength === 0) return;

    const centre = {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2
    };

    const eyeWidth = Math.hypot(
      second.x - first.x,
      second.y - first.y
    );

    const radius = Math.max(8, eyeWidth * 1.5);

    destinationContext.clearRect(0, 0, width, height);

    warpAroundPoint(
      sourceContext,
      destinationContext,
      centre.x,
      centre.y,
      radius,
      eyeStrength
    );

    const temporary = sourceContext;
    sourceContext = destinationContext;
    destinationContext = temporary;
  }

  // Enlarge both eyes.
  enlargeEye(263, 362);
  enlargeEye(33, 133);

  // Apply face, jaw and nose refinements.
 // =============================================
// FAIZA — PROFESSIONAL FACIAL REFINEMENT ENGINE
// =============================================

function applyShapeWarp() {

  const image = sourceContext.getImageData(
    0, 0, width, height
  );

  const output = destinationContext.createImageData(
    width, height
  );

  const src = image.data;
  const dst = output.data;

  // Preserve all pixels that are not being transformed.
  dst.set(src);

  const topPoint = getReshapePoint(face, 10);
  const chinPoint = getReshapePoint(face, 152);

  const faceHeight = topPoint && chinPoint
    ? Math.abs(chinPoint.y - topPoint.y)
    : faceWidth * 1.35;

  if (faceHeight < 2 || faceWidth < 2) return;

  // Keep slider values within their intended range.
  const slim = Math.max(-100, Math.min(100, slimStrength));
  const jaw = Math.max(-100, Math.min(100, jawStrength));
  const nose = Math.max(-100, Math.min(100, noseStrength));

  const anchors = [];

  // Add paired deformation points.
  function addPair(
    leftIndex,
    rightIndex,
    strength,
    amountFactor,
    radiusXFactor,
    radiusYFactor
  ) {

    if (!strength) return;

    const left = getReshapePoint(face, leftIndex);
    const right = getReshapePoint(face, rightIndex);

    if (!left || !right) return;

    const amount =
      faceWidth * amountFactor * strength / 100;

    [left, right].forEach(point => {

      const direction =
        point.x < faceCentre ? 1 : -1;

      anchors.push({
        x: point.x,
        y: point.y,

        // Positive strength moves both sides inward.
        dx: direction * amount,

        dy: 0,

        radiusX: Math.max(
          2,
          faceWidth * radiusXFactor
        ),

        radiusY: Math.max(
          2,
          faceHeight * radiusYFactor
        )
      });
    });
  }

  // -----------------------------------------
  // 1. FACE SLIMMING
  // -----------------------------------------

  // Refine the outer cheek contours.
  addPair(
    234, 454,
    slim,
    0.038,
    0.17,
    0.20
  );

  // Add a softer transition towards the lower cheeks.
  addPair(
    93, 323,
    slim,
    0.018,
    0.13,
    0.17
  );

  // -----------------------------------------
  // 2. JAWLINE REFINEMENT
  // -----------------------------------------

  // Refine the main jaw corners.
  addPair(172, 397, jaw, 0.050, 0.14, 0.14);

  // Smooth the lower jaw towards the chin.
  addPair(150, 379, jaw, 0.030, 0.12, 0.12);
  // -----------------------------------------
  // 3. NOSE REFINEMENT
  // -----------------------------------------

  // Gently refine the sides of the nose.
  addPair(98, 327, nose, 0.040, 0.075, 0.085);
  if (!anchors.length) return;

  // -----------------------------------------
  // SMOOTH TWO-DIMENSIONAL IMAGE WARP
  // -----------------------------------------

  const minX = Math.max(
    0,
    Math.floor(faceCentre - faceWidth * 0.75)
  );

  const maxX = Math.min(
    width - 1,
    Math.ceil(faceCentre + faceWidth * 0.75)
  );

  const minY = Math.max(
    0,
    Math.floor(topPoint ? topPoint.y - faceHeight * 0.08 : 0)
  );

  const maxY = Math.min(
    height - 1,
    Math.ceil(chinPoint ? chinPoint.y + faceHeight * 0.08 : height - 1)
  );

  for (let y = minY; y <= maxY; y++) {

    for (let x = minX; x <= maxX; x++) {

      let displacementX = 0;
      let displacementY = 0;

      for (const anchor of anchors) {

        const dx = (x - anchor.x) / anchor.radiusX;
        const dy = (y - anchor.y) / anchor.radiusY;

        const distanceSquared = dx * dx + dy * dy;

        // Smooth Gaussian falloff.
        const influence = Math.exp(
          -2 * distanceSquared
        );

        displacementX += anchor.dx * influence;
        displacementY += anchor.dy * influence;
      }

      // Avoid unnecessary pixel interpolation.
      if (
        Math.abs(displacementX) < 0.01 &&
        Math.abs(displacementY) < 0.01
      ) {
        continue;
      }

      // Inverse mapping: find the original pixel.
      const sx = Math.max(
        0,
        Math.min(width - 1, x - displacementX)
      );

      const sy = Math.max(
        0,
        Math.min(height - 1, y - displacementY)
      );

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);

      const x1 = Math.min(width - 1, x0 + 1);
      const y1 = Math.min(height - 1, y0 + 1);

      const fx = sx - x0;
      const fy = sy - y0;

      const p00 = (y0 * width + x0) * 4;
      const p10 = (y0 * width + x1) * 4;
      const p01 = (y1 * width + x0) * 4;
      const p11 = (y1 * width + x1) * 4;

      const target = (y * width + x) * 4;

      // Bilinear interpolation for smooth results.
      for (let channel = 0; channel < 4; channel++) {

        const top =
          src[p00 + channel] * (1 - fx) +
          src[p10 + channel] * fx;

        const bottom =
          src[p01 + channel] * (1 - fx) +
          src[p11 + channel] * fx;

        dst[target + channel] =
          top * (1 - fy) +
          bottom * fy;
      }
    }
  }

  destinationContext.putImageData(output, 0, 0);

  // Swap working canvases for the next operation.
  const temporary = sourceContext;
  sourceContext = destinationContext;
  destinationContext = temporary;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  applyShapeWarp();
  // =====================================
  // FAIZA — AI LIP ENHANCEMENT
  // =====================================

  const lipFullness = Number(
    reshapeControls.lipFullness.value
  );

  const lipShape = Number(
    reshapeControls.lipShape.value
  );

  // Locate the mouth using MediaPipe landmarks.
  const leftLip = getReshapePoint(face, 61);
  const rightLip = getReshapePoint(face, 291);
  const upperLip = getReshapePoint(face, 13);
  const lowerLip = getReshapePoint(face, 14);

  if (leftLip && rightLip && upperLip && lowerLip) {

    const mouthWidth = Math.hypot(
      rightLip.x - leftLip.x,
      rightLip.y - leftLip.y
    );

    const mouthCentre = {
      x: (leftLip.x + rightLip.x) / 2,
      y: (upperLip.y + lowerLip.y) / 2
    };

    // Apply overall lip fullness.
    if (lipFullness !== 0) {

      destinationContext.clearRect(
        0, 0, width, height
      );

      warpAroundPoint(
        sourceContext,
        destinationContext,
        mouthCentre.x,
        mouthCentre.y,
        mouthWidth * 0.65,
        lipFullness * 0.35
      );

      const temporary = sourceContext;
      sourceContext = destinationContext;
      destinationContext = temporary;
    }

    // Adjust upper/lower lip balance.
    if (lipShape !== 0) {

     const upperStrength = lipShape * 0.65;
const lowerStrength = -lipShape * 0.65;

      destinationContext.clearRect(
        0, 0, width, height
      );

      warpAroundPoint(
        sourceContext,
        destinationContext,
        upperLip.x,
        upperLip.y,
        mouthWidth * 0.48,
        upperStrength
      );

      const temporary = sourceContext;
      sourceContext = destinationContext;
      destinationContext = temporary;

      destinationContext.clearRect(
        0, 0, width, height
      );

      warpAroundPoint(
        sourceContext,
        destinationContext,
        lowerLip.x,
        lowerLip.y,
        mouthWidth * 0.38,
        lowerStrength
      );

      const temporary2 = sourceContext;
      sourceContext = destinationContext;
      destinationContext = temporary2;
    }
  }
  // Display the finished reshaped image.
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(sourceContext.canvas, 0, 0);
}

///////////////////////////////////////////////////////////////
// Integrate with the existing editor.
render = function () {
  if (reshapeEnabled) {
    captureReshapeBase();
    applyPortraitReshape();
  } else {
    reshapeSourceRender();
  }
};

// Enable reshaping only after successful face detection.
document
  .getElementById("enableReshape")
  .addEventListener("click", () => {

    if (!faceDetected || !facePoints.length) {
      document.getElementById("reshapeStatus").textContent =
        "ANALYSE FACE FIRST";
      return;
    }

    reshapeEnabled = !reshapeEnabled;

    // Unlock or lock all four sliders.
    Object.values(reshapeControls).forEach(control => {
      control.disabled = !reshapeEnabled;
    });

    document.getElementById("reshapeStatus").textContent =
      reshapeEnabled ? "ACTIVE" : "DISABLED";

    document.getElementById("enableReshape").textContent =
      reshapeEnabled
        ? "Disable Reshaping"
        : "✧ Enable Reshaping";

    render();
  });

// Update sliders and their displayed values.
Object.keys(reshapeControls).forEach(key => {
  const control = reshapeControls[key];
  const output = reshapeOutputs[key];

  control.addEventListener("input", () => {
    output.textContent = control.value;

    if (reshapeEnabled) {
      render();
    }
  });
});

// Reset all reshaping adjustments.
document
  .getElementById("resetReshape")
  .addEventListener("click", () => {
    Object.values(reshapeControls).forEach(control => {
      control.value = 0;
    });

    Object.values(reshapeOutputs).forEach(output => {
      output.textContent = "0";
    });

    render();
  });

/* 
/* =========================================
   FAIZA AI — HEALING ENGINE V2
   Persistent strokes + clean sampling
   Integrated rendering + export
========================================= */

const healingEnabled = $("healingEnabled");
const healingSize = $("healingSize");
const healingStrength = $("healingStrength");
const healingSizeOut = $("healingSizeOut");
const healingStrengthOut = $("healingStrengthOut");
const healingStatus = $("healingStatus");

let healingStrokes = [];
let healingUndoStack = [];
let activeHealingStroke = null;

// Preserve the complete render pipeline that already exists.
const renderBeforeHealing = render;

// Create a clean copy of the edited image before healing.

let healingStrokeBase = null;

function getHealingBase() {
  if (!imageLoaded) return null;

  const wasComparing = isComparing;

  try {
    isComparing = false;
    renderBeforeHealing();

    return cloneCanvas(canvas);
  } finally {
    isComparing = wasComparing;
  }
}
// Save a copy of the healing history.
function saveHealingHistory() {
  healingUndoStack.push(
    healingStrokes.map(stroke => ({
      size: stroke.size,
      strength: stroke.strength,
      points: stroke.points.map(point => ({ ...point }))
    }))
  );

  if (healingUndoStack.length > 30) {
    healingUndoStack.shift();
  }
}

// Keep values inside image boundaries.
function healingClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Draw a clone patch using an untouched sampling image.
function applyHealingStrokes(base) {
  const output = cloneCanvas(base);

  const outputCtx = output.getContext("2d");

  // Always sample from the unchanged base image.
  const sampleCanvas = cloneCanvas(base);

  for (const stroke of healingStrokes) {
    if (!stroke.points.length) continue;

    const diameter = Math.max(2, stroke.size);
    const radius = diameter / 2;

    for (const point of stroke.points) {
      let sampleX = point.x + radius * 1.5;

      // If the sample area goes beyond the right edge,
      // sample from the opposite side instead.
      if (sampleX + radius > base.width) {
        sampleX = point.x - radius * 1.5;
      }

      sampleX = healingClamp(
        sampleX,
        radius,
        base.width - radius
      );

      const sampleY = healingClamp(
        point.y,
        radius,
        base.height - radius
      );

      outputCtx.save();

      outputCtx.beginPath();
      outputCtx.arc(
        point.x,
        point.y,
        radius,
        0,
        Math.PI * 2
      );
      outputCtx.clip();

      outputCtx.globalAlpha = stroke.strength;

      outputCtx.drawImage(
        sampleCanvas,
        sampleX - radius,
        sampleY - radius,
        diameter,
        diameter,
        point.x - radius,
        point.y - radius,
        diameter,
        diameter
      );

      outputCtx.restore();
    }
  }

  return output;
}

// Build the complete final image.

function buildHealingOutput() {
  const base = healingStrokeBase || getHealingBase();

  if (!base) return null;

  return applyHealingStrokes(base);
}


// Replace the editor render function.
// All existing effects are rendered before healing.
render = function() {
  if (!imageLoaded || isComparing) return;

  const output = buildHealingOutput();

  if (!output) return;

  canvas.width = output.width;
  canvas.height = output.height;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(output, 0, 0);
};

// Convert screen coordinates into image coordinates.
function getHealingPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) *
      (canvas.width / rect.width),

    y: (event.clientY - rect.top) *
      (canvas.height / rect.height)
  };
}

// Add points smoothly between pointer events.
function addHealingPoint(point) {
  if (!activeHealingStroke) return;

  const points = activeHealingStroke.points;
  const previous = points[points.length - 1];

  const distance = Math.hypot(
    point.x - previous.x,
    point.y - previous.y
  );

  const spacing = Math.max(
    2,
    activeHealingStroke.size * 0.15
  );

  const steps = Math.max(
    1,
    Math.ceil(distance / spacing)
  );

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;

    points.push({
      x: previous.x + (point.x - previous.x) * t,
      y: previous.y + (point.y - previous.y) * t
    });
  }
}

// Start a new stroke.

function startHealing(event) {
  if (!imageLoaded || !healingEnabled.checked) return;

  event.preventDefault();

  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }

  // Capture the edited image once at the start of the stroke.
  healingStrokeBase = getHealingBase();

  if (!healingStrokeBase) return;

  saveHealingHistory();

  const rect = canvas.getBoundingClientRect();

  // Scale brush size to the actual image resolution.
  const scale = canvas.width / rect.width;
  const size = Number(healingSize.value) * scale;

  activeHealingStroke = {
    size: Math.max(2, size),
    strength: Number(healingStrength.value) / 100,
    points: [getHealingPosition(event)]
  };

  healingStrokes.push(activeHealingStroke);

  render();
}


// Continue painting.
function moveHealing(event) {
  if (!activeHealingStroke) return;

  event.preventDefault();

  addHealingPoint(getHealingPosition(event));

  render();
}

// Finish the stroke.

function endHealing() {
  if (!activeHealingStroke) return;

  activeHealingStroke = null;

  // Release the cached image after the stroke finishes.
  healingStrokeBase = null;

  healingStatus.textContent = "RETOUCHING APPLIED";
}


// Pointer controls.
canvas.addEventListener("pointerdown", startHealing);
canvas.addEventListener("pointermove", moveHealing);
canvas.addEventListener("pointerup", endHealing);
canvas.addEventListener("pointercancel", endHealing);
canvas.addEventListener("lostpointercapture", endHealing);

// Prevent the browser from scrolling while painting.
canvas.style.touchAction = "none";

// Brush size display.
healingSize.addEventListener("input", () => {
  healingSizeOut.textContent = healingSize.value;
});

// Brush strength display.
healingStrength.addEventListener("input", () => {
  healingStrengthOut.textContent = healingStrength.value;
});

// Undo the previous healing stroke.

$("undoHealing").addEventListener("click", () => {
  if (!healingUndoStack.length) {
    healingStatus.textContent = "NOTHING TO UNDO";
    return;
  }

  healingStrokes = healingUndoStack.pop();

  activeHealingStroke = null;
  healingStrokeBase = null;

  render();

  healingStatus.textContent = "LAST STROKE UNDONE";
});


// Clear all healing strokes.

$("clearHealing").addEventListener("click", () => {
  if (!healingStrokes.length) {
    healingStatus.textContent = "NO HEALING TO CLEAR";
    return;
  }

  // Save the current strokes so Clear can be undone.
  saveHealingHistory();

  healingStrokes = [];
  activeHealingStroke = null;
  healingStrokeBase = null;

  render();

  healingStatus.textContent = "ALL STROKES CLEARED";
});


// Enable and disable the healing brush.
healingEnabled.addEventListener("change", () => {
  if (healingEnabled.checked && !imageLoaded) {
    healingEnabled.checked = false;
    healingStatus.textContent = "UPLOAD A PHOTO FIRST";
    return;
  }

  healingStatus.textContent = healingEnabled.checked
    ? "BRUSH ENABLED"
    : "BRUSH DISABLED";
});

// Clear healing when the user uploads another image.
upload.addEventListener("change", () => {
  healingStrokes = [];
  healingUndoStack = [];
  activeHealingStroke = null;
  healingStrokeBase = null;

  healingEnabled.checked = false;
  healingStatus.textContent = "READY";
});

// Clear healing when the entire photo is reset.



// Export the complete edited image, including healing.
$("download").onclick = () => {
  if (!imageLoaded) {
    alert("Upload a photo before exporting.");
    return;
  }

  const output = buildHealingOutput();

  if (!output) return;

  output.toBlob(blob => {
    if (!blob) {
      alert("Export failed. Please try again.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "FAIZA-AI-edited.png";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
};

// ==========================================
// FAIZA AI — DOWNLOAD TRANSPARENT PNG
// ==========================================

// Create an additional download button.
const transparentDownloadButton = document.createElement("button");

transparentDownloadButton.id = "downloadTransparent";
transparentDownloadButton.type = "button";
transparentDownloadButton.textContent = "Download Transparent PNG";
transparentDownloadButton.className = "face-button";

// Place it beside the existing download button.
$("download").insertAdjacentElement(
  "afterend",
  transparentDownloadButton
);

// Export the isolated subject with transparency.
transparentDownloadButton.addEventListener("click", () => {

  if (!imageLoaded) {
    alert("Upload a photo before exporting.");
    return;
  }

  if (backgroundMode !== "transparent") {
    alert("Please select Remove Background first.");
    return;
  }

  const output = buildHealingOutput();

  if (!output) {
    alert("Could not prepare the transparent image.");
    return;
  }

  output.toBlob(blob => {

    if (!blob) {
      alert("Transparent PNG export failed.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "FAIZA-AI-transparent.png";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

  }, "image/png");

});

console.log("FAIZA AI: Transparent PNG download enabled.");

console.log("FAIZA AI Healing Engine V2 loaded.");

// RESET AI TOOLS WHEN A NEW PHOTO IS UPLOADED

upload.addEventListener("change", () => {
  facePoints = [];
  faceDetected = false;
  faceSettings = { skin: 0, teeth: 0, eyes: 0 };

  Object.values(faceIds).forEach(id => {
    $(id).value = 0;
    $(id + "Out").textContent = "0";
  });

  $("showLandmarks").checked = false;
  $("faceStatus").textContent = "NOT ANALYSED";
  faceMessage("Upload a photo to begin face analysis.");

  subjectMaskCanvas = null;
  backgroundMode = "original";
  // Reset foreground position and size.
subjectX = 0;
subjectY = 0;
subjectScale = 1;
subjectDragging = false;
subjectSizeControl.value = 100;
subjectSizeOutput.textContent = "100%";  
  bgBlur.value = 0;
  bgBlurOut.textContent = "0";
  bgStatus.textContent = "READY";
  bgMessage.textContent = "Detect a subject to begin.";

  reshapeEnabled = false;
  reshapeBaseCanvas = null;

  Object.values(reshapeControls).forEach(control => {
    control.value = 0;
  });

  Object.values(reshapeOutputs).forEach(output => {
    output.textContent = "0";
  });

  $("reshapeStatus").textContent = "DISABLED";
  $("enableReshape").textContent = "✧ Enable Reshaping";
});

/////////////////////////////////////////////////////
// FAIZA — BLUSH STUDIO CONTROLS

[
  "blushStyle",
  "blushPlacement",
  "blushBlend",
  "blushFinish"
].forEach(id => {
  const control = document.getElementById(id);

  if (!control) return;

  control.addEventListener("input", () => {
    makeupSettings[id] =
      control.type === "range"
        ? Number(control.value)
        : control.value;

    if (id === "blushBlend") {
      document.getElementById("blushBlendOut").textContent =
        control.value;
    }

    render();
  });
});
/////////////////////////////////////////////////////////////////////////////////////////////////////
// ==========================================
// FAIZA AI — OPENCV INITIALISATION
// ==========================================

let faizaOpenCVReady = false;

function initialiseFAIZAOpenCV() {
  let attempts = 0;

  function checkOpenCV() {
    attempts++;

    if (
      typeof cv !== "undefined" &&
      cv.Mat &&
      cv.inpaint
    ) {
      faizaOpenCVReady = true;

      console.log(
        "FAIZA AI: OpenCV successfully loaded."
      );

      return;
    }

    if (attempts < 80) {
      setTimeout(checkOpenCV, 250);
    } else {
      console.error(
        "FAIZA AI: OpenCV failed to initialise. Check the external script."
      );
    }
  }

  checkOpenCV();
}

initialiseFAIZAOpenCV();

/* =========================================
   FAIZA AI — AUTOMATIC BLEMISH REPAIR V1
========================================= */

function applyAutomaticBlemishRepair(intensity) {

  if (
    !faizaOpenCVReady ||
    typeof cv === "undefined" ||
    !cv.Mat ||
    intensity <= 0
  ) {
    return;
  }

  const w = canvas.width;
  const h = canvas.height;

  const strength = intensity / 100;

  // Natural is conservative; Glamour is stronger.
  const thresholdValue =
  beautyStyle === "glamour" ? 10 : 16;

  const repairBlend =
    beautyStyle === "glamour"
      ? 0.75 * strength
      : 0.45 * strength;

  facePoints.forEach(face => {

    let src, gray, blurred, difference;
    let threshold, ycrcb, skinMask;
    let faceMask, combinedMask;
    let labels, stats, centroids;
    let repairMask, repaired;

    try {

      // Read the current rendered portrait.
      const imageData = ctx.getImageData(0, 0, w, h);

      src = cv.matFromImageData(imageData);

      gray = new cv.Mat();
      blurred = new cv.Mat();
      difference = new cv.Mat();
      threshold = new cv.Mat();

      // Detect local contrast differences.
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

      cv.GaussianBlur(
        gray,
        blurred,
        new cv.Size(9, 9),
0
      );

      cv.absdiff(gray, blurred, difference);

      cv.threshold(
        difference,
        threshold,
        thresholdValue,
        255,
        cv.THRESH_BINARY
      );

      // Estimate skin-coloured regions.
      ycrcb = new cv.Mat();
      skinMask = new cv.Mat();

      cv.cvtColor(src, ycrcb, cv.COLOR_RGBA2YCrCb);

      cv.inRange(
  ycrcb,
  new cv.Scalar(0, 120, 65, 0),
  new cv.Scalar(255, 185, 140, 255),
  skinMask
);

      // Build facial protection mask.
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = w;
      maskCanvas.height = h;

      const maskCtx = maskCanvas.getContext("2d");

      maskCtx.fillStyle = "white";

if (protectedFaceSkinMaskCanvas) {
  maskCtx.drawImage(
    protectedFaceSkinMaskCanvas,
    0,
    0,
    w,
    h
  );
} else {
  maskCtx.fill(polygonPath(face, faceOval));
}
      maskCtx.globalCompositeOperation = "destination-out";

      maskCtx.fill(polygonPath(face, leftEye));
      maskCtx.fill(polygonPath(face, rightEye));
      maskCtx.fill(polygonPath(face, innerMouth));
      

      maskCtx.globalCompositeOperation = "source-over";

      faceMask = cv.matFromImageData(
        maskCtx.getImageData(0, 0, w, h)
      );

      cv.cvtColor(
        faceMask,
        faceMask,
        cv.COLOR_RGBA2GRAY
      );

      // Keep only high-contrast details inside skin.
      combinedMask = new cv.Mat();

      cv.bitwise_and(
        threshold,
        skinMask,
        combinedMask
      );

      cv.bitwise_and(
        combinedMask,
        faceMask,
        combinedMask
      );

      // Remove isolated noise.
      const kernel = cv.Mat.ones(3, 3, cv.CV_8U);

      cv.morphologyEx(
        combinedMask,
        combinedMask,
        cv.MORPH_OPEN,
        kernel
      );

      kernel.delete();

      // Keep small, compact candidate spots.
      labels = new cv.Mat();
      stats = new cv.Mat();
      centroids = new cv.Mat();

      const count = cv.connectedComponentsWithStats(
        combinedMask,
        labels,
        stats,
        centroids,
        8,
        cv.CV_32S
      );

      repairMask = cv.Mat.zeros(h, w, cv.CV_8UC1);

      for (let i = 1; i < count; i++) {

        const area = stats.intAt(i, cv.CC_STAT_AREA);
        const width = stats.intAt(i, cv.CC_STAT_WIDTH);
        const height = stats.intAt(i, cv.CC_STAT_HEIGHT);

        const aspect = Math.max(width, height) /
          Math.max(1, Math.min(width, height));

        // Ignore large areas and long, thin details.
        if (
          area >= 3 &&
          area <= 800 &&
          aspect <= 2.5
        ) {
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {

              if (labels.intAt(y, x) === i) {
                repairMask.ucharPtr(y, x)[0] = 255;
              }

            }
          }
        }
      }

      // Reconstruct selected areas from nearby pixels.
      repaired = new cv.Mat();

      cv.inpaint(
        src,
        repairMask,
        repaired,
        3,
        cv.INPAINT_TELEA
      );

      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = w;
      outputCanvas.height = h;

      cv.imshow(outputCanvas, repaired);

      ctx.save();
      ctx.globalAlpha = repairBlend;
      ctx.drawImage(outputCanvas, 0, 0);
      ctx.restore();

    } catch (error) {

      console.error(
        "FAIZA AI blemish repair error:",
        error
      );

    } finally {

      [
        src, gray, blurred, difference,
        threshold, ycrcb, skinMask,
        faceMask, combinedMask,
        labels, stats, centroids,
        repairMask, repaired
      ].forEach(mat => {
        if (mat && !mat.isDeleted()) mat.delete();
      });

    }

  });
}
// FAIZA PHOTO EDITOR - TOOL AND TAB SWITCHING

const toolPanels = document.querySelectorAll(".tool-content");

function showTool(tool) {
  document.querySelectorAll(".tool-icon").forEach(icon => {
    icon.classList.toggle("active", icon.dataset.tool === tool);
  });

  // Hide all editing panels
  document.querySelectorAll(
    ".tool-tabs, .tool-content, .filter-section, " +
    ".crop-panel, .resize-section, .retouch-section, " +
    ".face-section, .background-section, .reshape-section, " +
    ".healing-section, .text-section, .shape-section, " +
    ".creative-section"
  ).forEach(panel => {
    panel.classList.remove("active");
  });

  // Hide crop selection when changing tools
  if (tool !== "crop") {
    cropOverlay.classList.remove("active");
    cropBox = null;
  }

  // Show selected editing panel
  if (["light", "colour", "beauty"].includes(tool)) {
    document.querySelector(".tool-tabs")?.classList.add("active");
    document.getElementById(tool)?.classList.add("active");
  }

  if (tool === "crop") {
    const cropPanel = document.querySelector(".crop-panel");

    if (cropPanel) {
      cropPanel.style.display = "block";
      cropPanel.classList.add("active");
    }
  }

  // FAIZA — SHAPE STUDIO
  if (tool === "shapes") {
    document.querySelector(".shape-section")?.classList.add("active");
  }
}


// Main Tools Grid
document.querySelectorAll(".tool-icon").forEach(button => {
  button.addEventListener("click", () => {
    showTool(button.dataset.tool);
  });
});

// Light, Colour and Beauty tabs
// Light, Colour and Beauty tabs
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {

    // Hide Crop panel and selection
    const cropPanel = document.querySelector(".crop-panel");
    if (cropPanel) {
      cropPanel.classList.remove("active");
      cropPanel.style.display = "none";
    }

    cropOverlay.classList.remove("active");
    cropBox = null;

    // Update selected tab
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    toolPanels.forEach(panel => {
      panel.classList.toggle("active", panel.id === button.dataset.tab);
    });

  });
});
// FAIZA PHOTO EDITOR - TOOLS GRID CONNECTIONS
document.querySelectorAll(".tool-icon").forEach(button => {
  button.addEventListener("click", () => {
    const tool = button.dataset.tool;

    if (["light", "colour", "beauty"].includes(tool)) {
      const tab = document.querySelector(`.tab[data-tab="${tool}"]`);

      if (tab) {
        tab.click();
      }
    }
  });
});

/////////////
// FAIZA PHOTO EDITOR - FILTER CATEGORY NAVIGATION
const filtersTool = document.querySelector(
  '.tool-icon[data-tool="filters"]'
);

if (filtersTool) {
  filtersTool.addEventListener("click", () => {

    const cropPanel = document.querySelector(".crop-panel");
    cropPanel?.classList.remove("active");

    closeCropPanel();

    document.querySelector(".filter-section")?.classList.add("active");

  });
}
//////////////////////////////////////////////
const backgroundTool = document.querySelector(
  '.tool-icon[data-tool="background"]'
);

if (backgroundTool) {
  backgroundTool.addEventListener("click", () => {
    closeCropPanel();

    document.querySelector(".background-section")
      ?.classList.add("active");
  });
}

const healingTool = document.querySelector(
  '.tool-icon[data-tool="healing"]'
);

if (healingTool) {
  healingTool.addEventListener("click", () => {
    closeCropPanel();

    document.querySelector(".healing-section")
      ?.classList.add("active");
  });
}

const reshapeTool = document.querySelector(
  '.tool-icon[data-tool="reshape"]'
);

if (reshapeTool) {
  reshapeTool.addEventListener("click", () => {
    closeCropPanel();

    document.querySelector(".reshape-section")
      ?.classList.add("active");
  });
}




// ======================================
// ONE ACTIVE TOOL PANEL AT A TIME
// ======================================
function showEditorPanel(panelSelector) {

  // Hide the main editor workspaces.
  document.querySelectorAll(
    ".ai-face-studio-section, " +
    ".crop-panel, " +
    ".resize-section, " +
    ".tool-content, " +
    ".filter-section, " +
    ".background-section, " +
    ".healing-section, " +
    ".reshape-section, " +
    ".face-section, " +
    ".retouch-section, " +
    "#light, #colour, #beauty, " +
    ".text-section, " +
".shape-section, " +
".creative-section"
  ).forEach(panel => {
    panel.classList.remove("active");
  });

  closeCropPanel();

  const selectedPanel = document.querySelector(panelSelector);

  if (selectedPanel) {
    selectedPanel.classList.add("active");
  }
}
// RESIZE
document.querySelector('[data-tool="resize"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".resize-section");
  });

// STRAIGHTEN
//document.querySelector('[data-tool="straighten"]')
//  ?.addEventListener("click", () => {
  //  showEditorPanel(".straighten-section");
//  });
// Filters
document.querySelector('[data-tool="filters"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".filter-section");
  });

// Background
document.querySelector('[data-tool="background"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".background-section");
  });

// Healing
document.querySelector('[data-tool="healing"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".healing-section");
  });

// AI FACE STUDIO — OPEN THE THREE-TAB WORKSPACE
document.querySelector('[data-tool="reshape"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".ai-face-studio-section");
  });
// Text
document.querySelector('[data-tool="text"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".text-section");
  });
// CREATIVE STUDIO
document.querySelector('[data-tool="creative"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".creative-section");
  });
///////////////////////////////////////////

// Show only the selected filter category
document.querySelectorAll(".filter-category-btn").forEach(button => {
  button.addEventListener("click", () => {
    const category = button.dataset.category;

    document.querySelectorAll(".filter-category-btn").forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });

    document.querySelectorAll(".filter-category").forEach(panel => {
      panel.classList.toggle(
        "active",
        panel.dataset.category === category
      );
    });
  });
});

// ======================================
// FAIZA PHOTO EDITOR - RESIZE & STRAIGHTEN
// ======================================

// RESIZE: Keep original proportions when locked.
const resizeWidth = document.getElementById("resizeWidth");
const resizeHeight = document.getElementById("resizeHeight");
const lockAspect = document.getElementById("lockAspect");

let resizeRatio = 1;

function updateResizeDimensions() {
  if (!imageLoaded) return;

  resizeWidth.value = source.width;
  resizeHeight.value = source.height;
  resizeRatio = source.width / source.height;
}

resizeWidth.addEventListener("input", () => {
  if (!lockAspect.checked || !resizeRatio) return;
  resizeHeight.value = Math.max(
    1,
    Math.round(Number(resizeWidth.value) / resizeRatio)
  );
});

resizeHeight.addEventListener("input", () => {
  if (!lockAspect.checked || !resizeRatio) return;
  resizeWidth.value = Math.max(
    1,
    Math.round(Number(resizeHeight.value) * resizeRatio)
  );
});

// Update dimensions when a photo is uploaded.
const resizeUpload = document.getElementById("upload");

resizeUpload.addEventListener("change", () => {
  setTimeout(updateResizeDimensions, 100);
});

// Resize presets.
document.querySelectorAll("[data-resize-preset]").forEach(button => {
  button.addEventListener("click", () => {
    if (!imageLoaded) return;

    const preset = button.dataset.resizePreset;

    if (preset === "original") {
      updateResizeDimensions();
      return;
    }

    const maxSide = Number(preset);
    const scale = maxSide / Math.max(source.width, source.height);

    resizeWidth.value = Math.round(source.width * scale);
    resizeHeight.value = Math.round(source.height * scale);
  });
});

// Apply resize.
const applyResizeButton = document.getElementById("applyResize");

if (applyResizeButton) {
  applyResizeButton.addEventListener("click", () => {
  if (!imageLoaded) return;

  const width = Math.round(Number(resizeWidth.value));
  const height = Math.round(Number(resizeHeight.value));

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1 ||
    width > 12000 ||
    height > 12000
  ) {
    alert("Please enter valid dimensions between 1 and 12000 pixels.");
    return;
  }

  snapshot();
// Preserve the current facial skin mask.
const savedFaceMask =
  typeof faceSkinMaskCanvas !== "undefined" && faceSkinMaskCanvas
    ? cloneCanvas(faceSkinMaskCanvas)
    : null;
  const temp = cloneCanvas(source);

// Preserve and resize the background subject mask.
let resizedMask = null;

if (subjectMaskCanvas) {
  resizedMask = cloneCanvas(subjectMaskCanvas);
}

// Resize the source image.
source.width = width;
source.height = height;

sourceCtx.clearRect(0, 0, width, height);
sourceCtx.drawImage(temp, 0, 0, width, height);

// Resize the subject mask to exactly the same dimensions.
if (resizedMask) {
  subjectMaskCanvas.width = width;
  subjectMaskCanvas.height = height;

  const maskContext = subjectMaskCanvas.getContext("2d");
  maskContext.clearRect(0, 0, width, height);
  maskContext.drawImage(resizedMask, 0, 0, width, height);
}
 // Keep the facial skin mask aligned with the resized photo.
if (savedFaceMask && faceSkinMaskCanvas) {
  faceSkinMaskCanvas.width = width;
  faceSkinMaskCanvas.height = height;

  const faceMaskContext = faceSkinMaskCanvas.getContext("2d");
  faceMaskContext.clearRect(0, 0, width, height);
  faceMaskContext.drawImage(savedFaceMask, 0, 0, width, height);
}   
// Keep the photo layer aligned with the resized image.
photoLayer.x = 0;
photoLayer.y = 0;
photoLayer.width = width;
photoLayer.height = height;
  resizeRatio = width / height;
  render();
});
}
// Reset resize fields to the current image dimensions.
document.getElementById("resetResize").addEventListener("click", () => {
  updateResizeDimensions();
});


// STRAIGHTEN
const straightenAngle = document.getElementById("straightenAngle");
const straightenOut = document.getElementById("straightenOut");
let straightenOriginalCanvas = null;
straightenAngle.addEventListener("input", () => {
  straightenOut.textContent = `${straightenAngle.value}°`;
});

document.querySelectorAll("[data-straighten]").forEach(button => {
  button.addEventListener("click", () => {
    straightenAngle.value = button.dataset.straighten;
    straightenOut.textContent = `${straightenAngle.value}°`;
  });
});

// Apply rotation with expanded canvas to avoid clipping.
document.getElementById("applyStraighten").addEventListener("click", () => {
  if (!imageLoaded) return;

  const angle = Number(straightenAngle.value);

  if (!Number.isFinite(angle)) return;

  if (angle === 0) return;
if (!straightenOriginalCanvas) {
  straightenOriginalCanvas = cloneCanvas(source);
}
  snapshot();

  const temp = cloneCanvas(source);
  const radians = angle * Math.PI / 180;

  const newWidth = Math.ceil(
    Math.abs(temp.width * Math.cos(radians)) +
    Math.abs(temp.height * Math.sin(radians))
  );

  const newHeight = Math.ceil(
    Math.abs(temp.width * Math.sin(radians)) +
    Math.abs(temp.height * Math.cos(radians))
  );

  source.width = newWidth;
  source.height = newHeight;

  sourceCtx.save();
  sourceCtx.translate(newWidth / 2, newHeight / 2);
  sourceCtx.rotate(radians);
  sourceCtx.drawImage(
    temp,
    -temp.width / 2,
    -temp.height / 2
  );


    sourceCtx.restore();

  healingStrokeBase = null;
  reshapeBaseCanvas = null;
  straightenAngle.value = 0;
  straightenOut.textContent = "0°";


  render();

});

document.getElementById("resetStraighten").addEventListener("click", () => {

  // Reset the slider and displayed angle.
  straightenAngle.value = 0;
  straightenOut.textContent = "0°";

  // Restore the original photo if a rotation was applied.
  if (straightenOriginalCanvas && imageLoaded) {
    const temp = cloneCanvas(straightenOriginalCanvas);

    source.width = temp.width;
    source.height = temp.height;

    sourceCtx.clearRect(0, 0, source.width, source.height);
    sourceCtx.drawImage(temp, 0, 0);

    render();
  }
});
/*
// FAIZA — AI FACE STUDIO TAB SWITCHING
const faceBeautyTabs = document.querySelectorAll(
  "#ai_face_beauty .tab"
);

const faceBeautyPanelIds = [
  "reshape",
  "ai-face",
  "ai_healing"
];

faceBeautyTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const selectedPanel = tab.dataset.tab;

    faceBeautyTabs.forEach(button => {
      button.classList.toggle("active", button === tab);
    });

    faceBeautyPanelIds.forEach(panelId => {
      const panel = document.getElementById(panelId);

      if (panel) {
        panel.classList.toggle(
          "face-tab-panel-active",
          panelId === selectedPanel
        );
        panel.classList.toggle(
          "hidden",
          panelId !== selectedPanel
        );
      }
    });
  });
});*/

////////////////////////////////////////////////////////
// FAIZA — AI FACE STUDIO TAB SWITCHING
const faceBeautyTabs = document.querySelectorAll(
  "#ai_face_beauty .tab"
);

const faceBeautyPanelIds = [
  "reshape",
  "ai-face",
  "ai_healing"
];

faceBeautyTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const selectedPanel = tab.dataset.tab;

    // Highlight the selected tab
    faceBeautyTabs.forEach(button => {
      button.classList.toggle("active", button === tab);
    });

    // Show only the selected panel
    faceBeautyPanelIds.forEach(panelId => {
      const panel = document.getElementById(panelId);

      if (!panel) return;

      const isSelected = panelId === selectedPanel;

      panel.classList.toggle(
        "face-tab-panel-active",
        isSelected
      );

      panel.classList.toggle("hidden", !isSelected);

      panel.style.setProperty(
        "display",
        isSelected ? "block" : "none",
        "important"
      );
    });
  });
});
///////////////////////////
console.log("HEALING PANEL CHECK:", {
  panel: document.getElementById("ai_healing"),
  wrapper: document.querySelector(".ai-face-studio-section"),
  tabs: document.querySelectorAll("#ai_face_beauty .tab").length
});
