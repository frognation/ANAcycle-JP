# Image Metaballs - High-Resolution Scalar Field Visualization

A high-resolution metaball renderer that converts images into detailed scalar fields where pixel brightness contributes mass to nearby grid cells. Images emerge and dissolve through fine, liquid-like contours using the marching squares algorithm. Optimized for strong resemblance to original images while maintaining organic, flowing aesthetics.

## Features

### Scalar Field Generation
- **Brightness-based mass**: Each pixel's brightness contributes mass to nearby grid cells
- **Radial influence**: Configurable influence radius with power-law falloff
- **Color preservation**: Weighted color blending maintains original image colors
- **Adaptive sampling**: Grid-based computation for efficient field generation

### Metaball Rendering
- **Marching squares**: Threshold-based contouring creates smooth blob edges
- **Animated threshold**: Oscillating threshold makes image emerge and dissolve
- **Liquid-like forms**: Organic, flowing shapes that morph naturally
- **Interpolated contours**: Linear interpolation for smooth edge placement

### Interactivity
- **Mouse influence**: Mouse cursor locally affects threshold, revealing/hiding areas
- **Smooth transitions**: Fields morph between images with color interpolation
- **Real-time controls**: Live sliders for detail and animation speed
- **Perlin noise animation**: Endlessly varied, non-repeating threshold animation

## Controls

### Navigation
- **Click buttons**: Navigate between images
- **Arrow keys**: Left/Right to switch images
- **Mouse movement**: Move cursor to locally reveal/hide portions of the image

### Parameter Controls (Top-right panel)

The controls panel is collapsible (click the - button to minimize) and organized into sections:

**Detail & Rendering**
- **Grid Size** (1.5-10): Size of scalar field cells - lower = finer detail, slower rendering
- **Influence** (5-50): How far pixel brightness affects nearby cells - lower = sharper edges
- **Falloff** (1-6): Sharpness of mass distribution - higher = crisper contours
- **Line Width** (0.5-4): Thickness of contour lines

**Animation Speed**
- **Base Speed** (0.0001-0.01): Speed of threshold oscillation - higher = faster breathing
- **Noise Speed** (0.00005-0.005): Speed of Perlin noise evolution - higher = faster morphing

**Threshold Range**
- **Min** (0-0.5): Minimum threshold value - controls how much of image is hidden
- **Max** (0.5-1): Maximum threshold value - controls how much of image is revealed

**Noise Settings**
- **Scale** (0.0005-0.01): Size of noise features - lower = larger, smoother patterns
- **Strength** (0-1): How much noise affects threshold - higher = more spatial variation

**Mouse Interaction**
- **Radius** (50-300): Size of mouse influence area
- **Strength** (0-2): How much mouse affects local threshold

**Other**
- **Transition** (200-3000ms): Duration of image transition animations

## Configuration

All parameters are directly controlled via sliders in the UI. Default values in `main.js`:

```javascript
const CONFIG = {
  // Detail & Rendering
  gridResolution: 3,        // Grid cell size (pixels)
  influenceRadius: 5,       // Influence radius (pixels)
  falloffPower: 3.5,        // Mass falloff sharpness
  lineWidth: 1.5,           // Contour line width

  // Animation Speed
  thresholdSpeed: 0.01,     // Base oscillation speed
  noiseSpeed: 0.005,        // Noise evolution speed

  // Threshold Range
  thresholdMin: 0.2,        // Minimum threshold (0-1)
  thresholdMax: 0.8,        // Maximum threshold (0-1)

  // Noise Settings
  noiseScale: 0.003,        // Perlin noise scale
  noiseStrength: 0.5,       // Noise influence strength

  // Mouse Interaction
  mouseRadius: 115,         // Mouse influence radius
  mouseStrength: 0.5,       // Mouse effect strength

  // Other
  transitionDuration: 1500  // Image transition time (ms)
};
```

## How It Works

1. **Scalar Field Generation**
   - Image is sampled at regular intervals
   - Each pixel contributes mass to nearby grid cells based on brightness
   - Influence falls off with distance using power law: `(1 - d/r)^falloffPower`
   - Field is normalized to 0-1 range

2. **Color Field**
   - Each pixel contributes weighted color to nearby grid cells
   - Colors are accumulated and normalized by total mass
   - Preserves original image hues in the final rendering

3. **Marching Squares**
   - Grid is processed cell-by-cell (2x2 corners)
   - Each corner is classified as above/below threshold
   - Edge lookup table determines which edges to draw
   - Linear interpolation positions edges precisely

4. **Threshold Animation with Perlin Noise**
   - Base threshold oscillates smoothly using sine wave
   - 3D Perlin noise (x, y, time) adds spatial and temporal variation
   - Each grid cell gets unique noise-based threshold offset
   - Creates endlessly varied, non-repeating organic animations
   - Mouse influence adds additional local threshold variation
   - Result: liquid-like flows and waves that never cycle

5. **Image Transitions**
   - Scalar fields for both images are generated
   - Fields are linearly interpolated during transition
   - Colors blend smoothly between images
   - Metaball shapes morph organically

## Technical Details

- **Scalar field**: Float32Array for efficient grid storage
- **Marching squares**: 16-case lookup table for edge configurations
- **Perlin noise**: 3D noise generation for organic threshold variation
- **Color blending**: Weighted average based on mass contribution
- **Rendering**: Direct line drawing using Canvas 2D API
- **Performance**: Grid-based computation scales with resolution
- **Real-time parameter adjustment**: Sliders trigger field regeneration

## Performance

- **Grid Size** directly controls computational cost
  - Large values (8-10): ~200x120 cells, very fast, suitable for all devices
  - Medium values (4-7): ~400x240 cells, balanced performance
  - Small values (2-3): ~640x360 cells, strong image resemblance
  - Minimum value (1.5): ~1200x720 cells, maximum quality, modern hardware recommended
- **Influence Radius** affects per-pixel computation - larger values = more calculations
- Target: 60fps on modern hardware at default settings
- Uses `requestAnimationFrame` for optimal frame timing
- Perlin noise computation is lightweight and has minimal performance impact
- Field regeneration only occurs when Grid Size, Influence, or Falloff changes
- Real-time parameter adjustments via sliders provide instant visual feedback

## Customization Ideas

### Via Sliders (No code changes needed)

All 13 parameters are fully adjustable via the UI:

**Recommended Presets:**
- **High Detail, Slow Motion**: Grid Size 2, Base Speed 0.0005, Noise Speed 0.0002
- **Abstract Blobs**: Grid Size 8, Influence 40, Falloff 1.5, High speeds
- **Sharp Contours**: Grid Size 2, Influence 10, Falloff 5, Line Width 1
- **Dreamy Flow**: Noise Strength 0.8, Noise Scale 0.001, Medium speeds
- **Reactive**: Mouse Radius 250, Mouse Strength 1.5

**Experimentation Ideas:**
- Adjust **Threshold Min/Max** to control how much of the image appears
- Increase **Noise Strength** for more organic, flowing patterns
- Decrease **Noise Scale** for larger, slower-moving features
- Combine low Grid Size + high Influence for soft, detailed forms
- Combine high Falloff + low Influence for sharp, precise edges
- Adjust **Line Width** to match your aesthetic (thin = technical, thick = painterly)

### Via Code (Advanced customization in `main.js`)
- Extend slider ranges in HTML for extreme values
- Add keyboard shortcuts for parameter presets
- Implement save/load functionality for favorite settings
- Add multiple threshold levels for topographic/contour map effect
- Implement filled polygons instead of contour lines for solid metaballs
- Add color effects, gradients, or post-processing
- Implement auto-animation of parameters over time
