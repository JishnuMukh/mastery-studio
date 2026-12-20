# Mastery Studio — Phase 1 (frontend foundation)

A subject-agnostic exam practice and revision environment. Phase 1 is the
frontend only: visual identity, navigation, four views, command palette and
backup UI, running on clearly labelled **sample data**.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build && npm run preview
```

## Structure

```
src/
  app/            App, router (lazy views), providers (theme, study state)
  components/
    ui/           Button, Dialog, DropdownMenu, SegmentedControl, Tooltip, Toast, Kbd
    layout/       AppShell, Sidebar (+ tablet rail), TopBar, MobileNav
    navigation/   nav config, DeckSwitcher, utility menus (backup, theme, ⌘K)
    command/      Command palette (cmdk) + provider
    shared/       TopicEmblem, CodeView, ContextBlock, Difficulty/Severity marks, EmptyState
  features/
    arena/        Practice Arena: pure session model, provider, keyboard hook, components
    challenge-lab/
    mastery/      Mastery Radar + hand-built SVG charts
    trap-sheet/
    backups/      snapshot format v1, JSON export, backup codes, dialog
  data/demo/      SAMPLE decks and analytics (replace with the deck pipeline later)
  types/          Deck / progress domain types
  styles/         design tokens (light + dark, per-topic accents)
```

## Keyboard (Practice Arena)

`1`–`4` choose · `Enter` check · `5` / `→` next · `←` previous · `B` bookmark ·
`E` explanation · `⌘K` / `Ctrl+K` command palette

## Not in Phase 1

Persistence (progress resets on reload), backup *restore*, deck ingestion,
real mastery calculations, scoring/XP. Analytics shown are sample numbers.
