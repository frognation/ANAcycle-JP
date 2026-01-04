# Claude Code Sessions - Image Cellular Automaton

## Session 1: Initial Creation (Dec 28, 2024)

### Objective
Create a 2D cellular automaton that converts images into evolving grid patterns. Initialize cell states from image brightness, apply custom totalistic rules, and preserve visual resemblance initially while becoming abstract over time.

### Implementation

**Core Features:**
- Custom totalistic automaton rule (not Conway's Life)
- Birth: 3-4 alive neighbors → cell becomes alive
- Survival: 2-5 alive neighbors → cell stays alive
- Cell age tracking (0-50) for temporal coloring
- Decaying image influence (30% → 0% over time)

### Key Technical Challenges & Solutions

#### 1. Image Switching Broken
**Problem:** First image worked perfectly, but subsequent images showed no recognizable patterns or were completely black.

**Root Causes:**
- `nextGrid` wasn't being initialized when switching images (only `currentGrid` was set)
- Carried over stale cell states from previous image
- Update timer not reset between images

**Solution:**
- Initialize both `currentGrid` and `nextGrid` from each new image
- Reset `lastUpdateTime` to 0 when switching
- Added image load verification checks

#### 2. Adaptive Threshold Required
**Problem:** Image 1 had 0 alive cells (completely black), Image 2-3 had <1% alive cells. Different images have vastly different brightness ranges.

**Diagnosis:** Fixed threshold of 0.5 brightness didn't work for dark images.

**Solution - Adaptive Threshold System:**
```javascript
// Two-pass algorithm:
// Pass 1: Collect all brightness values
// Pass 2: Calculate median, set threshold to 90% of median

medianBrightness = brightnessValues[middle];
adaptiveThreshold = medianBrightness * 0.9;
```

This ensures ~40-50% alive cells regardless of image brightness.

#### 3. Coordinate Mapping Bug
**Problem:** After adaptive threshold fix, images still didn't resemble originals. Patterns appeared only at top/bottom edges of viewport.

**Root Cause:** Complex offset calculations when mapping grid cells to image pixels. Offscreen canvas was sized to image dimensions (variable), causing misalignment when offsetX was negative or when image aspect didn't match viewport.

**Solution - 1:1 Viewport Mapping:**
```javascript
// Old (broken):
offCanvas.width = drawWidth;  // Image size, variable
x = col * cellSize - offsetX;  // Complex offset math
i = (y * drawWidth + x) * 4;   // Wrong stride

// New (fixed):
offCanvas.width = canvas.width;  // Viewport size, consistent
offCtx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
x = col * cellSize;  // Direct mapping, no offset
i = (y * canvas.width + x) * 4;  // Correct stride
```

Draw image centered on viewport-sized canvas, sample pixels directly with simple coordinates.

#### 4. Resolution Enhancement
**Change:** Reduced `cellSize` from 4px to 2px for 4x more cells and finer detail.

### Final Configuration

```javascript
CONFIG = {
  cellSize: 2,              // 2x2 pixel cells
  birthMin: 3, birthMax: 4, // Custom birth rule
  survivalMin: 2, survivalMax: 5,  // Custom survival rule
  updateSpeed: 100,         // 100ms between updates
  decayRate: 0.98,          // Image influence fades 2% per update
  imageInfluenceStrength: 0.3,  // 30% initial bias
  maxAge: 50                // Age-based coloring range
}
```

### Key Parameters to Adjust

- **`cellSize`** (1-4): Lower = more detail, higher performance cost
- **`birthMin/birthMax`** (0-8): Different values create different pattern types
- **`survivalMin/survivalMax`** (0-8): Affects pattern stability
- **`updateSpeed`** (50-500): Lower = faster evolution
- **`decayRate`** (0.95-0.99): How quickly image influence fades
- **`imageInfluenceStrength`** (0.1-0.5): Initial image resemblance strength

### Evolution Stages

1. **Early (influence = 30%)**: Recognizable image with cellular texture
2. **Mid (influence = 10-5%)**: Image structure + emerging rule-driven patterns
3. **Late (influence < 2%)**: Pure abstract cellular automaton based on age coloring

### Architecture Notes

- **Moore neighborhood** (8 neighbors) for totalistic rule counting
- **Adaptive threshold** calculated per-image from median brightness
- **Dual-grid system** (current/next) prevents read-write conflicts
- **Probabilistic image influence** decreases exponentially over time
- **Grid wraps at edges** (toroidal topology) for continuous patterns
- **Age-based coloring** creates temporal depth (older cells → darker)
