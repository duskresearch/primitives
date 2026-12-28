// Use the favicon itself as a mask. Its paper is bright in the red channel, its ink dark.
// Crop the blank sky and right margin, keeping the eye and feather marks transparent.
export const starling = (pics, id = "starling") => `<svg class="starling" aria-hidden="true" width=".95em" height="1em" viewBox="0 15 77 81" fill="currentColor">
  <defs>
    <filter id="${id}-ink" color-interpolation-filters="sRGB">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.2 0 0 0 1.14"/>
    </filter>
    <mask id="${id}-mask">
      <image href="${pics}starling.png" width="96" height="96" filter="url(#${id}-ink)"/>
    </mask>
  </defs>
  <rect y="15" width="77" height="81" mask="url(#${id}-mask)"/>
</svg>`;

// Give each instance its own SVG IDs. The wordmark remains the link's accessible name.
export const wordmark = (position, pics = "/i/front/") => `${starling(pics, "starling-" + position)}Primitives`;
