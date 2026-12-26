# Mbokk design system

The look the owner chose on 2026-12-22 (design A, "Indigo", for every screen).
It is the reference for `/mobile` now. `/web` keeps the Indigo & Brass Ledger
theme until it is migrated in its own pull request; do not mix the two.

Values live in one place, `mobile/src/theme/tokens.ts`. This page says what they
are for.

## Who it is for

Many users are elders. Some cannot read, some read Wolof in Arabic letters
(Wolofal) and not French. Most people in the register have died: this is a
family's memory, not a social network.

A screen is right when someone who cannot read can use it.

## Signals

Each colour has one meaning everywhere. Never use one for decoration.

| Signal | Token | Means |
|---|---|---|
| A round face | `Avatar` | a person; tapping it opens them |
| Orange | `voice` | sound: speak or listen |
| Green | `yes` | yes, next, save, send |
| Red | `no` | no, refuse, delete |
| Indigo | `brand` | Mbokk itself: selected, active, navigation |

Colour never carries a meaning alone: pair it with an icon, and the icon with a
word.

## Type

Lexend, designed for easy reading. Noto Naskh Arabic for Arabic script, with
taller lines so the marks are not cut.

| Variant | Size / line | Use |
|---|---|---|
| `title` | 26 / 32, bold | one per screen |
| `heading` | 20 / 26, semibold | person's name in a list, section |
| `story` | 20 / 33 | a life story, read page by page |
| `body` | 17 / 26 | text |
| `label` | 16 / 22, semibold | buttons, words under icons and faces |
| `small` | 15 / 21 | secondary facts; nothing is smaller |

Text follows the phone's font size setting. Layouts must survive 200 %.

## Space, shape, touch

- Spacing: 4, 8, 12, 16, 24, 32, 48. Nothing in between.
- Radius: 16 (fields, tiles), 24 (cards), full (buttons, faces).
- Touch targets: 56 for buttons and rows, never under 48.
- No shadows. Separate with space first, then a hairline.

## Screens

1. One question or one main action per screen, at the bottom, within thumb reach.
2. At most four destinations in the tab bar: Famille, Arbre, Ajouter, Moi.
3. Every icon has a word, except back and close.
4. Never show a control that does nothing. The listen button appears only when a
   recording exists.
5. Every screen has four states: loading, empty, error (with retry), content.
6. Missing facts are left out, never guessed. No death date does not mean alive.
7. Destructive actions ask first, naming the person.
8. Motion explains a change of place, under 250 ms, and respects reduced motion.

## Languages and direction

- No text in components: every string comes from `mobile/messages/*.json`.
- Use `start`/`end`, never `left`/`right`: Wolofal reads right to left.
- Arabic names are printed as the family wrote them, in the Arabic face.

## Components

Build screens from `mobile/src/components/ui`. If something is missing, add it
there with its accessibility label and role, not inside a screen.

## Checklist for a new screen

- [ ] Works with the text ignored: icons, faces and colours are enough
- [ ] Loading, empty, error and content states
- [ ] 320 px wide, and font size at 200 %
- [ ] Every control has a label for the screen reader
- [ ] No colour, size or string outside the tokens and messages
