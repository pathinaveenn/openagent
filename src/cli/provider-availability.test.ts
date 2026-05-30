import { describe, expect, test } from "bun:test"

import { isProviderAvailable, toProviderAvailability } from "./provider-availability"
import type { InstallConfig } from "./types"

function createConfig(overrides: Partial<InstallConfig> = {}): InstallConfig {
  return {
    hasClaude: false,
    isMax20: false,
    hasOpenAI: false,
    hasGemini: false,
    hasCopilot: false,
    hasOpencodeZen: false,
    hasZaiCodingPlan: false,
    hasKimiForCoding: false,
    hasOpencodeGo: false,
    hasBailianCodingPlan: false,
    hasMinimax: false,
    hasVercelAiGateway: false,
    ...overrides,
  }
}

describe("provider availability", () => {
  test("maps Bailian Coding Plan and MiniMax install flags to provider IDs", () => {
    // #given
    const availability = toProviderAvailability(
      createConfig({
        hasBailianCodingPlan: true,
        hasMinimax: true,
      }),
    )

    // #when / #then
    expect(isProviderAvailable("bailian-coding-plan", availability)).toBe(true)
    expect(isProviderAvailable("minimax", availability)).toBe(true)
    expect(isProviderAvailable("opencode-go", availability)).toBe(false)
  })
})
