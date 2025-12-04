# Grimdark Pixel Art Transformer

A Node.js script to transform colorful pixel art tilesets into grimdark aesthetic with desaturated, darkened colors and a bleak atmosphere.

## Installation

1. Make sure you have Node.js installed (v14 or higher recommended)

2. Install dependencies:
```bash
npm install
```

## Usage

### Command Line

Transform a single image:
```bash
node grimdark-transform.js input-image.png output-image.png
```

Example:
```bash
node grimdark-transform.js snow-tiles.png snow-tiles-grimdark.png
```

### As a Module

You can also import and use the script in your own Node.js projects:

```javascript
const { makeGrimdark } = require('./grimdark-transform.js');

// Transform an image
await makeGrimdark('input.png', 'output.png');
```

## What It Does

The script applies several transformations to create a grimdark aesthetic:

1. **Color Mapping**: Specific colors are mapped to predefined grimdark palette colors
   - Bright greens → Dead, muddy olive-browns
   - Vibrant blues → Murky, polluted grays
   - Pure whites → Dirty off-whites
   - Bright colors → Muted, desaturated tones

2. **Desaturation**: All colors are pushed 50% toward grayscale

3. **Darkening**: Overall brightness is reduced by 40%

4. **Transparency Preservation**: Alpha channel is maintained for sprites

## Color Palette

The script includes mappings for:
- **Snow biome**: Bright cyans → Dirty gray-blues, icy whites → Harsh grays
- **Plains/Forest**: Vibrant greens → Dead foliage, clean browns → Rotted wood
- **Stone/Paths**: Light grays → Dark, grimy grays
- **Water**: Clear blues → Murky, polluted tones

## Customization

To add or modify color mappings, edit the `colorMap` object in `grimdark-transform.js`:

```javascript
const colorMap = {
  '255,0,0': [100, 20, 20],  // Red -> Dark murky red
  // Add your own mappings here
};
```

Each key is the original RGB color as a string, and the value is the new [R, G, B] array.

## Requirements

- Node.js (v14+)
- sharp library (for image processing)

## Tips

- Works best with 8x8 or 16x16 pixel art tiles
- Preserves exact pixel dimensions and transparency
- Can process entire tilesets at once
- Output is always PNG format with alpha channel

## License

MIT
