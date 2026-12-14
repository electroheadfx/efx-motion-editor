# Deferred items — quick 261207-h1u

Out-of-scope discoveries logged during execution. Not fixed by this task.

## Pre-existing failure: brushGroupMedium.test.ts

- **File:** `app/src/components/physic-paint/view/brushGroupMedium.test.ts`
- **Test:** `a cross-group pick applies the group medium (64-12 MED-28) > a cross-group pick of Pen lands the acrylic record then the Pen bag`
- **Symptom:** float mismatch in "the Pen bag size, via the live response":
  `expected -12.750175782799811 to be -15.405475508456291`
- **Why deferred:** proven unrelated to this task — the suite imports none of the
  modules changed by 261207-h1u (`rightPanelTabDetach.ts`, `floatingSheetStack.ts`,
  `PhysicsPaintRightPanel.tsx`, `PhysicsPaintDetachedTabModal.tsx`,
  `PhysicsPaintStudioView.tsx`), the value is deterministic, and the test was last
  touched by commit `8f80b3723` (quick 261202-m70).
- **Proof of isolation:** full `src/components/physic-paint/view` sweep after this
  task's fixes shows this as the ONLY failure (3189/3190 passing).
