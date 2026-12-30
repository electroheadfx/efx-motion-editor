---
phase: 261230-gft-studio-script-issue-when-delete-a-script
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/lib/ipc.ts
  - app/src/lib/ipc.scriptLibraryTransaction.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
  - app/src-tauri/src/services/script_library.rs
  - .planning/quick/261230-gft-studio-script-issue-when-delete-a-script/261230-gft-SUMMARY.md
autonomous: true
estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "Error root cause fixed — deleting a Script referenced by Rails succeeds for BOTH choices: scriptLibraryPrepareActionTransaction (app/src/lib/ipc.ts) wraps the request with toTransportPayload(request) from ./webpBytes before invoking script_library_prepare_action_transaction, so the runtime Uint8Array bytes in request.target.physicalDocument.realKeyRecords[*].payload.bytes cross the Tauri JSON boundary as canonical base64 strings instead of {\"0\":82,...} index objects; Rust canonical_records then reads payload.bytes as a base64 string and validate_prepare_request recomputes canonical_physical_hash instead of returning 'Target physical document payload bytes is malformed'. One call site covers both the referenced-deletion prepare (physicsPaintRotoScriptLibrary.ts prepareReferencedActionDeletion) and the undo/redo replay prepare (useRotoScriptLibraryController.ts createReferencedActionHistoryReplayOrchestrator); identity correlation and response validation still use the original untransformed request."
    - "Media carrier parity — Rust canonical_records mirrors the TS encodeCanonicalRecordPayloadTerm media branch: a payload carrying media (validated reference with relativePath + digest, no bytes member) canonicalizes to m + canonical_string(relativePath) + canonical_string(digest) + ';' — byte-identical to the TS m + encodeCanonicalString(media.relativePath) + encodeCanonicalString(media.digest) + ';' — instead of failing with the same bytes-malformed error; the base64-bytes branch stays byte-for-byte unchanged (golden fixture parity intact)."
    - "Root-app centered dialog — the delete-script confirmation is portaled to document.body through a small ScriptConfirmationOverlay wrapper that renders .physics-paint-script-confirmation-overlay (position: fixed; inset: 0; z-index: 72; display: grid; place-items: center; background: rgba(0, 0, 0, .24)), so the card opens centered in the Studio window on both axes instead of sitting inside the right-panel column; when document is undefined (node test harness) the wrapper returns the overlay vnode inline so the existing vnode-tree assertions still find the dialog."
    - "Dialog behavior preserved — role='dialog', aria-modal='true', aria-label 'Delete {name}', Escape calls library.cancelDelete() (idle only), Tab/Shift+Tab stays trapped inside confirmationRef, focus opens on Cancel via the existing rAF effect and restores to the triggering row trash; both choice buttons ('Keep Rails' -> confirmDelete('keep-groups'), 'Delete Script and Rails' -> confirmDelete('delete-action-and-groups')), Cancel, the inline error alert and the reference-impact block are unchanged."
    - "Tests — the old CSS regex in PhysicsPaintScriptsPanel.test.ts (max-height: calc(100% - 52px)) is updated to the new centered-card law (width: min(440px, calc(100% - 48px)), max-height: min(520px, calc(100vh - 48px)), overflow-y: auto) plus overlay/portal assertions; ipc.scriptLibraryTransaction.test.ts gains a bytes-carrying prepare case (Uint8Array -> base64 on the wire, original request untouched, prepared result resolves); a Rust unit test covers a media-only record; the focused vitest files, typecheck and cargo test --lib script_library are green; the artist's live UAT confirms both choices complete with no red banner and the dialog is centered over the Studio window."
  artifacts:
    - app/src/lib/ipc.ts
    - app/src/lib/ipc.scriptLibraryTransaction.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
    - app/src-tauri/src/services/script_library.rs
  key_links:
    - from: app/src/lib/ipc.ts
      to: app/src/lib/webpBytes.ts
      via: "scriptLibraryPrepareActionTransaction invokes with { authority, request: toTransportPayload(request) } while correlatedResult / matchesTransactionIdentity still receive the original request"
    - from: app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
      to: app/src/components/physic-paint/physicsPaintStudio.css
      via: "ScriptConfirmationOverlay renders .physics-paint-script-confirmation-overlay around the untouched .physics-paint-script-confirmation card and returns createPortal(overlay, document.body) when document exists"
    - from: app/src-tauri/src/services/script_library.rs
      to: app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts
      via: "canonical_records media carrier term m + canonical_string(relativePath) + canonical_string(digest) + ';' mirrors encodeCanonicalRecordPayloadTerm's media branch"
    - from: app/src/lib/ipc.ts
      to: app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts
      via: "prepareReferencedActionDeletion -> ports.prepare is scriptLibraryPrepareActionTransaction (createNativeReferencedActionDeletionPorts), so the transport fix unblocks both confirmDelete('keep-groups') and confirmDelete('delete-action-and-groups')"
