const sharp = require('sharp');

// Color mapping for grimdark transformation
const colorMap = {
    // Snow biome colors
    '139,231,247': [95, 110, 125], // Lightest snow
    '115,206,231': [75, 90, 105], // Light snow
    '82,174,214': [60, 75, 90], // Medium snow
    '66,66,132': [35, 35, 60], // Dark purple-blue
    '49,49,99': [25, 25, 45], // Darker purple-blue
    '33,33,66': [18, 18, 35], // Very dark
    '255,255,255': [180, 185, 190], // Dirty white
    '231,247,247': [160, 170, 175], // Off-white
    '198,239,247': [110, 125, 135], // Light blue accents
    '173,222,239': [90, 105, 115], // Medium blue accents

    // Plains/Forest biome colors
    '0,255,0': [65, 75, 50], // Bright green -> muddy olive
    '0,228,0': [55, 65, 45], // Medium green -> darker muddy
    '0,200,0': [48, 58, 40], // Darker green
    '115,206,0': [70, 80, 55], // Light lime green
    '140,255,0': [75, 85, 60], // Very light green
    '0,180,0': [45, 55, 38], // Tree green -> dead green
    '0,150,0': [40, 48, 35], // Darker tree
    '0,120,0': [35, 42, 30], // Dark tree
    '49,132,49': [40, 55, 45], // Dark dead green
    '66,165,66': [50, 65, 55], // Medium dead green
    '82,198,82': [60, 75, 65], // Light dead green

    // Browns (dirt, tree trunks)
    '150,100,50': [60, 45, 30], // Light brown -> dark mud
    '180,120,60': [70, 52, 35], // Medium brown
    '120,80,40': [50, 38, 25], // Dark brown
    '100,70,35': [42, 35, 22], // Very dark brown
    '139,90,43': [58, 43, 28], // Wood brown -> rotted
    '115,82,33': [50, 40, 30], // Tree trunk dark brown
    '132,99,49': [60, 48, 35], // Tree trunk medium brown

    // Grays (stone, paths)
    '180,180,180': [80, 80, 80], // Light gray
    '150,150,150': [65, 65, 65], // Medium gray
    '120,120,120': [50, 50, 50], // Dark gray
    '100,100,100': [40, 40, 40], // Very dark gray
    '200,200,200': [90, 90, 90], // Very light gray
    '60,60,60': [30, 30, 30], // Dark
    '40,40,40': [20, 20, 20], // Very dark
    '80,80,80': [40, 40, 40], // Medium dark

    // Blues (water)
    '0,100,255': [35, 55, 75], // Bright blue -> murky
    '0,120,255': [40, 60, 80], // Medium blue
    '0,150,255': [45, 65, 85], // Light blue
    '66,165,231': [50, 70, 85], // Cyan blue
    '49,132,198': [40, 70, 95], // Ice blue
    '66,165,231': [50, 85, 110], // Ice cyan
    '99,198,247': [70, 105, 130], // Light ice
};

// Transform a single pixel color to grimdark
function transformColor(r, g, b, a) {
    // Skip transparent pixels
    if (a === 0) {
        return [r, g, b, a];
    }

    // Check for exact match in color map
    const key = `${r},${g},${b}`;
    if (colorMap[key]) {
        return [...colorMap[key], a];
    }

    // Apply generic grimdark transformation
    // Calculate gray value
    const gray = Math.floor((r + g + b) / 3);

    // Desaturate - move 50% toward gray
    r = Math.floor(r * 0.5 + gray * 0.5);
    g = Math.floor(g * 0.5 + gray * 0.5);
    b = Math.floor(b * 0.5 + gray * 0.5);

    // Darken - reduce brightness by 40%
    r = Math.floor(r * 0.6);
    g = Math.floor(g * 0.6);
    b = Math.floor(b * 0.6);

    // Clamp values
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    return [r, g, b, a];
}

// Main transformation function
async function makeGrimdark(inputPath, outputPath) {
    try {
        // Read the image
        const image = sharp(inputPath);
        const metadata = await image.metadata();

        // Get raw pixel data
        const { data, info } = await image
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });

        // Transform each pixel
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

        // Create new image from transformed data
        await sharp(transformedData, {
            raw: {
                width: info.width,
                height: info.height,
                channels: 4,
            },
        })
            .png()
            .toFile(outputPath);

        console.log(`✓ Grimdark transformation complete!`);
        console.log(`  Input: ${inputPath}`);
        console.log(`  Output: ${outputPath}`);
        console.log(`\nTransformations applied:`);
        console.log(`  - Desaturated colors (50% toward grayscale)`);
        console.log(`  - Darkened overall brightness (40% reduction)`);
        console.log(`  - Mapped specific colors to grimdark palette`);
        console.log(`  - Preserved transparency`);
    } catch (error) {
        console.error('Error processing image:', error.message);
        throw error;
    }
}

// CLI usage
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length < 2) {
        console.log(
            'Usage: node grimdark-transform.js <input-image> <output-image>',
        );
        console.log(
            'Example: node grimdark-transform.js tiles.png tiles-grimdark.png',
        );
        process.exit(1);
    }

    const [inputPath, outputPath] = args;

    makeGrimdark(inputPath, outputPath)
        .then(() => {
            console.log('\n✓ Done!');
        })
        .catch(error => {
            console.error('\n✗ Failed:', error.message);
            process.exit(1);
        });
}

// Export for use as a module
module.exports = { makeGrimdark, transformColor };
