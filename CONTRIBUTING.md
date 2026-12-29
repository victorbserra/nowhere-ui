# Contributing

You need Node 22 or newer to work on Nowhere UI.

```bash
npm install
npm run playground       # visual editor
npm run storybook        # every element
npm test
npm run typecheck
npm run typecheck:generated
```

The rules of the catalog and of the Composer are in [AGENTS.md](AGENTS.md). They are the same for people and for AI.

## What fits

- An element, a section, a layout or a whole screen that people look for and we do not have.
- Parts that work together: a new combination, tested.
- Clearer problems, options and examples, for people and for agents.

Before a new part, see if an option of one we have would do. For a new package, say what it does that the ones we have do not, and its license.

## A part is ready when

- It works in light, dark and compact, and at 390 px wide.
- It works with the keyboard only, and a screen reader says what it is.
- Long texts do not break it, and every text can be translated.
- Its features have tests, and a feature that is off leaves no file and no package.
- `items.json` says what it is for, when to avoid it, and the other names people use for it.

## Pull requests

One subject each. Say what was wrong or missing, and how you checked it. For something large, open an issue first.
