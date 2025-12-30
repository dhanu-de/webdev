import { json } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import * as db from '$lib/db';

// GET /api/storage - List all stored images
// POST /api/storage - Save an image
// DELETE /api/storage?key=lastkey - Delete a specific image

export async function GET() {
	try {
		const records = await db.getAll();
		const stats = await db.getStats();

		return json({
			success: true,
			records,
			stats
		});
	} catch (error) {
		console.error('Storage retrieval error:', error);
		return json(
			{ error: `Failed to retrieve storage: ${error instanceof Error ? error.message : 'Unknown error'}` },
			{ status: 500 }
		);
	}
}

export async function POST(event: RequestEvent) {
	try {
		const body = await event.request.json();
		const { key, imageData, metadata } = body;

		if (!key || !imageData) {
			return json(
				{ error: 'Missing required fields: key, imageData' },
				{ status: 400 }
			);
		}

		await db.set(key, imageData, metadata);

		return json({
			success: true,
			message: 'Image stored successfully',
			key
		});
	} catch (error) {
		console.error('Storage save error:', error);
		return json(
			{ error: `Failed to save image: ${error instanceof Error ? error.message : 'Unknown error'}` },
			{ status: 500 }
		);
	}
}

export async function DELETE(event: RequestEvent) {
	try {
		const url = new URL(event.request.url);
		const key = url.searchParams.get('key');

		if (!key) {
			return json(
				{ error: 'Missing required query parameter: key' },
				{ status: 400 }
			);
		}

		await db.delete_(key);

		return json({
			success: true,
			message: 'Image deleted successfully',
			key
		});
	} catch (error) {
		console.error('Storage delete error:', error);
		return json(
			{ error: `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}` },
			{ status: 500 }
		);
	}
}
