// ============================================
// CONFIGURATION
// ============================================

// List of images in _thumbnails folder
const THUMBNAIL_IMAGES = [
  '1_LifeOnMars.jpg',
  '2_Edible.png',
  '3_AlgaeSipsandJavaBrews.jpg',
  '4_ClosedWorldsExhibition.jpg',
  '5_ClimateHouse.jpg',
];

// Transition duration in milliseconds
const TRANSITION_DURATION = 1500;

// Color pair sets for duotone effects
const COLOR_SET = [
  {
    name: 'Blue & Yellow',
    dark: { r: 30, g: 80, b: 200 },
    light: { r: 255, g: 220, b: 60 }
  },
  {
    name: 'Pink & Green',
    dark: { r: 255, g: 61, b: 130 },
    light: { r: 0, g: 255, b: 147 }
  },
  {
    name: 'Violet & Orange',
    dark: { r: 138, g: 43, b: 226 },
    light: { r: 255, g: 140, b: 0 }
  },
  {
    name: 'Red & Green',
    dark: { r: 220, g: 20, b: 60 },
    light: { r: 50, g: 205, b: 50 }
  }
];

// Current duotone color configuration (will be updated from COLOR_SET)
let DUOTONE = {
  dark: { r: 30, g: 80, b: 200 },
  light: { r: 255, g: 220, b: 60 },
  threshold: 0.5
};

// Multiple character sets with similar visual densities for cycling
const CHARACTER_SETS = [
  ['.', '○', '∴', '⁘', '∗', '◎'],
  ['.', '▫', '◐','▪', '◆', '◼'],
  ['.', '·', '∘', '∙', '◓', '●'],
  ['.', '▴', '*', '░', '▒'],
  ['.', '·', '✦', '✧', '★', '⊕']
];


// Current character set (defaults to first set)
const CHARACTER_SET = CHARACTER_SETS[0];

// Text overlay configuration
const TEXT_OVERLAY = 'ANACYCLE';

// Toggle state for minimal mode
let isMinimalMode = false;

// ============================================
// DUOTONE COLOR MAPPING
// ============================================

// Track the last used color pair index to avoid repeats
let lastColorIndex = -1;

// Randomly select and apply a color pair from COLOR_SET (ensures different from previous)
function setRandomColorPair() {
  let randomIndex;

  // If we have more than one color pair, ensure we pick a different one
  if (COLOR_SET.length > 1) {
    do {
      randomIndex = Math.floor(Math.random() * COLOR_SET.length);
    } while (randomIndex === lastColorIndex);
  } else {
    randomIndex = 0;
  }

  lastColorIndex = randomIndex;
  const selectedPair = COLOR_SET[randomIndex];

  DUOTONE.dark = { ...selectedPair.dark };
  DUOTONE.light = { ...selectedPair.light };

  console.log(`Color pair changed to: ${selectedPair.name}`);
  return selectedPair;
}

// Map brightness (0-1) to duotone colors
function getDuotoneColor(brightness) {
  // Interpolate between dark and light colors based on brightness
  const t = brightness; // Already normalized 0-1

  return {
    r: Math.round(DUOTONE.dark.r + (DUOTONE.light.r - DUOTONE.dark.r) * t),
    g: Math.round(DUOTONE.dark.g + (DUOTONE.light.g - DUOTONE.dark.g) * t),
    b: Math.round(DUOTONE.dark.b + (DUOTONE.light.b - DUOTONE.dark.b) * t)
  };
}

// Brighten a color by moving it closer to white
function brightenColor(color, amount = 0.5) {
  // amount: 0 = original color, 1 = white
  return {
    r: Math.min(255, Math.round(color.r + (255 - color.r) * amount)),
    g: Math.min(255, Math.round(color.g + (255 - color.g) * amount)),
    b: Math.min(255, Math.round(color.b + (255 - color.b) * amount))
  };
}

// ============================================
// ASCII TEXT CONVERSION (for logo overlay)
// ============================================

class AsciiTextOverlay {
  constructor(text, characterSet) {
    this.text = text;
    this.characterSet = characterSet;
  }

