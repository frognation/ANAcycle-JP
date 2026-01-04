// ============================================
// CONFIGURATION
// ============================================

// List of images in _thumbnails folder
const THUMBNAIL_IMAGES = [
  '1_LifeOnMars.jpg',
  '2_Edible.png',
  '3_AlgaeSipsandJavaBrews.jpg',
  '4_ClosedWorldsExhibition.jpg',
  '5_ClimateHouse.jpg'
];

// Erosion simulation configuration
const CONFIG = {
  erosionRate: 0.8,           // Speed of erosion (higher = faster decay)
  thermalErosion: 0.8,        // Thermal erosion strength (slope-based material transfer)
  hydraulicErosion: 0.6,      // Hydraulic erosion strength (water-based erosion)
  slopeThreshold: 0.03,       // Minimum slope for thermal erosion
  sedimentCapacity: 0.12,     // How much sediment water can carry
  evaporationRate: 0.02,      // Water evaporation rate
  rainRate: 0.015,            // Rain addition rate
  iterations: 3,              // Erosion iterations per frame (controlled by slider)
  transitionDuration: 1500,   // Image transition duration in ms
  autoErode: true,            // Start erosion automatically
  visualizationMode: 'color', // 'color', 'heightmap', 'both'
  resolutionScale: 0.5,       // Erosion computation resolution (0.5 = half res for performance)
};

// ============================================
// GLOBAL VARIABLES
// ============================================

let currentImageIndex = 0;
let loadedImages = [];
let heightmap = [];          // Elevation data (0-1)
let waterLevel = [];         // Water accumulation
let sediment = [];           // Suspended sediment
let originalColors = [];     // Store original RGB colors
let img;
let erosionActive = false;
let framesSinceStart = 0;
let isTransitioning = false;
let simWidth, simHeight;     // Simulation resolution (scaled down)

// ============================================
// P5.JS SETUP
// ============================================

function preload() {
  // Load all images
  for (let filename of THUMBNAIL_IMAGES) {
    let imgPath = `../../_thumbnails/${filename}`;
    loadedImages.push(loadImage(imgPath));
  }
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-container');
  pixelDensity(1); // Use 1:1 pixel density for performance

  // Set initial image
  img = loadedImages[currentImageIndex];

  // Initialize heightmap from image
  initializeFromImage();

  // Update UI
  updateImageName();

  // Setup controls
  setupControls();

  // Start erosion if auto-enabled
  if (CONFIG.autoErode) {
    erosionActive = true;
  }
}

function draw() {
  // Apply erosion if active
  if (erosionActive && !isTransitioning) {
    for (let i = 0; i < CONFIG.iterations; i++) {
      applyErosion();
    }
    framesSinceStart++;
  }

  // Render the eroded image
  renderImage();

  // Display info
  displayInfo();
}

// ============================================
// HEIGHTMAP INITIALIZATION
// ============================================

function initializeFromImage() {
  // Calculate simulation resolution
  simWidth = floor(width * CONFIG.resolutionScale);
  simHeight = floor(height * CONFIG.resolutionScale);

  // Load image pixels
  img.loadPixels();

  // Initialize arrays at simulation resolution
  heightmap = [];
  waterLevel = [];
  sediment = [];
  originalColors = [];

  // Create heightmap from brightness at simulation resolution
  for (let y = 0; y < simHeight; y++) {
    heightmap[y] = [];
    waterLevel[y] = [];
    sediment[y] = [];
    originalColors[y] = [];

    for (let x = 0; x < simWidth; x++) {
      // Map simulation coords to image coords
      let imgX = floor(map(x, 0, simWidth, 0, img.width));
      let imgY = floor(map(y, 0, simHeight, 0, img.height));
      imgX = constrain(imgX, 0, img.width - 1);
      imgY = constrain(imgY, 0, img.height - 1);

      let idx = (imgX + imgY * img.width) * 4;
      let r = img.pixels[idx];
      let g = img.pixels[idx + 1];
      let b = img.pixels[idx + 2];

      // Store original color
      originalColors[y][x] = { r, g, b };

      // Calculate brightness as height (0-1)
      let brightness = (r + g + b) / (3 * 255);
      heightmap[y][x] = brightness;

      // Initialize water and sediment
      waterLevel[y][x] = CONFIG.rainRate;
      sediment[y][x] = 0;
    }
  }

  erosionActive = CONFIG.autoErode;
  framesSinceStart = 0;

  console.log(`Heightmap initialized: ${simWidth}x${simHeight} (display: ${width}x${height})`);
}

// ============================================
// EROSION ALGORITHMS
// ============================================

function applyErosion() {
  // Apply thermal erosion (gravity-based material flow)
  applyThermalErosion();

  // Apply hydraulic erosion (water-based erosion)
  applyHydraulicErosion();

  // Add rain and evaporate water
  updateWater();
}

