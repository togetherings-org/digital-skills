/*
  Edugame Devices: drawings for the workbench (devices/bench.js) and for lessons about hardware. Our own drawings,
  64 by 64, a dark outline on light colours, so they stand out on light and dark pages alike. No makers' names on
  anything. Shapes follow the real connectors (Wikimedia Commons' public-domain connector drawings were the guide).

    EdugameDevices.art(name)        the SVG's markup, or "" for a name it doesn't have
    EdugameDevices.art.names        every name

  Connectors are drawn end-on, as you see a port on a computer or the end of a plug: usb-a, usb-b, micro-b, mini-b,
  usb-c, lightning, hdmi, dp, vga, dvi, serial, ps2, ethernet, phone-line, audio (and audio-green, audio-pink,
  audio-blue), power-iec. Mains plugs and sockets: plug-g, plug-c, plug-d, plug-a, socket-g, socket-c, socket-d,
  socket-a, socket-universal. Things: keyboard, mouse, speakers, monitor, tower, printer, usb-drive, sim-tool, sim,
  sd-card, otg, charger, power-bank, power-strip, adapter-c-g, cpu, cooler, ram, nvme, ssd, hdd, gpu, psu,
  psu-cables, motherboard, laptop-inside, phone-inside, label. For looking after devices: cloth, brush, spray, pin,
  screen-dirty, screen-clean, port-dusty, vents-dusty, vents-clean, sunny-window, pillow, table, collection, trash-can,
  charging-phone, old-phone, old-battery, torn-box, phone-flat, phone-swollen, phone-scratched, sit-badly, sit-well.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var K = "#1b1c1f", METAL = "#c9ced6", DARK = "#2b2f36", HOLE = "#1b1c1f";
  var O = 'stroke="' + K + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  var O1 = 'stroke="' + K + '" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"';
  function rect(x, y, w, h, r, fill, o) { return '<rect ' + (o || O) + ' fill="' + fill + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"/>'; }
  function path(d, fill, o) { return '<path ' + (o || O) + ' fill="' + (fill || "none") + '" d="' + d + '"/>'; }
  function circle(x, y, r, fill, o) { return '<circle ' + (o || O) + ' fill="' + fill + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function dot(x, y, r, fill) { return '<circle fill="' + (fill || K) + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function pins(x, y, n, gap, r) { var s = ""; for (var i = 0; i < n; i++) s += dot(x + i * gap, y, r || 1.1); return s; }
  function cable(x, y) { return path("M" + x + " " + y + " C" + x + " " + (y + 8) + " " + (x + 10) + " " + (y + 6) + " " + (x + 10) + " 62", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"'); }

  var A = {
    // ---------------------------------------------------------------- connectors, end-on
    "usb-a": rect(14, 22, 36, 18, 2, METAL) + rect(18, 26, 28, 6, 1, "#ffffff", O1) + rect(18, 32, 28, 5, 0.5, HOLE, O1),
    "usb-a-blue": rect(14, 22, 36, 18, 2, METAL) + rect(18, 26, 28, 6, 1, "#2f6fd6", O1) + rect(18, 32, 28, 5, 0.5, HOLE, O1),
    "usb-b": path("M24 18 H40 L44 24 V46 H20 V24 Z", METAL) +
      rect(26, 27, 12, 12, 1, "#ffffff", O1),
    "mini-b": path("M17 27 H47 V35 L43 39 H21 L17 35 Z", METAL) + rect(23, 30, 18, 4, 1, HOLE, O1),
    "micro-b": path("M16 27 H48 L44 37 H20 Z", METAL) + rect(22, 30, 20, 3, 1, HOLE, O1),
    "usb-c": rect(14, 25, 36, 14, 7, METAL) + rect(20, 30, 24, 4, 2, HOLE, O1),
    "lightning": rect(14, 25, 36, 14, 7, DARK) + rect(19, 29, 26, 6, 3, "#e3c56b", O1),
    "hdmi": path("M10 22 H54 V33 L49 40 H15 L10 33 Z", METAL) + rect(15, 27, 34, 6, 1, HOLE, O1),
    "dp": path("M11 22 H53 V40 H17 L11 34 Z", METAL) + rect(17, 27, 31, 6, 1, HOLE, O1),
    "vga": circle(6, 31, 3, METAL) + circle(58, 31, 3, METAL) + path("M12 21 H52 L48 41 H16 Z", "#3d6fd8") +
      pins(19, 26, 5, 6.5, 1.3) + pins(21, 31, 5, 6, 1.3) + pins(23, 36, 5, 5, 1.3),
    "dvi": circle(5, 31, 3, METAL) + circle(59, 31, 3, METAL) + path("M10 21 H54 V37 L50 42 H14 L10 37 Z", "#f4f4f4") +
      pins(14, 27, 8, 3.4) + pins(14, 31.5, 8, 3.4) + pins(14, 36, 8, 3.4) + rect(44, 30.5, 7, 2, 0.5, K, O1),
    "serial": circle(8, 31, 3, METAL) + circle(56, 31, 3, METAL) + path("M14 23 H50 L46 39 H18 Z", METAL) +
      pins(21, 28, 5, 5.5, 1.3) + pins(24, 34, 4, 5.5, 1.3),
    "ps2": circle(32, 31, 13, "#8e5fc7") + circle(32, 31, 8, HOLE, O1) + dot(27, 28, 1.2, "#fff") + dot(37, 28, 1.2, "#fff") +
      dot(26, 33, 1.2, "#fff") + dot(38, 33, 1.2, "#fff") + dot(29, 36, 1.2, "#fff") + dot(35, 36, 1.2, "#fff") + rect(30.5, 22, 3, 3, 0.5, METAL, O1),
    "ethernet": path("M18 16 H46 V42 H38 V48 H26 V42 H18 Z", METAL) + rect(22, 19, 20, 4, 0.5, "#e3c56b", O1) + rect(22, 23, 20, 16, 1, HOLE, O1),
    "phone-line": path("M23 21 H41 V39 H35 V43 H29 V39 H23 Z", METAL) + rect(26, 24, 12, 3, 0.5, "#e3c56b", O1) + rect(26, 27, 12, 9, 1, HOLE, O1),
    "audio": circle(32, 32, 13, DARK) + circle(32, 32, 5, HOLE, O1),
    "audio-green": circle(32, 32, 13, "#3fa34d") + circle(32, 32, 5, HOLE, O1),
    "audio-pink": circle(32, 32, 13, "#e889b5") + circle(32, 32, 5, HOLE, O1),
    "audio-blue": circle(32, 32, 13, "#6aa7e8") + circle(32, 32, 5, HOLE, O1),
    "power-iec": path("M14 18 H50 V36 L42 46 H22 L14 36 Z", DARK) + rect(21, 25, 3, 10, 0.5, METAL, O1) +
      rect(30.5, 22, 3, 10, 0.5, METAL, O1) + rect(40, 25, 3, 10, 0.5, METAL, O1),

    // ---------------------------------------------------------------- mains plugs (pins) and sockets (holes)
    "plug-g": rect(10, 8, 44, 48, 8, "#f4f4f4") + rect(29, 12, 6, 16, 1, METAL, O1) + rect(16, 36, 12, 6, 1, METAL, O1) + rect(36, 36, 12, 6, 1, METAL, O1),
    "plug-c": path("M14 18 Q32 4 50 18 L46 46 Q32 54 18 46 Z", "#f4f4f4") + circle(24, 31, 3.5, METAL, O1) + circle(40, 31, 3.5, METAL, O1),
    "plug-d": circle(32, 32, 24, "#f4f4f4") + circle(32, 17, 5, METAL, O1) + circle(22, 40, 4, METAL, O1) + circle(42, 40, 4, METAL, O1),
    "plug-a": rect(14, 14, 36, 36, 6, "#f4f4f4") + rect(22, 22, 4, 16, 0.5, METAL, O1) + rect(38, 22, 4, 16, 0.5, METAL, O1),
    "socket-g": rect(6, 6, 52, 52, 4, "#f4f4f4") + rect(29, 12, 6, 13, 1, HOLE, O1) + rect(16, 34, 12, 5, 1, HOLE, O1) + rect(36, 34, 12, 5, 1, HOLE, O1) +
      rect(48, 46, 6, 8, 1, "#e2483d", O1),
    "socket-c": rect(6, 6, 52, 52, 4, "#f4f4f4") + circle(32, 32, 19, "#dfe3e8") + dot(24, 32, 3) + dot(40, 32, 3) + rect(30, 13, 4, 5, 1, METAL, O1) + rect(30, 46, 4, 5, 1, METAL, O1),
    "socket-d": rect(6, 6, 52, 52, 4, "#f4f4f4") + dot(32, 18, 4.5) + dot(22, 40, 3.5) + dot(42, 40, 3.5),
    "socket-a": rect(6, 6, 52, 52, 4, "#f4f4f4") + rect(22, 22, 4, 13, 0.5, HOLE, O1) + rect(38, 22, 4, 13, 0.5, HOLE, O1) + path("M29 43 Q32 39 35 43 V46 H29 Z", HOLE, O1),
    "socket-universal": rect(6, 6, 52, 52, 4, "#f4f4f4") + path("M18 28 H26 V34 H18 Z M38 28 H46 V34 H38 Z", HOLE, O1) + dot(22, 31, 3.2, "#5f6670") + dot(42, 31, 3.2, "#5f6670") + rect(29, 13, 6, 10, 1, HOLE, O1) +
      path("M28 42 H36 V48 H28 Z", HOLE, O1),

    // ---------------------------------------------------------------- things
    keyboard: rect(4, 20, 56, 26, 3, "#e9ecef") + (function () { var s = ""; for (var r = 0; r < 3; r++) for (var c = 0; c < 8; c++) s += rect(8 + c * 6.3, 24 + r * 6, 4.5, 4, 0.8, "#ffffff", O1); return s; })() +
      rect(18, 41, 28, 3, 0.8, "#ffffff", O1) + path("M32 20 V12 Q32 6 40 6", "none"),
    mouse: path("M22 22 Q22 8 32 8 Q42 8 42 22 V40 Q42 56 32 56 Q22 56 22 40 Z", "#e9ecef") + path("M32 8 V24 M22 24 H42", "none", O1) + path("M32 8 V2", "none"),
    speakers: rect(6, 14, 20, 36, 3, DARK) + circle(16, 38, 6, "#5f6670", O1) + circle(16, 22, 3, "#5f6670", O1) +
      rect(38, 14, 20, 36, 3, DARK) + circle(48, 38, 6, "#5f6670", O1) + circle(48, 22, 3, "#5f6670", O1),
    monitor: rect(6, 8, 52, 34, 3, DARK) + rect(10, 12, 44, 26, 1, "#4f95ef", O1) + path("M28 42 L26 52 H38 L36 42") + path("M20 54 H44"),
    tower: rect(18, 4, 28, 56, 3, DARK) + rect(22, 9, 20, 3, 1, "#5f6670", O1) + rect(22, 15, 20, 3, 1, "#5f6670", O1) + circle(32, 48, 3, "#4f95ef", O1),
    printer: rect(8, 22, 48, 22, 3, "#e9ecef") + rect(16, 10, 32, 12, 1, "#ffffff") + rect(16, 38, 32, 16, 1, "#ffffff") + dot(48, 28, 1.6, "#2e9e4f"),
    "usb-drive": rect(18, 8, 28, 30, 4, "#2f6fd6") + rect(22, 38, 20, 16, 1, METAL) + rect(26, 42, 4, 3, 0.5, HOLE, O1) + rect(34, 42, 4, 3, 0.5, HOLE, O1),
    "sim-tool": circle(16, 20, 9, METAL) + circle(16, 20, 4, "#ffffff", O1) + path("M22 26 L54 58", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"'),
    sim: path("M14 12 H44 L52 20 V52 H14 Z", "#ffffff") + rect(21, 24, 22, 20, 2, "#e3c56b", O1) + path("M21 34 H43 M32 24 V44", "none", O1),
    "sd-card": path("M18 8 H40 L46 14 V56 H18 Z", DARK) + (function () { var s = ""; for (var i = 0; i < 6; i++) s += rect(21 + i * 4, 10, 2.5, 7, 0.5, "#e3c56b", O1); return s; })() + rect(22, 30, 20, 12, 1, "#5f6670", O1),
    otg: rect(10, 20, 22, 24, 3, DARK) + rect(32, 26, 10, 12, 2, METAL) + rect(42, 28, 12, 8, 4, METAL) + rect(14, 26, 14, 12, 1, HOLE, O1),
    charger: rect(14, 18, 36, 34, 6, "#f4f4f4") + rect(24, 8, 5, 10, 1, METAL, O1) + rect(35, 8, 5, 10, 1, METAL, O1) + rect(24, 38, 16, 6, 1, HOLE, O1),
    "power-bank": rect(16, 6, 32, 52, 6, DARK) + dot(26, 16, 2, "#2e9e4f") + dot(32, 16, 2, "#2e9e4f") + dot(38, 16, 2, "#2e9e4f") + rect(26, 50, 12, 4, 1, HOLE, O1),
    "power-strip": rect(4, 22, 56, 20, 4, "#f4f4f4") + rect(9, 27, 9, 10, 1, "#dfe3e8", O1) + rect(22, 27, 9, 10, 1, "#dfe3e8", O1) + rect(35, 27, 9, 10, 1, "#dfe3e8", O1) +
      rect(49, 28, 7, 8, 1, "#e2483d", O1) + path("M4 32 H1"),
    "adapter-c-g": rect(10, 10, 44, 44, 6, "#f4f4f4") + circle(32, 32, 13, "#dfe3e8") + dot(26, 32, 2.5) + dot(38, 32, 2.5) + rect(29.5, 12, 5, 6, 1, METAL, O1),
    cpu: rect(10, 10, 44, 44, 3, "#3c7d4c") + rect(18, 18, 28, 28, 2, METAL) + path("M12 50 L16 54 L12 54 Z", "#e3c56b", O1),
    cooler: rect(8, 14, 48, 40, 3, "#5f6670") + circle(32, 34, 15, DARK) + circle(32, 34, 4, "#5f6670", O1) +
      path("M32 20 Q38 28 32 34 M46 34 Q38 40 32 34 M32 48 Q26 40 32 34 M18 34 Q26 28 32 34", "none", O1),
    ram: rect(4, 20, 56, 18, 1, "#2e7d4f") + rect(9, 24, 9, 8, 0.5, DARK, O1) + rect(21, 24, 9, 8, 0.5, DARK, O1) + rect(34, 24, 9, 8, 0.5, DARK, O1) + rect(46, 24, 9, 8, 0.5, DARK, O1) +
      path("M6 38 H58 V43 H6 Z", "#e3c56b", O1) + rect(29, 38, 3, 5, 0, "#ffffff", O1),
    nvme: rect(4, 24, 56, 16, 1.5, "#2e7d4f") + rect(14, 27, 14, 10, 0.5, DARK, O1) + rect(32, 27, 14, 10, 0.5, DARK, O1) + path("M4 26 V38 M8 26 V38", "none", O1) + circle(56, 32, 2, "#ffffff", O1),
    ssd: rect(10, 12, 44, 40, 3, "#5f6670") + rect(18, 20, 28, 14, 1, "#e9ecef", O1) + rect(16, 46, 10, 4, 0.5, HOLE, O1) + rect(30, 46, 6, 4, 0.5, HOLE, O1),
    hdd: rect(8, 8, 48, 48, 3, METAL) + circle(30, 30, 16, "#dfe3e8") + circle(30, 30, 3, "#5f6670", O1) + path("M46 46 L34 32", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"'),
    gpu: rect(4, 14, 56, 30, 3, DARK) + circle(20, 29, 10, "#5f6670") + circle(44, 29, 10, "#5f6670") + circle(20, 29, 2.5, DARK, O1) + circle(44, 29, 2.5, DARK, O1) +
      path("M8 44 H44 V50 H8 Z", "#e3c56b", O1),
    psu: rect(6, 12, 52, 40, 3, DARK) + circle(32, 32, 13, "#5f6670") + path("M22 32 H42 M32 22 V42 M25 25 L39 39 M39 25 L25 39", "none", O1),
    "psu-cables": rect(6, 26, 14, 12, 2, DARK) + path("M20 28 C34 28 34 16 52 16 M20 32 C36 32 36 32 52 32 M20 36 C34 36 34 48 52 48", "none", 'stroke="' + K + '" stroke-width="2.5" stroke-linecap="round"') +
      rect(50, 12, 10, 8, 1, "#f4f4f4", O1) + rect(50, 28, 10, 8, 1, "#f4f4f4", O1) + rect(50, 44, 10, 8, 1, "#f4f4f4", O1),
    motherboard: rect(6, 6, 52, 52, 2, "#2e7d4f") + rect(14, 12, 18, 18, 1, METAL, O1) + rect(38, 10, 4, 24, 0.5, DARK, O1) + rect(45, 10, 4, 24, 0.5, DARK, O1) +
      rect(12, 40, 36, 4, 0.5, DARK, O1) + rect(12, 48, 22, 3, 0.5, DARK, O1),
    "laptop-inside": rect(4, 10, 56, 44, 3, DARK) + rect(8, 14, 22, 36, 1, "#5f6670", O1) + rect(34, 14, 22, 14, 1, "#2e7d4f", O1) + rect(38, 17, 7, 7, 0.5, METAL, O1) +
      rect(34, 32, 22, 6, 0.5, "#3c7d4c", O1) + rect(34, 42, 22, 6, 0.5, "#2e7d4f", O1),
    "phone-inside": rect(16, 4, 32, 56, 5, DARK) + rect(20, 8, 24, 30, 2, "#5f6670", O1) + rect(20, 40, 24, 16, 2, "#2e7d4f", O1) + rect(27, 44, 10, 8, 1, METAL, O1),
    // Looking after devices: tools, places, and e-waste.
    cloth: path("M8 18 L40 10 L56 34 L22 50 Z", "#7fb8e8") + path("M22 50 L20 40 L8 18", "#a9d1f2", O1) + path("M20 22 L44 16 M24 30 L48 24 M27 38 L50 31", "none", O1),
    brush: path("M40 8 L56 24 L36 40 L24 28 Z", "#c98a2b") + path("M24 28 L36 40 L18 54 Q10 56 10 48 Z", "#f4e3c1") + path("M14 48 L26 36 M18 51 L30 39", "none", O1),
    spray: rect(18, 26, 26, 32, 4, "#7fd0c0") + rect(26, 16, 10, 10, 1, "#f4f4f4") + path("M22 8 H42 V16 H28 L22 14 Z", "#e2483d") + dot(14, 7, 1.6) + dot(9, 11, 1.6) + dot(14, 14, 1.6) + rect(22, 36, 18, 10, 1, "#ffffff", O1),
    pin: circle(48, 14, 7, "#e2483d") + path("M43 19 L12 52", "none", 'stroke="' + K + '" stroke-width="4" stroke-linecap="round"') + path("M43 19 L12 52", "none", 'stroke="' + METAL + '" stroke-width="1.5" stroke-linecap="round"'),
    "screen-dirty": rect(6, 10, 52, 36, 3, DARK) + rect(10, 14, 44, 28, 1, "#4f95ef", O1) + path("M18 22 Q24 16 28 24 T38 26 Q44 20 48 30 Q44 38 36 33 T22 34 Q14 32 18 22 Z", "#b79a6b", O1) + path("M20 54 H44"),
    "screen-clean": rect(6, 10, 52, 36, 3, DARK) + rect(10, 14, 44, 28, 1, "#4f95ef", O1) + path("M16 34 L28 20 M24 36 L34 24", "none", 'stroke="#ffffff" stroke-width="3" stroke-linecap="round"') + path("M20 54 H44"),
    "port-dusty": rect(14, 25, 36, 14, 7, METAL) + rect(20, 30, 24, 4, 2, HOLE, O1) + dot(23, 31, 2.4, "#b79a6b") + dot(29, 33, 2.6, "#b79a6b") + dot(36, 31, 2.6, "#b79a6b") + dot(41, 33, 2.2, "#b79a6b"),
    "vents-dusty": rect(8, 14, 48, 36, 4, "#5f6670") + path("M16 22 H48 M16 29 H48 M16 36 H48 M16 43 H48", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"') +
      dot(22, 25, 4, "#d9c7a3") + dot(30, 33, 5, "#d9c7a3") + dot(41, 27, 4.5, "#d9c7a3") + dot(38, 40, 4, "#d9c7a3") + dot(23, 40, 3.5, "#d9c7a3"),
    "vents-clean": rect(8, 14, 48, 36, 4, "#5f6670") + path("M16 22 H48 M16 29 H48 M16 36 H48 M16 43 H48", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"'),
    "sunny-window": rect(8, 6, 48, 46, 2, "#bfe3ff") + circle(32, 26, 9, "#ffcc33") + path("M32 11 V14 M32 38 V41 M17 26 H20 M44 26 H47 M21.5 15.5 L24 18 M40 34 L42.5 36.5 M42.5 15.5 L40 18 M24 34 L21.5 36.5", "none", O1) + rect(4, 52, 56, 6, 1, "#c98a2b"),
    pillow: path("M8 22 Q12 14 20 18 Q32 14 44 18 Q52 14 56 22 Q52 34 56 46 Q50 54 42 50 Q32 54 22 50 Q14 54 8 46 Q12 34 8 22 Z", "#d8c9ee") + path("M18 26 Q24 30 22 38 M46 26 Q40 30 42 38", "none", O1),
    table: path("M6 26 H58 L54 34 H10 Z", "#c98a2b") + path("M14 34 V56 M50 34 V56") + path("M24 34 V46 M40 34 V46", "none", O1),
    collection: rect(10, 20, 44, 38, 3, "#2e7d4f") + rect(18, 12, 28, 8, 2, "#8fd19e") + rect(20, 25, 24, 5, 1, HOLE, O1) + path("M34 34 L25 46 H32 L30 54 L40 42 H33 Z", "#ffcc33", O1),
    "trash-can": path("M14 20 H50 L46 58 H18 Z", "#8e929b") + rect(10, 13, 44, 7, 2, "#b9bdc6") + rect(26, 7, 12, 6, 2, "#b9bdc6") + path("M25 28 L27 50 M32 28 V50 M39 28 L37 50", "none", O1),
    "charging-phone": rect(20, 4, 24, 46, 4, DARK) + rect(23, 9, 18, 34, 1, "#4f95ef", O1) + path("M34 14 L27 27 H32 L30 38 L38 23 H33 Z", "#ffcc33", O1) + path("M32 50 V62", "none", 'stroke="' + K + '" stroke-width="3" stroke-linecap="round"'),
    "old-phone": rect(19, 4, 26, 56, 4, DARK) + rect(22, 10, 20, 38, 1, "#8e929b", O1) + path("M22 16 L30 24 L26 32 L36 38 L34 48 M30 24 L42 18 M26 32 L22 36", "none", 'stroke="#ffffff" stroke-width="1.5"'),
    "old-battery": rect(14, 14, 36, 44, 4, "#b9bdc6") + rect(26, 8, 12, 6, 1, "#e3c56b") + path("M14 22 Q6 36 14 50 M50 22 Q58 36 50 50", "#b9bdc6") + path("M24 32 H30 M27 29 V35 M34 32 H41", "none"),
    "torn-box": path("M8 24 L32 14 L56 24 V48 L32 58 L8 48 Z", "#d9b382") + path("M8 24 L32 34 L56 24 M32 34 V58", "none") + path("M20 19 L26 26 L31 22 L36 29 L44 19", "#f0d7b0", O1),
    // Phones from the side: a flat back, and one that a swollen battery bends.
    "phone-flat": rect(26, 4, 12, 56, 4, DARK) + rect(26, 6, 3, 52, 1, "#4f95ef", O1) + rect(38, 12, 3, 9, 1, "#5f6670", O1),
    "phone-swollen": path("M26 6 Q26 4 30 4 H34 Q38 4 38 8 Q56 32 38 56 Q38 60 34 60 H30 Q26 60 26 58 Q20 32 26 6 Z", DARK) + path("M26 6 Q20 32 26 58 L29 58 Q23 32 29 6 Z", "#4f95ef", O1) + path("M46 20 L52 16 M49 32 H56 M46 44 L52 48", "none"),
    "phone-scratched": rect(26, 4, 12, 56, 4, DARK) + rect(26, 6, 3, 52, 1, "#4f95ef", O1) + rect(38, 12, 3, 9, 1, "#5f6670", O1) + path("M31 30 L36 26 M31 36 L35 32 M32 48 L36 45", "none", 'stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"'),
    // Someone sitting at a computer: bent over a low screen, and upright with it at eye level.
    "sit-badly": circle(33, 17, 6, "#8a5a3b") + path("M30 23 Q14 28 16 46 H32 V60", "none", 'stroke="#2f6fd6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"') + path("M24 32 L42 42", "none", 'stroke="#2f6fd6" stroke-width="4" stroke-linecap="round"') +
      path("M8 30 V60 M8 50 H24") + path("M36 46 H62 M58 46 V60") + rect(48, 34, 4, 12, 1, DARK),
    "sit-well": circle(19, 12, 6, "#8a5a3b") + path("M18 20 V44 H34 V58 H40", "none", 'stroke="#2f6fd6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"') + path("M19 28 L24 38 H42", "none", 'stroke="#2f6fd6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"') +
      path("M8 18 V60 M8 50 H28") + path("M38 42 H62 M58 42 V60") + rect(52, 8, 4, 24, 1, DARK) + path("M54 32 V42"),
    // A charger's label: what goes in (any mains from 100 to 240 volts) and what comes out.
    label: rect(3, 8, 58, 48, 3, "#f4f4f4") +
      '<g font-family="DejaVu Sans, Arial, sans-serif" font-size="6.2" font-weight="700" fill="' + K + '">' +
      '<text x="7" y="20">INPUT</text><text x="7" y="28">100-240V ~</text><text x="7" y="36">50/60Hz 0.3A</text>' +
      '<text x="7" y="46">OUTPUT</text><text x="7" y="53">5V 2A</text></g>' + rect(46, 40, 10, 10, 1, "#ffffff", O1)
  };
  // Cables: the plug with a cable leaving it.
  ["usb-a", "usb-b", "micro-b", "usb-c", "lightning", "hdmi", "dp", "vga", "ethernet", "audio-green", "power-iec"].forEach(function (n) {
    A["cable-" + n] = cable(32, 44) + A[n];
  });

  D.art = function (name) {
    var s = A[name];
    return s ? '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + s + "</svg>" : "";
  };
  D.art.names = Object.keys(A);
})();
