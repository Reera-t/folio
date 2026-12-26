# Folio — English practice

A bilingual (English / Persian) practice app: Leitner-box flashcards, daily IELTS skill tasks,
a searchable vocabulary library with Band 9 examples, and progress tracking.

Static site: plain HTML, CSS and JavaScript, no build step. Your cards and history are stored
in the browser (`localStorage`); use *Export data* / *Import data* on the Progress tab to move
them between devices.

## Automatic sync

Progress → Sync connects a private GitHub Gist. Create a GitHub personal access token with only
the `gist` scope and paste it once on each device. The token stays in that browser's localStorage
and is never committed to this repository. Words, cards and history then sync automatically,
including edits and deletions.

Live at https://reera-t.github.io/folio/
