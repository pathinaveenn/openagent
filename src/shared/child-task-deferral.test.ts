import { describe, expect, test } from "bun:test"

import {
  CHILD_WAKE_GRACE_MS,
  createChildTaskDeferralState,
  shouldDeferForChildTasks,
} from "./child-task-deferral"

describe("shouldDeferForChildTasks", () => {
  const sessionID = "ses_parent"

  test("does not defer when no predicate is provided", () => {
    // given: a poller wired without a child-task predicate (e.g. legacy manager)
    const state = createChildTaskDeferralState()

    // when: deciding completion
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: undefined,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // then: completion proceeds (prior behavior)
    expect(defer).toBe(false)
  })

  test("defers while direct child tasks are active and records the pre-synthesis turn", () => {
    // given: children currently active
    const state = createChildTaskDeferralState()

    // when
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // then: it defers and anchors on the current assistant turn
    expect(defer).toBe(true)
    expect(state.sawActiveChildTasks).toBe(true)
    expect(state.assistantIdWhenChildrenActive).toBe("a1")
  })

  test("holds via grace once children clear but no fresh turn has arrived", () => {
    // given: children were active, then cleared with the same terminal turn still latest
    const state = createChildTaskDeferralState()
    shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // when: children inactive, same assistant id, generous grace
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => false,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // then: it keeps holding for the parent-wake
    expect(defer).toBe(true)
    expect(state.childWaitGraceStart).not.toBeUndefined()
  })

  test("stops deferring as soon as a fresh terminal turn appears after children clear", () => {
    // given: anchored on "a1" while children ran
    const state = createChildTaskDeferralState()
    shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // when: children clear and a new assistant turn (synthesis) is present
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a2",
      hasActiveChildBackgroundTasks: () => false,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // then: completion proceeds without waiting out the grace window
    expect(defer).toBe(false)
  })

  test("stops deferring once the grace window elapses without a fresh turn", () => {
    // given: children cleared with no new turn, zero grace window
    const state = createChildTaskDeferralState()
    shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: 0,
    })

    // when: children inactive, same id, grace already exhausted
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => false,
      graceMs: 0,
    })

    // then: it completes rather than blocking indefinitely
    expect(defer).toBe(false)
  })

  test("re-arms when a new batch of child tasks is launched after an earlier one cleared", () => {
    // given: first batch cleared and the grace window started
    const state = createChildTaskDeferralState()
    shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: CHILD_WAKE_GRACE_MS,
    })
    shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => false,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // when: a new child batch becomes active
    const defer = shouldDeferForChildTasks(state, {
      sessionID,
      currentAssistantId: "a1",
      hasActiveChildBackgroundTasks: () => true,
      graceMs: CHILD_WAKE_GRACE_MS,
    })

    // then: it defers again and the grace window is cleared
    expect(defer).toBe(true)
    expect(state.childWaitGraceStart).toBeUndefined()
  })
})
