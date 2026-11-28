# @openpen/attention-box

An attention box tool for [OpenPen](https://github.com/openpen-platform/openpen).

Drag out a coloured frame around an area of the screen to steer the audience's
eyes there. The frame holds for a moment and then fades on its own, so there is
nothing to clean up while you record or present.

<p align="center">
  <img src=".github/readme-demo.gif" alt="OpenPen Attention Box: a box is dragged around the W6 dip in a weekly sign-ups chart, holds, and fades on its own; a second box in another colour then frames the tops of the W7 and W8 bars and fades the same way" width="800" />
</p>

<p align="center"><sub>Background: reveal.js by Hakim El Hattab and contributors (https://revealjs.com), MIT License (https://opensource.org/license/mit), with a chart drawn by Chart.js (https://www.chartjs.org), MIT License. The data is fictional.</sub></p>

## Install

Requires OpenPen 1.7.0 or later.

Install from the plugin catalog, then restart OpenPen:

```bash
npx openpen-cli plugin install @openpen/attention-box
```

To install a build from source instead, build the plugin, then add the
directory to OpenPen and restart it:

```bash
npm install
npm run build
npx openpen-cli plugin add .
```

## Usage

1. Click the **Attention Box** button in the control bar's tools group.
2. Press, drag and release to frame an area. Hold **Shift** while dragging to
   make a square.
3. The box stays for 2 seconds, then fades out over 1 second.

Boxes are not strokes: they are not part of the drawing, take no part in undo
and redo, and leave nothing on the canvas. Clearing the canvas also clears every
box.

### Options panel

Click the small arrow next to the button to change how boxes look and behave.
Changes apply to the next box and are kept for the next launch.

| Option | Default | Description |
| --- | --- | --- |
| **Auto colour** | on | Each new box takes the next colour of the palette |
| **Border colour** | indigo | Colour of every box while auto colour is off |
| **Border width** | 3 px | 1 to 10 px |
| **Fade after release** | on | Off keeps boxes on screen until you remove them |
| **Dim outside** | off | Darkens the screen outside the boxes while they are shown |

### Settings

Open OpenPen's settings, **Features** tab, **Attention Box** section.

| Setting | Values | Default | Description |
| --- | --- | --- | --- |
| **Hold time** | 0 to 10 s | 2 s | How long a released box stays before it fades |
| **Fade time** | 0 to 10 s | 1 s | How long the fade takes |

### Shortcuts

Available in drawing mode, on the active display. Rebind them in
**Settings → Shortcuts**.

| Shortcut | Action |
| --- | --- |
| `Ctrl+Alt+Z` (`⌘⌥Z` on macOS) | Remove the last box |
| `Ctrl+Alt+X` (`⌘⌥X`) | Remove all boxes |
| `Ctrl+Alt+C` (`⌘⌥C`) | Switch to the next border colour (turns auto colour off) |

## For AI agents

With OpenPen's MCP server turned on (**Settings → MCP**), agents can call
`openpen.attention-box__draw` to frame an area given in screenshot pixels, with
an optional colour (`#rrggbb`) and hold time in seconds. The box looks and fades
like one drawn by hand.

## License

MIT
