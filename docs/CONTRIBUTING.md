# Contributing

Thank you for helping make Earth Over Time better for students.

## Report a science error

Open an issue titled `Science: <organism or era>` and include:

- What the app says, and where (card, era notes, Nepal tab, Help).
- What you think is correct.
- A source: a peer-reviewed paper, museum page or the ICS chart.

## Report a bug

Open an issue titled `Bug: <short description>` and include:

- Device, browser and its version.
- The era you were in and what you were doing.
- What happened, and what you expected.
- Any errors from the browser console (`F12` → Console).

## Suggest a feature

Open an issue titled `Idea: <short description>`. Explain how it helps students learn.

## Code changes

The app is plain HTML, CSS and JavaScript modules: `index.html`, `css/app.css` and the files in `js/`.

1. Fork the repository and edit the files.
2. Serve the folder (for example `python3 -m http.server`) and open it in a browser. There is no build step.
3. Check that:
   - All 13 eras load.
   - Walking, swimming and flying work.
   - The console shows no errors.
   - Phones still run smoothly (try Quality → Low).
4. Open a pull request that explains the change.

To add an organism, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#adding-an-organism).

## Style

- **Language:** British English, matching the app (colour, Palaeozoic, metres).
- **Uncertainty:** say clearly what is known and what is reconstructed.
- **Readability:** keep text short and readable for 12–16-year-olds.