function applyThermalErosion() {
  let newHeightmap = [];

  // Initialize new heightmap
  for (let y = 0; y < simHeight; y++) {
    newHeightmap[y] = [];
    for (let x = 0; x < simWidth; x++) {
      newHeightmap[y][x] = heightmap[y][x];
    }
  }

  // For each pixel, check neighbors and transfer material downslope
  for (let y = 1; y < simHeight - 1; y++) {
    for (let x = 1; x < simWidth - 1; x++) {
      let currentHeight = heightmap[y][x];
      let totalDiff = 0;
      let transfers = [];

      // Check 4 neighbors
      const neighbors = [
        [0, -1], [0, 1], [-1, 0], [1, 0]
      ];

      for (let [dx, dy] of neighbors) {
        let nx = x + dx;
        let ny = y + dy;
        let neighborHeight = heightmap[ny][nx];
        let diff = currentHeight - neighborHeight;

        // Only erode if slope exceeds threshold
        if (diff > CONFIG.slopeThreshold) {
          totalDiff += diff;
          transfers.push({ x: nx, y: ny, diff: diff });
        }
      }

      // Transfer material proportional to height difference
      if (totalDiff > 0) {
        let erosionAmount = totalDiff * CONFIG.thermalErosion * CONFIG.erosionRate;

        // Limit erosion to available material
        erosionAmount = min(erosionAmount, currentHeight * 0.5);

        newHeightmap[y][x] -= erosionAmount;

        // Distribute to lower neighbors
        for (let transfer of transfers) {
          let proportion = transfer.diff / totalDiff;
          newHeightmap[transfer.y][transfer.x] += erosionAmount * proportion;
        }
      }
    }
  }

  heightmap = newHeightmap;
}

function applyHydraulicErosion() {
  let newHeightmap = [];
  let newWater = [];
  let newSediment = [];

  // Initialize new arrays
  for (let y = 0; y < simHeight; y++) {
    newHeightmap[y] = [];
    newWater[y] = [];
    newSediment[y] = [];
    for (let x = 0; x < simWidth; x++) {
      newHeightmap[y][x] = heightmap[y][x];
      newWater[y][x] = waterLevel[y][x];
      newSediment[y][x] = sediment[y][x];
    }
  }

  // Water flow and erosion
  for (let y = 1; y < simHeight - 1; y++) {
    for (let x = 1; x < simWidth - 1; x++) {
      let currentHeight = heightmap[y][x];
      let currentWater = waterLevel[y][x];

      if (currentWater < 0.001) continue;

      // Find lowest neighbor
      let lowestHeight = currentHeight + currentWater;
      let lowestX = x;
      let lowestY = y;

      const neighbors = [
        [0, -1], [0, 1], [-1, 0], [1, 0],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ];

      for (let [dx, dy] of neighbors) {
        let nx = x + dx;
        let ny = y + dy;
        let neighborTotal = heightmap[ny][nx] + waterLevel[ny][nx];

        if (neighborTotal < lowestHeight) {
          lowestHeight = neighborTotal;
          lowestX = nx;
          lowestY = ny;
        }
      }

      // If water can flow downhill
      if (lowestX !== x || lowestY !== y) {
        let heightDiff = (currentHeight + currentWater) - lowestHeight;

        // Calculate water flow
        let waterFlow = min(currentWater, heightDiff * 0.5);

        // Erosion capacity based on water flow and slope
        let erosionCapacity = waterFlow * CONFIG.sedimentCapacity * CONFIG.hydraulicErosion;

        // Erode terrain
        let erosionAmount = min(erosionCapacity, currentHeight * 0.1);
        erosionAmount *= CONFIG.erosionRate;

        // Update heightmap and sediment
        newHeightmap[y][x] -= erosionAmount;
        newSediment[y][x] += erosionAmount;

        // Move water and sediment to lower cell
        newWater[y][x] -= waterFlow;
        newWater[lowestY][lowestX] += waterFlow;

        // Transport sediment with water
        let sedimentFlow = sediment[y][x] * (waterFlow / max(currentWater, 0.001));
        newSediment[y][x] -= sedimentFlow;
        newSediment[lowestY][lowestX] += sedimentFlow;

        // Deposit sediment if water slows
        if (waterFlow < currentWater * 0.5) {
          let depositAmount = newSediment[y][x] * 0.3;
          newHeightmap[y][x] += depositAmount;
          newSediment[y][x] -= depositAmount;
        }
      }
    }
  }

  heightmap = newHeightmap;
  waterLevel = newWater;
  sediment = newSediment;
}

function updateWater() {
  // Add rain and evaporate water
  for (let y = 0; y < simHeight; y++) {
    for (let x = 0; x < simWidth; x++) {
      // Add rain
      waterLevel[y][x] += CONFIG.rainRate * CONFIG.erosionRate;

      // Evaporate water
      waterLevel[y][x] *= (1 - CONFIG.evaporationRate);

      // Clamp water level
      waterLevel[y][x] = constrain(waterLevel[y][x], 0, 1);
    }
  }
}

