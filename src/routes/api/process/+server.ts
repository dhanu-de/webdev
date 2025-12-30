import { json } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';

// Image processing API endpoint
// POST /api/process
// Body: { filter: string, imageData: Uint8Array, width: number, height: number }

export async function POST(event: RequestEvent) {
	const { request } = event;
	try {
		const body = await request.json();
		const { filter, imageData, width, height } = body;

		if (!filter || !imageData || !width || !height) {
			return json(
				{ error: 'Missing required fields: filter, imageData, width, height' },
				{ status: 400 }
			);
		}

		// Convert array back to Uint8ClampedArray for processing
		const pixelArray = new Uint8ClampedArray(imageData);

		// Apply filter based on request
		switch (filter) {
			case 'grayscale':
				applyGrayscale(pixelArray, width, height);
				break;
			case 'blur':
				applyBlur(pixelArray, width, height);
				break;
			case 'edge_detection':
				applyEdgeDetection(pixelArray, width, height);
				break;
			case 'sepia':
				applySepia(pixelArray, width, height);
				break;
			case 'invert':
				applyInvert(pixelArray, width, height);
				break;
			default:
				return json({ error: `Unknown filter: ${filter}` }, { status: 400 });
		}

		return json({
			success: true,
			filter,
			processedData: Array.from(pixelArray),
			timestamp: new Date().toISOString()
		});
	} catch (error) {
		console.error('Image processing error:', error);
		return json(
			{ error: `Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
			{ status: 500 }
		);
	}
};

// Filter implementations
function applyGrayscale(data: Uint8ClampedArray, width: number, height: number) {
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];
		const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

		data[i] = gray;
		data[i + 1] = gray;
		data[i + 2] = gray;
		// data[i + 3] remains unchanged (alpha)
	}
}

function applySepia(data: Uint8ClampedArray, width: number, height: number) {
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];

		data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
		data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
		data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
	}
}

function applyInvert(data: Uint8ClampedArray, width: number, height: number) {
	for (let i = 0; i < data.length; i += 4) {
		data[i] = 255 - data[i];
		data[i + 1] = 255 - data[i + 1];
		data[i + 2] = 255 - data[i + 2];
	}
}

function applyBlur(data: Uint8ClampedArray, width: number, height: number) {
	// Simple box blur implementation
	const tempData = new Uint8ClampedArray(data);
	const radius = 2;

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let r = 0,
				g = 0,
				b = 0,
				count = 0;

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
			data[idx] = r / count;
			data[idx + 1] = g / count;
			data[idx + 2] = b / count;
		}
	}
}

function applyEdgeDetection(data: Uint8ClampedArray, width: number, height: number) {
	// Sobel edge detection (simplified)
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
			const value = Math.min(255, edge);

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
