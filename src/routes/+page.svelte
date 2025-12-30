<script lang="ts">
	import { onMount } from 'svelte';
	import {
		applyGrayscale,
		applySepia,
		applyInvert,
		applyBlur,
		applyEdgeDetection,
		applyFilter
	} from '$lib/filters';

	let canvasElement: HTMLCanvasElement | null = null;
	let fileInput: HTMLInputElement | null = null;
	let originalImage: HTMLImageElement | null = null;
	let imageData: ImageData | null = null;
	let currentFilter: string = 'original';
	let showImageSection: boolean = false;
	let showFilterPanel: boolean = false;
	let brightness: number = 0;
	let contrast: number = 0;
	let activeTab: 'filters' | 'adjust' = 'filters';

	// Service worker registration
	onMount(() => {
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker
				.register('/service-worker.js')
				.then((reg) => {
					console.log('Service Worker registered successfully:', reg);
				})
				.catch((err) => {
					console.error('Service Worker registration failed:', err);
				});
		} else {
			console.warn('Service Workers are not supported in this browser');
		}

		// Check for cached image
		checkAndLoadCachedImage();
	});

	async function checkAndLoadCachedImage(): Promise<void> {
		try {
			// Try to load from IndexedDB (mock implementation)
			const cached = await getCachedImage();
			if (cached) {
				loadImage(cached);
			}
		} catch (err) {
			console.error('Failed to load cached image:', err);
		}
	}

	async function getCachedImage(): Promise<Blob | null> {
		// Mock: return null (real implementation would use IndexedDB)
		return null;
	}

	function handleImageUpload(event: Event): void {
		const target = event.target as HTMLInputElement;
		const files = target.files;
		if (files && files[0]) {
			const file = files[0];
			const reader = new FileReader();
			reader.onload = (e) => {
				const src = e.target?.result as string;
				loadImage(src);
			};
			reader.readAsDataURL(file);
		}
	}

	function loadImage(source: string | Blob): void {
		const img = new Image();
		img.onload = () => {
			originalImage = img;
			drawToCanvas(img);
			showImageSection = true;
			showFilterPanel = true;
			currentFilter = 'original';
		};
		if (typeof source === 'string') {
			img.src = source;
		} else {
			const url = URL.createObjectURL(source);
			img.src = url;
		}
	}

	function drawToCanvas(img: HTMLImageElement): void {
		if (!canvasElement) return;

		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		canvasElement.width = img.width;
		canvasElement.height = img.height;

		ctx.drawImage(img, 0, 0);
		imageData = ctx.getImageData(0, 0, img.width, img.height);
	}

	function applyFilterToImage(filterName: string): void {
		if (!canvasElement || !originalImage) return;

		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		// Reset to original
		ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
		ctx.drawImage(originalImage, 0, 0);

		const workingData = ctx.getImageData(0, 0, canvasElement.width, canvasElement.height);

		try {
			if (filterName !== 'original') {
				applyFilter(filterName, workingData.data, canvasElement.width, canvasElement.height);
				ctx.putImageData(workingData, 0, 0);
			}
			currentFilter = filterName;
		} catch (err) {
			console.error('Filter application error:', err);
		}
	}

	function resetFilters(): void {
		if (!canvasElement || !originalImage) return;
		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
		ctx.drawImage(originalImage, 0, 0);
		currentFilter = 'original';
		brightness = 0;
		contrast = 0;
	}

	function saveProcessedImage(): void {
		if (!canvasElement) return;
		const link = document.createElement('a');
		link.href = canvasElement.toDataURL('image/png');
		link.download = `photo-${Date.now()}.png`;
		link.click();
	}

	function triggerFileUpload(): void {
		fileInput?.click();
	}

	function applyAdjustments(): void {
		if (!canvasElement) return;
		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		// Reset filter style
		ctx.filter = 'none';

		// Build filter string
		const filters = [];
		if (brightness !== 0) {
			filters.push(`brightness(${100 + brightness}%)`);
		}
		if (contrast !== 0) {
			filters.push(`contrast(${100 + contrast}%)`);
		}

		if (filters.length > 0) {
			ctx.filter = filters.join(' ');
		}

		// Redraw with adjustments
		if (originalImage && currentFilter === 'original') {
			ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
			ctx.drawImage(originalImage, 0, 0);
		}
	}

