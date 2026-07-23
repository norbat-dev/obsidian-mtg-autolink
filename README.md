# MtG Autolink (Obsidian Plugin)

MtG Autolink is a small Obsidian plugin for Magic: The Gathering players who keep deck notes, strategy notes, or card journals in their vault.

## Who Is It For?

- MtG players using Obsidian for personal notes
- Commander and competitive players tracking cards and ideas
- Anyone who wants quick card references inside markdown notes

## How To Use

1. Install and enable the plugin in Obsidian.
2. In any note, write card tags in this format:

```md
[mtg:Sol Ring]
[mtg:Counterspell]
```
For search specific SET just add a set code to tag:

```md
[mtg:Naturalize]
[mtg:Naturalize|ROE]
```

3. Switch to reading/preview mode.
4. Hover over the generated link to see the card image tooltip.

## 🗒️ Notes

- Card data and images come from the Scryfall API.
- If a card is not found, no tooltip will be shown.
