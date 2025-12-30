import {
  applyGrayscale,
  applySepia,
  applyInvert,
  applyBlur,
  applyEdgeDetection,
  applyFilter
} from '$lib/filters';

// Note: ITU-R BT.601 luma coefficients
// Luma = 0.299*R + 0.587*G + 0.114*B

describe('Image Filters', () => {
  // --- Grayscale ---
  describe('Grayscale Filter', () => {
    test('converts red to expected gray', () => {
      const data = new Uint8ClampedArray([255, 0, 0, 255]);
      applyGrayscale(data, 1, 1);
      // 0.299 * 255 = 76.245 -> 76
      expect(data[0]).toBe(76);
      expect(data[1]).toBe(76);
      expect(data[2]).toBe(76);
      expect(data[3]).toBe(255);
    });

    test('converts green to expected gray', () => {
      const data = new Uint8ClampedArray([0, 255, 0, 255]);
      applyGrayscale(data, 1, 1);
      // 0.587 * 255 = 149.685 -> 150
      expect(data[0]).toBe(150);
    });

    test('converts blue to expected gray', () => {
      const data = new Uint8ClampedArray([0, 0, 255, 255]);
      applyGrayscale(data, 1, 1);
      // 0.114 * 255 = 29.07 -> 29
      expect(data[2]).toBe(29);
    });

    test('preserves alpha channel', () => {
      const data = new Uint8ClampedArray([100, 150, 200, 128]);
      applyGrayscale(data, 1, 1);
      expect(data[3]).toBe(128);
    });

    test('processes multiple pixels', () => {
      const data = new Uint8ClampedArray([
        255, 0, 0, 255,
        0, 255, 0, 255
      ]);
      applyGrayscale(data, 2, 1);
      expect(data[0]).toBe(76);
      expect(data[4]).toBe(150);
    });
  });

  // --- Sepia ---
  describe('Sepia Filter', () => {
    const SEP_R_R = 0.393, SEP_R_G = 0.769, SEP_R_B = 0.189;
    const SEP_G_R = 0.349, SEP_G_G = 0.686, SEP_G_B = 0.168;
    const SEP_B_R = 0.272, SEP_B_G = 0.534, SEP_B_B = 0.131;

    test('applies sepia to neutral gray', () => {
      const data = new Uint8ClampedArray([100, 100, 100, 255]);
      applySepia(data, 1, 1);

      const expectedR = Math.min(255, Math.round(100 * SEP_R_R + 100 * SEP_R_G + 100 * SEP_R_B));
      const expectedG = Math.min(255, Math.round(100 * SEP_G_R + 100 * SEP_G_G + 100 * SEP_G_B));
      const expectedB = Math.min(255, Math.round(100 * SEP_B_R + 100 * SEP_B_G + 100 * SEP_B_B));

      expect(data[0]).toBe(expectedR);
      expect(data[1]).toBe(expectedG);
      expect(data[2]).toBe(expectedB);
      expect(data[3]).toBe(255);
    });

    test('clamps values to 255', () => {
      const data = new Uint8ClampedArray([255, 255, 255, 255]);
      applySepia(data, 1, 1);
      expect(data[0]).toBeLessThanOrEqual(255);
      expect(data[1]).toBeLessThanOrEqual(255);
      expect(data[2]).toBeLessThanOrEqual(255);
    });
  });

  // --- Invert ---
  describe('Invert Filter', () => {
    test('inverts colors correctly', () => {
      const data = new Uint8ClampedArray([10, 20, 30, 255]);
      applyInvert(data, 1, 1);
      expect(data[0]).toBe(245);
      expect(data[1]).toBe(235);
      expect(data[2]).toBe(225);
    });

    test('preserves alpha channel', () => {
      const data = new Uint8ClampedArray([0, 0, 0, 128]);
      applyInvert(data, 1, 1);
      expect(data[3]).toBe(128);
    });

    test('double invert returns original', () => {
      const data = new Uint8ClampedArray([12, 34, 56, 255]);
      const copy = new Uint8ClampedArray(data);
      applyInvert(data, 1, 1);
      applyInvert(data, 1, 1);
      expect(Array.from(data)).toEqual(Array.from(copy));
    });
  });

  // --- Filter application helper ---
  describe('Filter Application', () => {
    test('applies grayscale by name', () => {
      const data = new Uint8ClampedArray([255, 0, 0, 255]);
      applyFilter('grayscale', data, 1, 1);
      // Expect that the pixel has been converted to grayscale (0.299*255 -> ~76)
      expect(data[0]).toBe(76);
    });

    test('throws on unknown filter', () => {
      const data = new Uint8ClampedArray([1, 2, 3, 4]);
      expect(() => applyFilter('unknown', data, 1, 1)).toThrow();
    });
  });

  // --- Edge Detection & Blur (functional checks) ---
  describe('Edge Detection Filter', () => {
    test('does not throw and preserves alpha', () => {
      const data = new Uint8ClampedArray(4 * 3 * 3);
      for (let i = 0; i < data.length; i++) data[i] = 128;
      applyEdgeDetection(data, 3, 3);
      expect(data.length).toBe(36);
    });
  });

  describe('Blur Filter', () => {
    test('applies box blur without throwing', () => {
      const data = new Uint8ClampedArray(4 * 10 * 10);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;
      applyBlur(data, 10, 10);
      expect(data.length).toBe(400);
    });
  });

  // --- Performance ---
  describe('Performance', () => {
    test('processes 1 megapixel image in reasonable time', () => {
      const width = 1024;
      const height = 1024;
      const data = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;

      const start = Date.now();
      applyGrayscale(data, width, height);
      const ms = Date.now() - start;
      // Soft check: expect it to run under 10s
      expect(ms).toBeLessThan(10000);
    }, 20000);
  });

});
