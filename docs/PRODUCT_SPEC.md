# Product specification

The application is Turkish and mobile-first. A creator publishes a quiz about themselves, shares its public link or six-character code, and privately reads letters. Friends take the quiz without accounts and can register a result to unlock its leaderboard.

## Authoring and ownership

- The creator enters a display name, title, optional welcome message, and optional predefined avatar. The default title is “Beni ne kadar tanıyorsun?” Avatars are the identifiers in `shared/domain.ts`.
- Drafts are prepared in the frontend. Authors can browse or filter the 50 Turkish templates, draw a random set of ten, copy and edit templates, write custom questions, remove questions, and reorder them. Copies are independent. The question bank uses stable identifiers and has no correct answers.
- Publication requires ten questions in array order, four nonblank options per question, and one selected correct option for each question. Each published quiz starts open.
- Publication creates a unique case-insensitive code and a separate private management credential. The private link supports access from another device. The UI can remember browser access through the management exchange and save quiz references locally.
- Owners can edit the quiz while there are zero attempts. A started attempt locks editing even before its first answer. Owners can close, reopen, or delete at any time. Losing both the original private link and saved access leaves no account-based way to recover ownership.

## Taking a quiz

- Participants can join by link or code. The welcome screen shows safe metadata and availability. A signed anonymous browser cookie tracks a participant's attempt for that quiz without fingerprinting.
- Play consists of ten untimed, sequential questions. A submitted answer is final. The backend returns only the current question and the available choices. Each correct answer earns ten points. Question-level correctness and the answer key are private.
- The recognized browser can retrieve an active attempt, its verified result, and registration state. Completion locks out another attempt for that browser. A closed quiz rejects fresh attempts and allows active ones to resume and finish.
- After completion the participant sees their score and correct count. They can register a 1–50 character display name and an optional letter of up to 2,000 characters. Ordinary multiline Turkish plain text is supported. Registration is write-once and recoverable after refresh. Participants may leave a result unregistered.

## Leaderboard and letters

- Owners and registered participants can view the leaderboard. Rankings order by verified score descending. Equal scores share the same competition rank, for example 1, 1, 3. A random entry identifier gives a stable display order within a tie.
- The dashboard shows counts and score statistics for visible registered entries, along with the unread letter count. Empty score statistics are null. Letter bodies, read state, and moderation controls are owner-only.
- Deleting a letter leaves the leaderboard entry intact. Removing an entry hides the name and score from the leaderboard and deletes its letter. The underlying attempt stays completed, and the participant can still see their own result. Removal revokes participant leaderboard access and prevents re-registration or replay on that browser.
- Participants can erase their own name and letter from the leaderboard screen, with the same result as removal by the owner.
- Quizzes and all related records are deleted automatically 365 days after publication. `/gizlilik` holds the KVKK notice.
- Deleting a quiz removes its live D1 data by foreign-key cascade, including owner sessions, questions, attempts, answers, and letters. See the README for historical database retention.

The MVP excludes accounts, email recovery, uploaded photos, paid plans, AI question generation, multilingual mode, notifications, and social login. The frontend shell is ready for the separate UI implementation.
