# Testerday

An exam practice and revision app for any subject. Bring your own questions
(paste Markdown or JSON, or write them in the app), practise them, and see your
accuracy, pace and weakest topics. Everything is stored in your browser.

The name is "test" plus "yesterday": what you missed yesterday comes back today.

**Live: https://jishnumukh.github.io/testerday/**

Testerday grew out of [Mastery Studio](https://github.com/JishnuMukh/mastery-studio),
which is still live at https://jishnumukh.github.io/mastery-studio/. Testerday
copies your decks and answers from it the first time you open it. After that the
two are separate: nothing you do here changes Mastery Studio.

Testerday used to live at `/mastery-studio/b/`. Those links forward here. Both
addresses are on the same site, so browsers keep the same saved progress. The
database and backup ids still say `mastery-studio` for the same reason: renaming
them would lose people's progress.

## Run

```bash
npm install
npm run dev            # http://localhost:5173
npm run typecheck
npm run build && npm run preview
npm test               # reward and memory engine
npm run deploy         # test, build and publish to GitHub Pages
```

## What it does

- **Decks for any subject.** Create a deck in the app, or paste/upload one as
  Markdown or JSON (Deck switcher → *Import deck*). Templates for both formats
  are in the import dialog. Questions have 2–6 options.
- **Today.** One set a day, mixing questions you got wrong, questions due for
  review and new ones. Review gaps grow from 1 day to 80, and tighten as your
  exam date gets closer.
- **Practice Arena** with Daily, Practice and Exam modes, plus Gauntlet (gets
  harder, three misses and it ends), Wager (bet on how sure you are), Fix slips
  and Bookmarks.
- **Rewards** that follow learning (see below).
- **Challenge Lab** for longer written or code tasks with hints and a model answer.
- **Trap Sheet** of common misconceptions and their corrections.
- **Mastery Radar** computed from every answer you check: accuracy per topic,
  pace, what has stuck in memory, what is due this week, and whether you are as
  sure as you think you are.
- **Saved automatically** in IndexedDB: decks, answers, bookmarks, trap
  reviews, challenge drafts and grades survive reloads.
- **Backup & restore**: export a JSON file or a compressed backup code, and
  restore either on another browser.

## How rewards work

The rules live in `src/features/rewards/model` as plain functions with tests.

- **Ink** is the score. Fixing a past mistake (20) and remembering after a gap
  (15) pay more than a new answer (10), and harder
  questions add a little (2 for intermediate, 5 for advanced). Answering the same question again the
  same day pays 2, so there is nothing to farm.
- **Runs** multiply ink: ×1.2 at 3 in a row, ×1.5 at 6, ×2 at 10. A miss drops
  one step, so one slip doesn't undo a long run.
- **Streaks** need 5 questions a day. Every seventh day earns a rest day (two
  at most) that covers a day you miss.
- **Seals** are 36 engraved designs earned for the daily goal, all three quests,
  a new level, or a seventh day in a row. Which one you get is a surprise; the
  odds are shown, there are no duplicates, and nothing can be bought or lost.
- **Levels** unlock ink colours that recolour the app.
- Rewards never feed the Mastery Radar. That only reflects your answers.

The research behind these choices is in [docs/research.md](docs/research.md).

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
    today/        the daily page
    rewards/      model (memory, ink, streak, quests, seals), provider, collection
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
`Shift`+number cross out · `G` `F` `C` stake a wager · `B` bookmark · `E` explanation · `⌘K` / `Ctrl+K` command palette
