// bin/baseline-detection.js
// Shared baseline-vs-AVX2 detection used by the wrapper and postinstall, so
// both sides resolve the same platform package on x64 hosts that fall back to
// the `-baseline` binary (older CPUs without AVX2, or
// OH_MY_OPENCODE_FORCE_BASELINE=1).
//
// Without this, postinstall would inspect the AVX2 package version while the
// wrapper actually executes the baseline package, hiding mismatches reported
// by issue #3918.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

/**
 * Probe whether the current CPU supports AVX2. Returns `null` when we cannot
 * decide (non-x64, missing probe, unreadable cpuinfo) so callers can keep the
 * default candidate order. Returns `false` when AVX2 is explicitly absent or
 * disabled via `OH_MY_OPENCODE_FORCE_BASELINE=1`; the wrapper treats that as
 * "prefer baseline".
 *
 * @returns {boolean | null}
 */
export function supportsAvx2() {
  if (process.arch !== "x64") {
    return null;
  }

  if (process.env.OH_MY_OPENCODE_FORCE_BASELINE === "1") {
    return false;
  }

  if (process.platform === "linux") {
    try {
      const cpuInfo = readFileSync("/proc/cpuinfo", "utf8").toLowerCase();
      return cpuInfo.includes("avx2");
    } catch {
      return null;
    }
  }

  if (process.platform === "darwin") {
    const probe = spawnSync("sysctl", ["-n", "machdep.cpu.leaf7_features"], {
      encoding: "utf8",
    });

    if (probe.error || probe.status !== 0) {
      return null;
    }

    return probe.stdout.toUpperCase().includes("AVX2");
  }

  return null;
}

/**
 * Translate the AVX2 probe into the boolean `preferBaseline` flag understood
 * by `getPlatformPackageCandidates`. Only an explicit `false` from
 * `supportsAvx2()` flips the order; `null` (unknown) keeps the AVX2-first
 * default so behaviour matches releases before this helper existed.
 *
 * @param {boolean | null} avx2Supported
 * @returns {boolean}
 */
export function shouldPreferBaseline(avx2Supported) {
  return avx2Supported === false;
}
