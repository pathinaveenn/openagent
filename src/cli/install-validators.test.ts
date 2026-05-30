import { describe, expect, test } from "bun:test"

import { validateNonTuiArgs } from "./install-validators"
import type { InstallArgs } from "./types"

function createArgs(overrides: Partial<InstallArgs> = {}): InstallArgs {
  return {
    tui: false,
    claude: "no",
    openai: "no",
    gemini: "no",
    copilot: "no",
    opencodeZen: "no",
    zaiCodingPlan: "no",
    kimiForCoding: "no",
    opencodeGo: "no",
    bailianCodingPlan: "no",
    minimax: "no",
    skipAuth: false,
    ...overrides,
  }
}

describe("validateNonTuiArgs", () => {
  test("rejects invalid --opencode-go values", () => {
    // #given
    const args = createArgs({ opencodeGo: "maybe" as InstallArgs["opencodeGo"] })

    // #when
    const result = validateNonTuiArgs(args)

    // #then
    expect(result.valid).toBe(false)
    expect(result.errors).toContain("Invalid --opencode-go value: maybe (expected: no, yes)")
  })

  test("rejects invalid --bailian-coding-plan values", () => {
    // #given
    const args = createArgs({ bailianCodingPlan: "maybe" as InstallArgs["bailianCodingPlan"] })

    // #when
    const result = validateNonTuiArgs(args)

    // #then
    expect(result.valid).toBe(false)
    expect(result.errors).toContain("Invalid --bailian-coding-plan value: maybe (expected: no, yes)")
  })

  test("rejects invalid --minimax values", () => {
    // #given
    const args = createArgs({ minimax: "maybe" as InstallArgs["minimax"] })

    // #when
    const result = validateNonTuiArgs(args)

    // #then
    expect(result.valid).toBe(false)
    expect(result.errors).toContain("Invalid --minimax value: maybe (expected: no, yes)")
  })
})
