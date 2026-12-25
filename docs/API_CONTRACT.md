# API contract

Every route below is under `/api/v1`. The frontend adapter is [frontend/src/api.ts](../frontend/src/api.ts). Runtime request schemas, response types, and Turkish error messages are in [shared/contracts.ts](../shared/contracts.ts). Domain constants are in [shared/domain.ts](../shared/domain.ts).

Success responses have a `data` field. Errors have an `error` field. JSON request bodies require `Content-Type: application/json`. A dash in the request column means there is no body. Unknown fields in JSON bodies are rejected. Writes require the configured frontend `Origin`. Use `credentials: 'include'` on all calls. All API responses use `Cache-Control: no-store`.

## Requests and responses

| Method and path | Access | Request | Success data |
| --- | --- | --- | --- |
| GET `/health` | Public | — | `{ ok: true }` |
| GET `/question-bank/categories` | Public | — | Array of `{ id, name }` |
| GET `/question-bank/templates` | Public | Optional `category` query | `QuestionTemplate[]` |
| GET `/question-bank/random` | Public | — | Ten distinct `QuestionTemplate` items |
| POST `/browser-session` | Public | — | `{ ready: true }` plus browser cookie |
| POST `/quizzes` | Public | `PublishInput` | 201 `PublishedQuiz` |
| GET `/quizzes/:code` | Public | — | `PublicQuiz` |
| POST `/quizzes/:code/attempt` | Browser cookie | — | 201 new or 200 resumed `AttemptState` |
| GET `/quizzes/:code/attempt` | Attempt browser | — | `AttemptState` |
| GET `/quizzes/:code/attempt/question` | Active attempt browser | — | `CurrentQuestion` |
| POST `/quizzes/:code/attempt/answers` | Active attempt browser | `AnswerInput` | `AttemptState` |
| GET `/quizzes/:code/attempt/result` | Completed attempt browser | — | `Score` |
| POST `/quizzes/:code/attempt/registration` | Completed attempt browser | `FinalizeInput` | Completed `AttemptState` |
| DELETE `/quizzes/:code/attempt/registration` | Registered attempt browser | — | Completed `AttemptState` with `registration: "removed"` |
| GET `/quizzes/:code/leaderboard` | Owner or visible registered participant | Pagination | `Page<LeaderboardEntry>` |
| POST `/quizzes/:code/manage/session` | Private owner secret | `ManagementInput` | `ManagementSession` plus owner cookie |
| GET `/quizzes/:code/manage` | Owner cookie for quiz | — | `ManagementQuiz` |
| PUT `/quizzes/:code/manage` | Owner cookie for eligible quiz | `QuizInput` | Updated `ManagementQuiz` |
| PATCH `/quizzes/:code/manage/status` | Owner cookie for quiz | `{ status: 'open' \| 'closed' }` | Updated `PublicQuiz` |
| DELETE `/quizzes/:code/manage` | Owner cookie for quiz | — | `{ deleted: true }` |
| GET `/quizzes/:code/manage/leaderboard` | Owner cookie for quiz | Pagination | `Page<ManagedLeaderboardEntry>` |
| DELETE `/quizzes/:code/manage/entries/:id` | Owner cookie for quiz | Entry UUID in path | `{ deleted: true }` |
| GET `/quizzes/:code/manage/letters` | Owner cookie for quiz | Pagination | `Page<Letter>` |
| GET `/quizzes/:code/manage/letters/:id` | Owner cookie for quiz | Letter UUID in path | `Letter` |
| PATCH `/quizzes/:code/manage/letters/:id/read` | Owner cookie for quiz | Letter UUID in path | `{ readAt: string }` |
| DELETE `/quizzes/:code/manage/letters/:id` | Owner cookie for quiz | Letter UUID in path | `{ deleted: true }` |

Pagination takes decimal `limit` (1–50, default 20) and `offset` (0–10,000, default 0). Use the returned `nextOffset` until it is null. Concurrent moderation can shift later pages. Successful responses are 200 unless specified.

### Input fields

| Contract | Fields and validation |
| --- | --- |
| `QuizInput` | Required `creatorName` (1–50), optional `title` (1–100 if provided, defaults to “Beni ne kadar tanıyorsun?”), optional nullable `welcomeMessage` (max 500), optional nullable enum `avatar`, and exactly ten `questions`. |
| Question | `text` (1–240), `options` (tuple of four strings, 1–120 each), `correctOption` (integer 1–4). Array order defines position. |
| `PublishInput` | `QuizInput` plus `turnstileToken` (up to 2,048 characters, required by production). |
| `AnswerInput` | `questionPosition` (integer 1–10), `optionPosition` (integer 1–4). Example `{ "questionPosition": 1, "optionPosition": 3 }`. |
| `FinalizeInput` | `displayName` (1–50), optional multiline `letter` (max 2,000, empty is omitted), plus `turnstileToken` for production registration. |
| `ManagementInput` | `secret` (64 lowercase hex characters), optional `remember` (boolean, default false). |

Lengths are measured after trimming. JSON requests are capped at 64 KiB. Normalize codes to uppercase before forming paths so the path-scoped owner cookie is sent. Public code lookup accepts either case.

### Response fields