  // Convert text to ASCII data structure (for morphing)
  convert() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Set canvas size based on text
    const fontSize = 90;
    ctx.font = `${fontSize}px 'Druk Wide', sans-serif`;

    // custom letter spacing (pixels)
      const LETTER_SPACING = 10;

      // preserve originals
      const _originalMeasureText = ctx.measureText.bind(ctx);
      const _originalFillText = ctx.fillText.bind(ctx);

      // override measureText to include extra spacing between glyphs
      ctx.measureText = (str) => {
        const metrics = _originalMeasureText(str);
        const extra = LETTER_SPACING * Math.max(0, String(str).length - 1);
        // return an object with at least width so later code can use metrics.width
        return { ...metrics, width: metrics.width + extra };
      };

      // override fillText to draw each glyph with spacing
      ctx.fillText = (text, x, y, maxWidth) => {
        let cursorX = x;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          _originalFillText(ch, cursorX, y, maxWidth);
          const chWidth = _originalMeasureText(ch).width;
          cursorX += chWidth + LETTER_SPACING;
        }
      };
      const metrics = ctx.measureText(this.text);

    // Add padding to ensure no clipping
    const width = Math.ceil(metrics.width) + 30;
    const height = Math.ceil(fontSize * 1.2);

    canvas.width = width;
    canvas.height = height;

    // Clear canvas (transparent background)
    ctx.clearRect(0, 0, width, height);

    // Set font before defining fillText override
    ctx.font = `${fontSize}px 'Druk Wide', sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Re-apply fillText override after canvas resize (which resets context)
    ctx.fillText = (text, x, y, maxWidth) => {
      let cursorX = x;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        _originalFillText(ch, cursorX, y, maxWidth);
        const chWidth = _originalMeasureText(ch).width;
        cursorX += chWidth + LETTER_SPACING;
      }
    };

    // Draw text
    ctx.fillText(this.text, 0, 0);

    // Get image data
    const imageData = ctx.getImageData(0, 0, width, height);

    // Build ASCII data structure
    return this.buildAsciiData(imageData, width, height);
  }

  buildAsciiData(imageData, width, height) {
    const data = imageData.data;
    const asciiData = [];

    // Sample every few pixels for reasonable resolution
    const sampleRate = 8;

    for (let y = 0; y < height; y += sampleRate) {
      const row = [];
      for (let x = 0; x < width; x += sampleRate) {
        const i = (y * width + x) * 4;

        // Check if this pixel is part of the text (alpha > threshold)
        const alpha = data[i + 3];
        const isText = alpha > 128;

        if (isText) {
          // Pick a random character from the set, heavily biased towards denser characters (end of array)
          // Using power of 0.25 for strong bias towards higher indices
          const biasedRandom = Math.pow(Math.random(), 0.25);
          const charIndex = Math.floor(biasedRandom * (this.characterSet.length - 1)) + 1;
          const char = this.characterSet[charIndex];

          // Assign random swap timing for morphing
          const swapTiming = Math.random();

          // Will use brightened DUOTONE.light color when rendering
          row.push({ char, isText: true, swapTiming });
        } else {
          // Empty space
          row.push({ char: ' ', isText: false, swapTiming: 0 });
        }
      }
      asciiData.push(row);
    }

    return asciiData;
  }
}

// ============================================
// DYNAMIC IMAGE LOADING FROM _THUMBNAILS
// ============================================

// Populate hidden images dynamically
function populateHiddenImages() {
  const hiddenImagesContainer = document.getElementById('hiddenImages');

  THUMBNAIL_IMAGES.forEach((filename, index) => {
    const img = document.createElement('img');
    img.src = `../../../../../_thumbnails/${filename}`;
    img.alt = `Image ${index + 1}`;
    img.className = 'source-img';
    img.dataset.index = index;
    hiddenImagesContainer.appendChild(img);
  });
}

// ============================================
// ASCII IMAGE CONVERSION (adapted from ascii folder)
// ============================================

class Ascii {
  constructor(ref, options = {}) {
    this.ref = ref; // Source img element

    // Store all character sets for cycling
    this.characterSets = CHARACTER_SETS;
    this.positionSets = []; // Track which character set each position uses

    // Merge default options
    this.options = Object.assign({
      steps: CHARACTER_SETS[0], // Start with first character set
      contrast: 100,
      invert: false,
      width: null,
      height: null,
      fit: 'cover',
      glyphRatio: 0.45
    }, options);
  }

  init() {
    // Reverse character set if invert is true
    if (this.options.invert) {
      this.options.steps = this.options.steps.reverse();
    }

    // Create off-screen canvas
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    // Start conversion
    this.build();
  }

  build() {
    this.buildImage();
    this.buildPixelData();
    return this.buildAsciiData();
  }

  buildImage() {
    // Calculate image aspect ratio with glyph compensation
    this.imageRatio = this.ref.naturalWidth /
                      (this.ref.naturalHeight * this.options.glyphRatio);

    // Calculate grid dimensions
    this.options.width = this.options.width ||
                         Math.floor(this.options.height * this.imageRatio);

    this.options.height = this.options.height ||
                          Math.ceil(this.options.width / this.imageRatio);

    this.containerRatio = this.options.width / this.options.height;

    // Set canvas size to match ASCII grid
    this.ctx.canvas.width = this.options.width;
    this.ctx.canvas.height = this.options.height;

    // Calculate image positioning for cover fit
    if (this.containerRatio >= this.imageRatio) {
      this.imageWidth = this.canvas.width;
      this.imageHeight = this.imageWidth / this.imageRatio;
      this.x = 0;
      this.y = (this.canvas.height - this.imageHeight) / 2;
    } else {
      this.imageHeight = this.canvas.height;
      this.imageWidth = this.imageHeight * this.imageRatio;
      this.x = (this.canvas.width - this.imageWidth) / 2;
      this.y = 0;
    }

    // Draw image to canvas
    this.ctx.drawImage(
      this.ref,
      0, 0,
      this.ref.naturalWidth,
      this.ref.naturalHeight,
      this.x, this.y,
      this.imageWidth,
      this.imageHeight
    );

    // Extract pixel data
    this.imgData = this.ctx.getImageData(
      0, 0,
      this.options.width,
      this.options.height
    ).data;

    // Apply contrast adjustment
    if (this.options.contrast) {
      this.adjustContrast();
    }
  }

  adjustContrast() {
    const contrast = this.options.contrast / 100 + 1;
    const intercept = 128 * (1 - contrast);

    for (let i = 0; i < this.imgData.length; i += 4) {
      this.imgData[i] = this.imgData[i] * contrast + intercept;
      this.imgData[i + 1] = this.imgData[i + 1] * contrast + intercept;
      this.imgData[i + 2] = this.imgData[i + 2] * contrast + intercept;
    }
  }

  buildPixelData() {
    this.pixelData = [];
    this.positionSets = []; // Initialize position sets array

    // Convert each pixel to brightness value (0-1) and store RGB
    for (let i = 0; i < this.options.width * this.options.height; i++) {
      // Extract R, G, B values
      const r = this.imgData[i * 4];
      const g = this.imgData[i * 4 + 1];
      const b = this.imgData[i * 4 + 2];

      // Calculate average brightness
      const avg = (r + g + b) / 3;

      // Normalize to 0-1
      const pctg = Math.ceil(avg / 255 * 100) / 100;

      this.pixelData.push({
        brightness: pctg,
        r: Math.round(r),
        g: Math.round(g),
        b: Math.round(b)
      });

      // Initialize each position to character set 0
      this.positionSets.push(0);
    }
  }

  buildAsciiData() {
    const asciiData = [];

    for (let i = 0; i < this.pixelData.length; i++) {
      // Get character set for this position (for cycling)
      const setIndex = this.positionSets[i] || 0;
      const steps = this.characterSets[setIndex];

      const pixel = this.pixelData[i];

      // Map brightness to character - this creates ASCII texture
      let char;
      if (pixel.brightness >= 1) {
        char = steps[steps.length - 1];
      } else {
        char = steps[Math.floor(pixel.brightness * steps.length)];
      }

      // Apply duotone color mapping
      const duotoneColor = getDuotoneColor(pixel.brightness);

      asciiData.push({
        char: char,
        brightness: pixel.brightness,
        r: duotoneColor.r,
        g: duotoneColor.g,
        b: duotoneColor.b
      });
    }

    return {
      data: asciiData,
      width: this.options.width,
      height: this.options.height
    };
  }

  // Swap to next character set for random positions (mousemove feature)
  swapCharacterSet() {
    // Calculate how many positions to swap (20% of total)
    const totalPositions = this.positionSets.length;
    const swapCount = Math.floor(totalPositions * 0.2);

    // Create array of all position indices
    const allIndices = Array.from({ length: totalPositions }, (_, i) => i);

    // Randomly select 20% of positions to swap
    const indicesToSwap = [];
    for (let i = 0; i < swapCount; i++) {
      const randomIndex = Math.floor(Math.random() * allIndices.length);
      indicesToSwap.push(allIndices[randomIndex]);
      allIndices.splice(randomIndex, 1);  // Remove to avoid duplicates
    }

    // Swap selected positions to next character set
    indicesToSwap.forEach(index => {
      this.positionSets[index] = (this.positionSets[index] + 1) % this.characterSets.length;
    });

    // Rebuild ASCII data with new characters (reuses existing pixel data)
    return this.buildAsciiData();
  }
}

// ============================================
// MORPHING SYSTEM
// ============================================

class MorphingAscii {
  constructor() {
    this.asciiArt = document.getElementById('asciiArt');
    this.imageNameDisplay = document.getElementById('imageName');
    this.images = Array.from(document.querySelectorAll('.source-img'));
    this.unit = document.querySelector('.ascii-unit');

    this.asciiDataCache = [];
    this.asciiInstances = []; // Store Ascii instances for character cycling
    this.isInitialized = false;
    this.currentImageIndex = 0;
    this.targetImageIndex = 0;

    // Transition animation state
    this.isTransitioning = false;
    this.transitionProgress = 0;
    this.transitionDuration = TRANSITION_DURATION;
    this.transitionStartTime = 0;

    // Extract image names from src attributes
    this.imageNames = this.images.map(img => {
      const src = img.getAttribute('src');
      return src.split('/').pop(); // Get filename only
    });

    // Calculate dimensions
    this.calculateDimensions();

    // Bind handlers
    this.handleClick = this.handleClick.bind(this);
    this.animate = this.animate.bind(this);
  }

  calculateDimensions() {
    // Get character dimensions from the fixed CSS font size
    const unitRect = this.unit.getBoundingClientRect();
    this.charWidth = unitRect.width;
    this.charHeight = unitRect.height;

    // Calculate viewport dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Store viewport dimensions - we'll use these to calculate per-image grids
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;

    // Character aspect ratio (width/height)
    this.charAspectRatio = this.charWidth / this.charHeight;

    console.log(`Character size: ${this.charWidth}x${this.charHeight}px (aspect: ${this.charAspectRatio.toFixed(2)})`);
    console.log(`Viewport: ${viewportWidth}x${viewportHeight}px (aspect: ${(viewportWidth/viewportHeight).toFixed(2)})`);
  }

  async init() {
    console.log('Initializing Morphing ASCII...');

    // Wait for all images to load
    await Promise.all(this.images.map(img => {
      if (img.complete && img.naturalHeight !== 0) {
        return Promise.resolve();
      }
      return new Promise(resolve => {
        img.addEventListener('load', resolve);
      });
    }));

    // Calculate dimensions for ASCII grid
    // All images must use the same grid dimensions for morphing to work

    // Calculate actual glyph ratio from real character dimensions
    // glyphRatio = charWidth / charHeight
    const glyphRatio = this.charAspectRatio;
    console.log(`Using actual glyph ratio: ${glyphRatio.toFixed(3)} (was hardcoded to 0.45)`);

    // Calculate grid dimensions to fill viewport
    const gridWidth = Math.ceil(this.viewportWidth / this.charWidth);
    const gridHeight = Math.ceil(this.viewportHeight / this.charHeight);

    // Calculate resulting pixel dimensions
    const pixelWidth = gridWidth * this.charWidth;
    const pixelHeight = gridHeight * this.charHeight;
    const gridPixelAspect = pixelWidth / pixelHeight;

    console.log(`Grid: ${gridWidth}x${gridHeight} characters`);
    console.log(`Grid rendered size: ${pixelWidth.toFixed(0)}x${pixelHeight.toFixed(0)}px`);
    console.log(`Grid pixel aspect: ${gridPixelAspect.toFixed(2)}, viewport aspect: ${(this.viewportWidth / this.viewportHeight).toFixed(2)}`);

    // Convert all images to ASCII data using the same grid dimensions
    for (const img of this.images) {
      const imageAspect = img.naturalWidth / img.naturalHeight;
      console.log(`Image ${img.dataset.index} natural aspect: ${imageAspect.toFixed(2)}`);

      const ascii = new Ascii(img, {
        width: gridWidth,
        height: gridHeight,
        fit: 'cover',
        glyphRatio: glyphRatio
      });

      ascii.init();
      const asciiData = ascii.build();
      this.asciiDataCache.push(asciiData);
      this.asciiInstances.push(ascii); // Store instance for character cycling

      console.log(`Converted image ${img.dataset.index} to ASCII`);
    }

    this.isInitialized = true;

    // Initial render - show first image
    this.updateImageName(0);
    this.render();

    // Start click listener
    document.addEventListener('click', this.handleClick);
    window.addEventListener('resize', () => this.handleResize());

    // Add mousemove listener for character cycling
    this.setupMousemove();

    console.log('Morphing ASCII initialized successfully!');
  }

  setupMousemove() {
    let lastMouseX = 0;
    let lastMouseY = 0;
    let totalDistance = 0;

    document.addEventListener('mousemove', (e) => {
      // Calculate distance moved since last position
      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // Accumulate distance
      totalDistance += distance;

      // Update last position
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;

      // Trigger swap when total distance exceeds 1px
      if (totalDistance >= 1) {
        totalDistance = 0; // Reset counter

        // Swap characters on the current displayed images
        const fromAscii = this.asciiInstances[this.currentImageIndex];
        const toAscii = this.asciiInstances[this.targetImageIndex];

        if (fromAscii) {
          const newFromData = fromAscii.swapCharacterSet();
          this.asciiDataCache[this.currentImageIndex] = newFromData;
        }

        if (this.isTransitioning && toAscii && this.currentImageIndex !== this.targetImageIndex) {
          const newToData = toAscii.swapCharacterSet();
          this.asciiDataCache[this.targetImageIndex] = newToData;
        }

        // Re-render with updated character sets
        if (this.isTransitioning) {
          const now = performance.now();
          const elapsed = now - this.transitionStartTime;
          const progress = Math.min(elapsed / this.transitionDuration, 1);
          const eased = this.easeInOutCubic(progress);
          this.render(eased);
        } else {
          this.render(0);
        }
      }
    });
  }

  handleClick() {
    // Move to next image on each click
    const nextIndex = (this.targetImageIndex + 1) % this.asciiDataCache.length;
    this.startTransition(nextIndex);
  }

  startTransition(newTargetIndex) {
    this.currentImageIndex = this.targetImageIndex;
    this.targetImageIndex = newTargetIndex;
    this.isTransitioning = true;
    this.transitionProgress = 0;
    this.transitionStartTime = performance.now();

    // Change to a random color pair for this transition (images only)
    setRandomColorPair();

    // Rebuild ASCII data for both images with new colors
    const fromAscii = this.asciiInstances[this.currentImageIndex];
    const toAscii = this.asciiInstances[this.targetImageIndex];

    if (fromAscii) {
      this.asciiDataCache[this.currentImageIndex] = fromAscii.build();
    }
    if (toAscii) {
      this.asciiDataCache[this.targetImageIndex] = toAscii.build();
    }

    // Prepare text overlay transition with new random character positions (stays black and white)
    prepareTextTransition();

    // Immediately render with new colors at the start of transition
    this.render(0);
    morphTextOverlay(0);

    console.log(`Starting transition: ${this.currentImageIndex} → ${this.targetImageIndex}`);

    // Start animation loop
    this.animate();
  }

  animate() {
    if (!this.isTransitioning) return;

    const now = performance.now();
    const elapsed = now - this.transitionStartTime;
    this.transitionProgress = Math.min(elapsed / this.transitionDuration, 1);

    // Ease-in-out function for smooth transition
    const eased = this.easeInOutCubic(this.transitionProgress);

    // Render morphed state (images)
    this.render(eased);

    // Morph text overlay
    morphTextOverlay(eased);

    // Update image name during transition
    if (this.transitionProgress >= 0.5) {
      this.updateImageName(this.targetImageIndex);
    }

    // Check if transition is complete
    if (this.transitionProgress >= 1) {
      this.isTransitioning = false;
      this.currentImageIndex = this.targetImageIndex;
      console.log(`Transition complete. Current image: ${this.currentImageIndex}`);
    } else {
      // Continue animation
      requestAnimationFrame(this.animate);
    }
  }

  easeInOutCubic(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  render(progress = 0) {
    const fromIndex = this.currentImageIndex;
    const toIndex = this.targetImageIndex;

    const fromData = this.asciiDataCache[fromIndex];
    const toData = this.asciiDataCache[toIndex];

    // Morph between the two images
    const morphedHTML = this.morphCharacters(fromData, toData, progress);

    // Update DOM
    this.asciiArt.innerHTML = morphedHTML;
  }

  morphCharacters(fromData, toData, progress) {
    let result = '';
    const width = fromData.width;

    for (let i = 0; i < fromData.data.length; i++) {
      // Add newline at end of each row
      if (i > 0 && i % width === 0) {
        result += '\n';
      }

      const fromChar = fromData.data[i];
      const toChar = toData.data[i];

      // Interpolate between characters and colors
      const morphed = this.interpolateCharacter(
        fromChar,
        toChar,
        progress
      );

      // In minimal mode, make image ASCII invisible (white on white)
      if (isMinimalMode) {
        result += `<span style="color:rgb(255,255,255)">${morphed.char}</span>`;
      } else {
        // Generate colored span for each character
        result += `<span style="color:rgb(${morphed.r},${morphed.g},${morphed.b})">${morphed.char}</span>`;
      }
    }

    return result;
  }

  interpolateCharacter(from, to, progress) {
    // Interpolate brightness
    const interpolatedBrightness = from.brightness + (to.brightness - from.brightness) * progress;

    // Get the character directly from the data (already mapped through character sets)
    // During transition, gradually change from 'from' character to 'to' character
    const char = progress < 0.5 ? from.char : to.char;

    // Interpolate colors
    const r = Math.round(from.r + (to.r - from.r) * progress);
    const g = Math.round(from.g + (to.g - from.g) * progress);
    const b = Math.round(from.b + (to.b - from.b) * progress);

    return {
      char: char,
      r: r,
      g: g,
      b: b
    };
  }

  updateImageName(imageIndex) {
    // Only update if the image has changed
    if (imageIndex !== this.currentImageIndex) {
      this.currentImageIndex = imageIndex;
      this.imageNameDisplay.textContent = this.imageNames[imageIndex];
    }
  }

  handleResize() {
    // Debounce resize for performance
    clearTimeout(this.resizeTimeout);
    this.resizeTimeout = setTimeout(() => {
      this.calculateDimensions();
      this.isInitialized = false;
      this.asciiDataCache = [];
      this.asciiInstances = [];
      this.init();
    }, 300);
  }
}

// ============================================
// TEXT OVERLAY RENDERING
// ============================================

// Store text overlay states for morphing
let currentTextData = null;
let targetTextData = null;

// Generate new text data
function generateTextData() {
  const asciiText = new AsciiTextOverlay(TEXT_OVERLAY, CHARACTER_SET);
  return asciiText.convert();
}

// Prepare new text transition
function prepareTextTransition() {
  currentTextData = targetTextData || generateTextData();
  targetTextData = generateTextData();
  console.log('Text transition prepared');
}

// Morph text overlay based on transition progress
function morphTextOverlay(progress) {
  if (!currentTextData || !targetTextData) return;

  let result = '';
  const height = Math.min(currentTextData.length, targetTextData.length);
  const brightenPercent = 0.8;

  // Use black in minimal mode, otherwise use brightened light color
  const textColor = isMinimalMode
    ? { r: 0, g: 0, b: 0 }
    : brightenColor(DUOTONE.light, brightenPercent);

  for (let y = 0; y < height; y++) {
    const fromRow = currentTextData[y];
    const toRow = targetTextData[y];
    const width = Math.min(fromRow.length, toRow.length);

    for (let x = 0; x < width; x++) {
      const fromCell = fromRow[x];
      const toCell = toRow[x];

      let char;

      // If this is part of the text
      if (fromCell.isText || toCell.isText) {
        // Use the random swap timing assigned to this character
        const swapThreshold = fromCell.swapTiming;

        if (progress < swapThreshold) {
          // Still showing from character
          char = fromCell.char;
        } else {
          // Swapped to target character
          char = toCell.char;
        }

        // Use the brightened light color from duotone
        result += `<span style="color:rgb(${textColor.r},${textColor.g},${textColor.b})">${char}</span>`;
      } else {
        // Empty space
        result += ' ';
      }
    }
    result += '\n';
  }

  const asciiTextElement = document.getElementById('asciiText');
  asciiTextElement.innerHTML = result;
}

// ============================================
// SCREEN RECORDING
// ============================================

let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let displayStream = null;

async function startRecording() {
  try {
    // Capture the current tab/window
    // Note: Don't specify mediaSource to allow user to choose tab, window, or screen
    displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: 60,
        displaySurface: 'browser' // Prefer browser tab
      },
      audio: false,
      preferCurrentTab: true // Chrome-specific hint to show current tab
    });

    // Set up MediaRecorder
    const options = {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 8000000 // 8 Mbps for good quality
    };

    // Fallback to vp8 if vp9 not supported
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      options.mimeType = 'video/webm;codecs=vp8';
    }

    mediaRecorder = new MediaRecorder(displayStream, options);
    recordedChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      // Create blob and download
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);

      // Create download link
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `anacycle-recording-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();

      // Cleanup
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);

      // Stop all tracks
      displayStream.getTracks().forEach(track => track.stop());
      displayStream = null;

      console.log('Recording saved and stream stopped');
    };

    // Start recording
    mediaRecorder.start();
    isRecording = true;

    console.log('Recording started - press SPACE again to stop');

  } catch (err) {
    console.error('Error starting recording:', err);
    isRecording = false;
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
    isRecording = false;
    console.log('Recording stopped - saving file...');
  }
}

