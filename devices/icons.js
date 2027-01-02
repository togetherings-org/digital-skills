/*
  Edugame Devices: what every device uses, so load it first. The icons, as small SVG drawings (our own, MIT like
  the rest): EdugameDevices.icon(name) gives the SVG's markup; every icon is 24 by 24, drawn in currentColor.
  EdugameDevices.h makes elements, and EdugameDevices.version is the library's version.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  D.version = "0.6.0";
  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var F = 'fill="currentColor"';
  var ICONS = {
    back: '<path ' + S + ' d="M16 5 7 12l9 7z"/>',
    home: '<circle ' + S + ' cx="12" cy="12" r="7"/>',
    recent: '<rect ' + S + ' x="6" y="6" width="12" height="12" rx="2"/>',
    arrow_forward: '<path ' + S + ' d="M5 12h14m-6-6 6 6-6 6"/>',
    reload: '<path ' + S + ' d="M19 12a7 7 0 1 1-2.1-5M19 4v4h-4"/>',
    usb: '<path ' + S + ' d="M9 3h6v6H9zM7 9h10v8a5 5 0 0 1-10 0z"/><path ' + S + ' d="M11 5.5h.01M13 5.5h.01"/>',
    eject: '<path ' + F + ' d="M12 5l7 8H5z"/><rect ' + F + ' x="5" y="16" width="14" height="3" rx="1"/>',
    sd_card: '<path ' + S + ' d="M8 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7z"/><path ' + S + ' d="M10 6v3M13 6v3M16 6v3"/>',
    phone_storage: '<rect ' + S + ' x="6" y="2.5" width="12" height="19" rx="2.5"/><path ' + S + ' d="M10 18.5h4"/>',
    video: '<rect ' + S + ' x="3" y="6" width="13" height="12" rx="2"/><path ' + S + ' d="M16 10l5-3v10l-5-3"/>',
    audio: '<path ' + S + ' d="M9 18V5l11-2v13"/><circle ' + S + ' cx="6.5" cy="18" r="2.5"/><circle ' + S + ' cx="17.5" cy="16" r="2.5"/>',
    app_file: '<rect ' + S + ' x="4" y="4" width="16" height="16" rx="4"/><path ' + S + ' d="M9 15l3-6 3 6M10 13h4"/>',
    check: '<path ' + S + ' d="M5 12.5l4.5 4.5L19 7.5"/>',
    more: '<circle ' + F + ' cx="12" cy="5.5" r="1.8"/><circle ' + F + ' cx="12" cy="12" r="1.8"/><circle ' + F + ' cx="12" cy="18.5" r="1.8"/>',
    tabs: '<rect ' + S + ' x="4" y="4" width="16" height="16" rx="3"/>',
    plus: '<path ' + S + ' d="M12 5v14M5 12h14"/>',
    arrow_back: '<path ' + S + ' d="M19 12H5m6-6-6 6 6 6"/>',
    close: '<path ' + S + ' d="m6 6 12 12M18 6 6 18"/>',
    up: '<path ' + S + ' d="m6 15 6-6 6 6"/>',
    key: '<circle ' + S + ' cx="8" cy="15" r="4"/><path ' + S + ' d="m11 12 8-8M16 7l3 3M13.500 9.500l2 2"/>',
    lock: '<rect ' + S + ' x="5" y="11" width="14" height="9" rx="2"/><path ' + S + ' d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    warning: '<path ' + S + ' d="M12 4 2.5 20h19z"/><path ' + S + ' d="M12 10v4"/><circle ' + F + ' cx="12" cy="17" r="1.2"/>',
    send: '<path ' + F + ' d="M3 20 21 12 3 4v6l12 2-12 2z"/>',
    "delete": '<path ' + S + ' d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    backspace: '<path ' + S + ' d="M21 6H9l-6 6 6 6h12z"/><path ' + S + ' d="m12 9 6 6m0-6-6 6"/>',
    chevron: '<path ' + S + ' d="m9 6 6 6-6 6"/>',
    wifi: '<path ' + S + ' d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle ' + F + ' cx="12" cy="19.2" r="1.6"/>',
    wifi_off: '<path ' + S + ' d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0M3 3l18 18"/>',
    wifi_alert: '<path ' + S + ' d="M2.5 9a14 14 0 0 1 17.5-1.2M5.5 12.5a9.5 9.5 0 0 1 9.5-2.3M8.6 16a5 5 0 0 1 4.4-1"/><circle ' + F + ' cx="10.5" cy="19.2" r="1.6"/><path ' + S + ' d="M19.5 11v6"/><circle ' + F + ' cx="19.5" cy="20.3" r="1.3"/>',
    hotspot: '<circle ' + F + ' cx="12" cy="12" r="2"/><path ' + S + ' d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
    shift: '<path ' + S + ' d="M12 4 L20 12 H16 V19 H8 V12 H4 Z"/>',
    shift_lock: '<path ' + F + ' d="M12 4 L20 12 H16 V17 H8 V12 H4 Z"/><path ' + S + ' d="M8 20.5 H16"/>',
    enter: '<path ' + S + ' d="M19 5 V12 H6 M10 8 L6 12 L10 16"/>',
        sun: '<circle ' + S + ' cx="12" cy="12" r="4"/><path ' + S + ' d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    volume: '<path ' + F + ' d="M4 9h4l5-4v14l-5-4H4z"/><path ' + S + ' d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path ' + F + ' d="M4 9h4l5-4v14l-5-4H4z"/><path ' + S + ' d="M16 9l5 6M21 9l-5 6"/>',
    vibrate: '<rect ' + S + ' x="8" y="4" width="8" height="16" rx="2"/><path ' + S + ' d="M4 8v8M20 8v8M1.5 10v4M22.5 10v4"/>',
    bell: '<path ' + S + ' d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
    dnd: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M7 12h10"/>',
    battery_saver: '<rect ' + S + ' x="3" y="7" width="16" height="10" rx="2"/><path ' + F + ' d="M20 10h2v4h-2z"/><path ' + S + ' d="M11 9v6M8 12h6"/>',
    accessibility: '<circle ' + F + ' cx="12" cy="4.5" r="2"/><path ' + S + ' d="M4 8l8 1.5L20 8M12 9.5V14M12 14l-4 7M12 14l4 7"/>',
    text_size: '<path ' + S + ' d="M3 19l5-13 5 13M5 15h6M14 19l3.5-8 3.5 8M15.3 16.5h4.4"/>',
        signal: '<path ' + F + ' d="M3 20h3v-4H3zm5 0h3v-8H8zm5 0h3V8h-3zm5 0h3V3h-3z"/>',
    signal_off: '<path ' + F + ' opacity=".35" d="M3 20h3v-4H3zm5 0h3v-8H8zm5 0h3V8h-3zm5 0h3V3h-3z"/>',
    data: '<path ' + S + ' d="M8 20V5m0 0L4 9m4-4 4 4M16 4v15m0 0-4-4m4 4 4-4"/>',
    airplane: '<path ' + F + ' d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
    torch: '<path ' + S + ' d="M7 3h10v4l-3 4v10h-4V11L7 7z"/><path ' + S + ' d="M12 14v2"/>',
    moon: '<path ' + S + ' d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    battery: '<rect ' + S + ' x="3" y="7" width="16" height="10" rx="2"/><path ' + F + ' d="M20 10h2v4h-2z"/>',
    // Faya Writer
    w_undo: '<path ' + S + ' d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-3" transform="translate(0 -3)"/>',
    w_redo: '<path ' + S + ' d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0 0 12h3" transform="translate(0 -3)"/>',
    w_align_left: '<path ' + S + ' d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
    w_align_center: '<path ' + S + ' d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
    w_align_right: '<path ' + S + ' d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
    w_bullets: '<circle ' + F + ' cx="5" cy="7" r="1.6"/><circle ' + F + ' cx="5" cy="12" r="1.6"/><circle ' + F + ' cx="5" cy="17" r="1.6"/><path ' + S + ' d="M10 7h10M10 12h10M10 17h10"/>',
    w_numbers: '<path ' + S + ' d="M10 7h10M10 12h10M10 17h10"/><path ' + F + ' d="M4 5h2v4H5V6.2H4zM3.6 14.5c0-.9.7-1.5 1.6-1.5s1.5.5 1.5 1.3c0 .6-.4 1-1 1.4l-.8.6h1.9V17H3.7v-.8l1.6-1.3c.3-.3.4-.4.4-.6s-.2-.4-.5-.4-.5.2-.5.6z"/>',
    w_spelling: '<path ' + S + ' d="M4 15 8 5l4 10M5.5 11.5h5M13 13l3 3 5-6"/>',
    w_table: '<rect ' + S + ' x="3" y="4" width="18" height="16" rx="2"/><path ' + S + ' d="M3 9h18M3 14.5h18M9 4v16M15 4v16"/>',
    w_slides: '<rect ' + S + ' x="3" y="4" width="18" height="12" rx="1.500"/><path ' + S + ' d="M12 16v4M8 20h8M7 8h6M7 11.500h10"/>',
    rain: '<path ' + S + ' d="M7.500 14.500a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1.200 3.500 3.500 0 0 1 .5 6.800zM8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',
    search: '<circle ' + S + ' cx="10.500" cy="10.500" r="6.500"/><path ' + S + ' d="m15.500 15.500 5 5"/>',
    bus: '<rect ' + S + ' x="4" y="4" width="16" height="13.500" rx="2"/><path ' + S + ' d="M4 11.500h16M12 4v7.500M7 14.500h1M16 14.500h1M7 17.500V20M17 17.500V20"/>',
    calendar: '<rect ' + S + ' x="3.500" y="5" width="17" height="15.500" rx="2"/><path ' + S + ' d="M3.500 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
    pin: '<path ' + S + ' d="M12 21.500c-5-5.500-7-8.500-7-12a7 7 0 0 1 14 0c0 3.500-2 6.500-7 12z"/><circle ' + S + ' cx="12" cy="9.500" r="2.500"/>',
    route: '<circle ' + S + ' cx="6" cy="18.500" r="2.500"/><circle ' + S + ' cx="18" cy="5.500" r="2.500"/><path ' + S + ' d="M8.500 18.500H16a3.250 3.250 0 0 0 0-6.500H8a3.250 3.250 0 0 1 0-6.500h7.500"/>',
    translate: '<path ' + S + ' d="M3 5.500h10M8 3.500v2M11 5.500c-1 4-4 7-7.500 8.500M5.500 9c1.500 2.500 3.500 4 6 5M11.500 20.500l4.500-11 4.500 11M13 17h6"/>',
    swap: '<path ' + S + ' d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4"/>',
    sun: '<circle ' + S + ' cx="12" cy="12" r="4.500"/><path ' + S + ' d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200 19 19M5 19l1.800-1.800M17.200 6.800 19 5"/>',
    storm: '<path ' + S + ' d="M7.500 14.500a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1.200 3.500 3.500 0 0 1 .5 6.800M12.500 11l-3 5h4l-2.500 5"/>',
    drop: '<path ' + S + ' d="M12 3.500c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-5.500 6-10.500z"/>',
    basket: '<path ' + S + ' d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9.500 13.500v3M14.500 13.500v3"/>',
    clinic: '<rect ' + S + ' x="4" y="4" width="16" height="16" rx="2"/><path ' + S + ' d="M12 8v8M8 12h8"/>',
    school: '<path ' + S + ' d="M12 4 2 9l10 5 10-5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500M22 9v6"/>',
    w_find: '<circle ' + S + ' cx="10.5" cy="10.5" r="6"/><path ' + S + ' d="m15 15 5 5"/>',
    // The phone's side buttons, quick settings, and gestures
    off: '<path ' + S + ' d="M12 3v9M7 6.500a8 8 0 1 0 10 0"/>',
    volume_down: '<path ' + F + ' d="M6 9h4l5-4v14l-5-4H6z"/><path ' + S + ' d="M18.500 9.500a4 4 0 0 1 0 5"/>',
    pencil: '<path ' + S + ' d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    touch: '<path ' + S + ' d="M9 12V5.500a1.500 1.500 0 0 1 3 0V11l5.500 1.300a2 2 0 0 1 1.500 2.300L18 20H10l-4-5.500c-.7-1 .6-2.300 1.600-1.600zM5.500 7a5 5 0 0 1 9.500-1.500"/>',
    shutter: '<circle ' + S + ' cx="12" cy="12" r="9"/><circle ' + F + ' cx="12" cy="12" r="6"/>',
    // Apps to install, Faya Send, and FayaChat
    share: '<circle ' + S + ' cx="6" cy="12" r="2.5"/><circle ' + S + ' cx="17.5" cy="5.5" r="2.5"/><circle ' + S + ' cx="17.5" cy="18.5" r="2.5"/><path ' + S + ' d="M8.2 10.8 15.3 6.8M8.2 13.2l7.1 4"/>',
    book: '<path ' + S + ' d="M5 5.5A2.5 2.5 0 0 1 7.500 3H19v15H7.500A2.500 2.500 0 0 0 5 20.500zM5 20.500A2.500 2.500 0 0 0 7.500 21H19v-3M9 7.500h6M9 11h4"/>',
    scan: '<path ' + S + ' d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16"/>',
    weather: '<path ' + S + ' d="M7.500 19a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1.200A3.500 3.500 0 0 1 17 19z"/>',
    car: '<path ' + S + ' d="M3 16v-3l2.500-1L8 7h7l3 5 3 1v3M3 16h18"/><circle ' + F + ' cx="7.500" cy="17" r="2"/><circle ' + F + ' cx="16.500" cy="17" r="2"/>',
    chat: '<path ' + S + ' d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19c-1 0-2-.1-2.900-.4L4 20.500l1.400-3.800C3.900 15.300 3 13.500 3 11.500 3 7.200 7 4 12 4z"/><path ' + S + ' d="M8.500 11.500h.01M12 11.500h.01M15.500 11.500h.01"/>',
    mic: '<rect ' + S + ' x="9" y="3" width="6" height="11" rx="3"/><path ' + S + ' d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    play: '<path ' + F + ' d="M7 4.500 19 12 7 19.500z"/>',
    attach: '<path ' + S + ' d="M19 11.500 12 18.500a4.500 4.500 0 0 1-6.400-6.400L13 4.700a3 3 0 0 1 4.300 4.300l-7.200 7.200a1.500 1.500 0 0 1-2.200-2.200L14 8"/>',
    checks: '<path ' + S + ' d="M2.500 12.500l4 4L15 7.500M11.500 15.500l1 1L21.500 7.500"/>',
    group: '<circle ' + S + ' cx="9" cy="8" r="3.500"/><path ' + S + ' d="M2.500 19.500c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14c2.100.8 3.500 2.700 3.500 5.500"/>',
    leave: '<path ' + S + ' d="M10 4H5v16h5M9 12h11m-4-4 4 4-4 4"/>',
    // Calls (the Phone app)
    call_end: '<path ' + F + ' d="M12 9c-2.4 0-4.6.5-6.7 1.4a1 1 0 0 0-.6.9v2.6a1 1 0 0 1-.7 1L2 15.4a1 1 0 0 1-1.1-.4 1 1 0 0 1-.1-.6C.9 11 5.9 8 12 8s11.1 3 11.2 6.4a1 1 0 0 1-1.2 1L20 14.9a1 1 0 0 1-.7-1v-2.6a1 1 0 0 0-.6-.9A17 17 0 0 0 12 9z"/>',
    call_in: '<path ' + S + ' d="M19 5 9 15m0-7v7h7"/>',
    call_out: '<path ' + S + ' d="M9 15 19 5m-7 0h7v7"/>',
    call_missed: '<path ' + S + ' d="m4 7 8 8 8-8M14 7h6v6"/>',
    dialpad: '<path ' + F + ' d="M6 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 15.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
    person: '<circle ' + S + ' cx="12" cy="8" r="4"/><path ' + S + ' d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    person_add: '<circle ' + S + ' cx="10" cy="8" r="4"/><path ' + S + ' d="M2 21c0-4.4 3.6-7 8-7 1.6 0 3 .3 4.3 1M19 13v6m-3-3h6"/>',
    sim: '<path ' + S + ' d="M6 3h9l4 4v14H6z"/><rect ' + S + ' x="9" y="11" width="7" height="7" rx="1"/>',
    emergency: '<path ' + F + ' d="M10 3h4v6.5l5.6-3.3 2 3.5-5.6 3.3 5.6 3.3-2 3.5-5.6-3.3V21h-4v-6.5l-5.6 3.3-2-3.5 5.6-3.3-5.6-3.3 2-3.5L10 9.5z"/>',
    mic_off: '<path ' + S + ' d="M9 9V6a3 3 0 0 1 6 0v6a3 3 0 0 1-.6 1.8M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.5 2.5M12 18v3M3 3l18 18"/>',
    forward: '<path ' + S + ' d="M14 5l7 7-7 7M21 12H9a6 6 0 0 0-6 6"/>',
    // Apps
    phone: '<path ' + F + ' d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/>',
    messages: '<path ' + F + ' d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z" opacity=".95"/>',
    browser: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    settings: '<circle ' + S + ' cx="12" cy="12" r="3"/><path ' + S + ' d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    camera: '<path ' + S + ' d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle ' + S + ' cx="12" cy="13" r="3.5"/>',
    gallery: '<rect ' + S + ' x="3" y="4" width="18" height="16" rx="2"/><path ' + S + ' d="m3 17 5-5 4 4 3-3 6 6"/><circle ' + F + ' cx="16" cy="9" r="1.6"/>',
    clock: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M12 7v5l3 2"/>',
    store: '<path ' + S + ' d="M5 8h14l-1 12H6z"/><path ' + S + ' d="M9 8a3 3 0 0 1 6 0"/>',
    cloud: '<path ' + S + ' d="M7 18.500a4.500 4.500 0 0 1-.4-9 6 6 0 0 1 11.500 1.300A3.900 3.900 0 0 1 17.500 18.500z"/>',
    upload: '<path ' + S + ' d="M12 16V5M7.500 9.500L12 5l4.500 4.500M4 19.500h16"/>',
    video_off: '<path ' + S + ' d="M8 6h6a2 2 0 0 1 2 2v2l5-3v10l-2-1.200M16 16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 1-1.700M3 3l18 18"/>',
    heart: '<path ' + S + ' d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z"/>',
    sparkle: '<path ' + F + ' d="M11 3c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z"/><path ' + F + ' d="M19 15c.4 2 1 2.600 3 3-2 .4-2.600 1-3 3-.4-2-1-2.600-3-3 2-.4 2.600-1 3-3z"/>',
    hand: '<path ' + S + ' d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V5.500a1.500 1.500 0 0 1 3 0V12V8.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.700L4.300 14.800a1.500 1.500 0 0 1 2.500-1.700z"/>',
    present: '<rect ' + S + ' x="3" y="4" width="18" height="12" rx="1.500"/><path ' + S + ' d="M9 20h6M12 13V7.500M9.500 10L12 7.500 14.500 10"/>',
    wallet: '<rect ' + S + ' x="3" y="6" width="18" height="13" rx="2"/><path ' + S + ' d="M16 12h5v4h-5a2 2 0 0 1 0-4zM6 6l9-3 1 3"/>',
    sprout: '<path ' + S + ' d="M12 21v-9M12 12C12 7 8 5 4 5c0 4 3 7 8 7zm0 0c0-4 3-7 8-7 0 4-3 7-8 7"/>',
    smile: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M8 14a5 5 0 0 0 8 0"/><circle ' + F + ' cx="9" cy="10" r="1.2"/><circle ' + F + ' cx="15" cy="10" r="1.2"/>',
    // The computer
    folder: '<path ' + F + ' d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    file: '<path ' + S + ' d="M6 3h8l4 4v14H6z"/><path ' + S + ' d="M14 3v4h4M9 12h6M9 16h6"/>',
    image: '<rect ' + S + ' x="3" y="4" width="18" height="16" rx="2"/><path ' + S + ' d="m3 17 5-5 4 4 3-3 6 6"/><circle ' + F + ' cx="16" cy="9" r="1.6"/>',
    notes: '<path ' + S + ' d="M5 3h10l4 4v14H5z"/><path ' + S + ' d="m9 17 1-3 6-6 2 2-6 6z"/>',
    bin: '<path ' + S + ' d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
    minimise: '<path ' + S + ' d="M6 18h12"/>',
    maximise: '<rect ' + S + ' x="5" y="5" width="14" height="14" rx="1"/>',
    restore: '<rect ' + S + ' x="5" y="9" width="10" height="10" rx="1"/><path ' + S + ' d="M9 9V5h10v10h-4"/>',
    apps: '<path ' + F + ' d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>',
    home_folder: '<path ' + S + ' d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
    download: '<path ' + S + ' d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14"/>',
    desktops: '<rect ' + S + ' x="3" y="4" width="13" height="10" rx="1"/><path ' + S + ' d="M19 8h2v12H8v-2"/>',
    // Keys, accounts, programs, and printing
    keyboard: '<rect ' + S + ' x="2.5" y="6" width="19" height="12" rx="2"/><path ' + S + ' d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M8 14h8"/>',
    power: '<path ' + S + ' d="M12 3v9M7 6.5a8 8 0 1 0 10 0"/>',
    sign_out: '<path ' + S + ' d="M10 4H5v16h5M9 12h11m-5-5 5 5-5 5"/>',
    shield: '<path ' + S + ' d="M12 3l8 3v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6z"/><path ' + S + ' d="M8.5 12l2.5 2.5 4.5-5"/>',
    printer: '<path ' + S + ' d="M7 9V3h10v6M7 17H4V9h16v8h-3"/><rect ' + S + ' x="7" y="14" width="10" height="7"/>',
    pdf: '<path ' + S + ' d="M6 3h8l4 4v14H6z"/><path ' + F + ' d="M4 11h16v7H4z"/><path stroke="#fff" stroke-width="1.3" fill="none" d="M7 16.5v-4h1.2a1.1 1.1 0 0 1 0 2.2H7m4.2-2.2v4h.8a2 2 0 0 0 0-4zm4.3 4v-4H18m-2.5 2H17.5"/>',
    setup: '<path ' + S + ' d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path ' + S + ' d="M12 9v7m0 0-3-3m3 3 3-3"/>',
    brush: '<path ' + S + ' d="M20 4 11 13M11 13c-3-1-5 1-5 3s-1 3-3 3c2 2 8 2 9-2 .4-1.700-.2-3.200-1-4z"/>',
    calc_sheet: '<rect ' + S + ' x="4" y="3" width="16" height="18" rx="1"/><path ' + S + ' d="M4 9h16M4 15h16M10 3v18"/>',
    coupon: '<path ' + S + ' d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path ' + S + ' d="M14 8v8M7 14l4-4"/>',
    rocket: '<path ' + S + ' d="M12 3c4 3 5 7 4 12H8C7 10 8 6 12 3zM8 15l-3 4 4-1m7-3 3 4-4-1M12 18v3"/><circle ' + F + ' cx="12" cy="10" r="1.6"/>',
    private: '<path ' + S + ' d="M2.5 12C5 7.500 8.500 6 12 6s7 1.500 9.500 6c-2.500 4.500-6 6-9.500 6s-7-1.500-9.500-6z"/><circle ' + S + ' cx="12" cy="12" r="2.500"/><path ' + S + ' d="M5 20 19 4"/>',
    desktop: '<rect ' + S + ' x="3" y="4" width="18" height="12" rx="1"/><path ' + S + ' d="M9 20h6M12 16v4"/>',
    cut: '<circle ' + S + ' cx="6" cy="18" r="3"/><circle ' + S + ' cx="18" cy="18" r="3"/><path ' + S + ' d="M8 16 18 4M16 16 6 4"/>',
    calculator: '<rect ' + S + ' x="5" y="3" width="14" height="18" rx="2"/><path ' + S + ' d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>'
  };
  // Networks: what a device can reach. A Wi-Fi network is { name, internet: true | false, local: ["box.lan"] (the
  // servers on it), router: "192.168.1.1" }. A device's connection is { wifi: a network or null, internet }.
  // reach(url, connection) is null when the page can open, or why not: "offline" (no Wi-Fi and no mobile data),
  // "no-internet" (Wi-Fi with no internet), "not-here" (a local address on a network the device isn't on).
  D.net = {
    host: function (url) { return String(url || "").replace(/^[a-z]+:\/\//i, "").split(/[\/?#:]/)[0].toLowerCase(); },
    isLocal: function (host) {
      return /\.(lan|local|home|internal)$/.test(host) || host === "localhost" || /^(10|127)\./.test(host) ||
        /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    },
    reach: function (url, conn) {
      if (!conn) return null;
      var host = D.net.host(url);
      if (D.net.isLocal(host)) {
        if (conn.wifi && ((conn.wifi.local || []).indexOf(host) >= 0 || host === conn.wifi.router)) return null;
        return conn.wifi || conn.internet ? "not-here" : "offline";
      }
      if (conn.internet) return null;
      return conn.wifi ? "no-internet" : "offline";
    }
  };

  // Sizes as devices show them: 820 KB, 4.2 MB, 1.3 GB (sizes are kept in MB).
  D.size = function (mb, t) {
    function n(x) { return String(x).replace(".", t("devices.size.point")); }
    if (mb < 1) return t("devices.size.kb", { n: Math.max(1, Math.round(mb * 1024)) });
    if (mb < 1024) return t("devices.size.mb", { n: n(mb < 10 ? Math.round(mb * 10) / 10 : Math.round(mb)) });
    var gb = mb / 1024;
    return t("devices.size.gb", { n: n(gb < 10 ? Math.round(gb * 10) / 10 : Math.round(gb)) });
  };

  D.icon = function (name) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.smile) + "</svg>";
  };
  /** Makes an element: h("button", {class: "x", onclick: fn}, [children or text]). */
  D.h = function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return el;
  };
  D.hasIcon = function (name) { return Object.prototype.hasOwnProperty.call(ICONS, name); };
})();
