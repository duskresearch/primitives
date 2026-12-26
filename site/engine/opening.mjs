/** The opening, in 25 steps: the page grows from the book's own size to the window, and the cover's hinge stays on its left edge all the way. */
export function steps([x, y, w, h], W = innerWidth, H = innerHeight) {
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2), s0 = Math.max(w / W, h / H), page = [], cover = [], turn = [], light = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, e = ease((t - 0.2) / 0.8), a = ease(t / 0.86), X = x * (1 - e), Y = y * (1 - e), w1 = w + (W - w) * e, h1 = h + (H - h) * e, s = s0 + (1 - s0) * e, cx = Math.max(0, (W - w1 / s) / 2), cy = Math.max(0, (H - h1 / s) / 2);
    page.push({ transform: `translate(${X + w1 / 2 - W / 2}px,${Y + h1 / 2 - H / 2}px) scale(${s})`, clipPath: `inset(${cy}px ${cx}px round ${(2 * (1 - e)) / s}px)` });
    cover.push({ transform: `translate(${X}px,${Y}px) scale(${h1 / h})`, width: `${w}px`, height: `${h}px` }); turn.push({ transform: `perspective(${w * 5}px) rotateY(${-176 * a}deg)` }); light.push({ filter: `brightness(${1 - 0.4 * Math.min(1, a * 2)})` }); }
  return { page, cover, turn, light };
}

// Runs from the head of a field page, before anything is painted: if the reader came by opening a book, this page is what the cover opens on. build.mjs puts it there with steps() from book.mjs.
export const opening = (steps) => `{const S=${steps.toString().replace(/^export /, "")};addEventListener("pagereveal",e=>{let b=sessionStorage.getItem("book"),v=e.viewTransition;sessionStorage.removeItem("book");if(!b||!v)return;b=JSON.parse(b);if(Date.now()-b.at>15e3||b.to!==location.pathname.replace(/\\/$/,""))return;v.types.add("book");v.ready.then(()=>{const f=S(b.r),o=(p,k)=>document.documentElement.animate(k,{duration:1080,fill:"both",easing:"linear",pseudoElement:"::view-transition-"+p});o("new(root)",f.page);o("group(book)",f.cover);o("image-pair(book)",f.turn);o("old(book)",f.light)}).catch(()=>{})})}`;
/** The same rules on both sides of the page change. */
export const TURNING = `:root:is(:active-view-transition-type(book),:active-view-transition-type(shut)) .stage{view-transition-name:none}
:root:active-view-transition-type(book)::view-transition-group(root),:root:active-view-transition-type(shut)::view-transition-group(root){animation:none}
:root:active-view-transition-type(book)::view-transition-old(root),:root:active-view-transition-type(shut)::view-transition-new(root){animation:none;opacity:1;mix-blend-mode:normal}
:root:active-view-transition-type(book)::view-transition-new(root),:root:active-view-transition-type(shut)::view-transition-old(root){animation:none;opacity:1;mix-blend-mode:normal;transform-origin:50% 50%}
:root:active-view-transition-type(shut)::view-transition-old(root){z-index:1}
:root:is(:active-view-transition-type(book),:active-view-transition-type(shut))::view-transition-group(book){animation:none;z-index:2;transform-origin:0 0}
:root:is(:active-view-transition-type(book),:active-view-transition-type(shut))::view-transition-image-pair(book){isolation:auto;transform-style:preserve-3d;transform-origin:0 50%;background:linear-gradient(90deg,#b9ab8a,#ddd0b2 5%,#e7dcc2 16%,#ebe1c9);border-radius:2px}
:root:is(:active-view-transition-type(book),:active-view-transition-type(shut))::view-transition-old(book),:root:is(:active-view-transition-type(book),:active-view-transition-type(shut))::view-transition-new(book){animation:none;opacity:1;mix-blend-mode:normal;backface-visibility:hidden;width:100%;height:100%}`;
/** What the shelf's page needs for a book on its way to the middle. */
export const LIFTING = `.opening{position:fixed;inset:0;z-index:40;overflow:hidden}.opening>i{position:absolute;inset:0;background:rgb(12 11 9 / .8)}.opening>div{position:absolute;transform-origin:0 0;will-change:transform;filter:drop-shadow(0 30px 40px rgb(0 0 0 / .55))}.opening s{position:absolute;inset:3px -7px -5px 2px;border-radius:0 3px 3px 0;background:linear-gradient(90deg,transparent calc(100% - 7px),color-mix(in srgb,var(--ground) 55%,#000) 0),repeating-linear-gradient(90deg,#efe6d0 0 1px,#cfc3a6 1px 2px)}.reading .opening .book{pointer-events:none}`;