function toggleRecording() {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

// ============================================
// MINIMAL MODE TOGGLE
// ============================================

function toggleMinimalMode() {
  isMinimalMode = !isMinimalMode;
  document.body.classList.toggle('minimal-mode', isMinimalMode);

  // Re-render current state with new mode
  if (window.morphingInstance) {
    window.morphingInstance.render(0);
    morphTextOverlay(1);
  }

  console.log(`Minimal mode: ${isMinimalMode ? 'ON' : 'OFF'}`);
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Set initial random color pair
  setRandomColorPair();

  // Populate the hidden images from _thumbnails
  populateHiddenImages();

  // Set initial image name
  const imageNameDisplay = document.getElementById('imageName');
  if (THUMBNAIL_IMAGES.length > 0) {
    imageNameDisplay.textContent = THUMBNAIL_IMAGES[0];
  }

  // Wait for custom font to load
  try {
    await document.fonts.load('90px "Druk Wide"');
    console.log('Druk Wide font loaded');
  } catch (err) {
    console.warn('Font loading failed, falling back to sans-serif:', err);
  }

  // Initialize the morphing system after images are loaded
  window.addEventListener('load', () => {
    const morphing = new MorphingAscii();
    window.morphingInstance = morphing; // Store globally for toggle function
    morphing.init();

    // Initialize text overlay data
    currentTextData = generateTextData();
    targetTextData = currentTextData; // Start with same data
    morphTextOverlay(1); // Render initial state
  });

  // Add spacebar listener for screen recording
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && event.target === document.body) {
      event.preventDefault(); // Prevent page scroll
      toggleRecording();
    }
  });

  // Add toggle button listener
  const toggleButton = document.getElementById('toggleButton');
  if (toggleButton) {
    toggleButton.addEventListener('click', (event) => {
      event.stopPropagation(); // Prevent triggering image transition click
      toggleMinimalMode();
    });
  }
});