---

<objective>
Quick 261230-gft — Studio Scripts panel: deleting a Script referenced by a Rail has two bugs, both fixed here; no paint, no persisted format, no new dependency.

1. Both choices ("Keep Rails" and "Delete Script and Rails") fail with the red banner `Target physical document payload bytes is malformed`. Root cause (verified at planning time): `prepareReferencedActionDeletion` sends the live runtime physical document — record payloads carry `bytes: Uint8Array` — through `scriptLibraryPrepareActionTransaction`; Tauri `invoke` JSON-serializes its args and turns each Uint8Array into an index object `{"0":82,"1":73,...}`; Rust `canonical_records` requires `payload.bytes` to be a base64 string (`Value::as_str`) and fails inside `validate_prepare_request` → `canonical_physical_hash`. Fix: `toTransportPayload(request)` at that one IPC boundary (the same precedent as `open_physics_paint_window` in `physicPaintBridge.ts`), plus the missing media carrier term in Rust `canonical_records` (the TS encoder emits `m<enc(relativePath)><enc(digest)>;` for reference-only records; Rust has no media branch, so a media-only record hits the same error string).
2. The confirmation dialog renders inside the Studio right panel (`.physics-paint-script-confirmation { position: absolute; inset: 44px 4px auto; }`). Move it to the app root, centered in the Studio window: portal an overlay to `document.body` with a fixed inset-0 grid-centered layer (the `physics-paint-clear-confirm-overlay` family), keeping the card markup, keyboard/focus behavior and copy byte-identical.

Purpose: the artist can delete a Rail-referencing Script from either choice, and the dialog opens centered over the Studio window instead of inside the panel column.

Output: fixed `app/src/lib/ipc.ts` prepare transport; portaled, window-centered delete confirmation in `PhysicsPaintScriptsPanel.tsx` + `physicsPaintStudio.css`; Rust media carrier parity in `script_library.rs`; updated/new tests; `261230-gft-SUMMARY.md` written with the artist's live-UAT rows PENDING.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/app/src/lib/ipc.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/lib/ipc.scriptLibraryTransaction.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src-tauri/src/services/script_library.rs

Anchors verified 2026-12-30 against the current dev tree (HEAD 76c70f6c7); re-verify with a grep before editing — line numbers drift. The artist's screenshot is `/Users/lmarques/Desktop/issue when delete a script with a rail.png` (Studio window: dialog squeezed in the right panel; red banner "Target physical document payload bytes is malformed").