- `QuestionTemplate` has `id`, `category`, `text`, and four suggested `options`. Categories use the IDs returned by the category endpoint.
- `PublicQuiz` has `code`, `creatorName`, `title`, nullable `welcomeMessage` and `avatar`, `questionCount`, and `status` (`open` or `closed`).
- `PublishedQuiz` has `quiz`, `publicUrl`, `managementUrl`, and `managementSecret`. Treat the latter two fields as credentials.
- Active `AttemptState` has `status: "active"`, `answeredCount`, and `question`. `CurrentQuestion` has one-based `position`, `text`, and `options`, each with one-based `position` and `text`.
- Completed `AttemptState` has `status: "completed"`, `answeredCount: 10`, `result` (`Score`), and `registration` (`pending`, `registered`, or `removed`). `Score` has `score`, `maxScore`, and `correctCount`.
- `LeaderboardEntry` has `displayName`, `score`, and `rank`. `ManagedLeaderboardEntry` adds a moderation `id`. `Page<T>` has `items` and `nextOffset` (number or null).
- `ManagementSession` has `expiresAt`. `ManagementQuiz` has `quiz`, `createdAt`, `canEdit`, `questions` including the correct options, and `stats` containing `participantCount`, nullable `averageScore` and `highestScore`, and `unreadLetterCount`.
- `Letter` has `id`, `displayName`, `text`, `createdAt`, and nullable `readAt`. Timestamps in API responses use ISO 8601 UTC.

### Example JSON

Public info

```json
{"data":{"code":"DENEM2","creatorName":"Deniz","title":"Beni ne kadar tanıyorsun?","welcomeMessage":null,"avatar":"yildiz","questionCount":10,"status":"open"}}
```

Active attempt

```json
{"data":{"status":"active","answeredCount":0,"question":{"position":1,"text":"En sevdiğim tatlı hangisi?","options":[{"position":1,"text":"Sütlaç"},{"position":2,"text":"Profiterol"},{"position":3,"text":"Baklava"},{"position":4,"text":"Dondurma"}]}}}
```

Final answer or recovered result

```json
{"data":{"status":"completed","answeredCount":10,"result":{"score":70,"maxScore":100,"correctCount":7},"registration":"pending"}}
```

Leaderboard page

```json
{"data":{"items":[{"displayName":"Ece","score":70,"rank":1},{"displayName":"Can","score":70,"rank":1}],"nextOffset":null}}
```

Answer rejection

```json
{"error":{"code":"ANSWER_OUT_OF_ORDER","message":"Bu soru artık yanıtlanamaz. Güncel soruyu aç."}}
```

## Errors and recovery

| HTTP | Code | Frontend behavior |
| --- | --- | --- |
| 400 | `INVALID_INPUT`, `INVALID_CODE` | Show the Turkish message. Optional `issues` contains `{ path, message }` with zero-based array indices. |
| 401 | `BROWSER_SESSION_REQUIRED` | On join, initialize the browser session. For recovery, explain that a missing cookie may make an earlier attempt inaccessible. |
| 401 | `MANAGEMENT_REQUIRED` | Prompt for the original private link or retry exchange with a valid fragment secret. |
| 403 | `ORIGIN_FORBIDDEN` | Check the configured frontend origin. |
| 403 | `LEADERBOARD_FORBIDDEN` | Show the leaderboard gate. |
| 403 | `BOT_CHECK_FAILED` | Refresh the widget. For an ambiguous registration response, read the attempt first. |
| 404 | `NOT_FOUND`, `ATTEMPT_REQUIRED` | Show missing quiz or item, or offer to start if no attempt exists and the quiz is open. |
| 409 | `QUIZ_CLOSED`, `QUIZ_LOCKED` | Show closed or edit-locked state. Refresh current quiz or dashboard data. |
| 409 | `ALREADY_COMPLETED`, `ANSWER_OUT_OF_ORDER` | Reload the attempt and follow the returned state. Do not resend a previous answer. |
| 409 | `ATTEMPT_INCOMPLETE`, `RESULT_REMOVED` | Resume gameplay or display the participant's completed result without registration controls. |
| 413, 415 | `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` | Check the body size or request format. |
| 429 | `RATE_LIMITED` | Honor `Retry-After` seconds before retrying. |
| 500, 503 | `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE` | Show a retry state. Re-read state before retrying an ambiguous write. |

Fetch can also fail or receive a non-JSON response at the network or platform layer. Handle those failures separately from `ApiRequestError`.

## Sessions and state transitions

- Call `POST /browser-session` before the first start and await its response. The API client serializes cookie initialization and uses Web Locks where supported. The signed, HTTP-only browser cookie expires after 180 days and is renewed by that endpoint. The per-quiz attempt is unique for the verified browser identity. There is no attempt ID to persist.
- A restored browser calls `GET /attempt` under its quiz path. On start, each answer, and refresh, render the returned server state. An existing active attempt can finish on a closed quiz. An already completed attempt is read with GET.
- Successful registration is first-write-wins. Later valid repeats return the existing state and preserve the original name and letter. A timed-out registration should be checked with `GET /attempt`. Obtain a new Turnstile token if registration remains pending. Turnstile actions are `publish` and `register`.
- A participant can erase their own name and letter with `DELETE /attempt/registration`. It has the same effect as removal by the owner: leaderboard access ends and the attempt cannot be replayed. Repeats return the same state. An unregistered attempt returns `NOT_FOUND`.
- Owner links take the form `/yonet/CODE#secret=...`. Read the fragment locally and POST the secret to the exchange endpoint. Establish access using its HTTP-only cookie, scoped to that quiz's API path. The stored session expires after 12 hours or 30 days with `remember: true`. The default cookie has no persistent expiry attribute. An expired session requires the original private link. Multiple devices can exchange the same original link independently.
- Cookies are host-only and `SameSite=Strict`, with `Secure` in production. Use the Vite proxy locally and same-site HTTPS frontend and API hosts in production. The browser cookie uses the root path. The owner cookie is path-scoped and usable on both owner and common leaderboard routes for that quiz.
- A published quiz is open, can transition between open and closed, and can be deleted from either state. Deletion terminates its sessions and attempts. Owners can read leaderboard and letters in either published state. Registered and unmoderated participants can read the common leaderboard in either state.
