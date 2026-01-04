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

// Voronoi system configuration
const CONFIG = {
  gridSpacing: 15,         // Distance between seed points (smaller = more density)
  mouseRadius: 150,         // Radius of mouse influence
  mouseRepelStrength: 300,  // How far seeds move away from mouse
  returnSpeed: 0.08,        // How quickly seeds return to original position
  transitionDuration: 200,  // Transition duration in milliseconds (lower = faster)
  maxSeeds: 8000,           // Maximum number of seed points for performance
  renderScale: 0.5,         // Render at 50% resolution for performance

  // Individual seed motion configuration
  wanderStrength: 0.05,     // Random wander force applied each frame
  drag: 0.98,               // Velocity damping (higher = less drag, more continuous motion)
  maxSpeed: 2.0,            // Maximum seed speed
  returnToBaseStrength: 0.005  // Constant gentle pull toward base position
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
// VORONOI SEED CLASS
// ============================================

class VoronoiSeed {
  constructor(x, y, color) {
    this.x = x;                    // Current x position
    this.y = y;                    // Current y position
    this.baseX = x;                // Original x position
    this.baseY = y;                // Original y position
    this.color = color;            // RGB color object {r, g, b}

    // Physics properties
    this.vx = 0;                   // Velocity x
    this.vy = 0;                   // Velocity y
    this.ax = 0;                   // Acceleration x
    this.ay = 0;                   // Acceleration y

    // Individual drag coefficient for variation
    this.drag = CONFIG.drag + (Math.random() - 0.5) * 0.02;  // Slight variation in drag

    // Random wander angle that changes over time
    this.wanderAngle = Math.random() * Math.PI * 2;
    this.wanderChangeRate = 0.05 + Math.random() * 0.1;  // How quickly direction changes
  }

  // Update seed position based on mouse
  update(mouseX, mouseY, time) {
    // Reset acceleration each frame
    this.ax = 0;
    this.ay = 0;

    // 1. Apply individual random wander force
    // Update wander angle with small random changes for smooth organic motion
    this.wanderAngle += (Math.random() - 0.5) * this.wanderChangeRate;
    this.ax += Math.cos(this.wanderAngle) * CONFIG.wanderStrength;
    this.ay += Math.sin(this.wanderAngle) * CONFIG.wanderStrength;

    // 2. Apply constant gentle pull back to base position
    const dx = this.baseX - this.x;
    const dy = this.baseY - this.y;

    // Always apply a gentle return force proportional to distance from base
    this.ax += dx * CONFIG.returnToBaseStrength;
    this.ay += dy * CONFIG.returnToBaseStrength;

    // 3. Apply mouse repulsion force
    const mouseDx = this.x - mouseX;
    const mouseDy = this.y - mouseY;
    const mouseDistSq = mouseDx * mouseDx + mouseDy * mouseDy;
    const mouseRadiusSq = CONFIG.mouseRadius * CONFIG.mouseRadius;

    if (mouseDistSq < mouseRadiusSq && mouseDistSq > 0) {
      const mouseDist = Math.sqrt(mouseDistSq);
      const force = (CONFIG.mouseRadius - mouseDist) / CONFIG.mouseRadius;
      const angle = Math.atan2(mouseDy, mouseDx);
      this.ax += Math.cos(angle) * force * CONFIG.mouseRepelStrength * 0.001;
      this.ay += Math.sin(angle) * force * CONFIG.mouseRepelStrength * 0.001;
    }

    // 4. Update velocity with acceleration
    this.vx += this.ax;
    this.vy += this.ay;

    // 5. Apply drag (damping)
    this.vx *= this.drag;
    this.vy *= this.drag;

    // 6. Limit maximum speed
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed > CONFIG.maxSpeed) {
      this.vx = (this.vx / speed) * CONFIG.maxSpeed;
      this.vy = (this.vy / speed) * CONFIG.maxSpeed;
    }

    // 7. Update position
    this.x += this.vx;
    this.y += this.vy;
  }
}

// ============================================
// IMAGE VORONOI SYSTEM
// ============================================

class ImageVoronoiSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = Array.from(document.querySelectorAll('.source-img'));

    this.currentImageIndex = 0;
    this.targetImageIndex = 0;
    this.currentSeeds = [];
    this.targetSeeds = [];

    this.isTransitioning = false;
    this.transitionProgress = 0;
    this.transitionStartTime = 0;

    this.mouseX = 0;
    this.mouseY = 0;

    // Time tracking for animation
    this.time = 0;

    // Resize canvas to fill viewport
    this.resizeCanvas();

    // Bind methods
    this.animate = this.animate.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleClick = this.handleClick.bind(this);

    // Setup event listeners
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('click', this.handleClick);
    window.addEventListener('resize', this.handleResize);
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  handleMouseMove(e) {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
  }

  handleClick() {
    this.nextImage();
  }

  handleResize() {
    clearTimeout(this.resizeTimeout);
    this.resizeTimeout = setTimeout(() => {
      this.resizeCanvas();
      this.currentSeeds = this.generateSeeds(this.currentImageIndex);
    }, 300);
  }

  async init() {
    console.log('Initializing Image Voronoi System...');

    // Wait for all images to load
    await Promise.all(this.images.map(img => {
      if (img.complete && img.naturalHeight !== 0) {
        return Promise.resolve();
      }
      return new Promise(resolve => {
        img.addEventListener('load', resolve);
      });
    }));

    // Generate initial seeds
    this.currentSeeds = this.generateSeeds(0);

    // Start animation loop
    this.animate();

    console.log('Image Voronoi System initialized!');
  }

  generateSeeds(imageIndex) {
    const img = this.images[imageIndex];
    if (!img || !img.complete) return [];

    const seeds = [];

    // Create offscreen canvas for pixel sampling
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

    // Calculate image dimensions to fit viewport
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const viewportAspect = this.canvas.width / this.canvas.height;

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

    // Set canvas size and draw image
    offCanvas.width = drawWidth;
    offCanvas.height = drawHeight;
    offCtx.drawImage(img, 0, 0, drawWidth, drawHeight);

    // Get pixel data
    const imageData = offCtx.getImageData(0, 0, drawWidth, drawHeight);
    const pixels = imageData.data;

    // Calculate adaptive grid spacing to stay under seed limit
    const estimatedSeeds = (drawWidth / CONFIG.gridSpacing) * (drawHeight / CONFIG.gridSpacing);
    let gridSpacing = CONFIG.gridSpacing;

    if (estimatedSeeds > CONFIG.maxSeeds) {
      gridSpacing = Math.ceil(Math.sqrt((drawWidth * drawHeight) / CONFIG.maxSeeds));
      console.log(`Adjusted grid spacing to ${gridSpacing} to limit seeds`);
    }

    // Sample pixels at grid intervals
    for (let y = 0; y < drawHeight; y += gridSpacing) {
      for (let x = 0; x < drawWidth; x += gridSpacing) {
        // Early exit if we hit seed limit
        if (seeds.length >= CONFIG.maxSeeds) {
          console.log(`Reached max seeds limit: ${CONFIG.maxSeeds}`);
          return seeds;
        }

        const i = (Math.floor(y) * drawWidth + Math.floor(x)) * 4;

        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const alpha = pixels[i + 3];

        // Skip transparent pixels
        if (alpha < 128) continue;

        // Create seed at viewport position
        seeds.push(new VoronoiSeed(
          x + offsetX,
          y + offsetY,
          { r, g, b }
        ));
      }
    }

    console.log(`Generated ${seeds.length} seeds for image ${imageIndex}`);
    return seeds;
  }

  // Render Voronoi diagram using pixel-based approach at reduced resolution with spatial optimization
  renderVoronoi(seeds) {
    // Safety check
    if (!seeds || seeds.length === 0) {
      console.warn('No seeds to render');
      return;
    }

    // Render at reduced resolution for performance
    const renderWidth = Math.floor(this.canvas.width * CONFIG.renderScale);
    const renderHeight = Math.floor(this.canvas.height * CONFIG.renderScale);

    const imageData = this.ctx.createImageData(renderWidth, renderHeight);
    const data = imageData.data;

    // Scale seeds to render resolution
    const scale = CONFIG.renderScale;

    // Build spatial hash grid for faster lookup
    const cellSize = 100; // Grid cell size in pixels
    const grid = {};

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const cellX = Math.floor(seed.x / cellSize);
      const cellY = Math.floor(seed.y / cellSize);
      const key = `${cellX},${cellY}`;

      if (!grid[key]) {
        grid[key] = [];
      }
      grid[key].push(seed);
    }

    // For each pixel in the lower-res buffer, find the nearest seed and color it
    for (let y = 0; y < renderHeight; y++) {
      for (let x = 0; x < renderWidth; x++) {
        let minDist = Infinity;
        let nearestSeed = null;

        // Scale pixel coordinates to canvas space
        const px = x / scale;
        const py = y / scale;

        // Only check seeds in nearby grid cells (9 cells: current + 8 neighbors)
        const cellX = Math.floor(px / cellSize);
        const cellY = Math.floor(py / cellSize);

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const key = `${cellX + dx},${cellY + dy}`;
            const cellSeeds = grid[key];

            if (cellSeeds) {
              for (let i = 0; i < cellSeeds.length; i++) {
                const seed = cellSeeds[i];
                const deltaX = px - seed.x;
                const deltaY = py - seed.y;
                const dist = deltaX * deltaX + deltaY * deltaY;

                if (dist < minDist) {
                  minDist = dist;
                  nearestSeed = seed;
                }
              }
            }
          }
        }

        // Color pixel with nearest seed's color
        if (nearestSeed) {
          const index = (y * renderWidth + x) * 4;
          data[index] = nearestSeed.color.r;
          data[index + 1] = nearestSeed.color.g;
          data[index + 2] = nearestSeed.color.b;
          data[index + 3] = 255; // Full opacity
        } else {
          // Fill with black if no seed found
          const index = (y * renderWidth + x) * 4;
          data[index] = 0;
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 255;
        }
      }
    }

    // Draw the low-res image data scaled up to fill canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = renderWidth;
    tempCanvas.height = renderHeight;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.putImageData(imageData, 0, 0);

    // Enable image smoothing for smoother result
    this.ctx.imageSmoothingEnabled = true;

    // Scale up to full canvas size
    this.ctx.drawImage(tempCanvas, 0, 0, renderWidth, renderHeight, 0, 0, this.canvas.width, this.canvas.height);
  }

  transitionToImage(newIndex) {
    // Allow new transition even if currently transitioning
    if (newIndex === this.targetImageIndex && this.isTransitioning) {
      // Already transitioning to this image, ignore
      return;
    }

    // If transitioning, use current visual state as new "from" state
    if (this.isTransitioning) {
      // Immediately complete current transition
      this.currentSeeds = this.targetSeeds;
      this.currentImageIndex = this.targetImageIndex;
    }

    this.targetImageIndex = newIndex;
    this.targetSeeds = this.generateSeeds(newIndex);

    this.isTransitioning = true;
    this.transitionProgress = 0;
    this.transitionStartTime = performance.now();

    console.log(`Transitioning from image ${this.currentImageIndex} to ${this.targetImageIndex}`);
  }

  animate() {
    // Update time for animation
    this.time++;

    // Clear canvas
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.isTransitioning) {
      // Calculate transition progress
      const elapsed = performance.now() - this.transitionStartTime;
      this.transitionProgress = Math.min(elapsed / CONFIG.transitionDuration, 1);

      // Ease function
      const eased = this.easeInOutCubic(this.transitionProgress);

      // Morph between current and target seeds
      const maxSeeds = Math.max(
        this.currentSeeds.length,
        this.targetSeeds.length
      );

      // Create interpolated seeds
      const interpolatedSeeds = [];
      for (let i = 0; i < maxSeeds; i++) {
        const fromSeed = this.currentSeeds[i % this.currentSeeds.length];
        const toSeed = this.targetSeeds[i % this.targetSeeds.length];

        // Interpolate position and color
        const x = fromSeed.x + (toSeed.baseX - fromSeed.x) * eased;
        const y = fromSeed.y + (toSeed.baseY - fromSeed.y) * eased;

        const r = Math.round(fromSeed.color.r + (toSeed.color.r - fromSeed.color.r) * eased);
        const g = Math.round(fromSeed.color.g + (toSeed.color.g - fromSeed.color.g) * eased);
        const b = Math.round(fromSeed.color.b + (toSeed.color.b - fromSeed.color.b) * eased);

        interpolatedSeeds.push({
          x: x,
          y: y,
          color: { r, g, b }
        });
      }

      // Render Voronoi with interpolated seeds
      this.renderVoronoi(interpolatedSeeds);

      // Check if transition complete
      if (this.transitionProgress >= 1) {
        this.currentSeeds = this.targetSeeds;
        this.currentImageIndex = this.targetImageIndex;
        this.isTransitioning = false;
        console.log('Transition complete');
      }
    } else {
      // Normal mode - update and render seeds with mouse interaction
      const seeds = this.currentSeeds;
      const len = seeds.length;
      const mouseX = this.mouseX;
      const mouseY = this.mouseY;

      // Update all seeds
      for (let i = 0; i < len; i++) {
        seeds[i].update(mouseX, mouseY, this.time);
      }

      // Render Voronoi diagram
      this.renderVoronoi(seeds);
    }

    requestAnimationFrame(this.animate);
  }

  easeInOutCubic(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  nextImage() {
    const nextIndex = (this.targetImageIndex + 1) % this.images.length;
    this.transitionToImage(nextIndex);
    updateImageName(nextIndex);
  }

  previousImage() {
    const prevIndex = (this.targetImageIndex - 1 + this.images.length) % this.images.length;
    this.transitionToImage(prevIndex);
    updateImageName(prevIndex);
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

let voronoiSystem;

document.addEventListener('DOMContentLoaded', () => {
  // Populate hidden images
  populateHiddenImages();

  // Set initial image name
  updateImageName(0);

  // Initialize voronoi system after images load
  window.addEventListener('load', async () => {
    const canvas = document.getElementById('canvas');
    voronoiSystem = new ImageVoronoiSystem(canvas);
    await voronoiSystem.init();

    // Setup button controls
    document.getElementById('prevBtn').addEventListener('click', () => {
      voronoiSystem.previousImage();
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
      voronoiSystem.nextImage();
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        voronoiSystem.previousImage();
      } else if (e.key === 'ArrowRight') {
        voronoiSystem.nextImage();
      }
    });
  });
});
