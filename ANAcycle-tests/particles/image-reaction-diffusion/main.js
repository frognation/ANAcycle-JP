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

// Gray-Scott Reaction-Diffusion Parameters
const CONFIG = {
  // Diffusion rates
  Da: 1.0,      // Diffusion rate for chemical A
  Db: 0.5,      // Diffusion rate for chemical B

  // Feed and kill rates (these create different patterns)
  feed: 0.055,  // Feed rate (f) - adds chemical A
  kill: 0.062,  // Kill rate (k) - removes chemical B

  // Simulation parameters
  dt: 1.0,              // Time step (delta time)
  iterations: 2,        // Number of iterations per frame for speed
  pinningStrength: 0.02, // How strongly patterns anchor to original image (0-1)

  // Rendering
  renderScale: 0.6,     // Render at 60% resolution for finer detail

  // Transition
  transitionDuration: 1500,  // Duration in ms for image transitions
};

// ============================================
// P5.JS INSTANCE MODE SETUP
// ============================================

const sketch = (p) => {
  let currentImageIndex = 0;
  let images = [];
  let grid, nextGrid;
  let canvasWidth, canvasHeight;
  let isTransitioning = false;
  let transitionStartTime = 0;
  let targetImageIndex = 0;
  let sourceGrid, targetGrid;
  let originalImage; // Store original image values for pinning

  p.preload = () => {
    // Load all images
    for (let i = 0; i < THUMBNAIL_IMAGES.length; i++) {
      images[i] = p.loadImage(`../../_thumbnails/${THUMBNAIL_IMAGES[i]}`);
    }
  };

  p.setup = () => {
    // Create canvas at full window size
    let canvas = p.createCanvas(p.windowWidth, p.windowHeight);
    canvas.parent('canvas-container');

    // Simulation runs at lower resolution for performance
    canvasWidth = p.floor(p.windowWidth * CONFIG.renderScale);
    canvasHeight = p.floor(p.windowHeight * CONFIG.renderScale);

    // Initialize grids at simulation resolution
    initializeGrids();

    // Initialize with first image
    initializeFromImage(0);

    // Update image name display
    updateImageName(0);

    // Setup button controls
    setupControls();

    console.log('Reaction-Diffusion System initialized!');
    console.log(`Display size: ${p.windowWidth}x${p.windowHeight}`);
    console.log(`Simulation size: ${canvasWidth}x${canvasHeight}`);
  };

  p.draw = () => {
    if (isTransitioning) {
      handleTransition();
    } else {
      // Run multiple iterations per frame for faster evolution
      for (let n = 0; n < CONFIG.iterations; n++) {
        updateSimulation();
      }
    }

    // Render the current state
    renderGrid();
  };

  // ============================================
  // GRID INITIALIZATION
  // ============================================

  function initializeGrids() {
    grid = {
      A: create2DArray(canvasWidth, canvasHeight, 1),
      B: create2DArray(canvasWidth, canvasHeight, 0)
    };

    nextGrid = {
      A: create2DArray(canvasWidth, canvasHeight, 1),
      B: create2DArray(canvasWidth, canvasHeight, 0)
    };

    // Store original image luminance for pinning
    originalImage = {
      luminance: create2DArray(canvasWidth, canvasHeight, 1)
    };
  }

  function create2DArray(w, h, fillValue) {
    let arr = new Array(w);
    for (let i = 0; i < w; i++) {
      arr[i] = new Array(h);
      for (let j = 0; j < h; j++) {
        arr[i][j] = fillValue;
      }
    }
    return arr;
  }

  function initializeFromImage(imageIndex) {
    let img = images[imageIndex];

    // Resize image to match canvas
    img.loadPixels();

    // Calculate scaling to cover canvas
    let imgAspect = img.width / img.height;
    let canvasAspect = canvasWidth / canvasHeight;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasAspect > imgAspect) {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / imgAspect;
      offsetX = 0;
      offsetY = (canvasHeight - drawHeight) / 2;
    } else {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * imgAspect;
      offsetX = (canvasWidth - drawWidth) / 2;
      offsetY = 0;
    }

    // Sample image and initialize chemical concentrations
    for (let x = 0; x < canvasWidth; x++) {
      for (let y = 0; y < canvasHeight; y++) {
        // Map canvas coordinates to image coordinates
        let imgX = p.floor(p.map(x - offsetX, 0, drawWidth, 0, img.width));
        let imgY = p.floor(p.map(y - offsetY, 0, drawHeight, 0, img.height));

        // Clamp to image bounds
        imgX = p.constrain(imgX, 0, img.width - 1);
        imgY = p.constrain(imgY, 0, img.height - 1);

        // Get pixel and calculate luminance
        let idx = (imgY * img.width + imgX) * 4;
        let r = img.pixels[idx];
        let g = img.pixels[idx + 1];
        let b = img.pixels[idx + 2];
        let alpha = img.pixels[idx + 3];

        // Calculate luminance (0-1)
        let luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Store original luminance for pinning
        originalImage.luminance[x][y] = luminance;

        // Initialize chemical A based on luminance (high luminance = high A)
        grid.A[x][y] = luminance;

        // Initialize chemical B with inverse + some noise for seeding
        // Darker areas get more B to start the reaction
        if (alpha > 128) {
          grid.B[x][y] = (1 - luminance) * 0.5 + p.random(0, 0.1);
        } else {
          grid.B[x][y] = 0;
        }
      }
    }
  }

  // ============================================
  // GRAY-SCOTT SIMULATION
  // ============================================

  function updateSimulation() {
    // Compute next state using Gray-Scott equations
    for (let x = 1; x < canvasWidth - 1; x++) {
      for (let y = 1; y < canvasHeight - 1; y++) {
        let a = grid.A[x][y];
        let b = grid.B[x][y];

        // Laplacian (diffusion) using 9-point stencil
        let laplaceA =
          grid.A[x][y] * -1 +
          grid.A[x-1][y] * 0.2 +
          grid.A[x+1][y] * 0.2 +
          grid.A[x][y-1] * 0.2 +
          grid.A[x][y+1] * 0.2 +
          grid.A[x-1][y-1] * 0.05 +
          grid.A[x+1][y-1] * 0.05 +
          grid.A[x-1][y+1] * 0.05 +
          grid.A[x+1][y+1] * 0.05;

        let laplaceB =
          grid.B[x][y] * -1 +
          grid.B[x-1][y] * 0.2 +
          grid.B[x+1][y] * 0.2 +
          grid.B[x][y-1] * 0.2 +
          grid.B[x][y+1] * 0.2 +
          grid.B[x-1][y-1] * 0.05 +
          grid.B[x+1][y-1] * 0.05 +
          grid.B[x-1][y+1] * 0.05 +
          grid.B[x+1][y+1] * 0.05;

        // Gray-Scott reaction-diffusion equations
        let reaction = a * b * b;

        let newA = a + (CONFIG.Da * laplaceA - reaction + CONFIG.feed * (1 - a)) * CONFIG.dt;
        let newB = b + (CONFIG.Db * laplaceB + reaction - (CONFIG.kill + CONFIG.feed) * b) * CONFIG.dt;

        // Add pinning force to anchor patterns to original image structure
        let targetLuminance = originalImage.luminance[x][y];
        newA += (targetLuminance - newA) * CONFIG.pinningStrength;

        // Pin B to maintain contrast with original image
        let targetB = (1 - targetLuminance) * 0.5;
        newB += (targetB - newB) * CONFIG.pinningStrength * 0.5;

        // Constrain values
        nextGrid.A[x][y] = p.constrain(newA, 0, 1);
        nextGrid.B[x][y] = p.constrain(newB, 0, 1);
      }
    }

    // Swap grids
    let temp = grid;
    grid = nextGrid;
    nextGrid = temp;
  }

  // ============================================
  // RENDERING
  // ============================================

  function renderGrid() {
    // Create an image buffer at simulation resolution
    let buffer = p.createImage(canvasWidth, canvasHeight);
    buffer.loadPixels();

    for (let x = 0; x < canvasWidth; x++) {
      for (let y = 0; y < canvasHeight; y++) {
        let a = grid.A[x][y];
        let b = grid.B[x][y];

        // Render based on chemical B concentration
        // Create organic pattern with two-tone coloring
        let c;
        if (b > 0.3) {
          // High B concentration - dark pattern
          c = p.map(b, 0.3, 1, 100, 0);
        } else {
          // Low B concentration - maintain original image tones
          c = p.map(a, 0, 1, 50, 255);
        }

        let idx = (y * canvasWidth + x) * 4;
        buffer.pixels[idx] = c;
        buffer.pixels[idx + 1] = c;
        buffer.pixels[idx + 2] = c;
        buffer.pixels[idx + 3] = 255;
      }
    }

    buffer.updatePixels();

    // Draw the buffer scaled up to full canvas size
    p.image(buffer, 0, 0, p.width, p.height);
  }

  // ============================================
  // IMAGE TRANSITIONS
  // ============================================

  function transitionToImage(newIndex) {
    if (newIndex === targetImageIndex && isTransitioning) {
      return; // Already transitioning to this image
    }

    targetImageIndex = newIndex;

    // Save current state
    sourceGrid = {
      A: copyGrid(grid.A),
      B: copyGrid(grid.B)
    };

    // Create target grid
    targetGrid = {
      A: create2DArray(canvasWidth, canvasHeight, 1),
      B: create2DArray(canvasWidth, canvasHeight, 0)
    };

    // Initialize target from new image
    let img = images[newIndex];
    img.loadPixels();

    let imgAspect = img.width / img.height;
    let canvasAspect = canvasWidth / canvasHeight;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasAspect > imgAspect) {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / imgAspect;
      offsetX = 0;
      offsetY = (canvasHeight - drawHeight) / 2;
    } else {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * imgAspect;
      offsetX = (canvasWidth - drawWidth) / 2;
      offsetY = 0;
    }

    for (let x = 0; x < canvasWidth; x++) {
      for (let y = 0; y < canvasHeight; y++) {
        let imgX = p.floor(p.map(x - offsetX, 0, drawWidth, 0, img.width));
        let imgY = p.floor(p.map(y - offsetY, 0, drawHeight, 0, img.height));

        imgX = p.constrain(imgX, 0, img.width - 1);
        imgY = p.constrain(imgY, 0, img.height - 1);

        let idx = (imgY * img.width + imgX) * 4;
        let r = img.pixels[idx];
        let g = img.pixels[idx + 1];
        let b = img.pixels[idx + 2];
        let alpha = img.pixels[idx + 3];

        let luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Update original image reference for new target
        originalImage.luminance[x][y] = luminance;

        targetGrid.A[x][y] = luminance;

        if (alpha > 128) {
          targetGrid.B[x][y] = (1 - luminance) * 0.5 + p.random(0, 0.1);
        } else {
          targetGrid.B[x][y] = 0;
        }
      }
    }

    isTransitioning = true;
    transitionStartTime = p.millis();
    currentImageIndex = newIndex;

    console.log(`Transitioning to image ${newIndex}`);
  }

  function handleTransition() {
    let elapsed = p.millis() - transitionStartTime;
    let progress = p.min(elapsed / CONFIG.transitionDuration, 1);

    // Ease function
    let t = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - p.pow(-2 * progress + 2, 3) / 2;

    // Interpolate between source and target grids
    for (let x = 0; x < canvasWidth; x++) {
      for (let y = 0; y < canvasHeight; y++) {
        grid.A[x][y] = p.lerp(sourceGrid.A[x][y], targetGrid.A[x][y], t);
        grid.B[x][y] = p.lerp(sourceGrid.B[x][y], targetGrid.B[x][y], t);
      }
    }

    if (progress >= 1) {
      isTransitioning = false;
      console.log('Transition complete');
    }
  }

  function copyGrid(gridToCopy) {
    let copy = new Array(canvasWidth);
    for (let i = 0; i < canvasWidth; i++) {
      copy[i] = new Array(canvasHeight);
      for (let j = 0; j < canvasHeight; j++) {
        copy[i][j] = gridToCopy[i][j];
      }
    }
    return copy;
  }

  // ============================================
  // UI CONTROLS
  // ============================================

  function setupControls() {
    document.getElementById('prevBtn').addEventListener('click', () => {
      let prevIndex = (currentImageIndex - 1 + images.length) % images.length;
      transitionToImage(prevIndex);
      updateImageName(prevIndex);
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
      let nextIndex = (currentImageIndex + 1) % images.length;
      transitionToImage(nextIndex);
      updateImageName(nextIndex);
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        let prevIndex = (currentImageIndex - 1 + images.length) % images.length;
        transitionToImage(prevIndex);
        updateImageName(prevIndex);
      } else if (e.key === 'ArrowRight') {
        let nextIndex = (currentImageIndex + 1) % images.length;
        transitionToImage(nextIndex);
        updateImageName(nextIndex);
      }
    });
  }

  function updateImageName(index) {
    document.getElementById('imageName').textContent = THUMBNAIL_IMAGES[index];
  }
};

// Create p5 instance
new p5(sketch);
