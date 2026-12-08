# Stylometer

Live URL: <https://chris-slade.github.io/stylometer/>

![Stylometer screenshot](./screenshots/screenshot.png)

## Overview

A browser-based tool for analyzing prose style. This was written to gain familiarity with TanStack Start and Vite+, but I endeavored to make it a tool I would personally use.

The core idea behind Stylometer is to present a simplified view of the structure of your prose. You type (or more realistically, paste — it's not a full-fledged text editor) your text into the left panel, and the paragraph, sentence, and phrase structure is outlined on the right. The following grammatical elements are displayed, with options to narrow it down to simpler views:

- **Clauses**: Independent, adverbial, relative, complement, and nonfinite clauses.
- **Phrases**: Noun, verb, prepositional, adjective, and adverb phrases.
- **Parts of Speech**: Nouns, verbs, prepositions, adjectives, adverbs, pronouns, determiners, conjunctions, numbers, and punctuation.

Individual words or phrases are covered up, allowing you to scan the structure of the text to spot common grammatical patterns without respect to the contents of the words themselves. Think of it as a syntax-highlighting minimap for your prose.

In addition to the structural view, a toggleable lower third displays various stylometrics. These range from basic statistics (word, sentence, paragraph, and character counts) to more complex stylistic metrics such as [MTLD](https://www.proquest.com/openview/860b2901fa90c6e68e46cd9111bd2d1c) and nominalizations per 100 words, plus measurements of a few commonly critiqued writing habits (filler/hedge words, "-ly" adverbs, and the like).

## Design Goals

- Present a clean, readable, comfortable view of text. Use variable web fonts with serif, sans serif, and monospace variants to minimize changes to letterforms when switching the font family.
- Provide options instead of a one-size-fits-all solution. If it can be a setting, it's a setting.
- Keep the metrics simple and intuitive. Prose quality is a complex and multidimensional thing. The goal is to reveal your habits at a glance: "I start a lot of sentences with conjunctions"; "I use too many hedge words."
- Work entirely in the browser as a static site.

## Design Anti-Goals

Here are a few things Stylometer is **not**:

- A WYSIWYG editor
- A grammar checker (unless your grammar breaks the parser; that's on you)
- A site that steals your work

## Architecture

Static React app using [TanStack Start](https://tanstack.com/start) in SPA mode, [MUI](https://mui.com/material-ui/), and [Zustand](https://zustand.docs.pmnd.rs/). All data processing is performed client side and never leaves the browser.

## Implementation

[winkNLP](https://winkjs.org/wink-nlp.html) with the [English lite web model](https://github.com/winkjs/wink-eng-lite-web-model) is used for the key NLP tasks of tokenizing and tagging. The model is ~1MB gzipped and seems reasonably accurate in my testing. It's abstracted by a generic `Parser` interface in case I decide to change the parser.

## Development

The project uses [Vite+](https://viteplus.dev/guide/), a toolchain that handles the Node.js runtime, the package manager (pnpm), and the dev, build, lint, format and test tools.

```sh
vp install      # install dependencies
vp run dev      # start the dev server on http://localhost:3000
vp check        # format, lint, and type check
vp test         # run unit tests
vp run build    # build the static site into dist/client
```

Pushes to `main` are checked, tested, built, and deployed to GitHub Pages by `.github/workflows/deploy.yml`. Actions are locked with [`gh actions-lock`](https://github.com/github/gh-actions-lock/) and linted with [Zizmor](https://docs.zizmor.sh/).
