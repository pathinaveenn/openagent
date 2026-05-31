/**
 * Grace window kept open after a subagent's direct child background tasks clear,
 * giving the background manager's parent-wake notification time to land and
 * resume the subagent so it can collect and synthesize the child results before
 * the parent delegation is reported complete.
 */
export const CHILD_WAKE_GRACE_MS = 5_000

/**
 * Mutable state retained across poll iterations by {@link shouldDeferForChildTasks}.
 */
export type ChildTaskDeferralState = {
  sawActiveChildTasks: boolean
  assistantIdWhenChildrenActive: string | undefined
  childWaitGraceStart: number | undefined
}

/**
 * Create fresh child-task deferral state for a single delegation poll.
 *
 * @return Initial state with no observed child activity.
 */
export function createChildTaskDeferralState(): ChildTaskDeferralState {
  return {
    sawActiveChildTasks: false,
    assistantIdWhenChildrenActive: undefined,
    childWaitGraceStart: undefined,
  }
}

/**
 * Decide whether a synchronous delegation poller should defer reporting its
 * subagent complete because the subagent still owns in-flight direct child
 * background tasks, or recently did and has not yet produced a fresh terminal
 * turn to synthesize their results.
 *
 * Once the child tasks clear, completion is accepted as soon as the subagent
 * emits a new terminal assistant turn (a genuine post-resume synthesis) or the
 * parent-wake grace window elapses without one, whichever comes first. Resume is
 * detected by a new assistant message id rather than raw message growth, so the
 * user-role system-reminder that the parent-wake injects does not by itself look
 * like a synthesis.
 *
 * @param state Mutable deferral state retained across poll iterations.
 * @param params.sessionID Subagent session whose direct child tasks are checked.
 * @param params.currentAssistantId Id of the latest assistant message this poll.
 * @param params.hasActiveChildBackgroundTasks Predicate reporting in-flight direct
 *     child background tasks; may be undefined when unavailable (no deferral).
 * @param params.graceMs Grace window after the child tasks clear.
 * @return True when completion should be deferred and polling continued.
 */
export function shouldDeferForChildTasks(
  state: ChildTaskDeferralState,
  params: {
    sessionID: string
    currentAssistantId: string | undefined
    hasActiveChildBackgroundTasks: ((sessionID: string) => boolean) | undefined
    graceMs: number
  },
): boolean {
  const childrenActive = params.hasActiveChildBackgroundTasks?.(params.sessionID) ?? false
  if (childrenActive) {
    state.sawActiveChildTasks = true
    state.assistantIdWhenChildrenActive = params.currentAssistantId
    state.childWaitGraceStart = undefined
    return true
  }
  if (!state.sawActiveChildTasks) {
    return false
  }
  if (params.currentAssistantId !== undefined && params.currentAssistantId !== state.assistantIdWhenChildrenActive) {
    return false
  }
  if (state.childWaitGraceStart === undefined) {
    state.childWaitGraceStart = Date.now()
  }
  return Date.now() - state.childWaitGraceStart < params.graceMs
}
