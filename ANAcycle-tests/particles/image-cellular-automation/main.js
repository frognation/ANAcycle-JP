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

// Cellular Automaton Configuration
const CONFIG = {
  cellSize: 2,              // Size of each cell in pixels (smaller = more detail)
  brightnessThreshold: 0.5, // Threshold for alive/dead (0-1)

  // Custom totalistic rule parameters
  // Birth: sum of alive neighbors needed for dead cell to become alive
  birthMin: 3,
  birthMax: 4,

  // Survival: sum of alive neighbors needed for alive cell to survive
  survivalMin: 2,
  survivalMax: 5,

  // Evolution parameters
  updateSpeed: 100,         // Milliseconds between automaton updates (lower = faster)
  decayRate: 0.98,          // How quickly image influence fades (0.95-0.99)
  imageInfluenceStrength: 0.3, // Initial strength of image influence on rules

  // Rendering
  maxAge: 50,               // Maximum cell age for coloring
  transitionDuration: 1000, // Transition duration in milliseconds
};

// ============================================
// DYNAMIC IMAGE LOADING
// ============================================

function populateHiddenImages() {
  const hiddenImagesContainer = document.getElementById('hiddenImages');

  THUMBNAIL_IMAGES.forEach((filename, index) => {
    const img = document.createElement('img');
    img.src = `../../_thumbnails/${filename}`;
    img.alt = `Image ${index + 1}`;
    img.className = 'source-img';
    img.dataset.index = index;
    hiddenImagesContainer.appendChild(img);
  });
}

// ============================================
// CELLULAR AUTOMATON SYSTEM
// ============================================

class CellularAutomaton {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = Array.from(document.querySelectorAll('.source-img'));

    this.currentImageIndex = 0;
    this.targetImageIndex = 0;

    // Grid dimensions
    this.cols = 0;
    this.rows = 0;

    // Current and next state grids
    this.currentGrid = null;
    this.nextGrid = null;

    // Original image data for influence
    this.imageData = null;
    this.imageInfluence = CONFIG.imageInfluenceStrength;

    this.isTransitioning = false;
    this.transitionProgress = 0;
    this.transitionStartTime = 0;

    // Resize canvas to fill viewport
    this.resizeCanvas();

    // Bind methods
    this.animate = this.animate.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleClick = this.handleClick.bind(this);

    // Setup event listeners
    this.canvas.addEventListener('click', this.handleClick);
    window.addEventListener('resize', this.handleResize);

    // Update automaton at fixed intervals
    this.lastUpdateTime = 0;
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;