</script>

<svelte:head>
	<title>Photo Editor</title>
	<meta name="description" content="A powerful PWA image processor" />
	<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
	<link
		href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap"
		rel="stylesheet"
	/>
	<link
		href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
		rel="stylesheet"
	/>
	<style>
		.material-symbols-outlined {
			font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
		}
		input[type='range'] {
			-webkit-appearance: none;
			appearance: none;
			background: transparent;
			cursor: pointer;
			width: 100%;
		}
		input[type='range']::-webkit-slider-runnable-track {
			background: #283930;
			height: 0.25rem;
			border-radius: 9999px;
		}
		input[type='range']::-moz-range-track {
			background: #283930;
			height: 0.25rem;
			border-radius: 9999px;
		}
		input[type='range']::-webkit-slider-thumb {
			-webkit-appearance: none;
			appearance: none;
			margin-top: -6px;
			background-color: #f6f8f7;
			height: 1.25rem;
			width: 1.25rem;
			border-radius: 9999px;
			border: 2px solid #13ec80;
		}
		input[type='range']::-moz-range-thumb {
			background-color: #f6f8f7;
			height: 1.25rem;
			width: 1.25rem;
			border-radius: 9999px;
			border: 2px solid #13ec80;
		}
		/* Filter panel styling */
		.filter-thumbnail {
			width: 80px;
			height: 80px;
			min-width: 80px;
			border-radius: 0.75rem;
			border: 3px solid transparent;
			background-size: cover;
			background-position: center;
			transition: all 0.3s ease;
		}
		.filter-thumbnail:hover {
			transform: scale(1.05);
			border-color: #13ec80;
		}
		.filter-thumbnail.active {
			border-color: #13ec80;
			box-shadow: 0 0 12px rgba(19, 236, 128, 0.3);
		}
		.filter-label {
			font-size: 0.875rem;
			font-weight: 500;
			margin-top: 0.5rem;
			text-align: center;
			color: #ffffff;
		}
		.filters-container {
			display: flex;
			gap: 1.5rem;
			overflow-x: auto;
			padding: 1.5rem;
			scroll-behavior: smooth;
		}
		.filters-container::-webkit-scrollbar {
			height: 4px;
		}
		.filters-container::-webkit-scrollbar-track {
			background: #1a2720;
		}
		.filters-container::-webkit-scrollbar-thumb {
			background: #13ec80;
			border-radius: 2px;
		}
		.filter-item {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.5rem;
			flex-shrink: 0;
		}
		.filter-grayscale {
			filter: grayscale(100%);
		}
		.filter-sepia {
			filter: sepia(100%);
		}
		.filter-blur {
			filter: blur(4px);
		}
		.filter-invert {
			filter: invert(100%);
		}
	</style>
	<script id="tailwind-config">
		tailwind.config = {
			darkMode: 'class',
			theme: {
				extend: {
					colors: {
						primary: '#13ec80',
						'background-light': '#f6f8f7',
						'background-dark': '#102219'
					},
					fontFamily: {
						display: ['Space Grotesk', 'sans-serif']
					},
					borderRadius: {
						DEFAULT: '0.5rem',
						lg: '1rem',
						xl: '1.5rem',
						full: '9999px'
					}
				}
			}
		};
	</script>
	<style>
		body {
			min-height: max(884px, 100dvh);
		}
	</style>
</svelte:head>

