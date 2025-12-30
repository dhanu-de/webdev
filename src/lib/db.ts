/**
 * IndexedDB utility for storing and retrieving processed images
 * This enables offline access and caching of processed images
 */

const DB_NAME = 'ImageForgeDB';
const DB_VERSION = 1;
const STORE_NAME = 'processed_images';

interface ImageRecord {
	id?: string;
	key: string;
	imageData: string; // Base64 encoded image
	filter?: string;
	timestamp: number;
	metadata?: Record<string, unknown>;
}

let db: IDBDatabase | null = null;

/**
 * Initialize IndexedDB connection
 */
export async function initDB(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => {
			db = request.result;
			resolve(db);
		};

		request.onupgradeneeded = (event) => {
			const database = (event.target as IDBOpenDBRequest).result;
			if (!database.objectStoreNames.contains(STORE_NAME)) {
				const store = database.createObjectStore(STORE_NAME, { keyPath: 'key' });
				store.createIndex('timestamp', 'timestamp', { unique: false });
			}
		};
	});
}

/**
 * Store a processed image
 */
export async function set(key: string, imageData: string, metadata?: Record<string, unknown>): Promise<void> {
	const database = db || (await initDB());

	return new Promise((resolve, reject) => {
		const transaction = database.transaction([STORE_NAME], 'readwrite');
		const store = transaction.objectStore(STORE_NAME);

		const record: ImageRecord = {
			key,
			imageData,
			timestamp: Date.now(),
			metadata
		};

		const request = store.put(record);
		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve();
	});
}

/**
 * Retrieve a processed image
 */
export async function get(key: string): Promise<ImageRecord | null> {
	const database = db || (await initDB());

	return new Promise((resolve, reject) => {
		const transaction = database.transaction([STORE_NAME], 'readonly');
		const store = transaction.objectStore(STORE_NAME);
		const request = store.get(key);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result || null);
	});
}

/**
 * Delete a stored image
 */
export async function delete_(key: string): Promise<void> {
	const database = db || (await initDB());

	return new Promise((resolve, reject) => {
		const transaction = database.transaction([STORE_NAME], 'readwrite');
		const store = transaction.objectStore(STORE_NAME);
		const request = store.delete(key);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve();
	});
}

/**
 * Get all stored images
 */
export async function getAll(): Promise<ImageRecord[]> {
	const database = db || (await initDB());

	return new Promise((resolve, reject) => {
		const transaction = database.transaction([STORE_NAME], 'readonly');
		const store = transaction.objectStore(STORE_NAME);
		const request = store.getAll();

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result);
	});
}

/**
 * Clear all stored images
 */
export async function clear(): Promise<void> {
	const database = db || (await initDB());

	return new Promise((resolve, reject) => {
		const transaction = database.transaction([STORE_NAME], 'readwrite');
		const store = transaction.objectStore(STORE_NAME);
		const request = store.clear();

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve();
	});
}

/**
 * Get storage statistics
 */
export async function getStats(): Promise<{ count: number; lastModified: number }> {
	const records = await getAll();
	return {
		count: records.length,
		lastModified: records.length > 0 ? Math.max(...records.map(r => r.timestamp)) : 0
	};
}
