# Mobile app plan

A very simple phone app for families, in `/mobile` (Expo / React Native, Android
first). It uses the same API as the website. The website stays the public
library, for search engines and historians.

One pull request per step, stacked in this order:

- [x] 1. Design system and rules (`docs/design-system.md`, `CLAUDE.md`)
- [x] 2. Foundation: project, tokens, UI components, translations, CI
- [x] 3. Sign in: invitation, phone number, code, help
- [x] 4. Family list, person page, story
- [x] 5. Family tree, one person in the middle
- [x] 6. Add a relative, one question at a time
- [x] 7. Change a person: photo, story, names, years, who can see them
- [x] 8. Search, and "how are we related?"
- [x] 9. Approve, invite, Me

## Decided

- People first, nearly all of them ancestors. No feed, no chat, no reactions.
- The app never sends a message itself: it opens WhatsApp with the text ready.
- Session token in the phone's secure storage, never in plain storage.
- French first. Strings are separated so Wolofal can be added without a rewrite.

## Later, not in these steps

- **Voice** (recorded names, stories, invitations): needs storage and recording
  on the API. Until then no listen button is shown.
- **Wolofal**: needs the word list from the family. Never machine-translated.
- **"Your father", "your aunt"**: needs a link between a user and their person.
- **Posters on the phone**: drawn on a browser canvas today, so the app opens the
  website for it.
- **Offline** use and **store release** (Expo account, signing, store listing).