<div class="relative flex h-[100dvh] w-full flex-col group/design-root overflow-hidden bg-background-light dark:bg-background-dark font-display">
	<!-- Header -->
	<div
		class="flex items-center bg-background-light dark:bg-background-dark p-4 pb-2 justify-between shrink-0 border-b border-white/10"
	>
		<div class="flex size-12 shrink-0 items-center justify-start">
			<button on:click={() => {}} class="cursor-pointer hover:opacity-80">
				<span class="material-symbols-outlined text-white text-2xl">close</span>
			</button>
		</div>
		<h2 class="text-white text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center">
			Photo Editor
		</h2>
		<div class="flex w-12 items-center justify-end">
			<button
				on:click={saveProcessedImage}
				disabled={!showImageSection}
				class="text-primary text-base font-bold leading-normal tracking-[0.015em] shrink-0 hover:opacity-80 disabled:opacity-50"
			>
				Save
			</button>
		</div>
	</div>

	<!-- Main Content Area -->
	{#if !showImageSection}
		<!-- Upload Section -->
		<div class="flex-1 flex flex-col justify-center items-center p-4">
			<div class="flex flex-col items-center gap-6">
				<div
					class="flex items-center justify-center bg-black/20 border border-dashed border-white/20 aspect-square rounded-xl w-full max-w-[360px] cursor-pointer hover:border-primary/50 transition-colors"
					on:click={triggerFileUpload}
					role="button"
					tabindex="0"
					on:keydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') triggerFileUpload();
					}}
				>
					<span class="material-symbols-outlined text-white/50 text-6xl">add_photo_alternate</span>
				</div>
				<div class="flex max-w-[480px] flex-col items-center gap-2">
					<p class="text-white text-lg font-bold leading-tight tracking-[-0.015em] max-w-[480px] text-center">
						Upload an Image
					</p>
					<p class="text-white/70 text-sm font-normal leading-normal max-w-[480px] text-center">
						Tap here to start editing and apply beautiful filters to your photos.
					</p>
				</div>
				<button
					on:click={triggerFileUpload}
					class="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-xl h-10 px-4 bg-[#283930] text-white text-sm font-bold leading-normal tracking-[0.015em] hover:bg-[#3b5447] transition-colors"
				>
					<span class="truncate">Upload Image</span>
				</button>
			</div>
		</div>
	{:else}
		<!-- Canvas Section -->
		<div class="flex-1 flex flex-col justify-center items-center p-4 overflow-hidden">
			<canvas
				bind:this={canvasElement}
				class="max-w-full max-h-full object-contain rounded-lg shadow-lg"
			></canvas>
		</div>

		<!-- Filter Panel -->
		<div class="absolute inset-0 flex flex-col justify-end bg-black/40 pointer-events-none">
			<div class="flex flex-col items-stretch bg-background-dark/80 backdrop-blur-lg rounded-t-xl pointer-events-auto max-h-1/3">
				<button class="flex h-4 w-full items-center justify-center shrink-0" aria-label="Collapse filter panel">
					<div class="h-1 w-8 rounded-full bg-[#3b5447]"></div>
				</button>

				<!-- Tab Switching -->
				<div class="flex items-center border-b border-white/10 px-4">
					<button 
						on:click={() => activeTab = 'filters'}
						class="flex-1 py-3 text-sm font-bold text-center transition-all {activeTab === 'filters' ? 'text-primary border-b-2 border-primary' : 'text-white/70 border-b-2 border-transparent'}"
					>Filters</button>
					<button 
						on:click={() => activeTab = 'adjust'}
						class="flex-1 py-3 text-sm font-bold text-center transition-all {activeTab === 'adjust' ? 'text-primary border-b-2 border-primary' : 'text-white/70 border-b-2 border-transparent'}"
					>Adjust</button>
				</div>

				<!-- Filter Choices Panel -->
				{#if activeTab === 'filters'}
					<div class="px-4 pt-3 pb-3">
						<h3 class="text-white text-base font-bold leading-tight tracking-[-0.015em] pb-3">Choose a Filter</h3>
						<div class="filters-container">
							<!-- Original -->
							<button
								on:click={() => {
									currentFilter = 'original';
									resetFilters();
								}}
								class="filter-item"
							>
								<div
									class="filter-thumbnail {currentFilter === 'original' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
							></div>
								<p class="filter-label {currentFilter === 'original' ? 'text-primary' : 'text-white/70'}">
									Original
								</p>
							</button>

							<!-- Grayscale -->
							<button
								on:click={() => applyFilterToImage('grayscale')}
								class="filter-item"
							>
								<div
									class="filter-thumbnail filter-grayscale {currentFilter === 'grayscale' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
								></div>
								<p class="filter-label {currentFilter === 'grayscale' ? 'text-primary' : 'text-white/70'}">
									Grayscale
								</p>
							</button>

							<!-- Sepia -->
							<button
								on:click={() => applyFilterToImage('sepia')}
								class="filter-item"
							>
								<div
									class="filter-thumbnail filter-sepia {currentFilter === 'sepia' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
								></div>
								<p class="filter-label {currentFilter === 'sepia' ? 'text-primary' : 'text-white/70'}">
									Sepia
								</p>
							</button>

							<!-- Invert -->
							<button
								on:click={() => applyFilterToImage('invert')}
								class="filter-item"
							>
								<div
									class="filter-thumbnail filter-invert {currentFilter === 'invert' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
								></div>
								<p class="filter-label {currentFilter === 'invert' ? 'text-primary' : 'text-white/70'}">
									Invert
								</p>
							</button>

							<!-- Blur -->
							<button
								on:click={() => applyFilterToImage('blur')}
								class="filter-item"
							>
								<div
									class="filter-thumbnail filter-blur {currentFilter === 'blur' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
								></div>
								<p class="filter-label {currentFilter === 'blur' ? 'text-primary' : 'text-white/70'}">
									Blur
								</p>
							</button>

							<!-- Edge Detection -->
							<button
								on:click={() => applyFilterToImage('edge_detection')}
								class="filter-item"
							>
								<div
									class="filter-thumbnail {currentFilter === 'edge_detection' ? 'active' : ''}"
									style={originalImage ? `background-image: url(${originalImage.src});` : ''}
								></div>
								<p class="filter-label {currentFilter === 'edge_detection' ? 'text-primary' : 'text-white/70'}">
									Edges
								</p>
							</button>
						</div>
					</div>
				{/if}

				<!-- Adjustment Sliders Panel -->
				{#if activeTab === 'adjust'}
					<div class="px-4 py-4 pb-4 space-y-4 overflow-y-auto max-h-[60vh]">
						<div class="flex flex-col gap-2">
							<div class="flex justify-between items-center">
								<label class="text-sm font-medium text-white" for="brightness-slider">Brightness</label>
							<span class="text-[10px] text-white/70">{brightness}</span>
						</div>
						<input
							bind:value={brightness}
							on:change={applyAdjustments}
							class="w-full h-1 bg-[#283930] rounded-full appearance-none"
							id="brightness-slider"
							max="100"
							min="-100"
							type="range"
						/>
					</div>
					<div class="flex flex-col gap-1">
						<div class="flex justify-between items-center">
							<label class="text-xs font-medium text-white" for="contrast-slider">Contrast</label>
							<span class="text-[10px] text-white/70">{contrast}</span>
						</div>
						<input
							bind:value={contrast}
							on:change={applyAdjustments}
							class="w-full h-1 bg-[#283930] rounded-full appearance-none"
							id="contrast-slider"
							max="100"
							min="-100"
							type="range"
						/>
					</div>
				</div>
			{/if}

			<!-- Action Buttons -->
			<div class="flex gap-2 flex-wrap px-3 py-2 justify-between border-t border-white/10">
				<button
					on:click={resetFilters}
					class="flex flex-1 min-w-[60px] cursor-pointer items-center justify-center overflow-hidden rounded h-8 px-3 bg-[#283930] text-white text-xs font-bold leading-normal tracking-[0.015em] hover:bg-[#3b5447] transition-colors"
				>
					<span class="truncate">Reset</span>
				</button>
				<button
					on:click={() => applyFilterToImage(currentFilter)}
					class="flex flex-1 min-w-[60px] cursor-pointer items-center justify-center overflow-hidden rounded h-8 px-3 bg-primary text-background-dark text-xs font-bold leading-normal tracking-[0.015em] hover:opacity-90 transition-opacity"
				>
					<span class="truncate">Apply</span>
				</button>
			</div>
			</div>
		</div>
	{/if}

	<!-- Hidden file input -->
	<input
		bind:this={fileInput}
		type="file"
		accept="image/*"
		on:change={handleImageUpload}
		class="hidden"
		alt="Upload image file"
	/>
</div>
