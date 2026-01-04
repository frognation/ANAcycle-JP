# Image Erosion - Heightmap Decay

A real-time erosion simulation that treats images as heightmaps and applies thermal and hydraulic erosion algorithms. Watch as images gradually decay - edges soften, structures collapse, and details erode while maintaining partial legibility.

## Features

### Erosion Simulation
- **Heightmap-based**: Image brightness values treated as terrain elevation (bright = high, dark = low)
- **Thermal erosion**: Gravity-based material transfer from steep slopes to lower areas
- **Hydraulic erosion**: Water flow simulation that erodes and transports sediment
- **Real-time decay**: Continuous erosion over time creates organic degradation
- **Partial legibility**: Images remain recognizable while gradually dissolving

### Visual Degradation
- **Edge softening**: Sharp edges blur as material flows downslope
- **Structure collapse**: High-contrast areas gradually flatten
- **Natural weathering**: Erosion patterns follow physical principles
- **Color preservation**: Original colors fade but remain visible through height modulation

### Visualization Modes
- **Color mode**: Original colors modulated by eroded height (default)
- **Heightmap mode**: Pure grayscale elevation visualization
- **Both mode**: Blended visualization showing color and height
- **Press 'V'** to cycle through visualization modes

## Configuration

Edit `CONFIG` object in `main.js`:

```javascript
const CONFIG = {
  erosionRate: 0.3,           // Speed of erosion (higher = faster decay)
  thermalErosion: 0.6,        // Thermal erosion strength (slope-based material transfer)
  hydraulicErosion: 0.4,      // Hydraulic erosion strength (water-based erosion)
  slopeThreshold: 0.05,       // Minimum slope for thermal erosion
  sedimentCapacity: 0.08,     // How much sediment water can carry
  evaporationRate: 0.02,      // Water evaporation rate
  rainRate: 0.01,             // Rain addition rate
  iterations: 1,              // Erosion iterations per frame
  autoErode: true,            // Start erosion automatically
  visualizationMode: 'color', // 'color', 'heightmap', 'both'
};
```

## Controls

### Navigation
- **Click canvas**: Advance to next image
- **← / → Buttons**: Navigate between images
- **Arrow keys**: Left/Right to switch images

### Erosion Control
- **SPACE**: Pause/resume erosion
- **R**: Reset current image to original state
- **V**: Cycle visualization modes (color → heightmap → both)

## How It Works

### 1. Heightmap Initialization
- Each pixel's brightness is converted to elevation (0-1 scale)
- Bright pixels become high terrain, dark pixels become valleys
- Original RGB colors are preserved separately
- Image is fitted to viewport using cover fit

### 2. Thermal Erosion Algorithm
For each pixel:
- Compare elevation to 4 neighboring pixels
- If slope exceeds threshold, material flows downhill
- Material transfer is proportional to height difference
- Steep slopes erode faster than gentle slopes

**Process:**
1. Find neighbors with lower elevation
2. Calculate total height difference
3. Transfer material proportionally to each lower neighbor
4. Update heightmap with redistributed material

### 3. Hydraulic Erosion Algorithm
Simulates water flowing over terrain:
- Rain falls uniformly across the image
- Water accumulates and flows to lowest neighbor
- Moving water picks up sediment based on flow speed
- Sediment is deposited when water slows down
- Water evaporates over time

**Process:**
1. Water flows to lowest neighboring cell
2. Flowing water erodes terrain (picks up sediment)
3. Sediment capacity determined by water flow rate
4. Sediment deposits when water slows or evaporates
5. Continuous rain replenishes water supply

### 4. Visual Decay Process
As erosion progresses:
- **Frame 0-100**: Initial smoothing of sharp edges
- **Frame 100-500**: Visible flattening of high-contrast areas
- **Frame 500-1000**: Significant structural degradation
- **Frame 1000+**: Image becomes progressively more abstract
- **Original colors** remain visible, modulated by eroded height

### 5. Visualization Rendering
- **Color mode**: `color = originalColor × heightFactor`
- **Heightmap mode**: Pure grayscale based on elevation
- **Both mode**: Weighted blend of color and heightmap
- Gamma correction applied for better visibility

## Erosion Algorithms Explained

### Thermal Erosion
Based on the **angle of repose** - the maximum slope angle for loose material:
- Material flows from steep slopes to flatten terrain
- Simulates gravity pulling material downslope
- Creates natural talus slopes and smoothing
- Models weathering and slope stability

### Hydraulic Erosion
Simulates the action of water on terrain:
- **Erosion**: Moving water picks up soil/rock
- **Transport**: Water carries sediment downslope
- **Deposition**: Sediment settles when water slows
- Creates realistic drainage patterns and valley formation

Combined, these algorithms produce realistic geological weathering patterns.

## Technical Details

- **Framework**: p5.js for canvas rendering and image processing
- **Data structures**: 2D arrays for heightmap, water level, and sediment
- **Algorithm**: Cellular automata-style neighbor-based updates
- **Performance**: Optimized with pixelDensity(1) for 1:1 mapping
- **Resolution**: Full viewport resolution (performance scales with screen size)

## Performance Considerations

- **Resolution**: Full-screen pixel-by-pixel processing
- **Frame rate**: 30-60fps depending on screen size
- **Memory**: Three 2D arrays (height, water, sediment) at full resolution
- **Iterations**: Default 1 per frame (increase for faster erosion)
- **Optimization**: Set `iterations: 2-3` for faster erosion on powerful hardware

## Artistic Applications

This erosion simulation creates unique visual effects:
- **Time-based degradation** - controlled decay of imagery
- **Organic abstraction** - natural evolution from figurative to abstract
- **Material metaphor** - digital weathering and entropy
- **Temporal sculpture** - images as eroding digital landscapes
- **Data archaeology** - revealing underlying structure through erosion

## Customization Ideas

### Erosion Behavior
- Increase `erosionRate` for faster decay (try 0.5-1.0)
- Adjust `thermalErosion` vs `hydraulicErosion` ratio for different effects
- Modify `slopeThreshold` to control when erosion starts
- Increase `iterations` to accelerate erosion (2-5 for dramatic effect)

### Visual Style
- Try pure `heightmap` mode for topographic visualization
- Adjust gamma in rendering for different contrast
- Modify height factor power (currently 0.7) for darker/lighter results
- Experiment with color blending modes

### Physical Parameters
- Increase `rainRate` for more aggressive hydraulic erosion
- Decrease `evaporationRate` for longer-lasting water effects
- Adjust `sedimentCapacity` to control erosion vs deposition balance

## Known Behaviors

- Images with high contrast erode more dramatically
- Dark areas remain relatively stable (low elevation)
- Bright areas collapse into surroundings
- Edge details soften before interior areas
- Eventually all images trend toward flat, low-contrast fields
- Reset (R) restores original heightmap from source image
