# Human Design Daily Transit Card

[繁體中文](README.md) | English

[![Daily card](https://img.shields.io/github/actions/workflow/status/viccjiang/daily-transit-card/daily-card.yml?branch=main&label=daily%20card)](https://github.com/viccjiang/daily-transit-card/actions/workflows/daily-card.yml)
[![Latest version](https://img.shields.io/github/v/release/viccjiang/daily-transit-card?label=version&color=333)](https://github.com/viccjiang/daily-transit-card/releases/latest)
[![Code license: MIT](https://img.shields.io/badge/code_license-MIT-333)](LICENSE)
[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-333?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-333?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

A Human Design transit card that updates itself every day, just after midnight Taiwan time. A transit shows which parts of the Human Design chart the Sun, Moon, and planets are passing through that day, so you can read it as the overall mood of the day. Everyone sees the same card, unlike a personal chart, which is calculated from your time of birth. The Chinese README also shows the current and next yearly transits.

![Today's transit card](cards/latest.svg)

The text on the cards is in Traditional Chinese. All cards are kept in [cards/](cards/).

## Reading the card

Human Design divides the circle of the sky into 64 gates, numbered to match the 64 hexagrams of the I Ching. Gate 10, for example, is hexagram 10, Lü (Treading). Each gate stands for a theme and is split into 6 lines.

- The large title is the gate the Sun is in, which sets the theme of the day. The number above it is the position: `10.4`, for example, means gate 10, line 4. In the I Ching hexagram on the right, the brightest line is the line of the day, counted from the bottom.
- The disc is a solar eclipse. The Sun is fixed at the top, and the other bodies are placed around the rim at their actual positions. Earth sits at the bottom, directly opposite the Sun. The marks on the rim divide the 64 gates.
- Inside the disc is the body chart. Large, bright numbers are gates with a celestial body in them; small, dim numbers are the other gates. A channel is the line between two gates. When both ends have a celestial body, the channel connects, and the centers it joins (the solid shapes in the chart) light up.
- The icon next to the Moon shows the actual moon phase that day.
- Positions are calculated for noon Taiwan time (04:00 UTC). The Moon moves quickly, so it may be in another gate or line at other times of the day, and a channel may connect for only part of the day.

### Yearly cards

A yearly transit is the overall mood of a whole year. The Human Design year starts when the Sun enters gate 41, around January 22, and the yearly transit is the position of each body at that moment. The [Chinese README](README.md#流年) shows the current and next years, and moves on automatically just after midnight on the day the year changes.

The disc works the same way as on the daily card. The text lists four slow-moving bodies instead: the North Node for direction, Jupiter for opportunity, Saturn for lessons, and Uranus for change. The Sun always starts the year at `41.1` and Earth at `31.1`, so they appear only on the disc.

## Using it elsewhere

`cards/latest.svg` is always the latest card. You can embed it in your profile or another README:

```markdown
![Today's transit card](https://raw.githubusercontent.com/viccjiang/daily-transit-card/main/cards/latest.svg)
```

## How it works

GitHub Actions runs at around 00:17 Taiwan time every day. It calculates the daily and yearly transits, draws the SVG cards, and updates the Chinese README. Everything is calculated within the run, with no external API calls. Scheduled runs can be delayed, and any missed days are filled in on the next run.

| Path | Contents |
| --- | --- |
| `src/ephemeris/` | Longitudes of 13 celestial bodies, and their mapping to gates, lines, and channels |
| `src/bodygraph/` | Body chart layout and drawing |
| `src/eclipse.ts` | Eclipse disc and body labels |
| `src/moon.ts` | Moon phase |
| `src/channel-hours.ts` | Hours of the day when each channel is connected |
| `src/card.ts` | Card layout: the full card, and the two panels used in the Chinese README |
| `src/year.ts` | Start of each Human Design year, and the yearly cards |
| `src/text.json` | Chinese text for the gates and channels |
| `src/update.ts` | Generates the cards and updates the README |

## Local development

Requires Node.js 24 or later.

```bash
npm install
npm run update
npm test
npm run typecheck
```

To preview another date in PowerShell, run the command below. It also rewrites the Chinese README, so run `npm run update` again afterwards to go back to today:

```powershell
$env:CARD_DATE='2027-01-01'; npm run update; Remove-Item Env:CARD_DATE
```

## Credits

Astronomical calculations use [astronomia](https://github.com/commenthol/astronomia) (MIT).

## License

- **Code**: released under the [MIT License](LICENSE). You may use, modify, and sell it, as long as you keep the license notice.
- **Descriptions and card images** (`src/text.json`, `cards/`): not covered by the MIT License. Personal, non-commercial use and embedding are welcome with credit. Please ask for permission before any commercial use.
- **Names of Human Design gates and channels**: these are terms from the Human Design system and are not covered by this license.

This is a personal project and is not affiliated with any official Human Design organization.
