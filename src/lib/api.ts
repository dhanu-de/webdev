/**
 * API service for interacting with the backend
 * Handles image processing, storage, and other API calls
 */

export interface ProcessResponse {
	success: boolean;
	filter: string;
	processedData: number[];
	timestamp: string;
	error?: string;
}

export interface StorageResponse {
	success: boolean;
	message?: string;
	records?: Array<{ key: string; imageData: string; timestamp: number }>;
	stats?: { count: number; lastModified: number };
	error?: string;
}

/**
 * Send image to backend for processing
 */
export async function processImage(
	filter: string,
	imageData: Uint8ClampedArray,
	width: number,
	height: number
): Promise<ProcessResponse> {
	try {
		const response = await fetch('/api/process', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				filter,
				imageData: Array.from(imageData),
				width,
				height
			})
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || `HTTP ${response.status}`);
		}

		return await response.json();
	} catch (error) {
		console.error('Image processing API error:', error);
		throw error;
	}
}

/**
 * Save processed image to storage
 */
export async function saveImage(
	key: string,
	imageData: string,
	metadata?: Record<string, unknown>
): Promise<StorageResponse> {
	try {
		const response = await fetch('/api/storage', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ key, imageData, metadata })
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || `HTTP ${response.status}`);
		}

		return await response.json();
	} catch (error) {
		console.error('Storage API error:', error);
		throw error;
	}
}

/**
 * Retrieve all stored images
 */
export async function getAllImages(): Promise<StorageResponse> {
	try {
		const response = await fetch('/api/storage');

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || `HTTP ${response.status}`);
		}

		return await response.json();
	} catch (error) {
		console.error('Storage retrieval API error:', error);
		throw error;
	}
}

/**
 * Delete a stored image
 */
export async function deleteImage(key: string): Promise<StorageResponse> {
	try {
		const response = await fetch(`/api/storage?key=${encodeURIComponent(key)}`, {
			method: 'DELETE'
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || `HTTP ${response.status}`);
		}

		return await response.json();
	} catch (error) {
		console.error('Storage deletion API error:', error);
		throw error;
	}
}

/**
 * Check if a filter is available
 */
export function isFilterAvailable(filter: string): boolean {
	const availableFilters = ['grayscale', 'blur', 'edge_detection', 'sepia', 'invert'];
	return availableFilters.includes(filter);
}
