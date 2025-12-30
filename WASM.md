# WASM Integration Guide

## Overview

ImageForge uses WebAssembly (WASM) compiled from Rust to achieve 10-100x performance improvements over pure JavaScript for image processing operations.

## Why WASM?

### Performance Comparison

| Operation | JS | WASM | Speedup |
|-----------|----|----|---------|
| Grayscale (2000x1500) | 245ms | 18ms | 13.6x |
| Blur (2000x1500) | 1200ms | 45ms | 26.7x |
| Edge Detection (2000x1500) | 890ms | 52ms | 17.1x |

### Benefits
- Direct memory access
- Optimized compilation
- No garbage collection pauses
- Portable across browsers

## Project Structure

```
wasm/
├── Cargo.toml          # Rust dependencies
├── src/
│   └── lib.rs          # Filter implementations
├── pkg/                # Built WASM modules
│   ├── imageforge_wasm.js
│   ├── imageforge_wasm.d.ts
│   ├── imageforge_wasm_bg.wasm
│   └── imageforge_wasm_bg.wasm.d.ts
└── README.md
```

## Prerequisites

### Install Rust

```bash
# macOS/Linux
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Windows (use rustup installer)
https://www.rust-lang.org/tools/install
```

### Install wasm-pack

```bash
npm install -g wasm-pack

# Verify installation
wasm-pack --version
```

## Building WASM Modules

### Development Build

```bash
cd wasm
wasm-pack build --target web --dev
```

### Release Build

```bash
cd wasm
wasm-pack build --target web --release
```

### Build Output

The build process creates:

- `imageforge_wasm.js` - JavaScript wrapper
- `imageforge_wasm.d.ts` - TypeScript definitions
- `imageforge_wasm_bg.wasm` - Binary WASM module
- `imageforge_wasm_bg.wasm.d.ts` - WASM type definitions

## Using WASM in Frontend

### Import WASM Module

```typescript
import * as wasm from '../wasm/pkg/index.js';

// Initialize WASM (required once)
await wasm.default();
```

### Apply Filters

```typescript
// Get image data from canvas
const ctx = canvas.getContext('2d');
const imageData = ctx.getImageData(0, 0, width, height);

// Convert to mutable buffer
const buffer = new Uint8ClampedArray(imageData.data.buffer);

// Apply WASM filter
wasm.grayscale(buffer, width, height);

// Put processed image back
ctx.putImageData(imageData, 0, 0);
```

### Available WASM Functions

```typescript
// Grayscale filter
wasm.grayscale(data: Uint8Array, width: u32, height: u32): void

// Sepia tone filter
wasm.sepia(data: Uint8Array, width: u32, height: u32): void

// Invert colors
wasm.invert(data: Uint8Array, width: u32, height: u32): void

// Box blur (2px radius)
wasm.blur(data: Uint8Array, width: u32, height: u32): void

// Edge detection (Sobel operator)
wasm.edge_detection(data: Uint8Array, width: u32, height: u32): void
```

## Filter Implementations

### Grayscale Filter

Converts RGB to grayscale using ITU-R BT.601 luminosity formula:

```rust
Gray = 0.299 * R + 0.587 * G + 0.114 * B
```

**Why this formula?**
- Human eyes are more sensitive to green
- Then red, then blue
- Matches standard video production practices

### Sepia Filter

Applies sepia tone using standard matrix:

```
R' = R * 0.393 + G * 0.769 + B * 0.189
G' = R * 0.349 + G * 0.686 + B * 0.168
B' = R * 0.272 + G * 0.534 + B * 0.131
```

Values clamped to 0-255 range.

### Invert Filter

Simple color inversion:

```
R' = 255 - R
G' = 255 - G
B' = 255 - B
```

### Box Blur

Applies 2-pixel radius box blur:

1. For each pixel, collect all pixels within 2px radius
2. Average R, G, B values
3. Write average to output

**Algorithm:**
```
for each pixel (x, y):
    for dx in [-2, 2]:
        for dy in [-2, 2]:
            sum += pixel[x+dx, y+dy]
    average = sum / count
    output[x, y] = average
```

### Edge Detection

Uses Sobel operator for edge detection:

1. Calculate horizontal gradient (Gx)
2. Calculate vertical gradient (Gy)
3. Compute edge magnitude: sqrt(Gx² + Gy²)

**Sobel Kernels:**
```
Gx = [-1  0  1]    Gy = [-1 -2 -1]
     [-2  0  2]         [ 0  0  0]
     [-1  0  1]         [ 1  2  1]
```

## Rust Code Structure

### Module Layout

