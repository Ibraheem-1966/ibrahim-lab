#!/usr/bin/env python3
"""Generate a bespoke 3D-style cover image (SVG) for every app in data.js.
Run from the project root:  python tools/generate_covers.py
Output: assets/covers/<slug>.svg  (800x480, gradients + isometric podium + emoji scene)
"""
import json, pathlib, random, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = (ROOT / "data.js").read_text(encoding="utf-8")
apps = json.loads(data[len("window.APPS="):].rstrip().rstrip(";"))

# Bespoke scenes per slug: [main emoji, [[emoji, x, y, size], ...]] on a 400x240 grid (scaled x2)
SCENES = {
  "rocket-workshop":("🚀",[["⭐",322,50,30],["🌍",54,168,44],["☁️",296,182,38],["✨",66,58,28]]),
  "human-body-3d":("🧍",[["❤️",286,84,40],["🧠",92,66,38],["🫁",316,168,40],["🦴",70,178,36]]),
  "plant-cell-3d":("🦠",[["🌿",312,70,38],["🔬",64,164,40],["💧",320,176,30],["☀️",70,56,32]]),
  "solar-system":("🪐",[["☀️",322,56,40],["🌍",60,176,36],["🌕",316,172,32],["⭐",74,60,26]]),
  "volcano-3d":("🌋",[["🔥",316,76,40],["💨",76,80,36],["🪨",322,182,34],["☁️",70,176,34]]),
  "heart-3d":("❤️",[["🩸",84,70,34],["💓",318,78,38],["🫀",66,180,40],["✨",322,180,26]]),
  "sudoku":("🔢",[["✏️",316,72,36],["🧩",70,176,38],["🏆",322,178,34]]),
  "chess":("♟️",[["♞",84,72,42],["🏆",318,80,38],["♜",70,178,38]]),
  "pipes":("🔩",[["💧",316,74,38],["🔧",72,176,40],["🚰",320,180,36]]),
  "circuit-logic":("💡",[["🔌",82,72,40],["⚡",318,78,38],["🔋",70,178,38]]),
  "geography":("🌍",[["🗺️",314,72,40],["🧭",76,74,38],["📍",322,178,36],["🏛️",70,178,36]]),
  "fifteen-puzzle":("🧩",[["🔢",316,72,36],["🏆",74,176,36]]),
  "nonogram":("🎨",[["🖍️",82,76,38],["🖼️",318,178,36]]),
  "numble":("➗",[["✖️",316,72,38],["➕",76,76,36],["🏆",320,178,34]]),
  "hashi":("🌉",[["🏝️",84,74,38],["🌉",318,176,36]]),
  "marbleslides":("🎢",[["⚽",76,76,38],["⭐",320,74,36],["🎯",318,178,38]]),
  "minesweeper":("💣",[["🚩",316,74,38],["💥",78,176,38]]),
  "lineup":("🔢",[["📏",316,74,36],["🏅",76,176,36]]),
  "tumble-block":("🧊",[["🕳️",316,76,38],["🎯",78,176,36]]),
  "virtual-lab":("⚗️",[["🧪",316,74,40],["🔬",76,176,40],["🫧",320,178,34]]),
  "periodic-table-3d":("🧱",[["⚛️",82,74,40],["🧪",318,176,38],["💎",74,176,34]]),
  "build-an-atom":("⚛️",[["🔴",316,74,34],["🔵",76,76,34],["🟢",320,178,32]]),
  "circuit-builder":("🔆",[["🔋",82,74,40],["🔌",318,176,38]]),
  "bridge-workshop":("🌉",[["🚚",316,74,38],["🏗️",76,176,38]]),
  "great-pyramid":("🔺",[["🐪",316,80,36],["☀️",80,70,36]]),
  "inside-the-eye":("👁️",[["🔍",316,74,38],["💡",76,176,34]]),
  "inside-the-ear":("👂",[["🔊",316,74,38],["🎵",76,176,36]]),
  "voice-lab-3d":("🗣️",[["🎙️",316,74,38],["🌊",76,176,36]]),
  "cell-explorer":("🧫",[["🦠",316,74,38],["🔬",76,176,38]]),
  "cat-anatomy-3d":("🐱",[["❤️",316,74,36],["🩺",76,176,36]]),
  "dog-anatomy-3d":("🐶",[["❤️",316,74,36],["🩺",76,176,36]]),
  "horse-anatomy-3d":("🐴",[["❤️",316,74,36],["🩺",76,176,36]]),
  "word-of-the-day":("📖",[["🔤",316,74,38],["⭐",76,176,34]]),
  "mental-math":("🧮",[["➕",316,74,36],["✖️",76,76,36],["🏆",320,178,34]]),
  "programming":("💻",[["🤖",316,74,40],["⌨️",76,176,38]]),
}
CAT_EXTRAS = {
  "الرياضيات":[["📐",318,70,36],["➗",76,176,36]], "الفيزياء":[["⚡",318,70,38],["🔭",76,176,38]],
  "الكيمياء":[["🧪",318,70,38],["⚗️",76,176,38]], "الأحياء":[["🌿",318,70,38],["🧬",76,176,38]],
  "التاريخ":[["🏛️",318,70,38],["📜",76,176,36]], "اللغة الإنجليزية":[["🔤",318,70,38],["📚",76,176,38]],
  "عام":[["🎯",318,70,38],["⭐",76,176,34]],
}

