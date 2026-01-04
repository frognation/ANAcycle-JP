# Claude Code Sessions - Image Reaction-Diffusion

## Session 1: Initial Creation (Dec 28, 2024)

### Objective
Create a Gray-Scott reaction-diffusion simulation that transforms images into organic, cellular patterns while maintaining the original image's recognizable silhouette.

### Implementation

**Core Features:**
- Gray-Scott reaction-diffusion algorithm with two chemicals (A & B)
- Image luminance maps to initial chemical concentrations
- p5.js for rendering and canvas management
- Smooth transitions between images

**Key Technical Challenges & Solutions:**

1. **Canvas Display Issue (Double Images)**
   - Problem: Canvas appeared as two small strips at top of window
   - Root cause: p5.js instance mode issue + CSS scaling conflicts
   - Solution: Create canvas at full window size (`windowWidth x windowHeight`), run simulation at lower resolution (`renderScale`), then scale up rendering using p5's `image()` function

2. **Performance Optimization**
   - Initial full-resolution rendering was too slow (~0.5s per frame)
   - Solution: Simulation runs at 60% resolution (`renderScale: 0.6`), displayed full-screen
   - Use image buffer + `loadPixels()/updatePixels()` for fast rendering
   - Reduced iterations to maintain smooth 60fps animation

3. **Pattern Recognition Problem**
   - Issue: Original image became unrecognizable after animation started
   - Solution: Added "pinning" mechanism (`pinningStrength: 0.02`)
   - Continuously pulls chemical concentrations toward original image values
   - Chemical A anchored to original luminance, Chemical B to inverse

### Final Configuration

```javascript
CONFIG = {
  Da: 1.0,              // Diffusion rate A
  Db: 0.5,              // Diffusion rate B
  feed: 0.055,          // Feed rate
  kill: 0.062,          // Kill rate
  dt: 1.0,              // Time step
  iterations: 2,        // Iterations per frame
  pinningStrength: 0.02, // Image anchoring strength
  renderScale: 0.6,     // 60% resolution for detail
  transitionDuration: 1500
}
```

### Key Parameters to Adjust

- **`renderScale`** (0.3-0.8): Higher = more detail, lower performance
- **`pinningStrength`** (0.01-0.05): Higher = more recognizable image, less organic chaos
- **`iterations`** (1-8): Higher = faster pattern evolution
- **`feed/kill`** rates: Different values create different pattern types (spots, stripes, waves)

### Architecture

- **p5.js instance mode** - Controlled canvas creation, prevents duplicates
- **Dual-grid system** - Current and next state for simulation updates
- **Original image cache** - Stores luminance values for pinning force
- **9-point Laplacian stencil** - Calculates diffusion across grid
- **Image buffer rendering** - Small buffer scaled to full screen for performance

### Notes

- Simulation grid is separate from display canvas for performance
- Each pixel's evolution influenced by: diffusion, reaction, and pinning to original image
- Pattern detail scales with `renderScale` but impacts performance
- Pinning prevents complete image dissolution while allowing organic animation
