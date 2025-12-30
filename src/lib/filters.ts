/**
 * Image processing filters module
 * Pure JavaScript implementations for testing and as fallbacks
 */

export function applyGrayscale(data: Uint8ClampedArray, width: number, height: number): void {
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        // ITU-R BT.601 luminosity formula
        const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
        // data[i + 3] (alpha) remains unchanged
    }
}

export function applySepia(data: Uint8ClampedArray, width: number, height: number): void {
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        data[i] = Math.min(255, Math.round(r * 0.393 + g * 0.769 + b * 0.189));
        data[i + 1] = Math.min(255, Math.round(r * 0.349 + g * 0.686 + b * 0.168));
        data[i + 2] = Math.min(255, Math.round(r * 0.272 + g * 0.534 + b * 0.131));
    }
}

export function applyInvert(data: Uint8ClampedArray, width: number, height: number): void {
    for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
        // data[i + 3] (alpha) remains unchanged
    }
}

export function applyBlur(data: Uint8ClampedArray, width: number, height: number): void {
    const tempData = new Uint8ClampedArray(data);
    const radius = 2;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0, count = 0;

            for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                    const nx = Math.max(0, Math.min(width - 1, x + dx));
                    const ny = Math.max(0, Math.min(height - 1, y + dy));
                    const idx = (ny * width + nx) * 4;

                    r += tempData[idx];
                    g += tempData[idx + 1];
                    b += tempData[idx + 2];
                    count++;
                }
            }

            const idx = (y * width + x) * 4;
            data[idx] = Math.round(r / count);
            data[idx + 1] = Math.round(g / count);
            data[idx + 2] = Math.round(b / count);
        }
    }
}

export function applyEdgeDetection(data: Uint8ClampedArray, width: number, height: number): void {
    const tempData = new Uint8ClampedArray(data);

    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const idx = (y * width + x) * 4;

            // Get surrounding pixels
            const tl = getPixelBrightness(tempData, x - 1, y - 1, width);
            const t = getPixelBrightness(tempData, x, y - 1, width);
            const tr = getPixelBrightness(tempData, x + 1, y - 1, width);
            const l = getPixelBrightness(tempData, x - 1, y, width);
            const r = getPixelBrightness(tempData, x + 1, y, width);
            const bl = getPixelBrightness(tempData, x - 1, y + 1, width);
            const b = getPixelBrightness(tempData, x, y + 1, width);
            const br = getPixelBrightness(tempData, x + 1, y + 1, width);

            // Sobel operator
            const gx = -tl + tr - 2 * l + 2 * r - bl + br;
            const gy = -tl - 2 * t - tr + bl + 2 * b + br;
            const edge = Math.sqrt(gx * gx + gy * gy);
            const value = Math.min(255, Math.round(edge));

            data[idx] = value;
            data[idx + 1] = value;
            data[idx + 2] = value;
        }
    }
}

function getPixelBrightness(data: Uint8ClampedArray, x: number, y: number, width: number): number {
    const idx = (y * width + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r * 0.299 + g * 0.587 + b * 0.114;
}

/**
 * Apply a filter to image data
 * @param filter Filter name
 * @param data Image data buffer
 * @param width Image width
 * @param height Image height
 */
export function applyFilter(
    filter: string,
    data: Uint8ClampedArray,
    width: number,
    height: number
): void {
    switch (filter) {
        case 'grayscale':
            applyGrayscale(data, width, height);
            break;
        case 'sepia':
            applySepia(data, width, height);
            break;
        case 'invert':
            applyInvert(data, width, height);
            break;
        case 'blur':
            applyBlur(data, width, height);
            break;
        case 'edge_detection':
            applyEdgeDetection(data, width, height);
            break;
        default:
            throw new Error(`Unknown filter: ${filter}`);
    }
}
