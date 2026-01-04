# Claude Code Sessions - Image Particles

## Session 1: Initial Build

### Objective
Create particle-based image renderer with variable-sized circles that match pixel colors. Inspired by CodePen reference (particles evaporating/respawning with organic motion).

### Key Features Implemented

**Particle System:**
- Variable-sized particles (0.5-2.5px radius, randomized per particle)
- Colors extracted from original image pixels
- Max 20,000 particles with adaptive grid spacing (6px)
- Canvas rendering with optimized drawing

**Animations:**
1. **Idle motion**: Circular orbits around base position
   - Random angle, speed, radius, phase offsets per particle
   - Creates organic floating effect

2. **Evaporation/respawn**: Particles shrink continuously then respawn
   - Evaporation rate: 0.003px/frame
   - Respawn at baseSize when < 0.3px

3. **Mouse interaction**: Repulsion within 100px radius
   - Physics-based with velocity/damping
   - Particles return to idle orbit after mouse leaves

4. **Image transitions**: Click to morph between images
   - 800ms duration with cubic easing
   - Interpolates position, size, color
   - Works during active transitions

### Performance Optimizations
- Distance check uses squared values (avoids sqrt)
- Cached constants (twoPI, local vars)
- Separated update/draw loops
- Adaptive grid spacing to maintain particle limit

### Config (main.js:15-26)
```js
gridSpacing: 6
minParticleSize: 0.5, maxParticleSize: 2.5
maxParticles: 20000
evaporationRate: 0.003, minLifeSize: 0.3
```

### Files
- `index.html` - Canvas element + controls
- `style.css` - Full-viewport canvas styling
- `main.js` - Particle class + ImageParticleSystem
- Images loaded from `../../_thumbnails/`

### Controls
- Click canvas / Next button / Right arrow: Next image
- Prev button / Left arrow: Previous image
- Mouse move: Interact with particles