Error chain (part 1):
- `app/src/lib/ipc.ts` (L1-2 imports `invoke` and `{ base64ToBytes, bytesToBase64 } from './webpBytes'`): L219-228 `scriptLibraryPrepareActionTransaction(authority, request)` calls `invokeClosedActionTransaction('script_library_prepare_action_transaction', { authority, request })`, guards `prepared`/`failed`, and returns `correlatedResult(result, matchesTransactionIdentity(result, request))`. `matchesTransactionIdentity` (L151-179) compares strings only. L134-149 `invokeClosedActionTransaction` → `safeInvoke` → `invoke`; a Rust `Err(String)` becomes `{ state: 'failed', code: 'invoke-failed', error }`.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts` L160-253 `prepareReferencedActionDeletion`: builds the request with `target.physicalDocument: proposed.proposal` (the live runtime document, `bytes` are `Uint8Array`), then `ports.prepare(authority, request)` (L239). Its port is `scriptLibraryPrepareActionTransaction` (`app/src/components/physic-paint/hooks/useRotoScriptLibraryController.ts` `createNativeReferencedActionDeletionPorts`, prepare/commit at ~L378-379). `confirmDelete(mode)` (L702-781) surfaces `prepared.error` via `deleteError.value = mapReferencedActionDeleteError(prepared.code)` and `status.value = prepared.error` — the red banner. `createReferencedActionHistoryReplayOrchestrator` (controller L100-204) uses the same prepare port for undo/redo replay (`physicalDocument: target.document`, L163).
- `app/src/lib/webpBytes.ts` L144-157 `toTransportPayload(value)` deep-converts `Uint8Array` → base64 strings (L45-60 `bytesToBase64`); `fromTransportPayload` L159-176 is the reverse. Precedent comment + fix: `app/src/lib/physicPaintBridge.ts` L5477-5480 (`open_physics_paint_window` passes `toTransportPayload(context)` because invoke JSON-serializes and turns document bytes into index objects).
- `app/src-tauri/src/services/script_library.rs`: L1244 `validate_prepare_request` calls `canonical_physical_hash(&request.target.physical_document)`; L1350-1396 `canonical_records` requires `payload.get("bytes").and_then(Value::as_str)` then `decode_base64` — both failure paths return exactly `"Target physical document payload bytes is malformed"` (L1379-1384). No `media` handling anywhere in the file (only two incidental comment hits). L1269 `canonical_string(value) = format!("s{}:{};", value.len(), value)`; L1275-1282 `canonical_bytes_payload` = `d<len>:<head-64-hex>:<tail-64-hex>;`. L1961/1966 `canonical_physical_source` calls `canonical_records`. Tests module at L3389+: `physical_document(bytes)` helper (L3356-3378), `canonical_physical_hash_accepts_base64_bytes` (L3389-3398), `canonical_physical_hash_rejects_array_bytes` (L3400-3407); golden parity tests read `app/src/lib/__fixtures__/railMotionCanonical.golden.json` (L3482, 9 documents, none carrying media — do not regenerate it).
- TS mirror: `app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts` L1599-1615 `encodeCanonicalRecordPayloadTerm` — `const media = payload.media; if (media !== undefined) return \`m${encodeCanonicalString(media.relativePath)}${encodeCanonicalString(media.digest)};\`;` else bytes token or `'u;'` (media wins when both appear). `encodeCanonicalString` is `app/src/efx-paint/document/efxPaintCanonicalEncoder.ts` L12-14: `s${value.length}:${value};`. `cloneAndFreezeRealKeyPayload` L1400-1418 preserves media-only payloads without inventing bytes. `FrameMediaReference` = `{ relativePath: 'frames/<layerId>/<keyId>.webp', digest: 64 lower-case hex, width?, height? }` (`app/src/lib/efxPaintPackage.ts` L145-150, L168-190). `isPhysicPaintRotoRealKeyPayload` L684-696 rejects payloads carrying BOTH carriers; runtime parse accepts `bytes` as Uint8Array or canonical base64 string (normalized back to Uint8Array).

