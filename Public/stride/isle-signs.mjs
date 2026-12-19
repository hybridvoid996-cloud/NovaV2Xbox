// The end of match signs, drawn as vectors so they stay sharp at any size.
// Letters are Inter, squeezed and nudged one by one into a chunky cartoon sign.
const wobble = [-4, 3, -2, 4, -3, 2, -4, 3];
function word(text, x, y, size, squeeze, fill, edge, lead = 1.32) {
  let at = x, back = "", front = "";
  [...text].forEach((c, i) => {
    const s = i ? size : size * lead, wide = { I: .3, L: .57, "1": .46, M: .9, "#": .72 }[c] ?? .66, spin = "translate(" + at.toFixed(1) + " " + (y + (i % 2 ? -3 : 3) - i * size * .035).toFixed(1) + ") rotate(" + wobble[i % 8] + ") scale(" + squeeze + " 1)";
    const letter = (color, dx, dy, extra) => '<text transform="' + spin + '" x="' + dx + '" y="' + dy + '" font-size="' + s.toFixed(1) + '" ' + extra + ' fill="' + color + '">' + c + "</text>";
    back += letter(edge, 7, 8, 'stroke="' + edge + '" stroke-width="9" stroke-linejoin="round"');
    front += letter(fill, 0, 0, 'stroke="' + fill + '" stroke-width="3.5" stroke-linejoin="round"');
    at += s * wide * squeeze + size * .045;
  });
  return back + front;
}
const spark = (x, y, r) => '<path class="glint" fill="#fffbe0" d="M' + x + " " + (y - r) + "Q" + (x + r * .1) + " " + (y - r * .1) + " " + (x + r) + " " + y + "Q" + (x + r * .1) + " " + (y + r * .1) + " " + x + " " + (y + r) + "Q" + (x - r * .1) + " " + (y + r * .1) + " " + (x - r) + " " + y + "Q" + (x - r * .1) + " " + (y - r * .1) + " " + x + " " + (y - r) + 'Z"/>';
const open = (low, high) => '<svg viewBox="0 0 1000 330" font-family="Inter,sans-serif" font-weight="900"><defs><linearGradient id="isleSheet" x1="0" y1="1" x2="1" y2="0"><stop stop-color="' + low + '"/><stop offset=".55" stop-color="' + high + '"/><stop offset="1" stop-color="' + low + '"/></linearGradient><linearGradient id="isleGold" x2="0" y2="1"><stop stop-color="#fff6bd"/><stop offset=".5" stop-color="#ffd83d"/><stop offset="1" stop-color="#ffae12"/></linearGradient><linearGradient id="islePale" x2="0" y2="1"><stop stop-color="#cfe0ff"/><stop offset=".5" stop-color="#fff"/></linearGradient></defs>';
// Our own ribbon: one long slash with a torn tail and a mint edge.
const ribbon = (dark, trim) => '<g class="plate"><path fill="' + dark + '" d="M62 286 178 96 930 34 968 66 884 246 806 252 776 284 96 324z"/><path fill="' + trim + '" d="M50 270 168 84 922 20 958 52 872 234 796 240 764 270 84 310z"/><path fill="url(#isleSheet)" d="M66 262 178 96 918 33 940 54 862 222 788 228 758 258 98 296z"/><path fill="#fff" opacity=".2" d="M700 108 932 58 922 80zM84 250 250 214 110 284z"/></g>';

export const victoryArt = () => open("#1747d8", "#4b86ff") + ribbon("#0a2a94", "#7be3ff")
  + '<g class="words">' + word("VICTORY", 352, 158, 104, .86, "url(#islePale)", "#0a2a94") + word("ROYALE", 458, 262, 100, .86, "url(#islePale)", "#0a2a94") + "</g>"
  + '<g class="rank">' + word("#1", 96, 262, 206, .84, "url(#isleGold)", "#10142e", .72) + spark(318, 92, 34) + "</g>" + spark(900, 70, 22) + "</svg>";
export const placeArt = (n) => {
  const text = "#" + n;
  return open("#3a2a9c", "#7a5cf0") + ribbon("#1d1458", "#c3a8ff")
    + '<g class="words">' + word("YOU", 196, 168, 78, .86, "url(#islePale)", "#1d1458", 1.2) + word("PLACED", 166, 264, 88, .86, "url(#islePale)", "#1d1458", 1.2) + "</g>"
    + '<g class="rank">' + word(text, text.length > 2 ? 520 : 560, 240, text.length > 2 ? 186 : 200, .84, "url(#isleGold)", "#10142e", .72) + "</g></svg>";
};
