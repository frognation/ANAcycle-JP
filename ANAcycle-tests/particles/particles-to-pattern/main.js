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

// Particle system configuration
const CONFIG = {
  gridSpacing: 6,           // Distance between particle sample points
  minParticleSize: .5,     // Minimum particle radius
  maxParticleSize: 5,     // Maximum particle radius
  mouseRadius: 100,         // Radius of mouse influence
  mouseRepelStrength: 300,   // How far particles move away from mouse
  returnSpeed: 0.08,        // How quickly particles return to original position
  transitionDuration: 800,  // Transition duration in milliseconds
  maxParticles: 50000,      // Maximum number of particles for performance
  evaporationRate: 0.5,    // How quickly particles shrink (increased for more drama)
  minLifeSize: 0.1,         // Size at which particle respawns
  growthRate: 0.05,         // How quickly particles grow after respawn (fast but smooth)

  // Flow field configuration for organic motion
  flowFieldStrength: 0.15,  // Strength of flow field influence
  flowFieldScale: 0.003,    // Scale of Perlin noise (smaller = larger patterns)
  drag: 0.95,               // Velocity damping (0.9-0.99, higher = less drag)
  maxSpeed: 0.8             // Maximum particle speed
};

// ============================================
// PERLIN NOISE IMPLEMENTATION
// ============================================

// Simple Perlin noise implementation for flow field
class PerlinNoise {
  constructor() {
    this.permutation = [];
    for (let i = 0; i < 256; i++) {
      this.permutation[i] = i;
    }
    // Shuffle
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.permutation[i], this.permutation[j]] = [this.permutation[j], this.permutation[i]];
    }
    // Duplicate for overflow
    this.p = [...this.permutation, ...this.permutation];
  }

  fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  lerp(t, a, b) {
    return a + t * (b - a);
  }

  grad(hash, x, y) {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  noise(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);

    const u = this.fade(x);
    const v = this.fade(y);

    const a = this.p[X] + Y;
    const b = this.p[X + 1] + Y;

    return this.lerp(v,
      this.lerp(u, this.grad(this.p[a], x, y), this.grad(this.p[b], x - 1, y)),
      this.lerp(u, this.grad(this.p[a + 1], x, y - 1), this.grad(this.p[b + 1], x - 1, y - 1))
    );
  }
}

const perlin = new PerlinNoise();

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
// PARTICLE CLASS
// ============================================

class Particle {
  constructor(x, y, size, color) {
    this.x = x;                    // Current x position
    this.y = y;                    // Current y position
    this.baseX = x;                // Original x position
    this.baseY = y;                // Original y position
    this.baseSize = size;          // Base particle radius
    this.size = CONFIG.minLifeSize + Math.random() * (size - CONFIG.minLifeSize);  // Random starting size
    this.color = color;            // RGB color object {r, g, b}

    // Physics properties
    this.vx = 0;                   // Velocity x
    this.vy = 0;                   // Velocity y
    this.ax = 0;                   // Acceleration x
    this.ay = 0;                   // Acceleration y

    // Randomize starting lifecycle phase
    this.isGrowing = Math.random() > 0.5;  // Randomly start growing or shrinking

    // Randomize lifecycle speeds for each particle
    this.evaporationRate = CONFIG.evaporationRate * (0.5 + Math.random() * 1.0);  // 50%-150% of base rate
    this.growthRate = CONFIG.growthRate * (0.5 + Math.random() * 1.0);  // 50%-150% of base rate

    // Individual drag coefficient for variation
    this.drag = CONFIG.drag + (Math.random() - 0.5) * 0.02;  // Slight variation in drag
  }