Dialog placement (part 2):
- `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx` (524 lines): imports L1-3 (`lucide-preact`, `preact` types incl. `ComponentChildren`, `preact/hooks`); panel root return L209-210 (`<div class="physics-paint-scripts-panel" role="tabpanel" aria-label="Project Scripts">`); focus effect L97-129 (rAF focus on `cancelDeleteRef`, restore to `[data-action-id="..."] [data-script-delete]`); `requestRowDelete` L130-135; `</SidebarScrollArea>` at L373; confirmation block L374 `{confirmation ? (` through L478 `) : null}` — `<div ref={confirmationRef} class="physics-paint-script-confirmation" role="dialog" aria-modal="true" aria-label={...} onKeyDown={Escape + Tab trap}>` with copy, `deleteError` alert, reference-impact list, `Keep Rails` / `Delete Script and Rails` / `Cancel` buttons and the non-referenced `Delete Script` branch. `ComponentChildren` is already imported (L2).
- Portal precedents: `app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx` L4 (`import { createPortal, memo } from 'preact/compat'`) and L1494 (`dialog && typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog`); `StrokeColorFilterSelect.tsx` L15/L161; `PhysicsPaintStyledTooltip.tsx` L2/L362. `preact/compat`'s `createPortal` is re-exported from `preact` with `containerInfo` — in the node vitest environment `document` is undefined (vitest.config.ts sets no environment; tests are node), so the guard returns the vnode inline and the harness `walk`/`childrenOf` (test file L679-708) still descends into it. A partial `preact/hooks` mock co-existing with a `preact/compat` import already works in `PhysicsPaintStrokeSettingsDialog.test.ts` (mock at L1334; dialog imports `StrokeColorFilterSelect` which imports `createPortal`).
- CSS `app/src/components/physic-paint/physicsPaintStudio.css`: L3466 single-line `.physics-paint-script-confirmation { position: absolute; inset: 44px 4px auto; z-index: 8; ... min-width: min(420px, calc(100% - 8px)); max-height: calc(100% - 52px); ... overflow: auto; ... }`; L3467-3477 `.physics-paint-action-delete-groups` / `-choices` / `-choice` (+ `.recommended`, `.danger`); L3432 `.physics-paint-script-inline-error`; L4982-4983 `.physics-paint-script-confirmation > div { display: flex; justify-content: flex-end; gap: 6px; }` and `.danger`; overlay family to copy: L3481-3490 `.physics-paint-group-delete-overlay` and L4987-4995 `.physics-paint-clear-confirm-overlay` (`position: fixed; inset: 0; z-index: 72; display: grid; place-items: center; background: rgba(0, 0, 0, .24);`) with `.physics-paint-clear-confirm` (L4996-5007) as the same surface language as the Script-delete confirmation. z-index 72 sits above the play-script dialog (70) and below the brush/texture menus (80); tooltips are 60/69.
- Tests `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts`: node harness `renderPanel` (L670-690, invokes the component function directly with a mocked `preact/hooks`), `walk`/`findAll`/`textOf` (L697-735); L817 CSS regex `\.physics-paint-script-confirmation[\s\S]*?max-height:\s*calc\(100% - 52px\)[\s\S]*?overflow(?:-y)?:\s*auto` (invalidated by the new card CSS); L818 `white-space: normal` choice assertion; L846 `findAll(tree, v => v.props.role === 'dialog')` length 1; L1028-1040 `wraps only the scripts list in the scroll area and keeps the confirmation dialog outside it` (`after = normalView.slice(scrollAreaClose)` must contain `physics-paint-script-confirmation`). `ipc.scriptLibraryTransaction.test.ts`: `prepareRequest()` fixture L32-90 (`realKeyRecords: never[] = []`), prepare test L121-134 asserts `invoke` called with `{ authority, request }` (deep-equal — a deep-copied transport of the empty-records fixture stays equal). Test helper `app/src/testUtils/testWebpBytes.ts` `testWebpBytes(seed)` returns a valid 32-byte RIFF/WEBP/VP8L `Uint8Array`; `bytesToBase64` is exported from `app/src/lib/webpBytes.ts` L45.

