# Image Voronoi Tessellation

A dynamic Voronoi tessellation renderer that transforms images into animated cellular structures using Lloyd's relaxation algorithm. Seed points are initialized based on image brightness, creating density-aware tessellations that gradually resolve into structural polygonal cells.

## Features

### Voronoi Tessellation
- **Brightness-based initialization**: Seed point density follows image brightness distribution
- **Lloyd's relaxation**: Continuous centroid-based relaxation for organic cell evolution
- **Real-time computation**: Voronoi regions recalculated every frame
- **Image-based coloring**: Each cell colored by the average of its underlying image region
- **Animated convergence**: Watch the tessellation gradually stabilize into optimal structure

### Visual Effects
- **Dynamic cell evolution**: Cells continuously refine their shapes through relaxation
- **Smooth transitions**: Morph between images with interpolated seed points
- **Adjustable relaxation speed**: Control how quickly cells reach equilibrium
- **Debug mode**: Press 'd' to toggle seed point visualization
- **Crisp cell borders**: Configurable stroke weight and transparency

### Image Transitions
- **Intelligent morphing**: Seed points transition smoothly between images
- **Density adaptation**: New point distributions reflect new image brightness patterns
- **Eased animation**: Cubic ease-in-out for natural motion
- **Seamless switching**: Navigate between multiple images

## Configuration

Edit `CONFIG` object in `main.js`:

```javascript
const CONFIG = {
  numPoints: 400,              // Number of Voronoi seed points
  relaxationSpeed: 0.15,       // Speed of Lloyd's relaxation (0-1)
  minBrightness: 30,           // Minimum brightness threshold for point placement
  brightnessInfluence: 2.0,    // How much brightness affects point density
  transitionDuration: 1500,    // Transition duration in milliseconds
  showPoints: false,           // Show seed points (debug)
  strokeWeight: 1,             // Cell border width
  strokeAlpha: 100,            // Cell border transparency
};
```

## Controls

- **Click canvas**: Advance to next image
- **← / → Buttons**: Navigate between images
- **Arrow keys**: Left/Right to switch images
- **D key**: Toggle seed point visualization (debug mode)

## How It Works

### 1. Brightness-Based Initialization
- Image pixel brightness is analyzed to create a weighted distribution map
- Seed points are placed using weighted random sampling
- Brighter regions receive more seed points, creating higher tessellation density
- Each point represents the center of a future Voronoi cell

### 2. Lloyd's Relaxation Algorithm
- For each Voronoi cell, calculate its geometric centroid
- Move seed point toward the centroid of its cell
- Repeat continuously for smooth, organic evolution
- This process maximizes cell regularity and creates pleasing patterns

### 3. Voronoi Diagram Computation
- For each pixel on screen, find the nearest seed point
- All pixels closest to the same seed form one Voronoi cell
- Cells naturally form polygonal boundaries
- Computation uses efficient distance-based nearest-neighbor search

### 4. Image-Based Coloring
- Each Voronoi cell's color is sampled from the underlying image
- Color is taken from the image region corresponding to the seed point location
- As cells relax, colors shift to represent their stabilized positions
- Creates a low-poly, faceted representation of the original image

### 5. Animation & Relaxation
- Relaxation runs continuously in the draw loop
- Points gradually converge toward stable equilibrium positions
- Visual evolution from chaotic initial state to organized structure
- Demonstrates the self-organizing nature of Lloyd's algorithm

## Technical Details

- **Framework**: p5.js for canvas rendering and animation
- **Algorithm**: Lloyd's relaxation (centroidal Voronoi tessellation)
- **Point distribution**: Weighted random sampling based on image brightness
- **Cell computation**: Nearest-neighbor distance field calculation
- **Color sampling**: Direct pixel sampling from source images
- **Performance**: Optimized with local search regions for centroid calculation

## Lloyd's Relaxation Explained

Lloyd's algorithm iteratively improves Voronoi diagrams:
1. Start with random seed points
2. Compute Voronoi cells for each point
3. Calculate the centroid (geometric center) of each cell
4. Move each seed point toward its cell's centroid
5. Repeat steps 2-4

This process minimizes the distance between points and their cell centroids, creating evenly-spaced, aesthetically pleasing tessellations. It's widely used in:
- Computer graphics (blue noise, stippling)
- Spatial analysis and geographic information systems
- Mesh generation and computational geometry
- Natural pattern simulation

## Performance Considerations

- **Typical seed points**: 200-600 (configurable)
- **Relaxation**: Partial centroid sampling for performance
- **Rendering**: Full-screen pixel-by-pixel Voronoi computation
- **Target**: Real-time animation at 30-60fps
- **Optimization**: Local region sampling for centroid calculation
- **Note**: Performance scales with `numPoints` and screen resolution

## Customization Ideas

- Adjust `numPoints` for more/fewer cells (denser/sparser tessellation)
- Increase `brightnessInfluence` for more dramatic density variation
- Modify `relaxationSpeed` to control convergence rate
- Change `minBrightness` to filter dark regions
- Experiment with different color sampling methods (average vs center)
- Add mouse interaction to perturb seed points
- Implement different relaxation algorithms (weighted, constrained)
- Try alternative distance metrics (Manhattan, Chebyshev)
