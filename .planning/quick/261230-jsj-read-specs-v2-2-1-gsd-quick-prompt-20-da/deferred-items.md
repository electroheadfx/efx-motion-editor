## Deferred Items

- Pre-existing failure: `PhysicsPaintLoopClipRail.test.tsx.test.ts` renders `PhysicsPaintScriptsPanel` with a mock library missing `recoveryReady`, so `library.recoveryReady.value` throws at `PhysicsPaintScriptsPanel.tsx:68` (`integrated Loop Clip ownership through all nine tracer checks` fails).
  status: open
  **What:** Introduced by commit `1e179ae90` (quick 261230-gft, before the 261230-jsj base `05a1150be`), which added the `library.recoveryReady.value` read to the Scripts panel without updating this test's mock. Untouched by 261230-jsj; out of scope for this quick.
