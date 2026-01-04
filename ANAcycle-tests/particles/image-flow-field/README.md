# Image Flow Field - Particle Trails

A generative art visualization that uses p5.js to create flow fields from image pixel gradients. Thousands of particles move through vector fields derived from image brightness and edges, drawing colorful trails that gradually reveal the underlying image structure through motion.

## Features

### Flow Field Generation
- **Gradient-based vectors**: Flow field calculated from image brightness gradients using Sobel edge detection
- **Edge-aware movement**: Particles follow vectors perpendicular to brightness gradients, flowing along edges and contours
- **Dynamic strength**: Adjustable flow strength multiplier controls how strongly particles respond to the field
- **Adaptive resolution**: Configurable grid resolution for flow field calculation

### Particle System
- **Thousands of particles**: Spawn 500-5000 particles (adjustable via UI)
- **Trail rendering**: Particles draw continuous trails as they move through the flow field
- **Color sampling**: Each particle samples color from its current position in the image
- **Physics-based motion**: Velocity, acceleration, and force-based particle movement
- **Wrapping edges**: Particles wrap around screen boundaries for continuous motion

### Trail Effects
- **Adjustable opacity**: Control trail fade rate (1-50) for longer or shorter trails
- **Additive blending**: Trails accumulate over time, creating luminous patterns
- **Temporal reveal**: Image structure emerges gradually as particles trace edges and gradients

### Interactive Controls
- **Particle Count** (500-5000): Adjust density of particle system
- **Trail Opacity** (1-50): Control how quickly trails fade (lower = longer trails)
- **Flow Strength** (1-10): Modify how strongly particles follow the flow field
- **Reset Canvas**: Clear trails and respawn particles
- **Image Navigation**: Cycle through different source images

## Configuration

Edit `CONFIG` object in `main.js`:

```javascript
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
```

## Controls

### UI Controls
- **Particle Count Slider**: Adjust number of active particles
- **Trail Opacity Slider**: Control trail fade rate
- **Flow Strength Slider**: Modify flow field influence
- **Reset Button**: Clear canvas and reset particles

### Keyboard Controls
- **Arrow Left**: Previous image
- **Arrow Right**: Next image
- **R**: Reset canvas and particles

### Navigation
- **Previous/Next Buttons**: Navigate between source images
- **Image Name Display**: Shows current image filename

## How It Works

### 1. Flow Field Generation
```
For each grid cell:
  1. Map cell position to image coordinates
  2. Calculate brightness gradients using Sobel operator:
     - Gx: horizontal gradient (brightness change in x-direction)
     - Gy: vertical gradient (brightness change in y-direction)
  3. Compute gradient magnitude (edge strength)
  4. Create vector perpendicular to gradient (flows along edges)
  5. Scale by magnitude and flow strength
```

### 2. Sobel Edge Detection
The flow field uses a 3x3 Sobel kernel to detect edges:

**Horizontal (Gx):**
```
[-1  0  1]
[-2  0  2]
[-1  0  1]
```

**Vertical (Gy):**
```
[-1 -2 -1]
[ 0  0  0]
[ 1  2  1]
```

Magnitude: `sqrt(Gx² + Gy²)` indicates edge strength
Angle: `atan2(Gy, Gx) + 90°` points along the edge

### 3. Particle Movement
```
Each frame:
  1. Look up flow vector at particle's current position
  2. Apply flow force to particle acceleration
  3. Update velocity with acceleration
  4. Limit velocity to max speed
  5. Update position with velocity
  6. Sample color from image at new position
  7. Draw line from previous position to current position
  8. Wrap around screen edges
```

### 4. Trail Rendering
```
Each frame:
  1. Draw semi-transparent black rectangle over canvas
     - Opacity determined by trailOpacity setting
     - Lower opacity = trails persist longer
  2. Draw all particle trails on top
  3. Result: gradual fade creates motion blur effect
```

## Technical Details

### Rendering
- **Framework**: p5.js (loaded via CDN)
- **Canvas**: Full viewport, dynamically resized
- **Image loading**: Preloaded from `_thumbnails` folder
- **Pixel access**: Uses p5.js `loadPixels()` and direct pixel array access

### Performance
- **Typical particle count**: 2000 (default)
- **Max recommended**: 5000 particles on modern hardware
- **Target framerate**: 60fps
- **Flow field resolution**: 10px (default)
- **Color update frequency**: Every 10 frames

### Image Processing
- **Cover fit**: Images scale to fill viewport while maintaining aspect ratio
- **Pixel sampling**: Particles sample color from nearest pixel in source image
- **Gradient calculation**: 3x3 Sobel kernels with brightness values

## Visual Effects

### Edge Tracing
Particles naturally flow along edges and contours in the image:
- High contrast edges create stronger flow vectors
- Particles trace outlines and boundaries
- Creates line-drawing effect over time

### Color Revelation
As particles move, they reveal image colors through trails:
- Particles carry image colors as they flow
- Trails accumulate to show image structure
- Dense particle areas create brighter regions

### Temporal Evolution
The visualization evolves over time:
- Initial chaos as particles spawn randomly
- Gradual organization along flow field vectors
- Eventually reveals recognizable image features
- Reset to start the evolution again

## Customization Ideas

### Flow Field Modifications
- Add time-based rotation to flow vectors for swirling motion
- Combine gradient-based flow with noise-based flow
- Invert flow direction (parallel vs perpendicular to gradients)
- Add curl/divergence to create vortices

### Particle Enhancements
- Vary particle size based on flow field magnitude
- Add particle lifespan with respawn
- Implement particle collisions
- Use different blend modes (multiply, screen, etc.)

### Visual Variations
- Multiple flow fields with different scales
- Particles that split or merge
- Color shifts over time
- Reactive to audio input

## Image Sources

Place source images in `../../_thumbnails/` folder. Update `THUMBNAIL_IMAGES` array in `main.js` with filenames.

Current images:
1. 1_LifeOnMars.jpg
2. 2_Edible.png
3. 3_AlgaeSipsandJavaBrews.jpg
4. 4_ClosedWorldsExhibition.jpg
5. 5_ClimateHouse.jpg

## Inspiration

This project combines:
- **Flow field particle systems** (generative art technique)
- **Edge detection algorithms** (computer vision)
- **Temporal image processing** (revealing structure over time)
- **Physics simulation** (particle dynamics)

The result is a unique way to visualize images through motion and emergence rather than static pixels.
