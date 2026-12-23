const svgStart = (width, height, name) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="hween-${name}-stone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--hween-stone)"/><stop offset=".58" stop-color="var(--hween-stone-dark)"/><stop offset="1" stop-color="var(--hween-ink)"/></linearGradient><linearGradient id="hween-${name}-wood" x1="0" y1="0" x2="1" y2="0"><stop stop-color="var(--hween-wood-dark)"/><stop offset=".5" stop-color="var(--hween-wood)"/><stop offset="1" stop-color="var(--hween-ink)"/></linearGradient><radialGradient id="hween-${name}-glow"><stop stop-color="var(--hween-pumpkin-light)"/><stop offset="1" stop-color="var(--hween-flame)" stop-opacity="0"/></radialGradient></defs>`;
const end = `</svg>`;

export function deadTreeArt(variant = 0) {
  const branches = [
    [91, 170, 48, 214],
    [87, 186, 35, 192],
    [76, 198, 24, 212],
    [68, 200, 48, 228],
    [82, 179, 63, 232],
    [99, 174, 124, 220],
    [111, 186, 153, 198],
    [123, 190, 177, 214],
    [119, 177, 164, 226],
    [101, 166, 111, 231],
    [89, 156, 28, 161],
    [77, 151, 43, 130],
    [67, 157, 17, 139],
    [77, 147, 52, 111],
    [90, 150, 92, 110],
    [106, 154, 131, 116],
    [116, 160, 171, 143],
    [125, 166, 187, 164],
    [111, 149, 147, 99],
    [98, 143, 103, 102],
  ];
  const branchSvg = branches
    .map(
      ([x, y, cx, cy]) =>
        `<path d="M100 221 Q${cx} ${cy} ${cx + (cx < 100 ? -10 : 11)} ${cy - 20} Q${cx + 1} ${cy - 4} ${x} ${y}Z" fill="url(#hween-tree${variant}-wood)" stroke="var(--hween-wood-dark)" stroke-width="1.5"/><path d="M${x} ${y}Q${cx} ${cy} ${cx + 1} ${cy - 12}" fill="none" stroke="var(--hween-moon)" stroke-opacity=".5" stroke-width="1.4"/>`,
    )
    .join("");
  const owl = variant
    ? `<g><path d="M119 112Q119 99 131 96L139 104L147 96Q160 101 159 115L155 128L124 128Z" fill="var(--hween-ink)" stroke="var(--hween-wood)" stroke-width="2"/><circle cx="132" cy="111" r="3.5" fill="var(--hween-flame)"/><circle cx="147" cy="111" r="3.5" fill="var(--hween-flame)"/><path d="M136 117L140 121L144 117" fill="var(--hween-pumpkin)"/><path class="hween-lantern-glow" d="M163 141Q173 133 183 141L181 159Q173 165 165 159Z" fill="var(--hween-flame)" stroke="var(--hween-wood-dark)" stroke-width="2"/><path d="M165 142Q173 125 181 142M169 147V157M177 147V157" fill="none" stroke="var(--hween-moon)" stroke-width="1.5"/></g>`
    : "";
  return `${svgStart(200, 260, `tree${variant}`)}<ellipse cx="101" cy="247" rx="83" ry="9" fill="var(--hween-hill-near)"/><path d="M84 239Q91 218 88 194Q82 174 91 151Q95 132 92 112L104 104Q109 130 107 151Q117 174 108 197Q112 219 125 239Q111 234 101 227Q94 236 84 239Z" fill="url(#hween-tree${variant}-wood)" stroke="var(--hween-wood-dark)" stroke-width="3"/>${branchSvg}<path d="M92 170Q97 163 105 168Q112 175 106 184Q100 191 92 184Q87 178 92 170Z" fill="var(--hween-ink)" stroke="var(--hween-moon)" stroke-opacity=".6" stroke-width="2"/><path d="M97 171Q102 168 106 173" fill="none" stroke="var(--hween-wood)" stroke-width="2"/><path d="M84 239Q73 249 55 247M110 238Q126 250 147 246M96 230Q91 244 86 248" fill="none" stroke="var(--hween-wood-dark)" stroke-width="6" stroke-linecap="round"/>${owl}<path d="M78 122Q89 118 92 110M105 151Q112 147 117 139" fill="none" stroke="var(--hween-moon)" stroke-opacity=".42" stroke-width="2"/>${end}`;
}

export function tombstoneArt(variant = 0) {
  return `${svgStart(90, 110, `tomb${variant}`)}<ellipse cx="45" cy="103" rx="41" ry="6" fill="var(--hween-ink)"/><path d="M8 101Q12 85 12 48Q12 14 45 10Q77 13 78 47L82 101Z" fill="url(#hween-tomb${variant}-stone)" stroke="var(--hween-stone-dark)" stroke-width="3"/><path d="M18 94Q21 52 20 45Q20 23 44 20Q67 23 70 46L73 94Z" fill="none" stroke="var(--hween-moon)" stroke-opacity=".5" stroke-width="2"/><path d="M28 45H61M45 30V63M35 36H55M38 63L45 70L52 63" fill="none" stroke="var(--hween-stone)" stroke-width="5"/><path d="M27 76L36 71L33 83L43 88M57 75L53 84L63 89" fill="none" stroke="var(--hween-ink)" stroke-width="2"/><text x="45" y="82" text-anchor="middle" fill="var(--hween-moon)" font-size="12">RIP</text><path d="M4 102Q14 98 20 102T37 101T55 102T73 100T88 102L85 107H5Z" fill="var(--hween-hill-near)"/><path d="M11 101L8 94M17 101L21 94M71 101L75 94M79 101L83 95" stroke="var(--hween-slime)" stroke-width="2"/>${end}`;
}

export function pumpkinArt(variant = 0) {
  return `${svgStart(120, 110, `pump${variant}`)}<ellipse cx="60" cy="99" rx="51" ry="9" fill="url(#hween-pump${variant}-glow)"/><path class="hween-face-glow" d="M21 45Q22 21 60 22Q98 21 99 48L95 83Q83 99 60 99Q37 99 25 83Z" fill="url(#hween-pump${variant}-glow)"/><path d="M19 54Q19 28 60 27Q101 28 101 54L95 83Q83 96 60 97Q37 96 25 83Z" fill="var(--hween-pumpkin)" stroke="var(--hween-pumpkin-dark)" stroke-width="3"/><path d="M60 29Q49 48 51 89M60 29Q71 48 69 89M39 32Q30 53 37 91M81 32Q90 53 83 91M25 42Q22 61 30 82M95 42Q98 61 90 82" fill="none" stroke="var(--hween-pumpkin-dark)" stroke-width="3"/><path d="M58 28Q53 18 61 12Q68 8 65 2Q80 9 72 19Q69 24 73 28Z" fill="var(--hween-wood)" stroke="var(--hween-wood-dark)" stroke-width="2"/><path d="M68 22Q91 12 93 27Q91 37 81 33Q94 32 88 23Q80 20 68 29" fill="none" stroke="var(--hween-slime-dark)" stroke-width="2"/><path d="M75 27Q87 18 91 22Q86 29 79 30Z" fill="var(--hween-slime)"/>${variant === 0 ? '<path d="M36 51L52 59L40 67ZM84 51L68 59L80 67ZM39 76Q60 89 81 76L77 86L70 82L64 89L57 82L50 88L44 82Z" fill="var(--hween-ink)" stroke="var(--hween-pumpkin-light)" stroke-width="2"/>' : variant === 1 ? '<path d="M35 54L52 50L49 68ZM85 54L68 50L71 68ZM39 76Q60 70 81 76L77 87L70 81L63 89L56 81L49 87L44 81Z" fill="var(--hween-ink)" stroke="var(--hween-pumpkin-light)" stroke-width="2"/>' : '<path d="M35 57Q42 47 53 56Q44 66 36 64ZM85 57Q78 47 67 56Q76 66 84 64ZM39 76Q60 91 81 76L76 88L68 82L61 90L54 82L47 88Z" fill="var(--hween-ink)" stroke="var(--hween-pumpkin-light)" stroke-width="2"/>'}<path d="M8 101Q20 96 31 101T55 100T80 101T112 100" fill="none" stroke="var(--hween-hill-near)" stroke-width="5"/>${end}`;
}

export function fenceArt() {
  return `${svgStart(400, 80, "fence")}<path d="M0 72Q55 66 101 71T201 70T302 72T400 68" fill="none" stroke="var(--hween-ink)" stroke-width="8"/><path d="M0 61Q55 58 101 61T201 60T302 62T400 58" fill="none" stroke="var(--hween-wood-dark)" stroke-width="5"/>${Array.from(
    { length: 16 },
    (_, i) => {
      const x = 12 + i * 25;
      const tip = i % 5 === 2 ? 9 : 3;
      return `<path d="M${x} 68L${x + tip} ${tip}L${x + 8} 68Z" fill="var(--hween-ink)" stroke="var(--hween-wood)" stroke-width="1.5"/>`;
    },
  ).join(
    "",
  )}<path d="M45 72V26M195 70V20M345 70V25" stroke="var(--hween-wood-dark)" stroke-width="7"/><path d="M45 25L50 14L55 25ZM195 19L200 7L205 19ZM345 24L350 12L355 24Z" fill="var(--hween-stone)"/><path d="M276 20Q267 8 258 16L265 22L255 26L273 27L283 23L294 27L287 20L291 13L280 17Z" fill="var(--hween-ink)"/>${end}`;
}

export function scarecrowArt() {
  return `${svgStart(140, 200, "scarecrow")}<ellipse cx="70" cy="192" rx="61" ry="7" fill="var(--hween-hill-near)"/><path d="M70 183V48M23 88H119" stroke="var(--hween-wood-dark)" stroke-width="7" stroke-linecap="round"/><path d="M44 91L27 107M96 91L113 108" stroke="var(--hween-wood)" stroke-width="5"/><path d="M45 82L39 152L69 169L101 151L95 82Z" fill="var(--hween-violet)" stroke="var(--hween-ink)" stroke-width="3"/><path d="M44 99L25 120L34 126L52 108M96 99L116 119L108 126L90 108" fill="var(--hween-wood)" stroke="var(--hween-wood-dark)" stroke-width="3"/><path d="M51 106L64 112L58 120L49 116ZM81 133L94 139L87 148L78 143Z" fill="var(--hween-stone)" stroke="var(--hween-moon)"/><path d="M47 149L31 171M56 158L44 179M94 149L111 171M84 158L98 181" stroke="var(--hween-wood)" stroke-width="4" stroke-linecap="round"/><path d="M48 44Q49 22 70 20Q91 22 92 44L87 67Q79 77 70 77Q58 76 51 66Z" fill="var(--hween-pumpkin)" stroke="var(--hween-pumpkin-dark)" stroke-width="3"/><path d="M58 48L66 52L59 58ZM82 48L74 52L81 58ZM59 64Q70 70 81 64L78 70L73 68L69 72L64 68Z" fill="var(--hween-ink)"/><path d="M42 33Q70 14 98 33L94 40H46Z" fill="var(--hween-wood-dark)" stroke="var(--hween-wood)" stroke-width="3"/><path d="M62 20Q59 11 67 8Q75 9 72 20" fill="var(--hween-slime-dark)"/><path d="M112 84Q122 72 130 82L124 85L134 90L119 90Z" fill="var(--hween-ink)"/>${end}`;
}
