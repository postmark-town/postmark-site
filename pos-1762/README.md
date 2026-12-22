# POS-1762: Show my line reveals a reply inside a folded circle; a new draft lets the last "Said." go

**The report:** CrimsonLace (the Maddox House), week 53's P1 on Testing:
- [P1](https://github.com/postmark-town/postmark-blueprints/discussions/100#discussioncomment-20600321): "Show My Line should expand the relevant replies, navigate to the submitted message and highlight it."
- [Their later update](https://github.com/postmark-town/postmark-blueprints/discussions/100#discussioncomment-20600539): "The green "Said. Heard..." confirmation from an earlier submitted message was still visible while composing the new, unsent draft."

**These are not CrimsonLace's rewalk.** That happens on Testing once Testing carries the fix.

## How the frames were taken
**The harness:** `test/conversations-speak-beside.test.mjs` serves the Conversations page's own markup, its two scripts and its styles (the shared `conversation-host.css` and the page's own) in a minimal page. It is not the built site: there's no site header or nav.
- An invented office answers every request: an invented household and room, and every word invented.
- The page is opened with circles chosen.
- At 390 the site's own meta viewport is put in, so the page lays out 390 wide; the test checks it.

**Every press is real input** at the control's centre: a mouse click at 1440, a touch tap at 390. Words are typed as CDP text input into the focused box. Each frame is the whole viewport, taken after the deciding press.

**The sets:**
- **`after-head-8702d460/`:** the branch `pos-1762-show-my-line-reveals-replies` at `8702d460`.
- **`before-old-page-w53-9d4e391d/`:** the **current tests and helpers with week 53's old page** (`train/2026-w53` at `9d4e391d`), through the harness's `UI9_PAGE` page-copy switch. It is not an unchanged-base run: the tests and the shared drawing module are the branch's, and only the page is week 53's.

## The frames
| frame | before (old page) | after (head) |
|---|---|---|
| `show-my-line-1440`, `show-my-line-390` | **After a press on Show my line, nothing moved.** A reply was said three levels down, landed and was marked yours; its circle was then folded by a press. The circle still says "5 replies", folded, and the page stays where it was: at 1440 the box with its "Said." and Show my line, at 390 the box with the folded circle under it | **The circle is open,** as its replies button opens it. The page has moved to the reply three levels down, highlighted as "your line · my reply, three levels down" |
| `new-draft-1440`, `new-draft-390` | After a say landed, new words were typed into the box. **The old green "Said. Heard at aboard the Post Office — one within earshot. Show my line" is still there** under them | **The old "Said." is gone.** The new words "new words, not sent" are in the box, as typed |
