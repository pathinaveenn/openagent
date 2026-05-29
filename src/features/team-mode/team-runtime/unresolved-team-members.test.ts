/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"

import type { RuntimeStateMember } from "../types"
import {
  assertNoUnresolvedTeamMembers,
  getUnresolvedTeamMembers,
  isTeamMemberResolved,
} from "./unresolved-team-members"

function createMember(overrides: Partial<RuntimeStateMember>): RuntimeStateMember {
  return {
    name: "member",
    agentType: "general-purpose",
    status: "pending",
    pendingInjectedMessageIds: [],
    ...overrides,
  }
}

describe("unresolved-team-members", () => {
  describe("isTeamMemberResolved", () => {
    test("#given a member with a sessionId #when checked #then it is resolved", () => {
      // given
      const member = createMember({ status: "pending", sessionId: "ses_1" })

      // when
      const resolved = isTeamMemberResolved(member)

      // then
      expect(resolved).toBe(true)
    })

    test("#given a pending member without a sessionId #when checked #then it is unresolved", () => {
      // given
      const member = createMember({ status: "pending", sessionId: undefined })

      // when
      const resolved = isTeamMemberResolved(member)

      // then
      expect(resolved).toBe(false)
    })

    test("#given a terminal member without a sessionId #when checked #then it is resolved", () => {
      // given
      const errored = createMember({ status: "errored", sessionId: undefined })
      const completed = createMember({ status: "completed", sessionId: undefined })
      const shutdown = createMember({ status: "shutdown_approved", sessionId: undefined })

      // when / then
      expect(isTeamMemberResolved(errored)).toBe(true)
      expect(isTeamMemberResolved(completed)).toBe(true)
      expect(isTeamMemberResolved(shutdown)).toBe(true)
    })
  })

  describe("getUnresolvedTeamMembers", () => {
    test("#given a mix of resolved and unresolved members #when filtered #then only unresolved are returned", () => {
      // given
      const members = [
        createMember({ name: "lead", status: "running", sessionId: "ses_lead" }),
        createMember({ name: "pending-no-session", status: "pending", sessionId: undefined }),
        createMember({ name: "errored", status: "errored", sessionId: undefined }),
      ]

      // when
      const unresolved = getUnresolvedTeamMembers(members)

      // then
      expect(unresolved.map((member) => member.name)).toEqual(["pending-no-session"])
    })
  })

  describe("assertNoUnresolvedTeamMembers", () => {
    test("#given all members resolved #when asserted #then it does not throw", () => {
      // given
      const members = [
        createMember({ name: "lead", status: "running", sessionId: "ses_lead" }),
        createMember({ name: "worker", status: "completed", sessionId: undefined }),
      ]

      // when / then
      expect(() => assertNoUnresolvedTeamMembers(members)).not.toThrow()
    })

    test("#given an unresolved member #when asserted #then it throws naming the member", () => {
      // given
      const members = [
        createMember({ name: "lead", status: "running", sessionId: "ses_lead" }),
        createMember({ name: "stuck", status: "pending", sessionId: undefined }),
      ]

      // when / then
      expect(() => assertNoUnresolvedTeamMembers(members)).toThrow(/stuck/)
    })
  })
})
