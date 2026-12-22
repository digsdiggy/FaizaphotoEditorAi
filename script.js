
const canvas = document.getElementById("photoCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

const source = document.createElement("canvas");
const sourceCtx = source.getContext("2d", { willReadFrequently: true });

const original = document.createElement("canvas");
const originalCtx = original.getContext("2d");

const upload = document.getElementById("upload");
const uploadScreen = document.getElementById("uploadScreen");

let imageLoaded = false;
let activeFilter = "original";
let history = [];
let future = [];
let isComparing = false;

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
    filter: activeFilter
  });

  restoreState(history.pop());
}



function redo() {
  if (!future.length) return;

  history.push({
    image: cloneCanvas(source),
    settings: { ...settings },
    manualSettings: { ...manualSettings },
    filter: activeFilter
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
    });

    tab.classList.add("active");
    $(tab.dataset.tab).classList.remove("hidden");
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

  ctx.drawImage(work, 0, 0);

  // Glow effect
  if (settings.glow > 0) {
    const glow = document.createElement("canvas");
    glow.width = w;
    glow.height = h;

    const gctx = glow.getContext("2d");

    gctx.filter = "blur(12px)";
    gctx.drawImage(work, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = settings.glow / 300;
    ctx.drawImage(glow, 0, 0);
    ctx.restore();
  }

  // Vignette
  if (settings.vignette > 0) {
    const gradient = ctx.createRadialGradient(
      w / 2, h / 2, Math.min(w, h) * 0.2,
      w / 2, h / 2, Math.max(w, h) * 0.72
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(
      1,
      `rgba(0,0,0,${settings.vignette / 100})`
    );

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
}

// ROTATE

$("rotate").onclick = () => {
  if (!imageLoaded) return;

  snapshot();

  const temp = cloneCanvas(source);

  source.width = temp.height;
  source.height = temp.width;

  sourceCtx.save();
  sourceCtx.translate(source.width / 2, source.height / 2);
  sourceCtx.rotate(Math.PI / 2);

  sourceCtx.drawImage(
    temp,
    -temp.width / 2,
    -temp.height / 2
  );

  
   sourceCtx.restore();

  healingStrokeBase = null;
  reshapeBaseCanvas = null;

  render();

  //refreshAfterTransform();
};

// FLIP

$("flip").onclick = () => {
  if (!imageLoaded) return;

  snapshot();

  const temp = cloneCanvas(source);

  sourceCtx.clearRect(0, 0, source.width, source.height);
  sourceCtx.save();
  sourceCtx.translate(source.width, 0);
  sourceCtx.scale(-1, 1);
  sourceCtx.drawImage(temp, 0, 0);
  sourceCtx.restore();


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

  sourceCtx.clearRect(0, 0, source.width, source.height);

  sourceCtx.save();
  sourceCtx.translate(0, source.height);
  sourceCtx.scale(1, -1);
  sourceCtx.drawImage(temp, 0, 0);
  sourceCtx.restore();
 

  healingStrokeBase = null;
  reshapeBaseCanvas = null;

  render();
  //refreshAfterTransform();
};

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
  output.width = canvas.width;
  output.height = canvas.height;

  const outputCtx = output.getContext("2d");

  // Re-render at the working image's full resolution
  // without relying on the displayed canvas dimensions.
  const previous = canvas;

  render();

  outputCtx.drawImage(previous, 0, 0);

  output.toBlob(blob => {
    if (!blob) {
      alert("Export failed. Please try again.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "lumora-edited.png";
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
   
$("enableReshape").disabled = !faceDetected;
    if (!faceDetected) {
      $("faceStatus").textContent = "NO FACE FOUND";
      faceMessage("No face was detected. Try a clearer portrait.");
      return;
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
////////////////////////////////////////////

$("analyzeFace").addEventListener("click", analyseFace);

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
  // 1. ADVANCED SKIN SMOOTHING
  // =====================================

  if (smooth > 0) {
    points.forEach(face => {
      const mask = document.createElement("canvas");
      mask.width = w;
      mask.height = h;

      const maskCtx = mask.getContext("2d");

      const facePath = polygonPath(face, faceOval);

      maskCtx.fillStyle = "white";
      maskCtx.fill(facePath);

      // Protect eyes and mouth.
      maskCtx.globalCompositeOperation = "destination-out";

      maskCtx.fill(polygonPath(face, leftEye));
      maskCtx.fill(polygonPath(face, rightEye));
      maskCtx.fill(polygonPath(face, innerMouth));

      maskCtx.globalCompositeOperation = "source-over";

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
let bgReplacementImageURL = null;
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

  ctx.drawImage(subject, 0, 0);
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

// Load the selected replacement background.
bgImageUpload.addEventListener("change", (event) => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    bgMessage.textContent = "Please choose an image file.";
    return;
  }

  if (bgReplacementImageURL) {
    URL.revokeObjectURL(bgReplacementImageURL);
  }

  bgReplacementImageURL = URL.createObjectURL(file);

  const newImage = new Image();

  newImage.onload = () => {
    bgReplacementImage = newImage;
    backgroundMode = "image";

    bgMessage.textContent = "Replacement background loaded.";
    render();
  };

  newImage.onerror = () => {
    bgMessage.textContent = "Could not load that background image.";
    URL.revokeObjectURL(bgReplacementImageURL);
    bgReplacementImageURL = null;
  };

  newImage.src = bgReplacementImageURL;

  // Allow selecting the same file again later.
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

// ===========================================
// FAIZA AI — STAGE 4
// LANDMARK-BASED PORTRAIT RESHAPING
// ===========================================

const reshapeControls = {
  eyeSize: document.getElementById("eyeSize"),
  faceSlim: document.getElementById("faceSlim"),
  jaw: document.getElementById("jaw"),
  nose: document.getElementById("nose")
};

const reshapeOutputs = {
  eyeSize: document.getElementById("eyeSizeOut"),
  faceSlim: document.getElementById("faceSlimOut"),
  jaw: document.getElementById("jawOut"),
  nose: document.getElementById("noseOut")
};

let reshapeEnabled = false;
let reshapeBaseCanvas = null;

const reshapeSourceRender = render;

// Save the editor's normal output before reshaping.
function captureReshapeBase() {
  reshapeSourceRender();

  reshapeBaseCanvas = document.createElement("canvas");
  reshapeBaseCanvas.width = canvas.width;
  reshapeBaseCanvas.height = canvas.height;

  reshapeBaseCanvas.getContext("2d").drawImage(canvas, 0, 0);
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
  function applyShapeWarp() {
    const image = sourceContext.getImageData(
      0, 0, width, height
    );

    const output = destinationContext.createImageData(
      width, height
    );

    const src = image.data;
    const dst = output.data;

    dst.set(src);

    function makePair(
      leftIndex,
      rightIndex,
      strength,
      amountFactor,
      radiusXFactor,
      radiusYFactor
    ) {
      const a = getReshapePoint(face, leftIndex);
      const b = getReshapePoint(face, rightIndex);

      if (!a || !b || strength === 0) return [];

      const amount =
        faceWidth * amountFactor * strength / 100;

      return [a, b].map(point => ({
        x: point.x,
        y: point.y,
        direction: point.x < faceCentre ? 1 : -1,
        amount,
        radiusX: Math.max(1, faceWidth * radiusXFactor),
        radiusY: Math.max(1, faceWidth * radiusYFactor)
      }));
    }

    const anchors = [
      // Cheek slimming.
      ...makePair(
        234, 454, slimStrength,
        0.045, 0.16, 0.19
      ),

      // Jawline refinement.
      ...makePair(
        172, 397, jawStrength,
        0.027, 0.12, 0.13
      ),

      // Nose refinement.
      ...makePair(
        98, 327, noseStrength,
        0.013, 0.055, 0.075
      )
    ];

    if (!anchors.length) return;

    const topPoint = getReshapePoint(face, 10);
    const chinPoint = getReshapePoint(face, 152);

    const minX = Math.max(
      0, Math.floor(faceCentre - faceWidth * 0.65)
    );

    const maxX = Math.min(
      width - 1,
      Math.ceil(faceCentre + faceWidth * 0.65)
    );

    const minY = Math.max(
      0, Math.floor(topPoint ? topPoint.y : 0)
    );

    const maxY = Math.min(
      height - 1,
      Math.ceil(chinPoint ? chinPoint.y : height)
    );

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let displacement = 0;

        for (const anchor of anchors) {
          const dx = x - anchor.x;
          const dy = y - anchor.y;

          const nx = dx / anchor.radiusX;
          const ny = dy / anchor.radiusY;

          const falloff = Math.exp(
            -0.5 * (nx * nx + ny * ny)
          );

          displacement +=
            anchor.direction *
            anchor.amount *
            falloff;
        }

        const sx = Math.max(
          0, Math.min(width - 1, x - displacement)
        );

        const x0 = Math.floor(sx);
        const x1 = Math.min(width - 1, x0 + 1);
        const fraction = sx - x0;

        const p0 = (y * width + x0) * 4;
        const p1 = (y * width + x1) * 4;
        const target = (y * width + x) * 4;

        for (let channel = 0; channel < 4; channel++) {
          dst[target + channel] =
            src[p0 + channel] * (1 - fraction) +
            src[p1 + channel] * fraction;
        }
      }
    }

    destinationContext.putImageData(output, 0, 0);

    const temporary = sourceContext;
    sourceContext = destinationContext;
    destinationContext = temporary;
  }

  applyShapeWarp();

  // Display the finished reshaped image.
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(sourceContext.canvas, 0, 0);
}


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
      maskCtx.fill(polygonPath(face, faceOval));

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
    ".tool-tabs, .tool-content, .filter-section, .crop-panel, .retouch-section, .face-section, .background-section, .reshape-section, .healing-section"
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

    // Show selected editing controls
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

  // Hide every editor panel.
  document.querySelectorAll(
    ".crop-panel, " +
    ".resize-section, " +
    ".straighten-section, " +
    ".tool-content, " +
    ".filter-section, " +
    ".background-section, " +
    ".healing-section, " +
    ".reshape-section, " +
    ".face-section, " +
    ".retouch-section, " +
    "#light, #colour, #beauty"
  ).forEach(panel => {
    panel.classList.remove("active");
  });

  // Close crop interaction.
  closeCropPanel();

  // Open only the selected panel.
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
document.querySelector('[data-tool="straighten"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".straighten-section");
  });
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

// Reshape
document.querySelector('[data-tool="reshape"]')
  ?.addEventListener("click", () => {
    showEditorPanel(".reshape-section");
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
document.getElementById("applyResize").addEventListener("click", () => {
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

  const temp = cloneCanvas(source);

  source.width = width;
  source.height = height;

  sourceCtx.clearRect(0, 0, width, height);
  sourceCtx.drawImage(temp, 0, 0, width, height);

  resizeRatio = width / height;
  render();
});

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