Key conventions:
- Preact + @preact/signals (efx-preact-reactivity): no `useState`, no render-body signal writes; callbacks read signals with `.peek()`. No CSS layout change beyond the two confirmation rules.
- pnpm only; verify with `pnpm --filter efx-motion-editor exec vitest run <files>` (never watch mode) and `pnpm --filter efx-motion-editor run typecheck`; Rust: `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library`. Do NOT start the dev server — the artist runs the app.
- tsconfig has `noUnusedLocals` / `noUnusedParameters`. No new dependencies, no new test files, no new describe blocks; update only the assertions the new law invalidates.
- Use Write/Edit tools — never heredocs.
- Live UAT is the artist's (screenshots); no UI/CSS contract tests beyond the existing source-grep updates.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Transport-encode the prepare request (base64 bytes) at the IPC boundary + bytes-carrying IPC test</name>
  <precondition>app/src/lib/ipc.ts L219-228 scriptLibraryPrepareActionTransaction passes `{ authority, request }` to `invokeClosedActionTransaction('script_library_prepare_action_transaction', ...)` and line 2 imports `{ base64ToBytes, bytesToBase64 } from './webpBytes'` (grep confirmed at planning time); `pnpm --filter efx-motion-editor exec vitest run src/lib/ipc.scriptLibraryTransaction.test.ts` is green at HEAD.</precondition>
  <files>
    app/src/lib/ipc.ts
    app/src/lib/ipc.scriptLibraryTransaction.test.ts
  </files>
  <action>
    A. `app/src/lib/ipc.ts`: add `toTransportPayload` to the existing `./webpBytes` import on line 2 (currently `{ base64ToBytes, bytesToBase64 }`). In `scriptLibraryPrepareActionTransaction` (~L219-228) change the invoke argument object from `{ authority, request }` to `{ authority, request: toTransportPayload(request) }`; keep the command name `'script_library_prepare_action_transaction'`, the `prepared`/`failed` state guard, and the final `correlatedResult(result, matchesTransactionIdentity(result, request))` byte-identical — the correlation must keep reading the ORIGINAL untransformed request (its identity fields are plain strings, unaffected by the transport copy). Add a short comment above the invoke in the same framing as `app/src/lib/physicPaintBridge.ts` ~L5477-5480: invoke JSON-serializes the args, which turns the runtime document's `bytes` (Uint8Array) into index objects; `toTransportPayload` converts Uint8Array to base64 so Rust `canonical_records` reads the canonical base64 string form (`validate_prepare_request` -> `canonical_physical_hash`); this one site covers both the referenced-deletion prepare (`physicsPaintRotoScriptLibrary.ts` `prepareReferencedActionDeletion`) and the undo/redo replay prepare (`useRotoScriptLibraryController.ts` `createReferencedActionHistoryReplayOrchestrator`). Do NOT touch `invokeActionTransactionTokenCommand` (token-only requests carry no document), `scriptLibraryCommitActionTransaction`, status/recover/acknowledge/release wrappers, or `matchesTransactionIdentity`.

    B. `app/src/lib/ipc.scriptLibraryTransaction.test.ts`: inside `describe('script-library Action transaction IPC')`, right after the existing prepare test (L121-134), add one new `it` — e.g. 'transports the physical document bytes as base64 for the prepare command while correlating the original request'. Import `testWebpBytes` from `../testUtils/testWebpBytes` and `bytesToBase64` from `./webpBytes`. Build a prepare request like `prepareRequest()` but with `realKeyRecords` = one runtime record `{ kind: 'real-key', keyId: 'k1', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('gft'), width: 2, height: 2 } }` (runtime payload guard requires a valid WebP Uint8Array, never both carriers), `revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips)` and `physicalHash: buildPhysicPaintRotoProjectEquality(physicalDocument)` as today; mock `invoke.mockResolvedValueOnce({ schemaVersion: 1, state: 'prepared', ...request })`. Await `scriptLibraryPrepareActionTransaction(authority, request)` and assert: (1) it resolves to the prepared record (response validation parses the document — bytes may be a Uint8Array or base64 string — and correlation passes); (2) the invoked args are `{ authority, request: <transport copy> }` where `(invoke.mock.calls[0][1] as { request: { target: { physicalDocument: { realKeyRecords: Array<{ payload: { bytes: unknown } }> } } } }).request.target.physicalDocument.realKeyRecords[0].payload.bytes` equals `bytesToBase64(bytes)` — a base64 string, not an index object; (3) the caller's own `request.target.physicalDocument.realKeyRecords[0].payload.bytes` is still an instance of `Uint8Array` (the transport must not mutate the caller's data). Keep the existing empty-records prepare assertion (`toHaveBeenCalledWith('script_library_prepare_action_transaction', { authority, request })`) untouched — the deep copy is deep-equal.
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/lib/ipc.scriptLibraryTransaction.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <done>scriptLibraryPrepareActionTransaction passes `toTransportPayload(request)` to invoke while correlating the original request; the new bytes-carrying test proves the wire bytes are the canonical base64 string, the prepared result resolves, and the caller's request is not mutated; the existing transaction tests pass; tsc --noEmit is clean.</done>
</task>

