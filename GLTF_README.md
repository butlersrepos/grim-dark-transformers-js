# GLTF Grimdark Transformer

A comprehensive Node.js tool to transform GLTF 3D models and their textures into a grimdark aesthetic. Perfect for converting colorful game assets into bleak, post-apocalyptic, or dark fantasy versions.

## What It Does

This script transforms both the **textures** (PNG/JPG files) and **material properties** in GLTF files to create a grimdark aesthetic:

### Texture Transformations
- **Heavy desaturation**: 60% shift toward grayscale
- **Significant darkening**: 50% brightness reduction
- **Dust tint**: Adds slight brown/dust coloring for post-apocalyptic feel
- **Color mapping**: Specific colors get targeted transformations:
  - Vibrant greens → Dead, muddy olive-browns
  - Bright reds → Faded, muted crimson
  - Yellows/golds → Dried, weathered tones
  - Clean whites → Dirty off-whites
  - Blues → Muted, polluted tones

### Material Property Adjustments
- **Roughness**: Increased 50% + 0.3 base (weathered, matte surfaces)
- **Metalness**: Reduced 70% (less shiny, more corroded)
- **Emissive**: Removed (no glowing elements)
- **Base color**: Darkened 40% (if using color factors)

## Installation

1. Make sure you have Node.js installed (v14 or higher)

2. Install dependencies:
```bash
npm install
```

## Usage

### Basic Usage

Transform a GLTF model and all its textures:

```bash
node gltf-grimdark-transform.js model.gltf
```

This will create:
- `model_grimdark.gltf` (modified model)
- `texture_grimdark.png` (for each texture file)

### Options

```bash
node gltf-grimdark-transform.js <gltf-file> [options]

Options:
  --suffix <string>        Output file suffix (default: "_grimdark")
  --no-materials          Skip material property adjustments
  --no-texture-refs       Skip updating texture references in GLTF
  --no-transform-textures Skip texture transformation (only modify GLTF)
```

### Examples

```bash
# Basic transformation
node gltf-grimdark-transform.js Farm_modular.gltf

# Use custom suffix
node gltf-grimdark-transform.js model.gltf --suffix _dark

# Only transform textures, don't modify materials
node gltf-grimdark-transform.js model.gltf --no-materials

# Only modify GLTF materials, don't transform textures
node gltf-grimdark-transform.js model.gltf --no-transform-textures
```

## How It Works

### Step 1: Read GLTF File
Parses the GLTF JSON to find materials and texture references.

### Step 2: Transform Textures
For each texture image referenced:
- Loads the PNG/JPG file
- Applies pixel-by-pixel color transformation
- Saves as new file with suffix

### Step 3: Adjust Materials
Modifies PBR material properties:
- Increases roughness for weathered look
- Decreases metalness for corroded appearance
- Removes emissive glow
- Darkens base colors

### Step 4: Update References
Updates the GLTF file to point to the new texture files.

### Step 5: Save
Writes out the modified GLTF file.

## File Structure

Your files should be organized like:
```
your-project/
├── model.gltf           (main 3D model file)
├── texture1.png         (texture file)
├── texture2.png         (texture file)
└── ...
```

After running the script:
```
your-project/
├── model.gltf
├── model_grimdark.gltf  ✨ (new)
├── texture1.png
├── texture1_grimdark.png ✨ (new)
├── texture2.png
└── texture2_grimdark.png ✨ (new)
```

## Understanding GLTF Files

**GLTF (GL Transmission Format)** is a 3D model format that contains:

- **Geometry**: The 3D shape (vertices, faces)
- **Materials**: How surfaces look (color, roughness, metalness)
- **Textures**: Images that wrap around the 3D model
- **Animations**: Movement data (optional)

The `.gltf` file is JSON text that references separate `.png` or `.jpg` texture files.

**GLB** is a binary version (all-in-one file). This script currently works with `.gltf` files.

## Customization

### Adding Custom Color Mappings

Edit the `colorMap` object in `gltf-grimdark-transform.js`:

```javascript
const colorMap = {
  // Format: 'R,G,B': [newR, newG, newB]
  '255,0,0': [80, 25, 25],  // Bright red → Dark muted red
  '0,255,0': [50, 60, 40],  // Bright green → Dead olive
  // Add your own...
};
```

### Adjusting Transformation Intensity

In the `transformColor` function, adjust these values:

```javascript
// Desaturation (0.4 = 40% original, 0.6 = 60% gray)
r = Math.floor(r * 0.4 + gray * 0.6);

// Darkening (0.5 = 50% brightness)
r = Math.floor(r * 0.5);

// Dust tint
r = Math.floor(r * 1.05); // Slight red increase
b = Math.floor(b * 0.95); // Slight blue decrease
```

### Material Adjustments

In the `adjustMaterialsForGrimdark` function:

```javascript
// Reduce metalness (0.3 = keep 30% of original)
pbr.metallicFactor *= 0.3;

// Increase roughness
pbr.roughnessFactor = Math.min(1.0, pbr.roughnessFactor * 1.5 + 0.3);
```

## Use as a Module

You can import and use in your own Node.js scripts:

```javascript
const { transformGLTFToGrimdark } = require('./gltf-grimdark-transform.js');

async function convert() {
  await transformGLTFToGrimdark('model.gltf', {
    outputSuffix: '_dark',
    adjustMaterials: true,
    updateTextureRefs: true,
    transformTextures: true
  });
}

convert();
```

## Tips

- **Backup your originals**: The script creates new files, but always keep backups
- **Test in 3D viewer**: Load the grimdark GLTF in a viewer like [gltf-viewer.donmccurdy.com](https://gltf-viewer.donmccurdy.com/)
- **Iterate**: Adjust color mappings and transformation values to taste
- **Game engines**: Import the grimdark GLTF into Unity, Unreal, Three.js, etc.
- **GLB support**: To convert between GLTF and GLB, use [gltf-pipeline](https://github.com/CesiumGS/gltf-pipeline)

## Troubleshooting

**Error: "Cannot find module 'sharp'"**
- Run `npm install` to install dependencies

**Textures not updating in 3D viewer**
- Clear your browser cache
- Make sure texture files are in the same directory as the GLTF

**Colors look too dark**
- Adjust the darkening multiplier in `transformColor` (increase from 0.5)

**Want more saturation**
- Reduce the desaturation amount (increase from 0.4 toward 1.0)

## Requirements

- Node.js v14 or higher
- Sharp library (for image processing)

## License

MIT

---

## Example Results

**Before (Farm scene):**
- Vibrant green crops
- Bright red barn roofs
- Clean wooden fences
- Fresh dirt paths

**After (Grimdark Farm):**
- Dead, brown withered crops
- Faded, weathered barn roofs
- Rotted, dark wooden fences
- Muddy, grim dirt paths

Perfect for post-apocalyptic, dark fantasy, or horror game settings!