    // Calculate grid dimensions
    this.cols = Math.floor(this.canvas.width / CONFIG.cellSize);
    this.rows = Math.floor(this.canvas.height / CONFIG.cellSize);
  }

  handleClick() {
    this.nextImage();
  }

  handleResize() {
    clearTimeout(this.resizeTimeout);
    this.resizeTimeout = setTimeout(() => {
      this.resizeCanvas();
      this.initializeFromImage(this.currentImageIndex);
    }, 300);
  }

  async init() {
    console.log('Initializing Cellular Automaton System...');
    console.log(`Found ${this.images.length} images`);

    // Wait for all images to load
    await Promise.all(this.images.map((img, idx) => {
      console.log(`Image ${idx}: ${img.src}, complete: ${img.complete}, width: ${img.naturalWidth}`);
      if (img.complete && img.naturalHeight !== 0) {
        return Promise.resolve();
      }
      return new Promise(resolve => {
        img.addEventListener('load', () => {
          console.log(`Image ${idx} loaded: ${img.naturalWidth}x${img.naturalHeight}`);
          resolve();
        });
      });
    }));

    console.log('All images loaded');

    // Initialize with first image
    this.initializeFromImage(0);

    // Start animation loop
    this.animate();

    console.log('Cellular Automaton System initialized!');
  }

  initializeFromImage(imageIndex) {
    const img = this.images[imageIndex];
    if (!img || !img.complete) {
      console.warn(`Image ${imageIndex} not ready`);
      return;
    }

    console.log(`Initializing from image ${imageIndex}: ${img.src}`);
    console.log(`Image dimensions: ${img.naturalWidth}x${img.naturalHeight}`);

    // Create fresh grids
    this.currentGrid = this.createGrid();
    this.nextGrid = this.createGrid();
    this.imageData = this.createGrid();

    // Create offscreen canvas for pixel sampling
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

    // Calculate image dimensions to fit viewport
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const viewportAspect = this.canvas.width / this.canvas.height;

    console.log(`Image aspect: ${imgAspect}, Viewport aspect: ${viewportAspect}`);

    let drawWidth, drawHeight, offsetX, offsetY;

    // Cover fit - fill viewport
    if (viewportAspect > imgAspect) {
      drawWidth = this.canvas.width;
      drawHeight = drawWidth / imgAspect;
      offsetX = 0;
      offsetY = (this.canvas.height - drawHeight) / 2;
    } else {
      drawHeight = this.canvas.height;
      drawWidth = drawHeight * imgAspect;
      offsetX = (this.canvas.width - drawWidth) / 2;
      offsetY = 0;
    }

    // Set offscreen canvas to match viewport, draw image centered
    offCanvas.width = this.canvas.width;
    offCanvas.height = this.canvas.height;

    // Draw image at calculated position to cover viewport
    offCtx.fillStyle = '#000'; // Black background
    offCtx.fillRect(0, 0, offCanvas.width, offCanvas.height);
    offCtx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

    // Get pixel data from entire viewport
    const imagePixels = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
    const pixels = imagePixels.data;

    console.log(`Offscreen canvas: ${offCanvas.width}x${offCanvas.height}, Image drawn at ${offsetX},${offsetY} with size ${drawWidth}x${drawHeight}`);

    // First pass: calculate median brightness for adaptive threshold
    const brightnessValues = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        // Map grid cell to canvas pixel coordinates
        const x = Math.floor(col * CONFIG.cellSize);
        const y = Math.floor(row * CONFIG.cellSize);

        // Sample directly from viewport-sized pixel array
        const i = (y * this.canvas.width + x) * 4;
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const alpha = pixels[i + 3];

        if (alpha >= 128) {
          const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          brightnessValues.push(brightness);
        }
      }
    }

    // Calculate median brightness for this image
    brightnessValues.sort((a, b) => a - b);
    const medianBrightness = brightnessValues[Math.floor(brightnessValues.length / 2)] || 0.5;
    const adaptiveThreshold = medianBrightness * 0.9; // Use 90% of median as threshold

    console.log(`Median brightness: ${medianBrightness.toFixed(3)}, Adaptive threshold: ${adaptiveThreshold.toFixed(3)}`);

    // Second pass: initialize cells with adaptive threshold
    let aliveCellCount = 0;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        // Map grid cell to canvas pixel coordinates
        const x = Math.floor(col * CONFIG.cellSize);
        const y = Math.floor(row * CONFIG.cellSize);

        // Sample directly from viewport-sized pixel array
        const i = (y * this.canvas.width + x) * 4;
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const alpha = pixels[i + 3];

        // Calculate brightness (0-1)
        let brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Skip transparent/black pixels
        if (alpha < 128) brightness = 0;

        // Store image data for later influence (use adaptive threshold)
        this.imageData[row][col] = {
          brightness: brightness,
          shouldBeAlive: brightness > adaptiveThreshold
        };

        // Initialize cell state based on adaptive threshold
        const isAlive = brightness > adaptiveThreshold;
        if (isAlive) aliveCellCount++;

        this.currentGrid[row][col] = {
          alive: isAlive,
          age: 0,
          brightness: brightness
        };

        // Also initialize nextGrid to prevent stale state
        this.nextGrid[row][col] = {
          alive: isAlive,
          age: 0,
          brightness: brightness
        };
      }
    }

    console.log(`Alive cells: ${aliveCellCount} / ${this.rows * this.cols}`);

    // Reset image influence to full strength
    this.imageInfluence = CONFIG.imageInfluenceStrength;

    // Reset update timer to ensure clean state
    this.lastUpdateTime = 0;

    console.log(`Initialized ${this.cols}x${this.rows} grid for image ${imageIndex}`);
    console.log(`Image influence reset to ${this.imageInfluence}`);
  }

  createGrid() {
    const grid = new Array(this.rows);
    for (let row = 0; row < this.rows; row++) {
      grid[row] = new Array(this.cols);
      for (let col = 0; col < this.cols; col++) {
        grid[row][col] = {
          alive: false,
          age: 0,
          brightness: 0
        };
      }
    }
    return grid;
  }

  // Count alive neighbors (Moore neighborhood - 8 neighbors)
  countAliveNeighbors(row, col) {
    let count = 0;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue; // Skip center cell

        const newRow = (row + dr + this.rows) % this.rows; // Wrap around
        const newCol = (col + dc + this.cols) % this.cols;

        if (this.currentGrid[newRow][newCol].alive) {
          count++;
        }
      }
    }

    return count;
  }

  // Update cellular automaton state
  updateAutomaton() {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const cell = this.currentGrid[row][col];
        const neighbors = this.countAliveNeighbors(row, col);

        let shouldLive = false;

        // Apply custom totalistic rule
        if (cell.alive) {
          // Survival rule
          shouldLive = neighbors >= CONFIG.survivalMin && neighbors <= CONFIG.survivalMax;
        } else {
          // Birth rule
          shouldLive = neighbors >= CONFIG.birthMin && neighbors <= CONFIG.birthMax;
        }

        // Apply image influence (decreases over time)
        if (this.imageInfluence > 0.01) {
          const imageTarget = this.imageData[row][col].shouldBeAlive;
          const random = Math.random();

          // Bias toward image state with decreasing influence
          if (random < this.imageInfluence) {
            shouldLive = imageTarget;
          }
        }

        // Update next grid
        this.nextGrid[row][col].alive = shouldLive;

        // Update age
        if (shouldLive) {
          this.nextGrid[row][col].age = cell.alive ?
            Math.min(cell.age + 1, CONFIG.maxAge) : 0;
        } else {
          this.nextGrid[row][col].age = 0;
        }

        // Preserve brightness for rendering
        this.nextGrid[row][col].brightness = cell.brightness;
      }
    }

    // Swap grids
    const temp = this.currentGrid;
    this.currentGrid = this.nextGrid;
    this.nextGrid = temp;

    // Decay image influence over time
    this.imageInfluence *= CONFIG.decayRate;
  }

  // Render the automaton
  render() {
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const cell = this.currentGrid[row][col];

        if (cell.alive) {
          // Color based on age and original brightness
          const ageRatio = cell.age / CONFIG.maxAge;

          // Blend between original image color and age-based color
          const imageBrightness = cell.brightness * 255;
          const ageColor = 255 - (ageRatio * 155); // Darker as it ages

          // Early in evolution: show image colors, later: show age
          const influenceRatio = Math.min(this.imageInfluence * 3, 1);
          const brightness = imageBrightness * influenceRatio +
                            ageColor * (1 - influenceRatio);

          this.ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;

          this.ctx.fillRect(
            col * CONFIG.cellSize,
            row * CONFIG.cellSize,
            CONFIG.cellSize,
            CONFIG.cellSize
          );
        }
      }
    }
  }

  animate(timestamp = 0) {
    // Update automaton at fixed intervals
    if (timestamp - this.lastUpdateTime >= CONFIG.updateSpeed) {
      this.updateAutomaton();
      this.lastUpdateTime = timestamp;
    }

    // Render current state
    this.render();

    requestAnimationFrame(this.animate);
  }

  transitionToImage(newIndex) {
    if (newIndex === this.currentImageIndex) {
      console.log(`Already on image ${newIndex}`);
      return;
    }

    console.log(`Transitioning from image ${this.currentImageIndex} to ${newIndex}`);

    this.currentImageIndex = newIndex;

    // Ensure image is loaded before initializing
    const img = this.images[newIndex];
    if (!img.complete) {
      console.log('Waiting for image to load...');
      img.onload = () => {
        this.initializeFromImage(newIndex);
      };
    } else {
      this.initializeFromImage(newIndex);
    }

    updateImageName(newIndex);
  }

  nextImage() {
    const nextIndex = (this.currentImageIndex + 1) % this.images.length;
    this.transitionToImage(nextIndex);
  }

  previousImage() {
    const prevIndex = (this.currentImageIndex - 1 + this.images.length) % this.images.length;
    this.transitionToImage(prevIndex);
  }
}

// ============================================
// UI CONTROLS
// ============================================

function updateImageName(index) {
  const imageNameDisplay = document.getElementById('imageName');
  imageNameDisplay.textContent = THUMBNAIL_IMAGES[index];
}

// ============================================
// INITIALIZATION
// ============================================

let automatonSystem;

document.addEventListener('DOMContentLoaded', () => {
  // Populate hidden images
  populateHiddenImages();

  // Set initial image name
  updateImageName(0);

  // Initialize automaton system after images load
  window.addEventListener('load', async () => {
    const canvas = document.getElementById('canvas');
    automatonSystem = new CellularAutomaton(canvas);
    await automatonSystem.init();

    // Setup button controls
    document.getElementById('prevBtn').addEventListener('click', () => {
      automatonSystem.previousImage();
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
      automatonSystem.nextImage();
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        automatonSystem.previousImage();
      } else if (e.key === 'ArrowRight') {
        automatonSystem.nextImage();
      }
    });
  });
});
