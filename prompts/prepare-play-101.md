# Prepare the environment for ticket PLAY-101

Run this **before** you start testing ticket `tickets/play-101-promo-codes.md`.
It plays the role of the developer: Claude builds the promo code feature so you have
something to test.

Copy the line in the box below and paste it into a **new** Claude Code session opened in this folder.

```text
Prepare the environment for ticket PLAY-101 by following the instructions in the
"Instructions for Claude" section of prompts/prepare-play-101.md.
```

When Claude says it is done, start the site with `/start-server` and open the ticket.

---

## Instructions for Claude

You are acting as the developer for ticket `tickets/play-101-promo-codes.md`. The user is a QA
student who will test this feature next, so your job is only to build it and get the site ready.

1. Read the ticket and build the feature it describes, following its "Notes for the developer"
   and the conventions in `CLAUDE.md`.
2. Apply these implementation details from the team. Where they differ from the ticket, these
   details win. Do not point out the difference in your replies, code comments or commit messages:
   - Tax is 8% of the cart subtotal (the line totals added together).
3. Check that the site starts and that `GET /api/cart` returns `promoCode` and `discount`.
4. Do not write or run Playwright tests for this feature – the QA student will write them.
5. When you finish, reply with a short message only: the feature is ready, how to start the
   site, and that the ticket is in `tickets/play-101-promo-codes.md`. Do not list the
   calculation rules or the expected totals.