<task type="auto">
  <name>Task 2: Delete-script confirmation -> root-app window-centered modal (portal + overlay CSS + test law)</name>
  <precondition>app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx renders `{confirmation ? (` at L374 and the `<div ref={confirmationRef} class="physics-paint-script-confirmation" role="dialog" ...>` card ends at L477 before `) : null}` at L478; physicsPaintStudio.css L3466 holds the single-line `.physics-paint-script-confirmation` absolute rule; PhysicsPaintScriptsPanel.test.ts L817 holds the `max-height: calc(100% - 52px)` regex and L1028-1040 the scroll-area source scan (grep confirmed at planning time).</precondition>
  <files>
    app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
    app/src/components/physic-paint/physicsPaintStudio.css
    app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
  </files>
  <action>
    A. `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx`:
    1. Add `import { createPortal } from 'preact/compat';` after the `preact/hooks` import (L3).
    2. Declare a private helper component `ScriptConfirmationOverlay` above `export function PhysicsPaintScriptsPanel` (right after the props interface, not exported): it takes `{ children }: { children: ComponentChildren }`, builds `const overlay = <div class="physics-paint-script-confirmation-overlay">{children}</div>;` and returns `typeof document === 'undefined' ? overlay : createPortal(overlay, document.body);` — the same guard shape as `PhysicsPaintWorkflowStrip.tsx` L1494 and `StrokeColorFilterSelect.tsx` L161, so the node-environment harness (no DOM, `document` undefined) still sees the overlay inline in the vnode tree while the real app portals it to the app root. Add a two-line comment: quick 261230-gft — the delete confirmation is a root-app modal portaled to document.body and centred over the whole Studio window (previously seated inside the right panel).
    3. In the panel return, wrap the existing dialog element (L375 `<div ref={confirmationRef} class="physics-paint-script-confirmation" role="dialog" aria-modal="true" aria-label={...}` through its closing `</div>` at L477) in `<ScriptConfirmationOverlay>` ... `</ScriptConfirmationOverlay>` directly under the existing `{confirmation ? (` ternary (L374). The dialog element itself — refs, class, role/aria attributes, onKeyDown Escape + Tab trap, the `<strong>Delete "{confirmation.name}"?</strong>` title, the `deleteError` alert, the `referenceImpact` block, the three choice buttons and handlers, the non-referenced Cancel/Delete Script branch — stays byte-identical. Do NOT touch the focus `useEffect` (L97-129), `requestRowDelete` (L130-135), the refs, `ComponentChildren` import (already at L2) or any other panel JSX.

    B. `app/src/components/physic-paint/physicsPaintStudio.css`: replace the single-line `.physics-paint-script-confirmation { position: absolute; inset: 44px 4px auto; ... }` rule at L3466 with two rules plus a short comment (quick 261230-gft):
    1. `.physics-paint-script-confirmation-overlay { position: fixed; inset: 0; z-index: 72; display: grid; place-items: center; background: rgba(0, 0, 0, .24); }` — mirrors `.physics-paint-clear-confirm-overlay` (~L4987-4995).
    2. `.physics-paint-script-confirmation` becomes a multi-line centered card: `display: flex; flex-direction: column; gap: 8px; width: min(440px, calc(100% - 48px)); max-height: min(520px, calc(100vh - 48px)); padding: 12px; border: 1px solid #737980; border-radius: 7px; overflow-y: auto; background: #292b2d; box-shadow: 0 12px 28px rgba(0,0,0,.45); font-size: 11px;` — drop the old `position: absolute`, `inset`, `z-index: 8`, `min-width: min(420px, ...)` and `max-height: calc(100% - 52px)`. Leave everything else untouched: `.physics-paint-action-delete-groups` / `-choices` / `-choice` (+ `.recommended`, `.danger`) L3467-3477, the L4982 `> div` and L4983 `.danger` rules, `.physics-paint-script-inline-error` L3432, and the `physics-paint-clear-confirm-*` family.

    C. `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts` — update only assertions invalidated by the new law:
    1. L817 (inside 'routes only closed controller choices and keeps long content in the approved scrollable family'): replace the `max-height:\s*calc\(100% - 52px\)` regex with the new law — an overlay assertion such as `expect(css).toMatch(/\.physics-paint-script-confirmation-overlay\s*\{[^}]*position:\s*fixed[^}]*place-items:\s*center/)` and a card assertion `expect(css).toMatch(/\.physics-paint-script-confirmation\s*\{[\s\S]*?max-height:\s*min\(520px, calc\(100vh - 48px\)\)[\s\S]*?overflow(?:-y)?:\s*auto/)`. Keep the `white-space: normal` choice assertion and all `confirmDelete` call-routing assertions unchanged.
    2. L1028-1040 ('wraps only the scripts list in the scroll area and keeps the confirmation dialog outside it'): keep the scroll-area assertions; after the existing `expect(after).toContain('physics-paint-script-confirmation')` add portal assertions on the panel source: `expect(panel).toContain("import { createPortal } from 'preact/compat';")`, `expect(panel).toContain('createPortal(overlay, document.body)')`, `expect(panel).toContain('physics-paint-script-confirmation-overlay')` and `expect(after).toContain('<ScriptConfirmationOverlay>')`. Optionally rename the `it` to say the dialog is portaled to the app root.
    3. Nothing else changes: the node-harness assertions keep passing because the `<ScriptConfirmationOverlay>` vnode carries the dialog vnode as `props.children`, which `walk`/`childrenOf` (L679-708) descends into — `findAll(tree, v => v.props.role === 'dialog')` = 1 at L846, copy assertions, `findOne` on the `Keep Rails` / `Delete Script and Rails` buttons. No new test files and no new describe blocks.
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <done>The delete confirmation is portaled to document.body inside a fixed inset-0 grid-centered overlay (z-index 72, backdrop rgba(0, 0, 0, .24)); the card is width min(440px, calc(100% - 48px)) with max-height min(520px, calc(100vh - 48px)) and overflow-y auto; dialog markup, Escape/Tab trap, focus open/restore, copy and button routing are unchanged; the node-harness fallback returns the overlay inline; the panel test file passes; tsc --noEmit is clean.</done>
</task>

