---
status: complete
phase: 66-reference-placement-paint-stamp
source: [66-VERIFICATION.md]
started: 2026-12-17T10:53:38Z
updated: 2026-12-17T14:31:00.608Z
---

## Current Test

[testing complete]

## Tests

### 1. Place the reference, Paint, move the reference (or pick another image), Paint again
expected: The second Paint composites onto the first stamped pixels; transform/opacity/visible controls are unchanged
result: pass

### 2. Start a Paint on a real key and end a stroke on that key during the decode/encode awaits
expected: Paint aborts with "The key's script changed — nothing changed." and leaves key bytes, script state and durable bases untouched
result: pass

### 3. Design a real key, click Paint, then draw a stroke and re-render
expected: The canvas shows the stamped key right after Paint; the next stroke merges over the stamped pixels; reload/re-render keeps it
result: pass

### 4. With an undecodable reference source, open the Photo Reference dialog and watch Studio
expected: One decode attempt, no decode/re-render spin, Paint shows "Reference image could not be decoded"; the button enables once a normal shared decode settles
result: pass

### 5. Open Studio -> Photo Reference dialog; inspect the full-width Paint footer button in each disabled state
expected: Full-width primary Stamp button after the actions row; native disabled attribute with the locked title (no standing warning line)
result: pass

### 6. Paint a scripted key
expected: Stamps immediately with no confirmation modal; the key's script is silently purged (D-09 superseded)
result: pass

### 7. Zoom in/out with the ghost visible
expected: The ghost matches the stamped result at any zoom
result: pass

## Summary

total: 7
passed: 7
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
