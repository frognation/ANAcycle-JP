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

// Flow field configuration
const CONFIG = {
  flowFieldResolution: 10,   // Grid spacing for flow field calculation
  particleCount: 2000,        // Number of particles
  trailOpacity: 10,          // Background fade effect (lower = longer trails)
  flowStrength: 3,           // Multiplier for flow field vectors
  particleSpeed: 2,          // Base particle speed
  edgeWeight: 0.7,           // How much edges contribute vs brightness (0-1)
  particleSize: 2,           // Radius of each particle
  particleAlpha: 180,        // Particle opacity (0-255)
};

// Global variables
let images = [];
let currentImageIndex = 0;
let currentImage = null;
let flowField = [];
let particles = [];
let cols, rows;
let imageLoaded = false;

// ============================================
// P5.JS SETUP
// ============================================

function preload() {
  // Load all images
  for (let filename of THUMBNAIL_IMAGES) {
    let img = loadImage(`../../_thumbnails/${filename}`,
      () => console.log(`Loaded: ${filename}`),
      () => console.error(`Failed to load: ${filename}`)
    );
    images.push(img);
  }
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('sketch-container');

  background(0);

  // Initialize with first image
  if (images.length > 0) {
    loadImageData(0);
  }

  // Setup UI controls
  setupControls();
  updateImageName(0);

  console.log('Flow Field System initialized!');
}

function draw() {
  if (!imageLoaded || !currentImage) {
    return;
  }

  // Create trail effect by drawing semi-transparent black rectangle
  fill(0, CONFIG.trailOpacity);
  noStroke();
  rect(0, 0, width, height);

  // Update and draw all particles
  for (let particle of particles) {
    particle.follow(flowField);
    particle.update();
    particle.edges();
    particle.show();
  }
}

// ============================================
// FLOW FIELD GENERATION
// ============================================

function generateFlowField(img) {
  console.log('Generating flow field from image gradients...');

  const resolution = CONFIG.flowFieldResolution;
  cols = floor(width / resolution);
  rows = floor(height / resolution);

  flowField = new Array(cols * rows);

  // Calculate image dimensions to fit viewport (cover fit)
  const imgAspect = img.width / img.height;
  const viewportAspect = width / height;

  let drawWidth, drawHeight, offsetX, offsetY;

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

  // Load pixel data from image
  img.loadPixels();

  // Generate flow field based on image gradients
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const index = x + y * cols;

      // Map flow field position to image coordinates
      const imgX = map(x * resolution, 0, width, 0, img.width);
      const imgY = map(y * resolution, 0, height, 0, img.height);

      // Calculate gradients (Sobel operator approximation)
      const gradients = calculateGradients(img, imgX, imgY);

      // Create vector from gradients
      // Perpendicular to gradient = along edges
      // Parallel to gradient = across brightness changes
      const angle = atan2(gradients.gy, gradients.gx) + HALF_PI;
      const magnitude = gradients.magnitude;

      // Create flow vector
      flowField[index] = createVector(cos(angle), sin(angle));
      flowField[index].mult(magnitude * CONFIG.flowStrength);
    }
  }

  console.log(`Flow field generated: ${cols}x${rows} = ${flowField.length} vectors`);
}

function calculateGradients(img, x, y) {
  // Ensure coordinates are within image bounds
  x = constrain(floor(x), 1, img.width - 2);
  y = constrain(floor(y), 1, img.height - 2);

  // Get brightness values in 3x3 neighborhood
  const getBrightness = (px, py) => {
    const idx = (px + py * img.width) * 4;
    const r = img.pixels[idx];
    const g = img.pixels[idx + 1];
    const b = img.pixels[idx + 2];
    return (r + g + b) / 3;
  };

  // Sobel kernels for edge detection
  // Gx kernel: [-1, 0, 1]
  //            [-2, 0, 2]
  //            [-1, 0, 1]
  const gx =
    -1 * getBrightness(x - 1, y - 1) + 1 * getBrightness(x + 1, y - 1) +
    -2 * getBrightness(x - 1, y) + 2 * getBrightness(x + 1, y) +
    -1 * getBrightness(x - 1, y + 1) + 1 * getBrightness(x + 1, y + 1);

  // Gy kernel: [-1, -2, -1]
  //            [ 0,  0,  0]
  //            [ 1,  2,  1]
  const gy =
    -1 * getBrightness(x - 1, y - 1) + -2 * getBrightness(x, y - 1) + -1 * getBrightness(x + 1, y - 1) +
    1 * getBrightness(x - 1, y + 1) + 2 * getBrightness(x, y + 1) + 1 * getBrightness(x + 1, y + 1);

  // Calculate magnitude (edge strength)
  const magnitude = sqrt(gx * gx + gy * gy) / 1020; // Normalize to 0-1 range

  return { gx, gy, magnitude };
}

// ============================================
// PARTICLE CLASS
// ============================================

class FlowParticle {
  constructor() {
    this.pos = createVector(random(width), random(height));
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = CONFIG.particleSpeed;
    this.prevPos = this.pos.copy();

    // Get color from image at particle position
    this.color = this.getColorFromImage();
  }

  getColorFromImage() {
    if (!currentImage) {
      return color(255);
    }

    // Map particle position to image coordinates
    const imgX = constrain(floor(map(this.pos.x, 0, width, 0, currentImage.width)), 0, currentImage.width - 1);
    const imgY = constrain(floor(map(this.pos.y, 0, height, 0, currentImage.height)), 0, currentImage.height - 1);

    const idx = (imgX + imgY * currentImage.width) * 4;
    const r = currentImage.pixels[idx];
    const g = currentImage.pixels[idx + 1];
    const b = currentImage.pixels[idx + 2];

    return color(r, g, b, CONFIG.particleAlpha);
  }

  follow(flowField) {
    const x = floor(this.pos.x / CONFIG.flowFieldResolution);
    const y = floor(this.pos.y / CONFIG.flowFieldResolution);
    const index = x + y * cols;

    if (flowField[index]) {
      const force = flowField[index].copy();
      this.applyForce(force);
    }
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.mult(0);

    // Update color based on new position
    if (frameCount % 10 === 0) {
      this.color = this.getColorFromImage();
    }
  }

  edges() {
    // Wrap around edges
    if (this.pos.x > width) {
      this.pos.x = 0;
      this.updatePrevPos();
    }
    if (this.pos.x < 0) {
      this.pos.x = width;
      this.updatePrevPos();
    }
    if (this.pos.y > height) {
      this.pos.y = 0;
      this.updatePrevPos();
    }
    if (this.pos.y < 0) {
      this.pos.y = height;
      this.updatePrevPos();
    }
  }

  updatePrevPos() {
    this.prevPos = this.pos.copy();
  }

  show() {
    stroke(this.color);
    strokeWeight(CONFIG.particleSize);
    line(this.prevPos.x, this.prevPos.y, this.pos.x, this.pos.y);
    this.updatePrevPos();
  }
}

// ============================================
// IMAGE MANAGEMENT
// ============================================

function loadImageData(index) {
  console.log(`Loading image ${index}...`);

  currentImageIndex = index;
  currentImage = images[index];

  if (!currentImage) {
    console.error('Image not found at index:', index);
    return;
  }

  // Generate flow field from image
  generateFlowField(currentImage);

  // Create particles
  createParticles();

  // Clear canvas
  background(0);

  imageLoaded = true;
  console.log('Image data loaded successfully');
}

function createParticles() {
  particles = [];
  for (let i = 0; i < CONFIG.particleCount; i++) {
    particles.push(new FlowParticle());
  }
  console.log(`Created ${particles.length} particles`);
}

function nextImage() {
  const nextIndex = (currentImageIndex + 1) % images.length;
  loadImageData(nextIndex);
  updateImageName(nextIndex);
}

function previousImage() {
  const prevIndex = (currentImageIndex - 1 + images.length) % images.length;
  loadImageData(prevIndex);
  updateImageName(prevIndex);
}

// ============================================
// UI CONTROLS
// ============================================

function setupControls() {
  // Image navigation
  document.getElementById('prevBtn').addEventListener('click', previousImage);
  document.getElementById('nextBtn').addEventListener('click', nextImage);

  // Particle count control
  const particleCountSlider = document.getElementById('particleCount');
  const particleCountValue = document.getElementById('particleCountValue');
  particleCountSlider.addEventListener('input', (e) => {
    CONFIG.particleCount = parseInt(e.target.value);
    particleCountValue.textContent = CONFIG.particleCount;
    createParticles();
  });

  // Trail opacity control
  const trailOpacitySlider = document.getElementById('trailOpacity');
  const trailOpacityValue = document.getElementById('trailOpacityValue');
  trailOpacitySlider.addEventListener('input', (e) => {
    CONFIG.trailOpacity = parseInt(e.target.value);
    trailOpacityValue.textContent = CONFIG.trailOpacity;
  });

  // Flow strength control
  const flowStrengthSlider = document.getElementById('flowStrength');
  const flowStrengthValue = document.getElementById('flowStrengthValue');
  flowStrengthSlider.addEventListener('input', (e) => {
    CONFIG.flowStrength = parseFloat(e.target.value);
    flowStrengthValue.textContent = CONFIG.flowStrength;
    // Regenerate flow field with new strength
    if (currentImage) {
      generateFlowField(currentImage);
    }
  });

  // Reset canvas button
  document.getElementById('resetBtn').addEventListener('click', () => {
    background(0);
    createParticles();
  });

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      previousImage();
    } else if (e.key === 'ArrowRight') {
      nextImage();
    } else if (e.key === 'r' || e.key === 'R') {
      background(0);
      createParticles();
    }
  });
}

function updateImageName(index) {
  const imageNameDisplay = document.getElementById('imageName');
  imageNameDisplay.textContent = THUMBNAIL_IMAGES[index];
}

// ============================================
// WINDOW RESIZE
// ============================================

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (currentImage) {
    loadImageData(currentImageIndex);
  }
}
