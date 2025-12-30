use wasm_bindgen::prelude::*;

/// Apply grayscale filter to image data
/// Uses ITU-R BT.601 luminosity formula for accurate color conversion
#[wasm_bindgen]
pub fn grayscale(data: &mut [u8], _width: u32, _height: u32) {
    for i in (0..data.len()).step_by(4) {
        let r = data[i] as f32;
        let g = data[i + 1] as f32;
        let b = data[i + 2] as f32;
        
        let gray = (0.299 * r + 0.587 * g + 0.114 * b).round() as u8;
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
        // data[i + 3] (alpha) remains unchanged
    }
}

/// Apply sepia tone filter to image data
#[wasm_bindgen]
pub fn sepia(data: &mut [u8], _width: u32, _height: u32) {
    for i in (0..data.len()).step_by(4) {
        let r = data[i] as f32;
        let g = data[i + 1] as f32;
        let b = data[i + 2] as f32;
        
        data[i] = ((r * 0.393 + g * 0.769 + b * 0.189).min(255.0)) as u8;
        data[i + 1] = ((r * 0.349 + g * 0.686 + b * 0.168).min(255.0)) as u8;
        data[i + 2] = ((r * 0.272 + g * 0.534 + b * 0.131).min(255.0)) as u8;
        // data[i + 3] (alpha) remains unchanged
    }
}

/// Invert all color channels
#[wasm_bindgen]
pub fn invert(data: &mut [u8], _width: u32, _height: u32) {
    for i in (0..data.len()).step_by(4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
        // data[i + 3] (alpha) remains unchanged
    }
}

/// Apply box blur with 2-pixel radius
#[wasm_bindgen]
pub fn blur(data: &mut [u8], width: u32, height: u32) {
    let width = width as usize;
    let height = height as usize;
    let mut temp_data = data.to_vec();
    let radius = 2;

    for y in 0..height {
        for x in 0..width {
            let mut r: u32 = 0;
            let mut g: u32 = 0;
            let mut b: u32 = 0;
            let mut count = 0;

            for dy in -(radius as i32)..=(radius as i32) {
                for dx in -(radius as i32)..=(radius as i32) {
                    let nx = ((x as i32) + dx).max(0).min((width - 1) as i32) as usize;
                    let ny = ((y as i32) + dy).max(0).min((height - 1) as i32) as usize;
                    let idx = (ny * width + nx) * 4;

                    r += temp_data[idx] as u32;
                    g += temp_data[idx + 1] as u32;
                    b += temp_data[idx + 2] as u32;
                    count += 1;
                }
            }

            let idx = (y * width + x) * 4;
            data[idx] = (r / count) as u8;
            data[idx + 1] = (g / count) as u8;
            data[idx + 2] = (b / count) as u8;
        }
    }
}

/// Apply edge detection using Sobel operator
#[wasm_bindgen]
pub fn edge_detection(data: &mut [u8], width: u32, height: u32) {
    let width = width as usize;
    let height = height as usize;
    let temp_data = data.to_vec();

    for y in 1..(height - 1) {
        for x in 1..(width - 1) {
            let idx = (y * width + x) * 4;

            // Get surrounding pixels
            let tl = get_pixel_brightness(&temp_data, x - 1, y - 1, width);
            let t = get_pixel_brightness(&temp_data, x, y - 1, width);
            let tr = get_pixel_brightness(&temp_data, x + 1, y - 1, width);
            let l = get_pixel_brightness(&temp_data, x - 1, y, width);
            let r = get_pixel_brightness(&temp_data, x + 1, y, width);
            let bl = get_pixel_brightness(&temp_data, x - 1, y + 1, width);
            let b = get_pixel_brightness(&temp_data, x, y + 1, width);
            let br = get_pixel_brightness(&temp_data, x + 1, y + 1, width);

            // Sobel operator
            let gx = -tl + tr - 2 * l + 2 * r - bl + br;
            let gy = -tl - 2 * t - tr + bl + 2 * b + br;
            let edge = ((gx * gx + gy * gy) as f32).sqrt();
            let value = (edge.min(255.0)) as u8;

            data[idx] = value;
            data[idx + 1] = value;
            data[idx + 2] = value;
        }
    }
}

/// Helper function to get pixel brightness for edge detection
fn get_pixel_brightness(data: &[u8], x: usize, y: usize, width: usize) -> f32 {
    let idx = (y * width + x) * 4;
    let r = data[idx] as f32;
    let g = data[idx + 1] as f32;
    let b = data[idx + 2] as f32;
    r * 0.299 + g * 0.587 + b * 0.114
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_grayscale() {
        let mut data = vec![255u8, 0, 0, 255];
        grayscale(&mut data, 1, 1);
        assert_eq!(data[0], 76); // Red converted to gray
        assert_eq!(data[1], 76);
        assert_eq!(data[2], 76);
        assert_eq!(data[3], 255); // Alpha unchanged
    }

    #[test]
    fn test_invert() {
        let mut data = vec![255u8, 128, 0, 255];
        invert(&mut data, 1, 1);
        assert_eq!(data[0], 0);
        assert_eq!(data[1], 127);
        assert_eq!(data[2], 255);
        assert_eq!(data[3], 255);
    }

    #[test]
    fn test_sepia() {
        let mut data = vec![100u8, 100, 100, 255];
        sepia(&mut data, 1, 1);
        assert!(data[0] > 100); // R increases
        assert!(data[1] < data[0]); // G less than R
        assert!(data[2] < data[1]); // B less than G
    }
}
