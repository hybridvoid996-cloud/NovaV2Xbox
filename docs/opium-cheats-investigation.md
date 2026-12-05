# Opium Cheats investigation

Inspected the publicly served site at https://opium.best/ and its linked loader/UI assets. Numeric string encoding was decoded as data, without executing downloaded JavaScript.

The Cheats UI uses a separate WebSocket service. A single read-only connection to the service received a JSON `hello` with support for Kahoot and Blooket. It was then closed. That initial probe did not join a room. In subsequent user-authorized testing, one bot at a time joined a user-provided Blooket room successfully; explicit leave requests were acknowledged after each test. No user credentials were used and no answer was submitted. The room PIN is not stored in this document.

The public assets contain the control UI, not the bot engine. Copying that UI does not create an independent Nova bot backend. Service uptime, protocol stability, usage permission, and actual joins/answers remain unverified. A private host-approved test room and an approved backend are required before enabling purchases.

Two separate draft products are listed at 5,000,000 Nova Coins each. Both are unavailable, cannot charge coins, and do not inherit access from the older quiz-client packs. No operational bot client is claimed by this change.

Follow-up: the service identified Gold Quest, reported one successful join and accepted a new-question request. Its room-state response still reported phase `Lobby`; no question event arrived during the bounded test. Answer submission remains unverified until the host starts the round.

Completed host-approved Gold Quest test: one bot joined, received a four-choice question, submitted one manual test choice, and received an incorrect-answer result. Departure was acknowledged. This verifies delivery, not correctness or automatic answer discovery. Blooket Bot Tools is now a separate 5m purchase with an original Nova client; Kahoot remains disabled. UI allows 1–5 bots, defaults to one; only the single-bot Gold Quest flow was live-tested.

Nova browser UI verification: connected from the browser, joined one bot in the approved room, displayed the question and four answers, submitted a manually selected answer, received “Correct answer”, then left using Nova’s Leave button. No coins were charged; the local developer preview did not alter production ownership.

Kahoot follow-up: a single bot joined the user-approved host room, received a survey in ready and then start phases, submitted option index zero once, and received a botAnswer event. A jumble followed and was deliberately left unanswered. The new Kahoot pack costs 5m, supports single-choice quiz/survey/poll questions, and explicitly excludes jumble, typed and multi-select formats. No room PIN is recorded here.
