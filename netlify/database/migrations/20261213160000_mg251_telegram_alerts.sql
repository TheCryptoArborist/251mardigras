CREATE TABLE mg251_telegram_owner (
  singleton boolean PRIMARY KEY DEFAULT TRUE CHECK (singleton),
  chat_id text NOT NULL CHECK (chat_id ~ '^[0-9]+$')
);

CREATE TABLE mg251_telegram_alerts (
  submission_id text PRIMARY KEY CHECK (submission_id ~ '^[0-9]{10,30}$'),
  message text,
  due_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  claim uuid,
  attempts integer NOT NULL DEFAULT 0,
  CHECK ((sent_at IS NULL) = (message IS NOT NULL))
);

CREATE INDEX mg251_telegram_alerts_pending ON mg251_telegram_alerts (due_at, submission_id)
  WHERE sent_at IS NULL;