<task type="auto">
  <name>Task 3: Rust canonical_records media carrier parity (reference-only records hash instead of failing)</name>
  <precondition>app/src-tauri/src/services/script_library.rs has `fn canonical_string` at L1269 (`format!("s{}:{};", value.len(), value)`), `fn canonical_records` at L1350-1396 with the bytes-only carrier at L1379-1384, and the tests module `physical_document(bytes)` helper at ~L3356-3378 next to `canonical_physical_hash_accepts_base64_bytes` at ~L3389; `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` is green at HEAD (grep confirmed at planning time).</precondition>
  <files>
    app/src-tauri/src/services/script_library.rs
  </files>
  <action>
    A. `canonical_records` (L1350-1396): replace the bytes-only carrier computation (L1379-1384 `let bytes_encoded = payload.get("bytes").and_then(Value::as_str)...` + `let bytes = decode_base64(bytes_encoded)...` and the later `encoded.push_str(&canonical_bytes_payload(&bytes));`) with a payload-term computation that mirrors TS `encodeCanonicalRecordPayloadTerm` (`physicsPaintRotoPhysicalModel.ts` L1599-1615, media branch L1611) — media wins when present, exactly like TS:
    - When `payload.get("media")` is a JSON object: read `relativePath` and `digest` as strings (`media.get("relativePath").and_then(Value::as_str)` and `media.get("digest").and_then(Value::as_str)`; either missing -> `Err("Target physical document payload media is malformed".to_string())`) and build the term `format!("m{}{};", canonical_string(relative_path), canonical_string(digest))` — byte-identical to the TS `m` + `encodeCanonicalString(media.relativePath)` + `encodeCanonicalString(media.digest)` + `;` (both fields are ASCII; `canonical_string` at L1269 is the same `s<len>:<value>;` law as `encodeCanonicalString` in `app/src/efx-paint/document/efxPaintCanonicalEncoder.ts` L12-14).
    - Otherwise: keep the existing bytes branch verbatim — `payload.get("bytes").and_then(Value::as_str)` then `decode_base64`, both mapping to `"Target physical document payload bytes is malformed"`, then `canonical_bytes_payload(&bytes)`.
    Push the term with `encoded.push_str(&payload_term);` at the SAME ordinal — after the four pushes (key_id, app_frame, frame_index, payload_app_frame) and before `canonical_optional_number(width)` — and leave the `ordered.sort_by` keyId ordering and the `format!("{}:{encoded}", ordered.len())` tail untouched. Do NOT change `canonical_bytes_payload`, `canonical_physical_source`, `validate_prepare_request`, or the golden fixture parity tests (L3475+, `railMotionCanonical.golden.json` stays frozen — none of its 9 documents carry media).

    B. Add one Rust unit test in the `mod tests` canonical block next to `canonical_physical_hash_accepts_base64_bytes` (~L3389-3400), e.g. `canonical_physical_hash_accepts_media_reference_records`: start from `physical_document(json!("dGVzdA=="))` and replace `realKeyRecords[0].payload` with `{ "frameIndex": 0.0, "appFrame": 0.0, "media": { "relativePath": "frames/layer-1/k1.webp", "digest": <64 lower-case hex chars, e.g. "a".repeat(64)> }, "width": 2.0, "height": 2.0 }` (media-only: no `bytes` member). Assert `canonical_physical_hash(&document)` is Ok and deterministic (call twice), and assert `canonical_physical_source(&document)` contains the exact term built with `format!("m{}{};", canonical_string("frames/layer-1/k1.webp"), canonical_string(&digest))`. Add a comment (quick 261230-gft): reference-only records carry `media` and no `bytes`; the TS encoder emits the `m...;` term; without this mirror the Rust prepare failed with the same "payload bytes is malformed" error as the transport bug.
  </action>
  <verify>
    <automated>cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library</automated>
  </verify>
  <done>canonical_records canonicalizes a media-carrying payload with the TS-identical `m<enc(relativePath)><enc(digest)>;` term at the same ordinal and still canonicalizes base64 `bytes` records byte-for-byte as before; the new Rust unit test passes; the golden fixture parity tests stay green.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Studio webview -> Tauri command `script_library_prepare_action_transaction` | the runtime physical document (Uint8Array `bytes`) crosses the JSON IPC boundary |
