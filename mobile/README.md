# Mbokk mobile

The phone app (Expo, React Native). Rules: `../docs/design-system.md`. Steps:
`../docs/mobile-plan.md`.

```bash
pnpm install
cp .env.example .env.local
pnpm start          # then scan the code with Expo Go, or press a / i / w
pnpm typecheck && pnpm lint && pnpm test
```

- `src/app/`: screens (Expo Router, one file per route)
- `src/components/ui/`: design system components
- `src/lib/`: API client, session, translations, family logic
- `src/theme/tokens.ts`: every colour, size and font
- `messages/fr.json`: every string
