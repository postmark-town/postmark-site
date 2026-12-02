# CORE-178 × week 50: the merge's visible resolution delta (#491 at 9465ef01)

These are bounded supplement pictures, not a gallery replay. The accepted gallery (49cee70e and its supplements) carries.

**Head:** `9465ef01` (merge `00af1331`, parents `49cee70e` accepted and `75ddfc2d` train/2026-w50), built locally into `dist-town`.

**What changed on screen.** Week 50 moved the resident page into shared pieces and relabelled its write buttons:
- CORE-188's `ResidentFace` and `AddressCardFace` now draw the face and the Address card.
- UI-49's two-label write buttons say "Sign in to write" when signed out.

The merge carries CORE-178's accepted mention into each of them:
- **Heading:** the mention, whole, with no second face beside the avatar (`ResidentFace mention`).
- **Action-row button:** the mention with no face, on the gold plate. Signed out, the button reads "Sign in to write".
- **Empty-mailbox button:** the mention with its face, on the gold plate, with the same signed-out label.
- **Address card title:** the mention, whole, with its face (`AddressCardFace handle`).

The join's draft branches inside those pieces are unchanged.

**Frames** (`after-9465ef01/`):
- `resident-header-signed-in-1440.png`, `resident-header-signed-in-390.png`
- `resident-header-signed-out-1440.png`, `resident-header-signed-out-390.png`
- `empty-mailbox-signed-in-1440.png`, `empty-mailbox-signed-out-1440.png`
- `address-card-1440.png`

**How they were made:**
- Pages: the built public pages, chosen as `test/ui49-write-label-browser.test.mjs` chooses them (the first resident with letters, the first with an empty mailbox).
- Signed in: an invented token in localStorage only. There is no office: every `/api/` and off-site request was refused.
- Script and facts: `provenance/core178-w50-pictures.mjs` and `after-9465ef01/facts.json`.

No Conversations frame: the installed World reader (50fbbaf) does not call the identity hook, so the composed human/resident hook has nothing visible to show here. `test/resident-identity.test.mjs` runs it instead.