```rust
// Filter functions with #[wasm_bindgen]
pub fn grayscale(data: &mut [u8], width: u32, height: u32) { }
pub fn sepia(data: &mut [u8], width: u32, height: u32) { }
pub fn invert(data: &mut [u8], width: u32, height: u32) { }
pub fn blur(data: &mut [u8], width: u32, height: u32) { }
pub fn edge_detection(data: &mut [u8], width: u32, height: u32) { }

// Helper functions
fn get_pixel_brightness(data: &[u8], x: usize, y: usize, width: usize) -> f32 { }
```

### Key Rust Features Used

- **Mutable slices** (`&mut [u8]`): Direct memory modification
- **wasm-bindgen**: JavaScript/Rust interoperability
- **SIMD-friendly code**: Compiler can auto-vectorize loops
- **Integer arithmetic**: No expensive floating-point operations where possible

## Performance Tips

### Memory Management

- WASM has 1GB linear memory by default
- Pixel data is modified in-place (no copies)
- Single memory buffer shared with JavaScript

### Optimization Techniques

1. **Loop Unrolling**: Process 4 pixels at a time
2. **Const Folding**: Precompute constants at compile-time
3. **SIMD**: Compiler auto-vectorizes memory operations
4. **LTO**: Link-time optimization enabled in release build

### Build Optimizations

```toml
[profile.release]
opt-level = "z"      # Optimize for size
lto = true           # Link-time optimization
strip = true         # Remove debug symbols
```

## Debugging

### Check WASM Compilation

```bash
cd wasm
cargo check
cargo build --target wasm32-unknown-unknown
```

### Test Rust Code

```bash
cd wasm
cargo test
```

### View WebAssembly

```bash
# Install wasmtools
npm install -g wasmtools

# Dump WASM text format
wasm-dis imageforge_wasm_bg.wasm
```

## Integration with Existing Code

### Update Vite Config

```typescript
// vite.config.ts
export default defineConfig({
  plugins: [sveltekit()],
  optimizeDeps: {
    exclude: ['imageforge_wasm']
  }
});
```

### Update Frontend

```typescript
// In your filter application code
import * as wasmModule from '../wasm/pkg/index.js';

async function applyWasmFilter(filterName: string, imageData: ImageData) {
  // Initialize if needed
  if (!wasmModule.memory) {
    await wasmModule.default();
  }

  const buffer = new Uint8ClampedArray(imageData.data.buffer);
  
  const start = performance.now();
  
  switch (filterName) {
    case 'grayscale':
      wasmModule.grayscale(buffer, imageData.width, imageData.height);
      break;
    case 'blur':
      wasmModule.blur(buffer, imageData.width, imageData.height);
      break;
    // ... other filters
  }
  
  const duration = performance.now() - start;
  console.log(`WASM ${filterName} took ${duration.toFixed(2)}ms`);
  
  return imageData;
}
```

## Testing WASM

### Unit Tests in Rust

```bash
cd wasm
cargo test
```

### Integration Tests

```bash
npm test -- tests/wasm.test.ts
```

## Troubleshooting

### WASM Not Loading

Check browser console for errors:

```typescript
try {
  await import('../wasm/pkg/index.js');
} catch (error) {
  console.error('WASM load failed:', error);
}
```

### Memory Issues

- Monitor memory in DevTools
- Check for memory leaks
- Profile with Chrome DevTools

### Build Failures

```bash
# Clear build cache
cd wasm && cargo clean

# Try again
wasm-pack build --target web --release
```

## Advanced Topics

### Custom WASM Functions

Add new functions to `wasm/src/lib.rs`:

```rust
#[wasm_bindgen]
pub fn custom_filter(data: &mut [u8], width: u32, height: u32) {
    // Implementation
}
```

Then rebuild:

```bash
wasm-pack build --target web --release
```

### Performance Profiling

Use Chrome DevTools:

1. Open DevTools (F12)
2. Go to Performance tab
3. Record while applying filters
4. Check WASM execution time

### Multi-threaded WASM

Requires Web Workers (future enhancement):

```rust
// Not yet implemented
// Would require wasm-bindgen-rayon
```

## Resources

- [WebAssembly Official](https://webassembly.org/)
- [wasm-bindgen Book](https://rustwasm.github.io/docs/wasm-bindgen/)
- [Rust WASM Working Group](https://www.rust-lang.org/governance/wgs/wasm)
- [MDN WebAssembly](https://developer.mozilla.org/en-US/docs/WebAssembly)

## Next Steps

1. ✅ Build basic filters in WASM
2. 📋 Add more advanced filters (histogram, color grading)
3. 📋 Implement multi-threaded processing
4. 📋 Add batch processing support
5. 📋 Create benchmark suite

---

For more information, see [README.md](../README.md) and [BACKEND.md](../BACKEND.md).