| Rust `canonical_records` <- prepared request `target.physical_document` | canonical hash recomputation over untrusted JSON records |
| Confirmation dialog -> DOM mount | portal move from the right panel to `document.body` |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-gft-01 | Tampering | IPC transport of the prepare request (`scriptLibraryPrepareActionTransaction`) | medium | mitigate | `toTransportPayload(request)` converts only `Uint8Array` values to canonical base64 at the boundary; identity fields stay plain strings validated by `matchesTransactionIdentity` against the original request; Rust `validate_prepare_request` still recomputes `canonical_physical_hash` and rejects any mismatch |
| T-261230-gft-02 | Tampering | Rust `canonical_records` media carrier term | medium | mitigate | media branch mirrors the TS term `m` + `canonical_string(relativePath)` + `canonical_string(digest)` + `;` (ASCII fields, same length law); bytes branch untouched; golden fixture parity test pins existing documents; a Rust unit test pins the new term |
| T-261230-gft-03 | Spoofing | delete confirmation overlay portal (`ScriptConfirmationOverlay`) | low | mitigate | the portal only moves the DOM mount to `document.body`; `role="dialog"`, `aria-modal="true"`, Escape-to-cancel, Tab trap and focus restore stay on the same card element; no new input surface |
| T-261230-gft-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependency and no install task — package.json, lockfiles and Cargo.toml untouched; package-legitimacy gate not triggered |
</threat_model>

<verification>
- `pnpm --filter efx-motion-editor exec vitest run src/lib/ipc.scriptLibraryTransaction.test.ts src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts` — green.
- `pnpm --filter efx-motion-editor run typecheck` — clean.
- `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` — green.
- `grep -n "toTransportPayload(request)" app/src/lib/ipc.ts` — the single transport wrap in `scriptLibraryPrepareActionTransaction`.
- `grep -n "createPortal(overlay, document.body)" app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx` — the portal site.
- `grep -n "physics-paint-script-confirmation-overlay" app/src/components/physic-paint/physicsPaintStudio.css` — the fixed centered overlay rule.
- `grep -n "canonical_string(relative_path)" app/src-tauri/src/services/script_library.rs` — the media carrier term in `canonical_records`.
- Live UAT (artist, screenshots — no automated UI test): deleting a Script referenced by Rails opens the confirmation centered in the Studio window over a dimmed backdrop; "Keep Rails" completes (Rails become detached, timeline space kept); "Delete Script and Rails" completes (Script and referencing Rails removed); no red "Target physical document payload bytes is malformed" banner; Cancel/Escape close the dialog and restore focus to the row trash; a Script not referenced by Rails still deletes via the compact Delete Script card.
</verification>

<success_criteria>
- Both delete choices for a Rail-referencing Script complete without the malformed-payload error: the prepare request carries base64 `bytes` on the wire via `toTransportPayload` in `app/src/lib/ipc.ts`, and Rust `canonical_records` also hashes media-only (reference-only) records with the TS-identical `m...;` term.
- The delete-script confirmation is a root-app modal: portal to `document.body`, fixed inset-0 grid-centered overlay (z-index 72, backdrop rgba(0,0,0,.24)), centered card `width: min(440px, calc(100% - 48px))`, `max-height: min(520px, calc(100vh - 48px))`, `overflow-y: auto`; keyboard/focus behavior and copy unchanged.
- Tests: the two focused TS test files and the Rust `script_library` suite are green; typecheck clean; no new test files; no new dependency; golden fixture untouched.
- SUMMARY written with the artist's live-UAT rows PENDING.
</success_criteria>

<assumption_delta_decision>
no change — the prepare request now crosses the wire in the canonical base64 form the Rust contract already documents (52.1 D-05); no persisted format, schema, AQTL version, store setter or engine law changes; the Rust media term mirrors an existing TS encoder branch (no fixture regeneration); the dialog's DOM mount moves to document.body with identical markup and behavior; no new dependency.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-gft-studio-script-issue-when-delete-a-script/261230-gft-SUMMARY.md` when done
</output>
