# Image Particles - Variable Size

A particle-based image renderer where images are broken down into circles of varying sizes based on pixel brightness, with colors matching the original pixels.

## Features

### Particle System
- **Variable-sized particles**: Particle radius varies from 1-6px based on pixel brightness
- **Pixel-accurate colors**: Each particle uses the RGB color from its corresponding pixel
- **Adaptive sampling**: Samples image at configurable grid spacing (default: 8px)
- **Cover fit**: Images scale to fill viewport while maintaining aspect ratio

### Interactivity
- **Mouse repulsion**: Particles move away from mouse cursor within a radius
- **Smooth return**: Particles gradually return to original positions with physics-based motion
- **Real-time updates**: 60fps animation with velocity and damping

### Image Transitions
- **Smooth morphing**: Particles smoothly transition between images
- **Position interpolation**: Particle positions morph from old to new locations
- **Color interpolation**: RGB values blend during transition
- **Size interpolation**: Particle sizes gradually change
- **Eased animation**: Cubic ease-in-out for natural motion

## Configuration

Edit `CONFIG` object in `main.js`:

```javascript
const CONFIG = {
  gridSpacing: 8,           // Distance between particle sample points
  minParticleSize: 1,       // Minimum particle radius (px)
  maxParticleSize: 6,       // Maximum particle radius (px)
  mouseRadius: 100,         // Radius of mouse influence (px)
  mouseRepelStrength: 40,   // How far particles move away from mouse
  returnSpeed: 0.08,        // How quickly particles return (0-1)
  brightnessEffect: true,   // true = brighter is larger, false = darker is larger
  transitionDuration: 800   // Transition time in milliseconds
};
```

## Controls

- **Click buttons**: Navigate between images
- **Arrow keys**: Left/Right to switch images
- **Mouse movement**: Move cursor over canvas to interact with particles

## How It Works

1. **Image Sampling**
   - Image is drawn to offscreen canvas at viewport size
   - Pixels are sampled at grid intervals (e.g., every 8px)
   - Each sample creates a particle

2. **Particle Properties**
   - **Position**: Based on sample location in viewport
   - **Size**: Calculated from pixel brightness (0-1 range)
   - **Color**: Direct RGB values from pixel

3. **Mouse Interaction**
   - Distance from mouse is calculated for each particle
   - Particles within `mouseRadius` are repelled
   - Force is proportional to proximity (closer = stronger)
   - Velocity-based physics with damping

4. **Transitions**
   - Generate particles for both current and target images
   - Interpolate position, size, and color over time
   - If particle counts differ, modulo wrapping ensures all particles are used

## Technical Details

- **Canvas rendering**: HTML5 Canvas with 2D context
- **Particle class**: Each particle tracks position, velocity, and properties
- **Physics simulation**: Simple Euler integration with damping
- **Color format**: RGB (0-255) stored as objects

## Performance

- Typical particle count: 5,000-20,000 (depending on viewport size and grid spacing)
- Target: 60fps on modern hardware
- Grid spacing of 8px balances detail vs performance
- Uses `requestAnimationFrame` for optimal frame timing

## Customization Ideas

- Adjust `gridSpacing` for more/fewer particles
- Change `brightnessEffect` to invert size mapping
- Increase `maxParticleSize` for more dramatic effect
- Modify `mouseRepelStrength` for stronger interaction
- Add click-to-explode behavior
- Implement particle attraction instead of repulsion
