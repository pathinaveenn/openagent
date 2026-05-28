// bin/baseline-detection.test.ts
import { describe, expect, test } from "bun:test";
import { shouldPreferBaseline } from "./baseline-detection.js";

describe("shouldPreferBaseline", () => {
  test("returns true when AVX2 is explicitly absent", () => {
    // #given an x64 host that reported no AVX2 support
    const avx2Supported = false;

    // #when deriving the preferBaseline flag
    const result = shouldPreferBaseline(avx2Supported);

    // #then the caller should prefer the baseline package, matching the wrapper
    expect(result).toBe(true);
  });

  test("returns false when AVX2 is supported", () => {
    // #given an x64 host with AVX2 available
    const avx2Supported = true;

    // #when deriving the preferBaseline flag
    const result = shouldPreferBaseline(avx2Supported);

    // #then keep the default AVX2-first candidate order
    expect(result).toBe(false);
  });

  test("returns false when AVX2 support is unknown", () => {
    // #given a host where AVX2 could not be probed (non-x64, missing cpuinfo, etc.)
    const avx2Supported = null;

    // #when deriving the preferBaseline flag
    const result = shouldPreferBaseline(avx2Supported);

    // #then keep the historical AVX2-first ordering rather than guess
    expect(result).toBe(false);
  });
});
