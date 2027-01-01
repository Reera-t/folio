# Folio — English practice

A bilingual (English / Persian) practice app: Leitner-box flashcards, daily IELTS skill tasks,
a searchable vocabulary library with Band 9 examples, and progress tracking.

Static site: plain HTML, CSS and JavaScript, no build step. Your cards and history are stored
in the browser (`localStorage`); use *Export data* / *Import data* on the Progress tab to move
them between devices.

## Automatic sync

Progress → Sync connects a secret GitHub Gist (anyone with its link can read it). Create a GitHub personal access token with only
the `gist` scope and paste it once on each device. The token stays in that browser's localStorage
and is never committed to this repository. Words, cards, history, writing drafts and completion marks then sync automatically.
Use the same GitHub account on each device. Open Folio on each device to import older drafts.
Writing tasks sync separately. The newest change to each field wins, including clearing a draft
or unchecking a task. Divergent drafts can be found under Other saved version. Backups include writing.
GitHub retains Gist revisions, so clearing a field does not erase earlier versions from GitHub.

Live at https://reera-t.github.io/folio/
