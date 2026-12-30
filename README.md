<a href="https://primitiv.es"><img src=".github/readme/primitives.jpg" alt="Primitives. A visual encyclopedia of how things work. Eight simple solids of painted wood: a box, a cube, a ball, a cone, a rod, a ring and two discs." width="100%"></a>

# Primitives

**A visual encyclopedia of how things work.** Read it at **[primitiv.es](https://primitiv.es)**.

Why is a rainbow round? How can one button push a pen's point out and also bring it back? How do two needles turn a ball of yarn into cloth?

Each page on Primitives asks one question and answers it with one drawing. You scroll, the drawing changes, and a few short lines say what happened. At the end the drawing is yours: pull the lever, let go of the weight, turn the ball of yarn.

There are 683 drawings in 44 fields. These are twelve of them.

<p>
  <a href="https://primitiv.es/spacetime/black-hole"><img src=".github/readme/spacetime-black-hole.jpg" alt="Black hole" width="32.8%"></a>
  <a href="https://primitiv.es/objects/zipper"><img src=".github/readme/objects-zipper.jpg" alt="Zipper" width="32.8%"></a>
  <a href="https://primitiv.es/textiles/knit-stitch"><img src=".github/readme/textiles-knit-stitch.jpg" alt="Knit stitch" width="32.8%"></a>
</p>
<p>
  <a href="https://primitiv.es/mechanics/pin-tumbler-lock"><img src=".github/readme/mechanics-pin-tumbler-lock.jpg" alt="Pin tumbler lock" width="32.8%"></a>
  <a href="https://primitiv.es/mathematics/spiral"><img src=".github/readme/mathematics-spiral.jpg" alt="Spiral" width="32.8%"></a>
  <a href="https://primitiv.es/animals/swimming"><img src=".github/readme/animals-swimming.jpg" alt="Swimming" width="32.8%"></a>
</p>
<p>
  <a href="https://primitiv.es/weather/hurricane"><img src=".github/readme/weather-hurricane.jpg" alt="Hurricane" width="32.8%"></a>
  <a href="https://primitiv.es/typography/serif"><img src=".github/readme/typography-serif.jpg" alt="Serif" width="32.8%"></a>
  <a href="https://primitiv.es/language/word-order"><img src=".github/readme/language-word-order.jpg" alt="Word order" width="32.8%"></a>
</p>
<p>
  <a href="https://primitiv.es/chess/pawn"><img src=".github/readme/chess-pawn.jpg" alt="Pawn" width="32.8%"></a>
  <a href="https://primitiv.es/watches/gear-train"><img src=".github/readme/watches-gear-train.jpg" alt="Gear train" width="32.8%"></a>
  <a href="https://primitiv.es/chemistry/boiling"><img src=".github/readme/chemistry-boiling.jpg" alt="Boiling" width="32.8%"></a>
</p>

## Worked out, then drawn

The drawings are code. Each page works out where every part should be from its geometry or its physics, then draws it in your browser. A gear turns at the speed its teeth allow, and a ray of light bends by the angle the glass gives it. Where something had to be enlarged, slowed down or simplified to be visible, the page says so.

Every question and every line is in the page itself, so it reads without JavaScript too. If you have asked your device for less motion, nothing moves on its own.

## The fields

**Light and sound**<br>
[Optics](https://primitiv.es/optics) · [Color](https://primitiv.es/color) · [Perception](https://primitiv.es/perception) · [Photography](https://primitiv.es/photography) · [Cinema](https://primitiv.es/cinema) · [Music](https://primitiv.es/music)

**Force and matter**<br>
[Mechanics](https://primitiv.es/mechanics) · [Motion](https://primitiv.es/motion) · [Electricity](https://primitiv.es/electricity) · [Chemistry](https://primitiv.es/chemistry) · [Materials](https://primitiv.es/materials) · [Water](https://primitiv.es/water) · [Spacetime](https://primitiv.es/spacetime)

**Machines**<br>
[Objects](https://primitiv.es/objects) · [Devices](https://primitiv.es/devices) · [Watches](https://primitiv.es/watches) · [Wheels](https://primitiv.es/wheels) · [Flight](https://primitiv.es/flight) · [Spaceflight](https://primitiv.es/spaceflight)

**Made by hand**<br>
[Textiles](https://primitiv.es/textiles) · [Joinery](https://primitiv.es/joinery) · [Bookbinding](https://primitiv.es/bookbinding) · [Architecture](https://primitiv.es/architecture) · [Cooking](https://primitiv.es/cooking) · [Typography](https://primitiv.es/typography) · [Design](https://primitiv.es/design)

**Life**<br>
[Cells](https://primitiv.es/cells) · [The body](https://primitiv.es/body) · [Plants](https://primitiv.es/plants) · [Animals](https://primitiv.es/animals)

**Earth and sky**<br>
[Astronomy](https://primitiv.es/astronomy) · [Weather](https://primitiv.es/weather) · [Geology](https://primitiv.es/geology) · [Cartography](https://primitiv.es/cartography)

**Mind and number**<br>
[Mathematics](https://primitiv.es/mathematics) · [Statistics](https://primitiv.es/statistics) · [Computing](https://primitiv.es/computing) · [AI](https://primitiv.es/ai) · [The internet](https://primitiv.es/internet) · [Economics](https://primitiv.es/economics) · [Voting](https://primitiv.es/voting) · [Language](https://primitiv.es/language)

**Play**<br>
[Chess](https://primitiv.es/chess) · [Sports](https://primitiv.es/sports)

## Run it

You need Node 24.

```sh
npm install
npx playwright-core install chromium   # draws the still pictures
npm run look -- optics                 # one field, ready in a minute or two
npm run preview                        # http://localhost:4400
```

`npm run build` makes the whole site in `site/dist`. The first time it draws several still pictures for each of the 683 drawings, so it takes a while. After that it only draws what has changed. `npm run check` tests every page: its words, its numbers, its colors and every step of its drawing.

## How a drawing is made

A drawing is one module without a framework. It says what the numbers are at each step, and what the picture looks like for any numbers. This is the [knit stitch](https://primitiv.es/textiles/knit-stitch), shortened:

```js
export default {
  ask: "How do two needles turn a ball of yarn into cloth?",
  beats: [
    { say: "In. The other needle slides into the first loop, front to back.", set: { T: 21 } },
    { say: "Around. The blue yarn goes once around its point.", set: { T: 22 } },
    { say: "Through. The needle slips back out of the loop and brings the yarn with it.", set: { T: 23 } },
  ],
  handles: [{ key: "T", min: 0, max: 40, label: "The ball of yarn" }],
  draw(g, s, env) { paint(g, env.look, s); },
};
```

Scrolling moves `T` from one step to the next, and `draw` runs for every moment in between. The handle gives `T` to the reader.

| Where | What |
|---|---|
| [`site/plan.mjs`](site/plan.mjs) | Every field and drawing, with its name, address and one-line idea |
| [`site/fields/`](site/fields) | One folder for each field: its colors, its shared parts, its own long drawing, and one module for each drawing |
| [`site/engine/`](site/engine) | The stage and its camera, the drawing kit, solids, the page reader, search, fonts |
| [`site/pages/`](site/pages), [`site/landing/`](site/landing) | The front page, the index and the page templates |
| [`site/build.mjs`](site/build.mjs) | Turns all of it into static files |
| [`site/share.mjs`](site/share.mjs) | Draws the picture and the video you see when somebody shares a page |
| [`site/spacefast/sp/`](site/spacefast/sp) | The [Requests](https://primitiv.es/requests) board, a small SpacePress app |

## Something wrong, or missing?

If a drawing or a line is wrong, [open an issue](https://github.com/duskresearch/primitives/issues) and please add where you read it. If there is a field you would like to see drawn, [ask for it](https://primitiv.es/requests).

## License

[MIT](LICENSE). The fonts, EB Garamond and Libre Franklin, are under the [SIL Open Font License](site/engine/fonts/OFL.txt).

Primitives is published by [Dusk Research](https://duskresearch.com) on [Spacefast](https://spacefast.com/?ref=primitiv.es).