// ============================================
// RENDERING
// ============================================

function renderImage() {
  loadPixels();

  // Render by sampling from simulation resolution to display resolution
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Map display coords to simulation coords
      let simX = floor(map(x, 0, width, 0, simWidth));
      let simY = floor(map(y, 0, height, 0, simHeight));
      simX = constrain(simX, 0, simWidth - 1);
      simY = constrain(simY, 0, simHeight - 1);

      let idx = (x + y * width) * 4;
      let h = heightmap[simY][simX];
      let originalColor = originalColors[simY][simX];

      if (CONFIG.visualizationMode === 'heightmap') {
        // Pure heightmap visualization (grayscale)
        let val = h * 255;
        pixels[idx] = val;
        pixels[idx + 1] = val;
        pixels[idx + 2] = val;
      } else if (CONFIG.visualizationMode === 'color') {
        // Color modulated by height
        // As height decreases, colors darken and desaturate
        let heightFactor = pow(h, 0.7); // Gamma correction for visibility

        pixels[idx] = originalColor.r * heightFactor;
        pixels[idx + 1] = originalColor.g * heightFactor;
        pixels[idx + 2] = originalColor.b * heightFactor;
      } else if (CONFIG.visualizationMode === 'both') {
        // Blend between color and heightmap
        let heightVal = h * 255;
        let blend = 0.3;

        pixels[idx] = lerp(heightVal, originalColor.r * h, blend);
        pixels[idx + 1] = lerp(heightVal, originalColor.g * h, blend);
        pixels[idx + 2] = lerp(heightVal, originalColor.b * h, blend);
      }

      pixels[idx + 3] = 255; // Alpha
    }
  }

  updatePixels();
}

function displayInfo() {
  // Display erosion info
  noStroke();
  fill(255, 200);
  textAlign(LEFT, TOP);
  textSize(12);
  text(`Frames: ${framesSinceStart}`, 10, 10);
  text(`Speed: ${CONFIG.iterations === 0 ? 'Paused' : CONFIG.iterations + 'x'}`, 10, 25);
  text(`Mode: ${CONFIG.visualizationMode}`, 10, 40);
  text(`Press SPACE to ${erosionActive ? 'pause' : 'resume'}`, 10, 55);
  text(`Press R to reset`, 10, 70);
  text(`Press V to cycle visualization`, 10, 85);
}

// ============================================
// IMAGE TRANSITIONS
// ============================================

function transitionToImage(newIndex) {
  currentImageIndex = newIndex;
  img = loadedImages[currentImageIndex];
  initializeFromImage();
  updateImageName();
}

// ============================================
// UI CONTROLS
// ============================================

function setupControls() {
  document.getElementById('prevBtn').addEventListener('click', () => {
    previousImage();
  });

  document.getElementById('nextBtn').addEventListener('click', () => {
    nextImage();
  });

  // Speed slider control
  const speedSlider = document.getElementById('speedSlider');
  const speedValue = document.getElementById('speedValue');

  speedSlider.addEventListener('input', (e) => {
    const speed = parseInt(e.target.value);
    CONFIG.iterations = speed;
    speedValue.textContent = speed === 0 ? 'Paused' : speed + 'x';

    // If speed is 0, pause erosion; otherwise resume
    if (speed === 0) {
      erosionActive = false;
    } else {
      erosionActive = true;
    }
  });

  // Reset button
  document.getElementById('resetBtn').addEventListener('click', () => {
    initializeFromImage();
  });

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      previousImage();
    } else if (e.key === 'ArrowRight') {
      nextImage();
    } else if (e.key === ' ') {
      e.preventDefault();
      erosionActive = !erosionActive;
    } else if (e.key === 'r' || e.key === 'R') {
      initializeFromImage();
    } else if (e.key === 'v' || e.key === 'V') {
      cycleVisualizationMode();
    }
  });
}

function cycleVisualizationMode() {
  const modes = ['color', 'heightmap', 'both'];
  let currentIndex = modes.indexOf(CONFIG.visualizationMode);
  let nextIndex = (currentIndex + 1) % modes.length;
  CONFIG.visualizationMode = modes[nextIndex];
}

function nextImage() {
  let nextIndex = (currentImageIndex + 1) % loadedImages.length;
  transitionToImage(nextIndex);
}

function previousImage() {
  let prevIndex = (currentImageIndex - 1 + loadedImages.length) % loadedImages.length;
  transitionToImage(prevIndex);
}

function updateImageName() {
  document.getElementById('imageName').textContent = THUMBNAIL_IMAGES[currentImageIndex];
}

// ============================================
// WINDOW EVENTS
// ============================================

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initializeFromImage();
}

function mouseClicked() {
  nextImage();
}
