---
status: testing
phase: 66-reference-placement-paint-stamp
source: [66-VERIFICATION.md]
started: 2026-12-17T10:53:38Z
updated: 2026-12-17T10:53:38Z
---

## Current Test

number: 1
name: Place the reference, Paint, move the reference (or pick another image), Paint again
expected: |
  The second Paint composites onto the first stamped pixels; transform/opacity/visible controls are unchanged
awaiting: user response

## Tests

### 1. Place the reference, Paint, move the reference (or pick another image), Paint again
expected: The second Paint composites onto the first stamped pixels; transform/opacity/visible controls are unchanged
result: [pending]

### 2. Start a Paint on a real key and end a stroke on that key during the decode/encode awaits
expected: Paint aborts with "The key's script changed — nothing changed." and leaves key bytes, script state and durable bases untouched
result: [pending]

### 3. Design a real key, click Paint, then draw a stroke and re-render
expected: The canvas shows the stamped key right after Paint; the next stroke merges over the stamped pixels; reload/re-render keeps it
result: [pending]

### 4. With an undecodable reference source, open the Photo Reference dialog and watch Studio
expected: One decode attempt, no decode/re-render spin, Paint shows "Reference image could not be decoded"; the button enables once a normal shared decode settles
result: [pending]

### 5. Open Studio -> Photo Reference dialog; inspect the full-width Paint footer button in each disabled state
expected: Full-width primary Stamp button after the actions row; native disabled attribute with the locked title (no standing warning line)
result: [pending]

### 6. Paint a scripted key
expected: Stamps immediately with no confirmation modal; the key's script is silently purged (D-09 superseded)
result: [pending]

### 7. Zoom in/out with the ghost visible
expected: The ghost matches the stamped result at any zoom
result: [pending]

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps
