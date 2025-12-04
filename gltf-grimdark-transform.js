const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

// ============================================================================
// GRIMDARK COLOR TRANSFORMATION
// ============================================================================

// Enhanced color mapping for farm/nature themes
const colorMap = {
  // Vibrant greens -> Dead/dying vegetation
  '0,255,0': [50, 60, 40],
  '0,228,0': [45, 55, 38],
  '0,200,0': [40, 50, 35],
  '34,177,76': [40, 50, 40],
  '127,219,127': [55, 65, 50],
  '181,230,29': [60, 70, 48],
  
  // Browns (dirt, wood) -> Darker, muddier
  '150,100,50': [55, 40, 28],
  '180,120,60': [65, 48, 32],
  '139,69,19': [50, 35, 22],
  '160,82,45': [58, 40, 26],
  '205,133,63': [70, 50, 35],
  '222,184,135': [75, 60, 45],
  
  // Reds (roofs, crops) -> Faded, muted reds
  '255,0,0': [80, 25, 25],
  '220,20,60': [70, 22, 28],
  '178,34,34': [60, 25, 25],
  '255,99,71': [85, 35, 30],
  
  // Yellows/Golds (crops, hay) -> Faded, dried
  '255,255,0': [90, 85, 50],
  '255,215,0': [85, 75, 45],
  '255,239,204': [95, 90, 70],
  '255,228,181': [90, 85, 65],
  
  // Grays (stone, metal) -> Darker, grimier
  '192,192,192': [70, 70, 70],
  '128,128,128': [50, 50, 50],
  '169,169,169': [65, 65, 65],
  '211,211,211': [80, 80, 80],
  
  // Whites -> Dirty off-white
  '255,255,255': [160, 160, 155],
  '245,245,245': [150, 150, 145],
  '240,248,255': [145, 145, 140],
};

function transformColor(r, g, b, a) {
  // Skip transparent pixels
  if (a === 0) {
    return [r, g, b, a];
  }
  
  // Check for exact match
  const key = `${r},${g},${b}`;
  if (colorMap[key]) {
    return [...colorMap[key], a];
  }
  
  // Apply grimdark transformation
  const gray = Math.floor((r + g + b) / 3);
  
  // Heavy desaturation (60% toward gray) - more than regular pixel art
  r = Math.floor(r * 0.4 + gray * 0.6);
  g = Math.floor(g * 0.4 + gray * 0.6);
  b = Math.floor(b * 0.4 + gray * 0.6);
  
  // Significant darkening (50% reduction)
  r = Math.floor(r * 0.5);
  g = Math.floor(g * 0.5);
  b = Math.floor(b * 0.5);
  
  // Add slight brown tint for grimdark (post-apocalyptic dust)
  r = Math.min(255, Math.floor(r * 1.05));
  b = Math.min(255, Math.floor(b * 0.95));
  
  // Clamp values
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  
  return [r, g, b, a];
}

async function transformTexture(inputPath, outputPath) {
  console.log(`  Processing: ${path.basename(inputPath)}`);
  
  const image = sharp(inputPath);
  const metadata = await image.metadata();
  
  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  
  const transformedData = Buffer.alloc(data.length);
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    
    const [newR, newG, newB, newA] = transformColor(r, g, b, a);
    
    transformedData[i] = newR;
    transformedData[i + 1] = newG;
    transformedData[i + 2] = newB;
    transformedData[i + 3] = newA;
  }
  
  await sharp(transformedData, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4
    }
  })
  .png()
  .toFile(outputPath);
  
  console.log(`    ✓ Saved: ${path.basename(outputPath)}`);
}

// ============================================================================
// GLTF MATERIAL MODIFICATION
// ============================================================================

function adjustMaterialsForGrimdark(gltfData) {
  if (!gltfData.materials) {
    console.log('  No materials found in GLTF');
    return;
  }
  
  console.log(`  Adjusting ${gltfData.materials.length} materials...`);
  
  gltfData.materials.forEach((material, index) => {
    // Store original for reference
    const originalName = material.name || `Material_${index}`;
    
    // Adjust PBR metallic roughness
    if (material.pbrMetallicRoughness) {
      const pbr = material.pbrMetallicRoughness;
      
      // Darken base color (if present)
      if (pbr.baseColorFactor) {
        pbr.baseColorFactor[0] *= 0.6; // Red
        pbr.baseColorFactor[1] *= 0.6; // Green
        pbr.baseColorFactor[2] *= 0.6; // Blue
        // Keep alpha the same
      }
      
      // Reduce metallic factor (less shiny)
      if (pbr.metallicFactor !== undefined) {
        pbr.metallicFactor *= 0.3;
      } else {
        pbr.metallicFactor = 0.1;
      }
      
      // Increase roughness (more matte, weathered look)
      if (pbr.roughnessFactor !== undefined) {
        pbr.roughnessFactor = Math.min(1.0, pbr.roughnessFactor * 1.5 + 0.3);
      } else {
        pbr.roughnessFactor = 0.9;
      }
    }
    
    // Remove or darken emissive colors (no glowing in grimdark)
    if (material.emissiveFactor) {
      material.emissiveFactor = [0, 0, 0];
    }
    
    // Adjust alpha mode if needed (grimdark can use more transparency for decay)
    // Keep existing alpha mode but we could change to BLEND for weathering effects
    
    console.log(`    ✓ ${originalName}: roughness increased, metalness reduced`);
  });
}

