# Mastery Studio

An exam practice and revision app for any subject. Bring your own questions
(paste Markdown or JSON, or write them in the app), practise them, and see your
accuracy, pace and weakest topics. Everything is stored in your browser.

Live: https://jishnumukh.github.io/mastery-studio/

## Run

```bash
npm install
npm run dev            # http://localhost:5173
npm run typecheck
npm run build && npm run preview
npm run deploy:pages   # build and publish to the gh-pages branch
```

## What it does

- **Decks for any subject.** Create a deck in the app, or paste/upload one as
  Markdown or JSON (Deck switcher → *Import deck*). Templates for both formats
  are in the import dialog. Questions have 2–6 options.
- **Practice Arena** with Practice, Exam and Review (bookmarks) modes.
- **Challenge Lab** for longer written or code tasks with hints and a model answer.
- **Trap Sheet** of common misconceptions and their corrections.
- **Mastery Radar** computed from every answer you check: accuracy per topic,
  pace, study days, streak.
- **Saved automatically** in IndexedDB: decks, answers, bookmarks, trap
  reviews, challenge drafts and grades survive reloads.
- **Backup & restore**: export a JSON file or a compressed backup code, and
  restore either on another browser.

## Markdown deck format

~~~markdown
# Course name – final
Exam: 2027-05-30

## A topic

### A question?
- [ ] Wrong
- [x] Right
- [ ] Wrong
Explanation: Why it's right.

Q: Questions can also use letters.
A) First
B) Second
Answer: B

### Challenge: A longer task
Language: python
Describe the task. Bullets become requirements:
- Does this
Hint: A nudge.
Starter:
```python
def solve(): ...
```

### Trap: A common mistake
Misconception: What people wrongly believe.
Correction: What is true.
~~~

## Structure

```
src/
  app/            App, router (lazy views), providers (theme, study/library state), Welcome
  components/     ui primitives, layout, navigation, command palette, shared pieces
  features/
    arena/        Practice Arena: pure session model, provider, keyboard hook, components
    challenge-lab/
    decks/        import (Markdown/JSON → normalised deck), in-app editors, deck dialog
    mastery/      computeMastery (from stored answers) + SVG charts
    trap-sheet/
    backups/      backup format v2, JSON export, compressed codes, restore
  lib/storage/    IndexedDB wrapper (memory fallback when storage is blocked)
  types/          Deck / progress domain types
  styles/         design tokens (light + dark, per-topic accents)
```

## Keyboard (Practice Arena)

`1`–`6` choose (up to the number of options) · `Enter` check · `→` next
(`5` too, when a question has four options or fewer) · `←` previous ·
`B` bookmark · `E` explanation · `⌘K` / `Ctrl+K` command palette
