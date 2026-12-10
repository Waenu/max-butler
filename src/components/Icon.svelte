<script lang="ts">
  let { name, size = 22 }: { name: string; size?: number } = $props();

  // Feste, eigene Zeichnungen (24 x 24). Kein Inhalt von aussen.
  const PFADE: Record<string, string> = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    bag: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
    case: '<path d="M5 8h14v11H5z"/><path d="M9 8V5h6v3M5 13h14"/>',
    todo: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    regal: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z"/><path d="M12 6v14"/><path d="M5.5 7.5h3.5v3h-3.5zM5.5 13h3.5v3h-3.5zM15 7.5h3.5v3H15zM15 13h3.5v3H15z"/>',
    kasse: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/><path d="M5 10.5v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/><path d="M5 14.5v3.5c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.5"/>',
    cartin: '<g transform="translate(2.5 5) scale(0.82)"><path d="M2.5 4h3l2.2 11h10.6l2-8H6.3"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></g><path d="M12.5 1.5v7.5M9.3 6l3.2 3.2L15.7 6"/>',
    cartfull: '<path d="M2.5 4h3l2.2 11h10.6l2-8H6.3"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/><path d="M9.6 10.2l2.2 2.2 4.2-4.4"/>',
    cart: '<path d="M2.5 4h3l2.2 11h10.6l2-8H6.3"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    lines: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
    dots: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    note: '<path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    repeat: '<path d="M4 11V9a3 3 0 013-3h11l-3-3M20 13v2a3 3 0 01-3 3H6l3 3"/>',
    scan: '<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6"/>',
    spalten2: '<rect x="4" y="5" width="6.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="6.5" height="14" rx="1.5"/>',
    spalten3: '<rect x="3" y="5" width="4.6" height="14" rx="1.3"/><rect x="9.7" y="5" width="4.6" height="14" rx="1.3"/><rect x="16.4" y="5" width="4.6" height="14" rx="1.3"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
    bow: '<path d="M2 7l8 5-8 5z"/><path d="M22 7l-8 5 8 5z"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/>',
  };
</script>

<svg class="ic" class:fill={name === 'bow'} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  {@html PFADE[name] ?? ''}
</svg>