  // Update particle position based on mouse
  update(mouseX, mouseY) {
    // Reset acceleration each frame
    this.ax = 0;
    this.ay = 0;

    // 1. Apply flow field force for organic motion
    const noiseValue = perlin.noise(
      this.x * CONFIG.flowFieldScale,
      this.y * CONFIG.flowFieldScale
    );
    const flowAngle = noiseValue * Math.PI * 4; // Convert noise to angle
    this.ax += Math.cos(flowAngle) * CONFIG.flowFieldStrength;
    this.ay += Math.sin(flowAngle) * CONFIG.flowFieldStrength;

    // 2. Apply gentle force back to base position (spring-like)
    const dx = this.baseX - this.x;
    const dy = this.baseY - this.y;
    const distToBase = Math.sqrt(dx * dx + dy * dy);

    // Only apply return force if drifted too far from base
    if (distToBase > 20) {
      const returnForce = 0.002 * distToBase;
      this.ax += (dx / distToBase) * returnForce;
      this.ay += (dy / distToBase) * returnForce;
    }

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

    // Handle size lifecycle
    if (this.isGrowing) {
      // Growth phase - quickly grow to full size
      this.size += this.growthRate;
      if (this.size >= this.baseSize) {
        this.size = this.baseSize;
        this.isGrowing = false;
      }
    } else {
      // Evaporation phase - gradually shrink
      this.size -= this.evaporationRate;

      // Start growth phase when too small
      if (this.size <= CONFIG.minLifeSize) {
        this.size = CONFIG.minLifeSize;
        this.isGrowing = true;
      }
    }
  }

