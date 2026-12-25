# Frontend handoff

Start with [PRODUCT_SPEC.md](PRODUCT_SPEC.md), [API_CONTRACT.md](API_CONTRACT.md), [shared/contracts.ts](../shared/contracts.ts), and the existing [API client](../frontend/src/api.ts). Keep user-facing text Turkish and use `VITE_PROJECT_NAME` for the app name.

The React app currently provides a connection check. Build the final screens and routing in `frontend/`. Use the canonical share paths `/quiz/:code` and `/yonet/:code`. You can choose the remaining app routes.

| Screen | Integration |
| --- | --- |
| Home | Provide “Test oluştur” and code entry. Normalize manual input with `codeSchema`, then use `api.quiz(code)` and navigate to `/quiz/CODE`. Show invalid and missing code states. |
| Quiz personalization | Build a local `QuizInput` draft with creator name, title, optional welcome message, and an avatar from `AVATARS`. Use `DEFAULT_QUIZ_TITLE` and validate before moving on. |
| Question builder | Use `api.categories()`, `api.templates(category)`, and `api.randomTemplates()`. Copy each selected template and its option array. Keep stable local editor keys for draft reorder. Allow custom additions, removal, all four option edits, and one explicit correct choice. Correct option positions are one-based. Render a ten-question progress indicator and make reorder operable with keyboard and touch. |
| Publication and sharing | Validate with `publishSchema`. Use Turnstile action `publish` when configured and call `api.publish(draft)`. Present the public URL/code for sharing and the private management link in a separate owner-only section with its own copy action. Explain how to save it and what happens if it is lost. Disable duplicate submits and avoid automatically repeating a publication after an ambiguous network failure. |
| Public welcome | Use `api.quiz(code)` and check `api.attempt(code)` for recoverable play or results. A missing browser or attempt is an ordinary first visit. Show closed status together with any recoverable attempt or result. |
| Gameplay | Use `api.start(code)`, which initializes the browser session before start. Render the returned `AttemptState`. Send the displayed positions to `api.answer(code, {...})` and replace the screen with the next returned state. Lock input while the answer is pending. On stale or ambiguous requests, call `api.attempt(code)` and render its state. |
| Result and letter | Use the returned completed `AttemptState`. `api.result(code)` can retrieve score independently. Pending registration shows name and optional multiline letter fields. Submit through `api.register` with Turnstile action `register` in production. Show the leaderboard link after registration and preserve the personal score if the entry is removed. |
| Restricted leaderboard | Use `api.leaderboard(code, limit, offset)`. Render rank, name, and score from the server in their returned order. On 403, show why the board is locked and offer the relevant participation or registration action. |
| Management dashboard | At `/yonet/:code`, exchange a fragment secret if present, then call `api.dashboard(code)`. Use `api.edit` with the entire `QuizInput` while `canEdit` is true. Use `api.setStatus` to close or reopen. Use `api.managedLeaderboard` for moderation, `api.removeEntry` to remove one score and its letter, and `api.deleteQuiz` for permanent deletion. Confirm destructive actions and refresh dashboard stats after changes. |
| Letters inbox | Use `api.letters(code, limit, offset)` for the owner list and dashboard stats for the unread count. Show a distinct unread state and an empty inbox state. Opening the inbox alone leaves letters unread. |
| Individual letter | Use `api.letter(code, id)`, then `api.readLetter(code, id)` when the owner opens it. Use `api.deleteLetter(code, id)` for deletion. Display content as text with preserved line breaks. Confirm deletion and refresh the unread count. |
| Loading, empty, and error states | Map stable codes as described in the API contract. Provide recoverable states for offline requests, deleted resources, expired sessions, closed quizzes, empty leaderboards, and empty inboxes. Use accessible status announcements and preserve draft and form inputs when a write fails. |

## Owner link handling

On the management route, parse `secret` from `location.hash`, keep it in component memory, and strip the fragment from the address bar with `history.replaceState`. Do this before loading any optional analytics or third-party scripts. Call `api.exchangeOwnerSecret(code, { secret, remember })` and use the issued cookie for later calls. Do not put the secret in navigation state that persists, local storage, query parameters, analytics, or logs. Save only references such as code, title and timestamp in a browser list of created quizzes. The “Bu tarayıcıda hatırla” choice sets the longer owner session; the original private link remains the cross-device recovery mechanism. Keep the publication response in memory while the sharing screen is open so the owner can save the private link.

## Presentation

Use a warm mobile-first layout with cream, soft rose, muted pink, and warm complementary colors. Make the tone suitable for friends as well as partners. Give the letters an envelope treatment and use subtle, reduced-motion-aware transitions. Ensure legible contrast, labeled controls, visible keyboard focus, comfortable touch targets, and layout support for longer Turkish strings. Render user-authored names, questions, welcome messages, and letters as React text. Use `white-space: pre-wrap` for letter bodies.

Test the finished UI using two distinct browser profiles for owner and participant, then refresh during gameplay, after the final answer, and after name registration. Check that closing a quiz still allows an active participant to finish, that the participant can see their leaderboard after registering, and that the inbox stays owner-only.
