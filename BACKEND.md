# ImageForge Backend Documentation

## Overview

The ImageForge backend is built with **SvelteKit**, providing a modern, full-stack TypeScript application with the following capabilities:

- **Image Processing API**: Server-side filter processing
- **Storage API**: IndexedDB-backed image storage and retrieval
- **Service Worker**: PWA support with offline functionality
- **Health Check**: API status monitoring

## Architecture

```
src/
├── routes/
│   ├── +page.svelte              # Main frontend (original)
│   ├── +page-backend.svelte       # Frontend using backend APIs
│   └── api/
│       ├── process/               # Image processing endpoint
│       ├── storage/               # Image storage endpoint
│       └── health/                # Health check endpoint
├── lib/
│   ├── api.ts                    # Frontend API client
│   ├── db.ts                     # IndexedDB utilities
│   └── index.ts
├── service-worker.ts            # PWA service worker
└── app.html
```

## API Endpoints

### 1. Health Check
**GET** `/api/health`

Check if the API is running.

**Response:**
```json
{
  "status": "ok",
  "message": "ImageForge API is running",
  "version": "1.0.0",
  "endpoints": { ... }
}
```

### 2. Image Processing
**POST** `/api/process`

Process an image with a specific filter.

**Request Body:**
```json
{
  "filter": "grayscale|blur|edge_detection|sepia|invert",
  "imageData": [255, 0, 128, 255, ...],
  "width": 1920,
  "height": 1080
}
```

**Response:**
```json
{
  "success": true,
  "filter": "grayscale",
  "processedData": [128, 128, 128, 255, ...],
  "timestamp": "2025-11-22T10:30:00Z"
}
```

**Available Filters:**
- `grayscale` - Convert to grayscale using luminosity formula
- `blur` - Apply 2-pixel radius box blur
- `edge_detection` - Detect edges using Sobel operator
- `sepia` - Apply sepia tone effect
- `invert` - Invert all color channels

### 3. Storage Management
**GET** `/api/storage`

Retrieve all stored images and statistics.

**Response:**
```json
{
  "success": true,
  "records": [
    {
      "key": "processed_1732283400000",
      "imageData": "data:image/png;base64,...",
      "timestamp": 1732283400000,
      "metadata": { ... }
    }
  ],
  "stats": {
    "count": 5,
    "lastModified": 1732283400000
  }
}
```

---

**POST** `/api/storage`

Save a processed image.

**Request Body:**
```json
{
  "key": "processed_1732283400000",
  "imageData": "data:image/png;base64,...",
  "metadata": {
    "filter": "grayscale",
    "processingTime": 45.23
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Image stored successfully",
  "key": "processed_1732283400000"
}
```

---

**DELETE** `/api/storage?key=processed_1732283400000`

Delete a stored image.

**Response:**
```json
{
  "success": true,
  "message": "Image deleted successfully",
  "key": "processed_1732283400000"
}
```

## Core Modules

### Database Module (`src/lib/db.ts`)

IndexedDB utilities for client-side storage:

```typescript
// Initialize database
await db.initDB();

// Store an image
await db.set('key', imageDataUrl, metadata);

// Retrieve an image
const record = await db.get('key');

// Get all stored images
const records = await db.getAll();

// Delete an image
await db.delete_('key');

// Get storage statistics
const stats = await db.getStats();

// Clear all storage
await db.clear();
```

### API Client Module (`src/lib/api.ts`)

Fetch-based API client for frontend communication:

```typescript
// Process image
const result = await api.processImage('grayscale', imageData, width, height);

// Save image
await api.saveImage('key', imageDataUrl, metadata);

// Get all images
const result = await api.getAllImages();

// Delete image
await api.deleteImage('key');

// Check filter availability
const available = api.isFilterAvailable('grayscale');
```

### Service Worker (`src/service-worker.ts`)

PWA support with caching strategies:

- **Cache-First**: Static assets, scripts, styles
- **Network-First**: API calls with offline fallback
- **Auto-Update**: Service worker replacement on app updates

## Filter Implementations

### Grayscale
Uses ITU-R BT.601 luminosity formula:
```
Gray = 0.299 * R + 0.587 * G + 0.114 * B
```

### Sepia
Standard sepia tone matrix:
```
R' = R * 0.393 + G * 0.769 + B * 0.189
G' = R * 0.349 + G * 0.686 + B * 0.168
B' = R * 0.272 + G * 0.534 + B * 0.131
```

### Edge Detection
Sobel operator for edge detection:
- Calculates horizontal and vertical gradients
- Combines gradients to find edges
- Suitable for edge highlighting and outline detection

### Blur
Box blur with 2-pixel radius:
- Averages pixel values in surrounding area
- Simple but effective for blur effect
- Can be enhanced with larger radius for more blur

### Invert
Simple color inversion:
```
R' = 255 - R
G' = 255 - G
B' = 255 - B
```

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Visit `http://localhost:5173` to access the application.

### Building

```bash
npm run build
```

### Production

```bash
npm run preview
```

## Error Handling

All API endpoints return appropriate HTTP status codes:

- `200 OK` - Successful request
- `400 Bad Request` - Missing or invalid parameters
- `500 Internal Server Error` - Server-side processing error

Error responses include descriptive messages:
```json
{
  "error": "Missing required fields: filter, imageData, width, height"
}
```

## Performance Considerations

### Image Processing
- Backend processing reduces client CPU usage
- Suitable for heavy operations (blur, edge detection)
- Reduces battery drain on mobile devices

### Caching
- Service Worker caches API responses
- Enables offline functionality
- Reduces server load for repeated requests

### Storage
- IndexedDB for persistent local storage
- Limited to browser's quota (usually 50MB+)
- Supports efficient batch operations

## PWA Features

✓ Service Worker registration
✓ Offline support via cache
✓ Local storage via IndexedDB
✓ Install prompts on supported browsers
✓ Background sync ready

## Future Enhancements

- [ ] Image batch processing
- [ ] WebAssembly integration for client-side processing
- [ ] Advanced filters (histogram equalization, color adjustments)
- [ ] Real-time preview with WebSockets
- [ ] User authentication and cloud storage
- [ ] Image comparison and history
- [ ] REST API documentation with Swagger
- [ ] Performance monitoring and analytics

## Troubleshooting

### Service Worker not updating
Send message to active service worker:
```typescript
if (navigator.serviceWorker.controller) {
  navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
}
```

### Storage quota exceeded
Clear old images:
```typescript
// Delete specific image
await api.deleteImage('key');

// Or clear all
const records = await db.getAll();
for (const record of records) {
  await db.delete_(record.key);
}
```

### API not responding
Check health endpoint:
```typescript
const response = await fetch('/api/health');
console.log(await response.json());
```

## License

This project is part of the ImageForge PWA suite.