def svg_for(app):
    slug = app["slug"]
    rnd = random.Random(slug)
    main, extras = SCENES.get(slug, (app["icon"], CAT_EXTRAS.get(app["cat"], [])))
    stars = "".join(
        f'<circle cx="{rnd.randint(15,785)}" cy="{rnd.randint(12,120)}" r="{rnd.randint(2,5)}" fill="#fff" opacity="{rnd.uniform(.35,.85):.2f}"/>'
        for _ in range(26))
    bubbles = "".join(
        f'<circle cx="{rnd.randint(30,770)}" cy="{rnd.randint(30,430)}" r="{rnd.randint(12,42)}" fill="#fff" opacity=".08"/>'
        for _ in range(7))
    sparks = "".join(
        f'<path d="M{x} {y-14} l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#fff" opacity=".8"/>'
        for x, y in [(rnd.randint(60,740), rnd.randint(50,150)) for _ in range(4)])
    extras_svg = "".join(
        f'<text x="{x*2}" y="{y*2}" text-anchor="middle" dominant-baseline="central" font-size="{s*2}" filter="url(#ds)">{html.escape(e)}</text>'
        for e, x, y, s in extras)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" role="img" aria-label="{html.escape(app['title'])}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{app['g1']}"/><stop offset="1" stop-color="{app['g2']}"/>
    </linearGradient>
    <radialGradient id="spot" cx=".5" cy=".42" r=".55">
      <stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="floor" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <filter id="ds" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="10" stdDeviation="7" flood-color="#000" flood-opacity=".45"/>
    </filter>
  </defs>
  <rect width="800" height="480" fill="url(#bg)"/>
  <rect width="800" height="480" fill="url(#spot)"/>
  {bubbles}{stars}
  <circle cx="400" cy="228" r="178" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-dasharray="4 14"/>
  <circle cx="400" cy="228" r="138" fill="#fff" opacity=".07"/>
  <ellipse cx="400" cy="416" rx="230" ry="34" fill="url(#floor)"/>
  <!-- isometric podium -->
  <polygon points="400,364 552,412 400,460 248,412" fill="#fff" opacity=".28"/>
  <polygon points="248,412 400,460 400,488 248,440" fill="#000" opacity=".30"/>
  <polygon points="552,412 400,460 400,488 552,440" fill="#000" opacity=".18"/>
  {extras_svg}
  <text x="400" y="222" text-anchor="middle" dominant-baseline="central" font-size="232" filter="url(#ds)">{html.escape(main)}</text>
  {sparks}
</svg>
'''

out = ROOT / "assets" / "covers"
out.mkdir(parents=True, exist_ok=True)
for app in apps:
    (out / f"{app['slug']}.svg").write_text(svg_for(app), encoding="utf-8")
print(f"generated {len(apps)} cover images in {out}")