function updateTextureReferences(gltfData, suffix = '_grimdark') {
  if (!gltfData.images) {
    return;
  }
  
  console.log(`  Updating ${gltfData.images.length} texture references...`);
  
  gltfData.images.forEach((image, index) => {
    if (image.uri) {
      const ext = path.extname(image.uri);
      const base = path.basename(image.uri, ext);
      image.uri = `${base}${suffix}${ext}`;
      console.log(`    ✓ ${image.uri}`);
    }
  });
}

// ============================================================================
// MAIN TRANSFORMATION FUNCTION
// ============================================================================

async function transformGLTFToGrimdark(gltfPath, options = {}) {
  const {
    outputSuffix = '_grimdark',
    adjustMaterials = true,
    updateTextureRefs = true,
    transformTextures = true
  } = options;
  
  console.log('='.repeat(70));
  console.log('GRIMDARK GLTF TRANSFORMATION');
  console.log('='.repeat(70));
  
  const dir = path.dirname(gltfPath);
  const gltfExt = path.extname(gltfPath);
  const gltfBase = path.basename(gltfPath, gltfExt);
  const outputGltfPath = path.join(dir, `${gltfBase}${outputSuffix}${gltfExt}`);
  
  // Read GLTF file
  console.log(`\n1. Reading GLTF file: ${path.basename(gltfPath)}`);
  const gltfContent = await fs.readFile(gltfPath, 'utf8');
  const gltfData = JSON.parse(gltfContent);
  
  // Transform textures
  if (transformTextures && gltfData.images) {
    console.log(`\n2. Transforming ${gltfData.images.length} texture(s):`);
    
    for (const image of gltfData.images) {
      if (image.uri && !image.uri.startsWith('data:')) {
        const texturePath = path.join(dir, image.uri);
        const textureExt = path.extname(image.uri);
        const textureBase = path.basename(image.uri, textureExt);
        const outputTexturePath = path.join(dir, `${textureBase}${outputSuffix}${textureExt}`);
        
        try {
          await transformTexture(texturePath, outputTexturePath);
        } catch (error) {
          console.log(`    ✗ Error processing ${image.uri}: ${error.message}`);
        }
      }
    }
  }
  
  // Adjust materials
  if (adjustMaterials) {
    console.log('\n3. Adjusting materials for grimdark aesthetic:');
    adjustMaterialsForGrimdark(gltfData);
  }
  
  // Update texture references in GLTF
  if (updateTextureRefs) {
    console.log('\n4. Updating texture references in GLTF:');
    updateTextureReferences(gltfData, outputSuffix);
  }
  
  // Save modified GLTF
  console.log(`\n5. Saving modified GLTF: ${path.basename(outputGltfPath)}`);
  await fs.writeFile(outputGltfPath, JSON.stringify(gltfData, null, 2));
  
  console.log('\n' + '='.repeat(70));
  console.log('✓ TRANSFORMATION COMPLETE');
  console.log('='.repeat(70));
  console.log(`\nOutput files:`);
  console.log(`  - GLTF: ${path.basename(outputGltfPath)}`);
  if (gltfData.images) {
    gltfData.images.forEach(img => {
      if (img.uri) {
        console.log(`  - Texture: ${img.uri}`);
      }
    });
  }
  console.log('\nChanges applied:');
  console.log('  • Textures: Desaturated 60%, darkened 50%, added dust tint');
  console.log('  • Materials: Increased roughness, reduced metalness');
  console.log('  • Colors: Vibrant greens → dead browns, bright colors → muted tones');
  console.log('  • Overall: Bleak, weathered, post-apocalyptic appearance');
}

// ============================================================================
// CLI INTERFACE
// ============================================================================

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 1) {
    console.log('Usage: node gltf-grimdark-transform.js <gltf-file> [options]');
    console.log('');
    console.log('Options:');
    console.log('  --suffix <string>        Output file suffix (default: "_grimdark")');
    console.log('  --no-materials          Skip material adjustments');
    console.log('  --no-texture-refs       Skip updating texture references');
    console.log('  --no-transform-textures Skip texture transformation');
    console.log('');
    console.log('Examples:');
    console.log('  node gltf-grimdark-transform.js Farm_modular.gltf');
    console.log('  node gltf-grimdark-transform.js model.gltf --suffix _dark');
    process.exit(1);
  }
  
  const gltfPath = args[0];
  const options = {
    outputSuffix: '_grimdark',
    adjustMaterials: true,
    updateTextureRefs: true,
    transformTextures: true
  };
  
  // Parse options
  for (let i = 1; i < args.length; i++) {
    switch (args[i]) {
      case '--suffix':
        options.outputSuffix = args[++i];
        break;
      case '--no-materials':
        options.adjustMaterials = false;
        break;
      case '--no-texture-refs':
        options.updateTextureRefs = false;
        break;
      case '--no-transform-textures':
        options.transformTextures = false;
        break;
    }
  }
  
  try {
    await transformGLTFToGrimdark(gltfPath, options);
  } catch (error) {
    console.error('\n✗ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { transformGLTFToGrimdark, transformTexture, transformColor };