  // Draw particle
  draw(ctx) {
    ctx.fillStyle = `rgb(${this.color.r}, ${this.color.g}, ${this.color.b})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================
// IMAGE PARTICLE SYSTEM
// ============================================

class ImageParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = Array.from(document.querySelectorAll('.source-img'));

    this.currentImageIndex = 0;
    this.targetImageIndex = 0;
    this.currentParticles = [];
    this.targetParticles = [];

    this.isTransitioning = false;
    this.transitionProgress = 0;
    this.transitionStartTime = 0;

    this.mouseX = 0;
    this.mouseY = 0;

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
      this.currentParticles = this.generateParticles(this.currentImageIndex);
    }, 300);
  }

  async init() {
    console.log('Initializing Image Particle System...');

    // Wait for all images to load
    await Promise.all(this.images.map(img => {
      if (img.complete && img.naturalHeight !== 0) {
        return Promise.resolve();
      }
      return new Promise(resolve => {
        img.addEventListener('load', resolve);
      });
    }));

    // Generate initial particles
    this.currentParticles = this.generateParticles(0);

    // Start animation loop
    this.animate();

    console.log('Image Particle System initialized!');
  }

  generateParticles(imageIndex) {
    const img = this.images[imageIndex];
    if (!img || !img.complete) return [];

    const particles = [];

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

    // Calculate adaptive grid spacing to stay under particle limit
    const estimatedParticles = (drawWidth / CONFIG.gridSpacing) * (drawHeight / CONFIG.gridSpacing);
    let gridSpacing = CONFIG.gridSpacing;

    if (estimatedParticles > CONFIG.maxParticles) {
      gridSpacing = Math.ceil(Math.sqrt((drawWidth * drawHeight) / CONFIG.maxParticles));
      console.log(`Adjusted grid spacing to ${gridSpacing} to limit particles`);
    }

    // Sample pixels at grid intervals
    for (let y = 0; y < drawHeight; y += gridSpacing) {
      for (let x = 0; x < drawWidth; x += gridSpacing) {
        // Early exit if we hit particle limit
        if (particles.length >= CONFIG.maxParticles) {
          console.log(`Reached max particles limit: ${CONFIG.maxParticles}`);
          return particles;
        }

        const i = (Math.floor(y) * drawWidth + Math.floor(x)) * 4;

        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const alpha = pixels[i + 3];

        // Skip transparent pixels
        if (alpha < 128) continue;

        // Randomize particle size between min and max
        const size = CONFIG.minParticleSize +
                     Math.random() * (CONFIG.maxParticleSize - CONFIG.minParticleSize);

        // Create particle at viewport position
        particles.push(new Particle(
          x + offsetX,
          y + offsetY,
          size,
          { r, g, b }
        ));
      }
    }

    console.log(`Generated ${particles.length} particles for image ${imageIndex}`);
    return particles;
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
      this.currentParticles = this.targetParticles;
      this.currentImageIndex = this.targetImageIndex;
    }

    this.targetImageIndex = newIndex;
    this.targetParticles = this.generateParticles(newIndex);

    this.isTransitioning = true;
    this.transitionProgress = 0;
    this.transitionStartTime = performance.now();

    console.log(`Transitioning from image ${this.currentImageIndex} to ${this.targetImageIndex}`);
  }

  animate() {
    // Clear canvas
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.isTransitioning) {
      // Calculate transition progress
      const elapsed = performance.now() - this.transitionStartTime;
      this.transitionProgress = Math.min(elapsed / CONFIG.transitionDuration, 1);

      // Ease function
      const eased = this.easeInOutCubic(this.transitionProgress);

      // Morph between current and target particles
      const maxParticles = Math.max(
        this.currentParticles.length,
        this.targetParticles.length
      );

      // Batch rendering - reduce fillStyle changes
      const twoPI = Math.PI * 2;

      for (let i = 0; i < maxParticles; i++) {
        const fromParticle = this.currentParticles[i % this.currentParticles.length];
        const toParticle = this.targetParticles[i % this.targetParticles.length];

        // Update size lifecycle for both particles
        this.updateParticleSize(fromParticle);
        this.updateParticleSize(toParticle);

        // Interpolate position, size, and color
        const x = fromParticle.x + (toParticle.baseX - fromParticle.x) * eased;
        const y = fromParticle.y + (toParticle.baseY - fromParticle.y) * eased;
        const currentSize = fromParticle.size + (toParticle.size - fromParticle.size) * eased;

        const r = Math.round(fromParticle.color.r + (toParticle.color.r - fromParticle.color.r) * eased);
        const g = Math.round(fromParticle.color.g + (toParticle.color.g - fromParticle.color.g) * eased);
        const b = Math.round(fromParticle.color.b + (toParticle.color.b - fromParticle.color.b) * eased);

        // Draw interpolated particle with current size
        this.ctx.fillStyle = `rgb(${r},${g},${b})`;
        this.ctx.beginPath();
        this.ctx.arc(x, y, currentSize, 0, twoPI);
        this.ctx.fill();
      }

      // Check if transition complete
      if (this.transitionProgress >= 1) {
        this.currentParticles = this.targetParticles;
        this.currentImageIndex = this.targetImageIndex;
        this.isTransitioning = false;
        console.log('Transition complete');
      }
    } else {
      // Normal mode - update and draw particles with mouse interaction
      const particles = this.currentParticles;
      const len = particles.length;
      const mouseX = this.mouseX;
      const mouseY = this.mouseY;
      const twoPI = Math.PI * 2;

      // Update all particles
      for (let i = 0; i < len; i++) {
        particles[i].update(mouseX, mouseY);
      }

      // Batch draw all particles
      for (let i = 0; i < len; i++) {
        const p = particles[i];
        this.ctx.fillStyle = `rgb(${p.color.r},${p.color.g},${p.color.b})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, twoPI);
        this.ctx.fill();
      }
    }

    requestAnimationFrame(this.animate);
  }

  // Helper to update just the size lifecycle of a particle
  updateParticleSize(particle) {
    // Handle size lifecycle
    if (particle.isGrowing) {
      // Growth phase - quickly grow to full size
      particle.size += particle.growthRate;
      if (particle.size >= particle.baseSize) {
        particle.size = particle.baseSize;
        particle.isGrowing = false;
      }
    } else {
      // Evaporation phase - gradually shrink
      particle.size -= particle.evaporationRate;

      // Start growth phase when too small
      if (particle.size <= CONFIG.minLifeSize) {
        particle.size = CONFIG.minLifeSize;
        particle.isGrowing = true;
      }
    }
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

let particleSystem;

document.addEventListener('DOMContentLoaded', () => {
  // Populate hidden images
  populateHiddenImages();

  // Set initial image name
  updateImageName(0);

  // Initialize particle system after images load
  window.addEventListener('load', async () => {
    const canvas = document.getElementById('canvas');
    particleSystem = new ImageParticleSystem(canvas);
    await particleSystem.init();

    // Setup button controls
    document.getElementById('prevBtn').addEventListener('click', () => {
      particleSystem.previousImage();
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
      particleSystem.nextImage();
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        particleSystem.previousImage();
      } else if (e.key === 'ArrowRight') {
        particleSystem.nextImage();
      }
    });
  });
});
