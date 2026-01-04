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

// Voronoi tessellation configuration
const CONFIG = {
  numPoints: 250,              // Number of Voronoi seed points
  relaxationSpeed: 0.15,       // Speed of Lloyd's relaxation (0-1)
  minBrightness: 30,           // Minimum brightness threshold for point placement
  brightnessInfluence: 2.0,    // How much brightness affects point density
  transitionDuration: 1500,    // Transition duration in milliseconds
  showPoints: false,           // Show seed points (debug)
  strokeWeight: 1,             // Cell border width
  strokeAlpha: 80,             // Cell border transparency
  renderScale: 0.5,            // Render resolution multiplier (0.5 = half res for performance)
};

// ============================================
// GLOBAL VARIABLES
// ============================================

let currentImageIndex = 0;
let images = [];
let loadedImages = [];
let voronoiPoints = [];
let img;
let pgraphics;
let isTransitioning = false;
let transitionStart = 0;
let targetPoints = [];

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

  // Set initial image
  img = loadedImages[currentImageIndex];

  // Create off-screen graphics at render resolution for performance
  let renderW = floor(width * CONFIG.renderScale);
  let renderH = floor(height * CONFIG.renderScale);
  pgraphics = createGraphics(renderW, renderH);

  // Initialize Voronoi points based on image brightness
  initializePoints();

  // Update UI
  updateImageName();

  // Setup controls
  setupControls();
}

function draw() {
  background(0);

  if (isTransitioning) {
    handleTransition();
  } else {
    // Continuously apply Lloyd's relaxation
    relaxPoints();
  }

  // Render Voronoi diagram
  renderVoronoi();

  // Show seed points if debug enabled
  if (CONFIG.showPoints) {
    drawPoints();
  }
}

// ============================================
// POINT INITIALIZATION
// ============================================

function initializePoints() {
  voronoiPoints = [];

  // Load pixel data from current image
  img.loadPixels();

  // Calculate image dimensions to fit viewport
  let imgAspect = img.width / img.height;
  let viewportAspect = width / height;

  let drawWidth, drawHeight, offsetX, offsetY;

  // Cover fit - fill viewport
  if (viewportAspect > imgAspect) {
    drawWidth = width;
    drawHeight = width / imgAspect;
    offsetX = 0;
    offsetY = (height - drawHeight) / 2;
  } else {
    drawHeight = height;
    drawWidth = drawHeight * imgAspect;
    offsetX = (width - drawWidth) / 2;
    offsetY = 0;
  }

  // Store for later use in color sampling
  window.imageLayout = { drawWidth, drawHeight, offsetX, offsetY };

  // Create brightness map for weighted point distribution
  let brightnessMap = [];
  let totalBrightness = 0;

  const sampleRes = 4; // Sample every N pixels for performance

  for (let y = 0; y < img.height; y += sampleRes) {
    for (let x = 0; x < img.width; x += sampleRes) {
      let index = (x + y * img.width) * 4;
      let r = img.pixels[index];
      let g = img.pixels[index + 1];
      let b = img.pixels[index + 2];

      // Calculate brightness
      let brightness = (r + g + b) / 3;

      if (brightness > CONFIG.minBrightness) {
        // Map to screen coordinates
        let screenX = map(x, 0, img.width, offsetX, offsetX + drawWidth);
        let screenY = map(y, 0, img.height, offsetY, offsetY + drawHeight);

        // Weight by brightness raised to power for more dramatic effect
        let weight = pow(brightness / 255, CONFIG.brightnessInfluence);
        totalBrightness += weight;

        brightnessMap.push({
          x: screenX,
          y: screenY,
          weight: weight,
          cumulativeWeight: totalBrightness
        });
      }
    }
  }

  // Generate points using weighted random sampling
  for (let i = 0; i < CONFIG.numPoints; i++) {
    let target = random(totalBrightness);

    // Binary search for weighted point
    let point = brightnessMap.find(p => p.cumulativeWeight >= target) || brightnessMap[0];

    // Add small random offset for variety
    let x = point.x + random(-10, 10);
    let y = point.y + random(-10, 10);

    voronoiPoints.push(createVector(x, y));
  }

  console.log(`Initialized ${voronoiPoints.length} Voronoi points`);
}

// ============================================
// LLOYD'S RELAXATION ALGORITHM
// ============================================

function relaxPoints() {
  // Calculate centroid of each Voronoi cell and move points toward centroids
  let newPoints = [];

  for (let i = 0; i < voronoiPoints.length; i++) {
    let centroid = calculateCellCentroid(i);

    // Move point toward centroid (Lloyd's algorithm)
    let current = voronoiPoints[i];
    let newX = lerp(current.x, centroid.x, CONFIG.relaxationSpeed);
    let newY = lerp(current.y, centroid.y, CONFIG.relaxationSpeed);

    newPoints.push(createVector(newX, newY));
  }

  voronoiPoints = newPoints;
}

function calculateCellCentroid(pointIndex) {
  // Sample the Voronoi cell to find its centroid
  let point = voronoiPoints[pointIndex];
  let sumX = 0;
  let sumY = 0;
  let count = 0;

  // Sample in a region around the point
  let sampleRadius = width / sqrt(CONFIG.numPoints) * 2;
  let sampleStep = 4;

  let minX = max(0, point.x - sampleRadius);
  let maxX = min(width, point.x + sampleRadius);
  let minY = max(0, point.y - sampleRadius);
  let maxY = min(height, point.y + sampleRadius);

  for (let y = minY; y < maxY; y += sampleStep) {
    for (let x = minX; x < maxX; x += sampleStep) {
      // Find closest point to this pixel
      let closestIndex = findClosestPoint(x, y);

      if (closestIndex === pointIndex) {
        sumX += x;
        sumY += y;
        count++;
      }
    }
  }

  if (count > 0) {
    return createVector(sumX / count, sumY / count);
  } else {
    return point.copy();
  }
}

