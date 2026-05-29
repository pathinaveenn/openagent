import type { RuntimeStateMember } from "../types"

const TERMINAL_MEMBER_STATUSES: ReadonlySet<RuntimeStateMember["status"]> = new Set<RuntimeStateMember["status"]>([
  "errored",
  "completed",
  "shutdown_approved",
])

export function isTeamMemberResolved(member: RuntimeStateMember): boolean {
  if (member.sessionId !== undefined) return true
  return TERMINAL_MEMBER_STATUSES.has(member.status)
}

export function getUnresolvedTeamMembers(members: readonly RuntimeStateMember[]): RuntimeStateMember[] {
  return members.filter((member) => !isTeamMemberResolved(member))
}

export function assertNoUnresolvedTeamMembers(members: readonly RuntimeStateMember[]): void {
  const unresolved = getUnresolvedTeamMembers(members)
  if (unresolved.length === 0) return

  const summary = unresolved
    .map((member) => `${member.name} (status: ${member.status}, sessionId: ${member.sessionId ?? "none"})`)
    .join(", ")
  throw new Error(
    `team runtime cannot transition to active while ${unresolved.length} member(s) remain unresolved: ${summary}`,
  )
}
