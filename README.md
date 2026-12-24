# Lucena Chess

Play Stockfish and bots, solve puzzles, take lessons, try 130 chess variants and review your games with a coach.

**Website:** https://chiharuk1.github.io/Lucena/

It is a plain website with no build step or server: GitHub Pages serves the files in this repository as they are. You can install it from the browser on a phone or computer, and most of it then works offline.

## What is in here

| Path | What it holds |
| --- | --- |
| `index.html` | The page, the board, the puzzles and the lessons |
| `ft/` | Features: accounts, coaches, achievements, daily puzzle, online play, sounds and more |
| `vx/` | The chess variants and their engine |
| `voice/` | The coaches' recorded lines |
| `film/`, `skins/`, `coach/`, `hub/`, `img/` | Styles and pictures |
| `feed.json`, `events.json` | News, videos, the FIDE lists and tournaments |
| `sw.js` | Offline support |
| `sf/` | The Stockfish engine |

Online play and accounts need the [claude.ai version](https://claude.ai/artifact/LewWeMRVZNssTZqk25SPRh). On this website, everything you do is saved in your own browser.

## Credits

- Stockfish 17.1, under the GNU GPL version 3. See [`sf/`](sf/README.md) for the licence and the source code.
- [chess.js](https://github.com/jhlywa/chess.js), served from this repository.
- The coaches' and bots' voices were made with [Chatterbox Turbo](https://huggingface.co/ResembleAI/chatterbox-turbo) by Resemble AI (MIT) and [Parler-TTS Mini](https://huggingface.co/parler-tts/parler-tts-mini-v1.1) (Apache 2.0), the announcer with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). No real person's voice was copied. See [`voice/`](voice/README.md).
- Every other source and credit, the photo credits included, is on the Info page of the site.
