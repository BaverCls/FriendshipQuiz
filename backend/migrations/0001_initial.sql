CREATE TABLE quizzes (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL COLLATE NOCASE UNIQUE
    CHECK (length(code) = 6 AND code NOT GLOB '*[^23456789ABCDEFGHJKLMNPQRSTUVWXYZ]*'),
  creator_name TEXT NOT NULL CHECK (length(trim(creator_name)) BETWEEN 1 AND 50),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 100),
  welcome_message TEXT CHECK (length(welcome_message) <= 500),
  avatar TEXT CHECK (avatar IN ('yildiz', 'kalp', 'ay', 'gunes', 'cicek', 'bulut')),
  management_hash TEXT NOT NULL CHECK (length(management_hash) = 64),
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  revision TEXT NOT NULL
);

CREATE TABLE questions (
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 10),
  text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 240),
  correct_option INTEGER NOT NULL CHECK (correct_option BETWEEN 1 AND 4),
  PRIMARY KEY (quiz_id, position),
  FOREIGN KEY (quiz_id, position, correct_option)
    REFERENCES question_options(quiz_id, question_position, position)
    DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE question_options (
  quiz_id TEXT NOT NULL,
  question_position INTEGER NOT NULL,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 4),
  text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 120),
  PRIMARY KEY (quiz_id, question_position, position),
  FOREIGN KEY (quiz_id, question_position) REFERENCES questions(quiz_id, position) ON DELETE CASCADE
);

CREATE TABLE management_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL CHECK (length(token_hash) = 64),
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX management_sessions_quiz_expiry ON management_sessions(quiz_id, expires_at);

CREATE TABLE attempts (
  id TEXT PRIMARY KEY NOT NULL,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  browser_hash TEXT NOT NULL CHECK (length(browser_hash) = 64),
  answered_count INTEGER NOT NULL DEFAULT 0 CHECK (answered_count BETWEEN 0 AND 10),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND answered_count * 10 AND score % 10 = 0),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  registered_at TEXT,
  display_name TEXT CHECK (length(trim(display_name)) BETWEEN 1 AND 50),
  removed_at TEXT,
  UNIQUE (quiz_id, browser_hash),
  UNIQUE (quiz_id, id),
  CHECK ((answered_count = 10) = (completed_at IS NOT NULL)),
  CHECK (registered_at IS NULL OR completed_at IS NOT NULL),
  CHECK (removed_at IS NULL OR registered_at IS NOT NULL),
  CHECK ((display_name IS NOT NULL) = (registered_at IS NOT NULL AND removed_at IS NULL))
);
CREATE INDEX attempts_leaderboard ON attempts(quiz_id, score DESC, id) WHERE display_name IS NOT NULL;

CREATE TABLE attempt_answers (
  quiz_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL,
  question_position INTEGER NOT NULL,
  option_position INTEGER NOT NULL,
  answered_at TEXT NOT NULL,
  PRIMARY KEY (attempt_id, question_position),
  FOREIGN KEY (quiz_id, attempt_id) REFERENCES attempts(quiz_id, id) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id, question_position, option_position)
    REFERENCES question_options(quiz_id, question_position, position) ON DELETE CASCADE
);
CREATE INDEX attempt_answers_quiz_option ON attempt_answers(quiz_id, question_position, option_position);

CREATE TRIGGER enforce_answer_order
BEFORE INSERT ON attempt_answers
WHEN NOT EXISTS (
  SELECT 1 FROM attempts
  WHERE id = NEW.attempt_id AND quiz_id = NEW.quiz_id AND answered_count = NEW.question_position - 1
)
BEGIN
  SELECT RAISE(ABORT, 'answer out of order');
END;

CREATE TRIGGER score_answer
AFTER INSERT ON attempt_answers
BEGIN
  UPDATE attempts
  SET answered_count = answered_count + 1,
      score = score + (
        SELECT CASE WHEN correct_option = NEW.option_position THEN 10 ELSE 0 END
        FROM questions WHERE quiz_id = NEW.quiz_id AND position = NEW.question_position
      ),
      completed_at = CASE WHEN NEW.question_position = 10 THEN NEW.answered_at ELSE NULL END
  WHERE id = NEW.attempt_id;
END;

CREATE TABLE letters (
  id TEXT PRIMARY KEY NOT NULL,
  quiz_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL UNIQUE,
  text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL,
  read_at TEXT,
  FOREIGN KEY (quiz_id, attempt_id) REFERENCES attempts(quiz_id, id) ON DELETE CASCADE
);
CREATE INDEX letters_inbox ON letters(quiz_id, created_at DESC, id);
CREATE INDEX letters_unread ON letters(quiz_id) WHERE read_at IS NULL;