function findClosestPoint(x, y) {
  let minDist = Infinity;
  let closestIndex = 0;

  for (let i = 0; i < voronoiPoints.length; i++) {
    let d = dist(x, y, voronoiPoints[i].x, voronoiPoints[i].y);
    if (d < minDist) {
      minDist = d;
      closestIndex = i;
    }
  }

  return closestIndex;
}

// ============================================
// VORONOI RENDERING
// ============================================

function renderVoronoi() {
  // Render at lower resolution for performance, then scale up
  let renderW = floor(width * CONFIG.renderScale);
  let renderH = floor(height * CONFIG.renderScale);

  // Use offscreen graphics buffer
  pgraphics.clear();
  pgraphics.loadPixels();

  // Render each pixel at lower resolution
  for (let y = 0; y < renderH; y++) {
    for (let x = 0; x < renderW; x++) {
      // Map to full resolution coordinates for point lookup
      let fullX = x / CONFIG.renderScale;
      let fullY = y / CONFIG.renderScale;

      let closestIndex = findClosestPoint(fullX, fullY);
      let cellColor = getCellColor(closestIndex);

      let index = (x + y * renderW) * 4;
      pgraphics.pixels[index] = cellColor.r;
      pgraphics.pixels[index + 1] = cellColor.g;
      pgraphics.pixels[index + 2] = cellColor.b;
      pgraphics.pixels[index + 3] = 255;
    }
  }

  pgraphics.updatePixels();

  // Scale up to full resolution
  image(pgraphics, 0, 0, width, height);

  // Draw cell borders at full resolution
  drawCellBorders();
}

function getCellColor(pointIndex) {
  // Get average color of image region around this Voronoi point
  let point = voronoiPoints[pointIndex];

  // Map screen coordinates back to image coordinates
  let layout = window.imageLayout;
  let imgX = map(point.x, layout.offsetX, layout.offsetX + layout.drawWidth, 0, img.width);
  let imgY = map(point.y, layout.offsetY, layout.offsetY + layout.drawHeight, 0, img.height);

  // Clamp to image bounds
  imgX = constrain(floor(imgX), 0, img.width - 1);
  imgY = constrain(floor(imgY), 0, img.height - 1);

  // Get color from image
  let c = img.get(imgX, imgY);

  return {
    r: red(c),
    g: green(c),
    b: blue(c)
  };
}

function drawCellBorders() {
  if (CONFIG.strokeAlpha === 0) return; // Skip if borders disabled

  stroke(255, CONFIG.strokeAlpha);
  strokeWeight(CONFIG.strokeWeight);
  noFill();

  // Draw borders by finding edges between different Voronoi regions
  // Sample at lower density for performance
  let step = max(2, floor(4 / CONFIG.renderScale));

  for (let y = 0; y < height - 1; y += step) {
    for (let x = 0; x < width - 1; x += step) {
      let current = findClosestPoint(x, y);
      let right = findClosestPoint(x + step, y);
      let down = findClosestPoint(x, y + step);

      // Draw point if at boundary
      if (current !== right || current !== down) {
        point(x, y);
      }
    }
  }
}

function drawPoints() {
  // Debug: draw seed points
  fill(255, 0, 0);
  noStroke();
  for (let p of voronoiPoints) {
    circle(p.x, p.y, 4);
  }
}

// ============================================
// IMAGE TRANSITIONS
// ============================================

function transitionToImage(newIndex) {
  if (isTransitioning) return;

  currentImageIndex = newIndex;
  img = loadedImages[currentImageIndex];

  // Store current points
  let oldPoints = voronoiPoints.slice();

  // Generate new target points for new image
  initializePoints();
  targetPoints = voronoiPoints.slice();

  // Restore old points for transition
  voronoiPoints = oldPoints;

  isTransitioning = true;
  transitionStart = millis();

  updateImageName();
}

function handleTransition() {
  let elapsed = millis() - transitionStart;
  let progress = min(elapsed / CONFIG.transitionDuration, 1.0);

  // Ease function
  let eased = easeInOutCubic(progress);

  // Interpolate points
  for (let i = 0; i < voronoiPoints.length; i++) {
    let current = voronoiPoints[i];
    let target = targetPoints[i];

    current.x = lerp(current.x, target.x, eased);
    current.y = lerp(current.y, target.y, eased);
  }

  if (progress >= 1.0) {
    isTransitioning = false;
    voronoiPoints = targetPoints;
  }
}

function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - pow(-2 * t + 2, 3) / 2;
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

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      previousImage();
    } else if (e.key === 'ArrowRight') {
      nextImage();
    } else if (e.key === 'd') {
      CONFIG.showPoints = !CONFIG.showPoints;
    }
  });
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

  // Recreate graphics buffer at render resolution
  let renderW = floor(width * CONFIG.renderScale);
  let renderH = floor(height * CONFIG.renderScale);
  pgraphics = createGraphics(renderW, renderH);

  // Reinitialize points for new canvas size
  if (!isTransitioning) {
    initializePoints();
  }
}

function mouseClicked() {
  nextImage();
}
