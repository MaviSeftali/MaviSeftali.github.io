/**
 * MaviŞeftali - 60 FPS Deep Ocean Reef Canyon Pixel-Art Parallax
 *
 * Preserved highlights:
 *  - Fixed low virtual resolution (260px mobile / 384px desktop, NO DPR scaling),
 *    imageSmoothingEnabled = false, { passive: true } scroll with deltaTime lerp.
 *  - Offscreen canvas sprite & layer caching for rock-solid 60 FPS.
 *  - Praised Shimmering Blue Tropical Fish, 6-frame Cute Octopuses, and
 *    6-frame Side-Profile Emerald Sea Turtle preserved verbatim.
 *
 * Upgraded visuals:
 *  1. Rebuilt Deep-Sea Anglerfish (clean silhouette, uninterrupted arched stalk,
 *     pulsing warm gold / cyan lantern, 4 smooth frames).
 *  2. New Pixel-Art Shark (dorsal fins, 3 gill slits, pale belly, toothy grin,
 *     6 smooth tail-sweep frames, natural calm intervals).
 *  3. Very Rare Colossal Distant Whale Shark (92x34 procedurally pixel-baked
 *     spotted giant gliding slowly in far haze, 35-55s first pass / 90-140s cooldown,
 *     mutually spaced with the submarine).
 *  4. Rebuilt Brass-Yellow Explorer Submarine (pill hull, coral trim, conning tower
 *     & periscope, 3 glowing portholes, front glass dome, 3-frame spinning propeller,
 *     headlight cone & bubble trail, 15-20s first pass / 45-75s cooldown).
 *  5. Organic Asymmetric Reef Framing (curved corner grotto overhangs + unified
 *     sloping left/right coral-covered rock mounds merging into an open sunlit
 *     sandy clearing with clustered Warm-Ocean corals & mobile edgeScale guard).
 */

(() => {
  const canvas = document.getElementById('pixel-sky-canvas');
  if (!canvas || !canvas.getContext) {
    return;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    return;
  }

  const motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let reducedMotion = motionQuery ? motionQuery.matches : false;

  // Deepening ocean canyon palette
  const PAL = {
    waterBands: ['#23A8C4', '#167F9E', '#0F5A78', '#0A3D57', '#07283D'],
    surfaceGlow: '#A8F6FA',
    surfaceBright: '#5CE1E6',
    surfaceWhite: '#E6FDFF',

    // Far silhouette ridge & distant fish
    farBack: '#0A364F',
    farMid: '#0D4361',
    farKelp: '#0E4C6C',
    farFish: '#125372',

    // Organic reef rock tones
    rockDeep: '#04101C',
    rockDark: '#081C2E',
    rockMid: '#0F2D45',
    rockLit: '#1A3E5B',
    rockRim: '#255373',

    // Foreground warm sunlit sand floor
    sandLight: '#F2D398',
    sandMid: '#E4BE7B',
    sandShade: '#D9B26F',
    sandDeep: '#B68E4E',
    sandShadow: '#6A5B3E',
    caustic: '#9EF2F5',

    // Slender swaying kelp
    kelpDark: '#1F8A68',
    kelpMid: '#38B884',
    kelpLight: '#7CE6AE',

    // Organic clustered coral palettes (Ref 1 harmony)
    purpleDk: '#5B1B75',
    purpleMid: '#A842DC',
    purpleLt: '#E39EFF',

    magentaDk: '#6E193C',
    magentaMid: '#C43366',
    magentaLt: '#FF7AA2',

    goldDk: '#8F5C24',
    goldMid: '#D99B4E',
    goldLt: '#FFE09E',

    peachDk: '#9C3124',
    peachMid: '#E86443',
    peachLt: '#FFB06B',

    lavenderDk: '#4E1F78',
    lavenderMid: '#984CE6',
    lavenderLt: '#DFB0FF',

    blueTubeDk: '#1969A8',
    blueTubeMid: '#38B6FF',
    blueTubeLt: '#A1E3FF',

    seafoamDk: '#1A6E56',
    seafoamMid: '#3CC296',
    seafoamLt: '#9CF2D2',

    castShadow: 'rgba(4, 16, 28, 0.44)',
  };

  // Seeded deterministic PRNG helper
  const seeded = (n) => {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Bake matrix sprite frames into offscreen canvases (right & flipped left)
  const bakeSpriteFrames = (frames, colorMap, flipX = false) => {
    return frames.map((rows) => {
      const h = rows.length;
      const w = rows[0].length;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      for (let r = 0; r < h; r++) {
        const line = rows[r];
        for (let c = 0; c < w; c++) {
          const ch = line[c];
          const color = colorMap[ch];
          if (color) {
            octx.fillStyle = color;
            octx.fillRect(flipX ? w - 1 - c : c, r, 1, 1);
          }
        }
      }
      return off;
    });
  };

  const makeCreaturePack = (frames, colorMap) => ({
    right: bakeSpriteFrames(frames, colorMap, false),
    left: bakeSpriteFrames(frames, colorMap, true),
    w: frames[0][0].length,
    h: frames[0].length,
  });

  // Helper to horizontally flip an offscreen canvas array
  const flipCanvases = (canvases) => {
    return canvases.map((src) => {
      const off = document.createElement('canvas');
      off.width = src.width;
      off.height = src.height;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.translate(src.width, 0);
      octx.scale(-1, 1);
      octx.drawImage(src, 0, 0);
      return off;
    });
  };

  // Helper to automatically apply a 1px crisp dark outline around painted pixels
  const applyOutline = (octx, w, h, outlineColor) => {
    const img = octx.getImageData(0, 0, w, h);
    const data = img.data;
    const isSolid = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      return data[(y * w + x) * 4 + 3] > 20;
    };
    octx.fillStyle = outlineColor;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isSolid(x, y)) {
          if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
            octx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  };

  // =========================================================================
  // 1. SHIMMERING BLUE TROPICAL FISH — PRESERVED VERBATIM
  // =========================================================================
  const BLUE_FISH_MAP = {
    K: '#12182B',
    D: '#1544A8',
    B: '#1E64DC',
    C: '#38BDF8',
    L: '#80F2FF',
    W: '#FFFFFF',
  };
  const BLUE_FISH_FRAMES = [
    [
      '           KKKK        ',
      '          KLLCCK       ',
      '        KKCLCBK        ',
      'KK     KDBBBBDDK       ',
      'KCK  KKDLBCBCLBDKK     ',
      'KLCKKBBBLCBCBCBLBBKK   ',
      ' KLCBBLBCBCBCBCBBKWK   ',
      ' KCBBLBCBCBCBCBBKKBWK  ',
      'KLCKKBBBLCBCBCBLBBKK   ',
      'KCK  KKDLBCBCLBDKK     ',
      'KK     KDBBKKDDK       ',
      '        KKCKK K        ',
      '          K            ',
    ],
    [
      '           KKKK        ',
      '          KLLCCK       ',
      '        KKCLCBK        ',
      ' KK    KDBBBBDDK       ',
      ' KCK KKDLBCBCLBDKK     ',
      ' KLCKBBBLCBCBCBLBBKK   ',
      '  KLCBBLBCBCBCBCBBKWK  ',
      '  KCBBLBCBCBCBCBBKKBWK ',
      ' KLCKBBBLCBCBCBLBBKK   ',
      ' KCK KKDLBCBCLBDKK     ',
      ' KK    KDBBKKDDK       ',
      '        KKCKK K        ',
      '          K            ',
    ],
    [
      '           KKKK        ',
      '          KLLCCK       ',
      '        KKCLCBK        ',
      '       KDBBBBDDK       ',
      'KK   KKDLBCBCLBDKK     ',
      'KLCKKBBBLCBCBCBLBBKK   ',
      'KCCKBBLBCBCBCBCBBKWK   ',
      'KLCKBBLBCBCBCBCBBKKBWK ',
      'KCCKKBBBLCBCBCBLBBKK   ',
      'KK   KKDLBCBCLBDKK     ',
      '       KDBBKKDDK       ',
      '        KKCKK K        ',
      '          K            ',
    ],
    [
      '           KKKK        ',
      '          KLLCCK       ',
      '        KKCLCBK        ',
      ' KK    KDBBBBDDK       ',
      ' KCK KKDLBCBCLBDKK     ',
      ' KLCKBBBLCBCBCBLBBKK   ',
      '  KLCBBLBCBCBCBCBBKWK  ',
      '  KCBBLBCBCBCBCBBKKBWK ',
      ' KLCKBBBLCBCBCBLBBKK   ',
      ' KCK KKDLBCBCLBDKK     ',
      ' KK    KDBBKKDDK       ',
      '        KKCKK K        ',
      '          K            ',
    ],
  ];

  // =========================================================================
  // 2. REBUILT DEEP-SEA ANGLERFISH (26x18, 4 frames)
  //    Clean cute-retro silhouette, uninterrupted arched lure stalk, pulsing lantern
  // =========================================================================
  const ANGLER_MAP = {
    K: '#0B1120', // crisp dark outline
    D: '#1A264A', // deep navy belly
    P: '#233363', // deep indigo body
    M: '#3A5294', // mid royal-slate
    B: '#54B6E0', // cyan-blue brow/dorsal rim
    E: '#FFF2A6', // warm eye glint
    W: '#FFFFFF', // crisp teeth & lantern core
    G: '#FFE873', // warm golden lure glow
    C: '#5CE1E6', // outer cyan halo
    S: '#121830', // dark mouth interior
  };
  const ANGLER_FRAMES = [
    // Frame 0: neutral tail, soft golden-cyan bulb
    [
      '               KKKK       ',
      '              KBBBBK      ',
      '             KB    KB CCC ',
      '            KB      KCGWGC',
      '     KKK    KB      KCGWGC',
      '    KBBBK  KB        KCCC ',
      'KK KPMMPKKKKBBK           ',
      'KPKKPMMMMPMBBBKK          ',
      'KMPKPMMMMMMKEBMMK         ',
      'KMPKPMMMMMMKKKSSMK        ',
      'KPKKPMMMMMMSSWWSWK        ',
      'KK KPMMMMMMSWSWSSK        ',
      '    KPMMMMDSSWWSSK        ',
      '     KDDPMMDDSSSSK        ',
      '      KKDDPMMDKKK         ',
      '        KKKKKK            ',
      '                          ',
      '                          ',
    ],
    // Frame 1: tail lifted slightly, lantern bright pulse
    [
      '               KKKK    C  ',
      '              KBBBBK  CGC ',
      '             KB    KBCGWWC',
      '            KB      KCGWWC',
      '    KKK     KB       KCGC ',
      '   KBBBK   KB          C  ',
      '  KPMMPKKKKKBBK           ',
      'KKKPMMMMPMBBBBKK          ',
      'KMPKPMMMMMMKEBMMK         ',
      'KMPKPMMMMMMKKKSSMK        ',
      'KPKKPMMMMMMSSWWSWK        ',
      ' KK KPMMMMMSWSWSSK        ',
      '     KPMMMDSSWWSSK        ',
      '      KDDPMDDSSSSK        ',
      '       KDDPMMDKKK         ',
      '        KKKKKK            ',
      '                          ',
      '                          ',
    ],
    // Frame 2: tail dipped slightly, warm golden peak glow
    [
      '               KKKK   GGG ',
      '              KBBBBK GWWWG',
      '             KB    KGGWWWG',
      '            KB      KGWWWG',
      '     KKK    KB       KGGG ',
      '    KBBBK  KB             ',
      '   KPMMPKKKKBBK           ',
      'KK KPMMMMPMBBBKK          ',
      'KMPKPMMMMMMKEBMMK         ',
      'KMPKPMMMMMMKKKSSMK        ',
      'KMPKPMMMMMMSSWWSWK        ',
      'KK KPMMMMMMSWSWSSK        ',
      '    KPMMMMDSSWWSSK        ',
      '     KDDPMMDDSSSSK        ',
      '      KKDDPMMDKKK         ',
      '        KKKKKK            ',
      '                          ',
      '                          ',
    ],
    // Frame 3: tail returning, soft cyan shimmer
    [
      '               KKKK    C  ',
      '              KBBBBK  CGC ',
      '             KB    KBCGWWC',
      '            KB      KCGWWC',
      '    KKK     KB       KCGC ',
      '   KBBBK   KB          C  ',
      '  KPMMPKKKKKBBK           ',
      'KKKPMMMMPMBBBBKK          ',
      'KMPKPMMMMMMKEBMMK         ',
      'KMPKPMMMMMMKKKSSMK        ',
      'KPKKPMMMMMMSSWWSWK        ',
      ' KK KPMMMMMSWSWSSK        ',
      '     KPMMMDSSWWSSK        ',
      '      KDDPMDDSSSSK        ',
      '       KDDPMMDKKK         ',
      '        KKKKKK            ',
      '                          ',
      '                          ',
    ],
  ];

  // =========================================================================
  // 3. GOLDEN YELLOW REEF FISH (20x13, 4 frames)
  // =========================================================================
  const GOLD_TANG_MAP = {
    K: '#241B10',
    D: '#B87A14',
    Y: '#F2BE22',
    L: '#FFE566',
    W: '#FFFFFF',
    E: '#141824',
  };
  const GOLD_TANG_FRAMES = [
    [
      '         KKKKK      ',
      '       KKLLLLLKK    ',
      '      KLLYYYYYLLK   ',
      'KK   KLLYYYYYYYYKK  ',
      'KYK KLYYYYYYYYYEWK  ',
      'KDYKKLYYYYYYYYYEEK  ',
      ' KDYKYYYYYYYYYYYYYK ',
      'KDYKKDYYYYYYYYYYYYK ',
      'KYK KDYYYYYYYYDDDK  ',
      'KK   KDDYYYYDDKK    ',
      '      KKDDDDKK      ',
      '        KKKK        ',
      '                    ',
    ],
    [
      '         KKKKK      ',
      '       KKLLLLLKK    ',
      '      KLLYYYYYLLK   ',
      ' KK  KLLYYYYYYYYKK  ',
      ' KYKKLYYYYYYYYYEWK  ',
      ' KDYKLYYYYYYYYYEEK  ',
      '  KDYYYYYYYYYYYYYYK ',
      ' KDYKDYYYYYYYYYYYYK ',
      ' KYKKDYYYYYYYYDDDK  ',
      ' KK  KDDYYYYDDKK    ',
      '      KKDDDDKK      ',
      '        KKKK        ',
      '                    ',
    ],
    [
      '         KKKKK      ',
      '       KKLLLLLKK    ',
      '      KLLYYYYYLLK   ',
      '     KLLYYYYYYYYKK  ',
      'KK  KLYYYYYYYYYEWK  ',
      'KLYKKLYYYYYYYYYEEK  ',
      'KYDKYYYYYYYYYYYYYYK ',
      'KLYKKDYYYYYYYYYYYYK ',
      'KK  KDYYYYYYYYDDDK  ',
      '     KDDYYYYDDKK    ',
      '      KKDDDDKK      ',
      '        KKKK        ',
      '                    ',
    ],
    [
      '         KKKKK      ',
      '       KKLLLLLKK    ',
      '      KLLYYYYYLLK   ',
      ' KK  KLLYYYYYYYYKK  ',
      ' KYKKLYYYYYYYYYEWK  ',
      ' KDYKLYYYYYYYYYEEK  ',
      '  KDYYYYYYYYYYYYYYK ',
      ' KDYKDYYYYYYYYYYYYK ',
      ' KYKKDYYYYYYYYDDDK  ',
      ' KK  KDDYYYYDDKK    ',
      '      KKDDDDKK      ',
      '        KKKK        ',
      '                    ',
    ],
  ];

  // =========================================================================
  // 4. MOORISH IDOL / BANNERFISH (19x15, 4 frames)
  // =========================================================================
  const IDOL_MAP = {
    K: '#0F1521',
    W: '#F0F7FA',
    S: '#BFD6E0',
    G: '#FFD23F',
    O: '#D99118',
    E: '#141824',
  };
  const IDOL_FRAMES = [
    [
      '      KK           ',
      '     KWWK          ',
      '    KWWGGK         ',
      '    KWWGGGK        ',
      '   KWWKKWWGK       ',
      '  KWWKKWWKWWK      ',
      'KKKWWKKWWKKEKK     ',
      'KKSWWKKWWKGGWWK    ',
      'KWWKKWWKKWWOGGK    ',
      'KKSWWKKWWKKWWKK    ',
      'KK KWWKKWWKKK      ',
      '    KWWKKGGK       ',
      '     KWWGGK        ',
      '      KGGK         ',
      '       KK          ',
    ],
    [
      '      KK           ',
      '     KWWK          ',
      '    KWWGGK         ',
      '    KWWGGGK        ',
      '   KWWKKWWGK       ',
      '  KWWKKWWKWWK      ',
      ' KKKWKKWWKKEKK     ',
      ' KSWWKKWWKGGWWK    ',
      ' KWWKWWKKWWOGGK    ',
      ' KSWWKKWWKKWWKK    ',
      ' KKKWWKKWWKKK      ',
      '    KWWKKGGK       ',
      '     KWWGGK        ',
      '      KGGK         ',
      '       KK          ',
    ],
    [
      '       KK          ',
      '      KWWK         ',
      '     KWWGGK        ',
      '    KWWGGGK        ',
      '   KWWKKWWGK       ',
      '  KWWKKWWKWWK      ',
      'KKKWWKKWWKKEKK     ',
      'KKSWWKKWWKGGWWK    ',
      'KKWKKWWKKWWOGGK    ',
      'KKSWWKKWWKKWWKK    ',
      'KK KWWKKWWKKK      ',
      '    KWWKKGGK       ',
      '     KWWGGK        ',
      '      KGGK         ',
      '       KK          ',
    ],
    [
      '      KK           ',
      '     KWWK          ',
      '    KWWGGK         ',
      '    KWWGGGK        ',
      '   KWWKKWWGK       ',
      '  KWWKKWWKWWK      ',
      ' KKKWKKWWKKEKK     ',
      ' KSWWKKWWKGGWWK    ',
      ' KWWKWWKKWWOGGK    ',
      ' KSWWKKWWKKWWKK    ',
      ' KKKWWKKWWKKK      ',
      '    KWWKKGGK       ',
      '     KWWGGK        ',
      '      KGGK         ',
      '       KK          ',
    ],
  ];

  // =========================================================================
  // 5. CLOWNFISH (18x11, 4 frames)
  // =========================================================================
  const CLOWN_MAP = {
    K: '#141926',
    O: '#FF7526',
    L: '#FFA94D',
    D: '#C94414',
    W: '#FFFFFF',
    S: '#D9EDF5',
    E: '#141926',
  };
  const CLOWN_FRAMES = [
    [
      '        KKKK      ',
      '      KKLOOOK     ',
      ' KK  KLLOWKOOKK   ',
      'KOK KLOOWKWOOKWK  ',
      'KLOKLOOWKWOOKEOK  ',
      'KLOKOOOWKWOOOOOK  ',
      'KOK KDOOSKOOODDK  ',
      ' KK  KDDSKDDKKK   ',
      '      KKLLOK      ',
      '        KKK       ',
      '                  ',
    ],
    [
      '        KKKK      ',
      '      KKLOOOK     ',
      '  KK KLLOWKOOKK   ',
      ' KOKKLOOWKWOOKWK  ',
      ' KLOKLOOWKOOKEOK  ',
      ' KLOKOOOWKOOOOOK  ',
      ' KOKKDOOSKOOODDK  ',
      '  KK KDDSKDDKKK   ',
      '      KKLLOK      ',
      '        KKK       ',
      '                  ',
    ],
    [
      '        KKKK      ',
      '      KKLOOOK     ',
      'KK   KLLOWKOOKK   ',
      'KLOKKLOOWKWOOKWK  ',
      'KLOKLOOWKWOOKEOK  ',
      'KLOKOOOWKWOOOOOK  ',
      'KLOKKDOOSKOOODDK  ',
      'KK   KDDSKDDKKK   ',
      '      KKLLOK      ',
      '        KKK       ',
      '                  ',
    ],
    [
      '        KKKK      ',
      '      KKLOOOK     ',
      '  KK KLLOWKOOKK   ',
      ' KOKKLOOWKWOOKWK  ',
      ' KLOKLOOWKOOKEOK  ',
      ' KLOKOOOWKOOOOOK  ',
      ' KOKKDOOSKOOODDK  ',
      '  KK KDDSKDDKKK   ',
      '      KKLLOK      ',
      '        KKK       ',
      '                  ',
    ],
  ];

  // =========================================================================
  // 6. CUTE OCTOPUS — PRESERVED VERBATIM (18x17, 6 jet-propulsion frames)
  // =========================================================================
  const OCTO_CORAL_MAP = {
    K: '#141124',
    M: '#FF7059',
    L: '#FFB299',
    D: '#C94032',
    S: '#FFD4C2',
    W: '#FFFFFF',
    E: '#141124',
  };
  const OCTO_PURPLE_MAP = {
    K: '#141124',
    M: '#B85CFF',
    L: '#E2B3FF',
    D: '#7D2FB8',
    S: '#F0D6FF',
    W: '#FFFFFF',
    E: '#141124',
  };
  const OCTO_FRAMES = [
    [
      '      KKKKKK      ',
      '    KKMMLLMMKK    ',
      '   KMMMLLLLMMMK   ',
      '   KMMMMMMMMMMK   ',
      '  KMMMEWMMMEWMMK  ',
      '  KMMMEEMMMEEMMK  ',
      '  KMMMMMMMMMMMMK  ',
      '   KDDMMMMMMDDK   ',
      '  KDMKKDDDDKKMDK  ',
      ' KDMSK KDDK KSMDK ',
      ' KMSK  KMDK  KSMK ',
      '  KDK KSMMSK KDK  ',
      '   KK  KSK K  KK  ',
      '        K K       ',
      '                  ',
      '                  ',
      '                  ',
    ],
    [
      '                  ',
      '     KKKKKKKK     ',
      '   KKMMMLLMMMKK   ',
      '  KMMMLLLLLLMMMK  ',
      '  KMMMEWMMMEWMMK  ',
      '  KMMMEEMMMEEMMK  ',
      '  KMMMMMMMMMMMMK  ',
      '  KDDDDMMMMDDDDK  ',
      ' KDMKSKDDDDKSKMDK ',
      ' KMSK KSDDSK KSMK ',
      ' KDK  KSKKSK  KDK ',
      '  KK  K K K K KK  ',
      '                  ',
      '                  ',
      '                  ',
      '                  ',
      '                  ',
    ],
    [
      '       KKKK       ',
      '     KKMLLMK      ',
      '    KMMLLLLMK     ',
      '    KMMMMMMMK     ',
      '   KMMEMMMEMMK    ',
      '   KMMEWMMMEWK    ',
      '   KMMMMMMMMMK    ',
      '    KDDMMMMDK     ',
      '    KDMDDDDMK     ',
      '    KSKDDDDKK     ',
      '   KSMK KMDK      ',
      '   KDK KSMDK      ',
      '   KDK KSKDK      ',
      '    K  K K K      ',
      '       K   K      ',
      '                  ',
      '                  ',
    ],
    [
      '       KKKK       ',
      '     KKMMLLKK     ',
      '    KMMLLLLMMK    ',
      '   KMMMMMMMMMMK   ',
      '   KMMMEWMMEWMK   ',
      '   KMMMEEMMEEMK   ',
      '   KMMMMMMMMMMK   ',
      '   KDDMMMMMMDDK   ',
      '  KDMKKDDDDKKMDK  ',
      ' KDMSK KDDK KSMDK ',
      ' KSMK  KMDK  KMSK ',
      '  KDK KSMKMK KDK  ',
      '   K  KDK KDK K   ',
      '      K     K     ',
      '                  ',
      '                  ',
      '                  ',
    ],
    [
      '      KKKKKK      ',
      '    KKMMLLMMKK    ',
      '   KMMMLLLLMMMK   ',
      '   KMMMMMMMMMMK   ',
      '  KMMMEWMMMEWMMK  ',
      '  KMMMEEMMMEEMMK  ',
      '  KMMMMMMMMMMMMK  ',
      '  KDDDMMMMMMDDDKK ',
      ' KKMSKKDDDDKKSMKK ',
      'KMSDK  KDDK  KDSMK',
      'KDK   KSMMSK   KDK',
      ' KK   KDK KDK  KK ',
      '      K     K     ',
      '                  ',
      '                  ',
      '                  ',
      '                  ',
    ],
    [
      '      KKKKKK      ',
      '    KKMMLLMMKK    ',
      '   KMMMLLLLMMMK   ',
      '   KMMMMMMMMMMK   ',
      '  KMMMEWMMMEWMMK  ',
      '  KMMMEEMMMEEMMK  ',
      '  KMMMMMMMMMMMMK  ',
      '   KDDMMMMMMDDK   ',
      '  KDMKKDDDDKKMDK  ',
      ' KDMSK KDDK KSMDK ',
      '  KSMK KMDK KMSK  ',
      '   KDK KSMK KDK   ',
      '    K  KDK  K     ',
      '        K         ',
      '                  ',
      '                  ',
      '                  ',
    ],
  ];

  // =========================================================================
  // 7. SIDE-PROFILE EMERALD SEA TURTLE — PRESERVED VERBATIM (24x16, 6 frames)
  // =========================================================================
  const TURTLE_MAP = {
    K: '#0B1A16',
    D: '#1A5E3B',
    G: '#2FA162',
    L: '#6EE096',
    T: '#15422B',
    B: '#E0C088',
    S: '#5EC47F',
    F: '#96E8AD',
    E: '#0B1A16',
    W: '#FFFFFF',
  };
  const TURTLE_FRAMES = [
    [
      '              KKK       ',
      '             KFFGK      ',
      '            KFFGK KKK   ',
      '       KKKKKGGDKKKSFSK  ',
      '     KKGLLTGTLGDKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDDDDDKSK   ',
      'KSDK KBBBBBBBBBBBBKK    ',
      ' KK   KKKKKK  KK        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
    ],
    [
      '                        ',
      '                        ',
      '                  KKK   ',
      '       KKKKKK    KSFSK  ',
      '     KKGLLTGTLKKKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDGFFFKGK   ',
      'KSDK KBBBBBBBKFFGFSKK   ',
      ' KK   KKKKKK  KKGGK     ',
      '                KK      ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
    ],
    [
      '                        ',
      '                        ',
      '                  KKK   ',
      '       KKKKKK    KSFSK  ',
      '     KKGLLTGTLKKKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDDDDDKSK   ',
      'KSDK KBBBBBBBKGGFFKK    ',
      ' KK   KKKKKK KGGFSK     ',
      '            KGGFSK      ',
      '             KDGK       ',
      '              KK        ',
      '                        ',
      '                        ',
      '                        ',
    ],
    [
      '                        ',
      '                        ',
      '                  KKK   ',
      '       KKKKKK    KSFSK  ',
      '     KKGLLTGTLKKKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDDDDDKSK   ',
      'KSDK KBBBBBBKGGFGBKK    ',
      ' KK   KKKKKKKDGFSK      ',
      '           KDGFSK       ',
      '          KDDGK         ',
      '           KKK          ',
      '                        ',
      '                        ',
      '                        ',
    ],
    [
      '                        ',
      '                        ',
      '                  KKK   ',
      '       KKKKKK    KSFSK  ',
      '     KKGLLTGTLKKKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDDDDDKSK   ',
      'KSDK KBBBBKKGFFGGKK     ',
      ' KK   KKKKKDGFFGKK      ',
      '           KKKKK        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
    ],
    [
      '                        ',
      '                        ',
      '             KKK  KKK   ',
      '       KKKKKKGFGKKSFSK  ',
      '     KKGLLTGGFFGKSSWSSK ',
      '    KGLGGTLGGTGGLKSSESK ',
      '   KGLTGLLTGTLGGTGKSSK  ',
      ' KK KDDDDDDDDDDDDDKSK   ',
      'KSDK KBBBBBBBBBBBBKK    ',
      ' KK   KKKKKK  KK        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
      '                        ',
    ],
  ];

  // =========================================================================
  // 8. NEW PIXEL-ART SHARK (38x18, 6 smooth tail-sweep frames)
  //    Inspired by user reference: tall dorsal fin, 3 gill slits, pale belly,
  //    subtle toothy smile, swept pectoral fin, forked crescent tail
  // =========================================================================
  const SHARK_MAP = {
    K: '#0B1826', // crisp dark outline
    D: '#2B4B66', // steel slate flank
    M: '#477394', // mid steel blue-gray
    L: '#6F9FC2', // sunlit dorsal
    H: '#9EC8E2', // top highlight
    W: '#DCEEF8', // pale belly
    S: '#B3D2E3', // belly shade
    G: '#1A334A', // 3 crisp vertical gill slits
    I: '#FFFFFF', // eye gleam & tiny teeth
    P: '#E8A6B8', // subtle mouth accent
  };
  const bakeSharkFrames = () => {
    const frames = [];
    const w = 38;
    const h = 18;
    const tailOffsets = [-2, -1, 0, 1, 2, 1];
    const pecOffsets = [0, 0, 1, 1, 0, -1];

    for (let f = 0; f < 6; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      const ty = tailOffsets[f];
      const py = pecOffsets[f];

      // 1. Primary tall swept-back dorsal fin
      octx.fillStyle = SHARK_MAP.L;
      octx.fillRect(15, 2, 2, 5);
      octx.fillRect(17, 3, 2, 4);
      octx.fillRect(19, 5, 2, 2);
      octx.fillStyle = SHARK_MAP.H;
      octx.fillRect(15, 2, 1, 3);
      octx.fillStyle = SHARK_MAP.M;
      octx.fillRect(18, 4, 2, 3);

      // 2. Small secondary dorsal fin
      octx.fillStyle = SHARK_MAP.M;
      octx.fillRect(10, 6, 2, 2);
      octx.fillStyle = SHARK_MAP.L;
      octx.fillRect(10, 6, 1, 1);

      // 3. Forked crescent tail fin (animated vertical sweep)
      const tailBaseY = 9 + Math.round(ty * 0.45);
      octx.fillStyle = SHARK_MAP.D;
      octx.fillRect(7, tailBaseY - 1, 3, 3);
      octx.fillStyle = SHARK_MAP.M;
      // Upper lobe
      octx.fillRect(4, 4 + ty, 3, 2);
      octx.fillRect(5, 6 + ty, 3, 2);
      octx.fillRect(6, 7 + Math.round(ty * 0.7), 2, 2);
      // Lower lobe
      octx.fillRect(5, 11 + ty, 3, 2);
      octx.fillRect(4, 13 + ty, 3, 2);
      octx.fillStyle = SHARK_MAP.H;
      octx.fillRect(4, 4 + ty, 2, 1);

      // 4. Sleek tapered shark torso
      const bodySlices = [
        { x: 9, y: 8, bw: 3, bh: 3 },
        { x: 12, y: 7, bw: 3, bh: 5 },
        { x: 15, y: 6, bw: 5, bh: 7 },
        { x: 20, y: 6, bw: 6, bh: 7 },
        { x: 26, y: 7, bw: 5, bh: 6 },
        { x: 31, y: 8, bw: 4, bh: 4 },
        { x: 35, y: 9, bw: 2, bh: 2 },
      ];
      for (const sl of bodySlices) {
        octx.fillStyle = SHARK_MAP.M;
        octx.fillRect(sl.x, sl.y, sl.bw, sl.bh);
        // Sunlit top stripe
        octx.fillStyle = SHARK_MAP.L;
        octx.fillRect(sl.x, sl.y, sl.bw, Math.max(1, Math.floor(sl.bh * 0.4)));
        octx.fillStyle = SHARK_MAP.H;
        octx.fillRect(sl.x, sl.y, sl.bw, 1);
        // Lower shaded flank
        octx.fillStyle = SHARK_MAP.D;
        octx.fillRect(sl.x, sl.y + sl.bh - 2, sl.bw, 2);
      }

      // 5. Crisp pale underbelly
      octx.fillStyle = SHARK_MAP.S;
      octx.fillRect(14, 12, 14, 1);
      octx.fillStyle = SHARK_MAP.W;
      octx.fillRect(16, 12, 14, 2);
      octx.fillRect(30, 11, 4, 2);

      // 6. Subtle cute toothy grin & mouth accent
      octx.fillStyle = SHARK_MAP.P;
      octx.fillRect(28, 11, 4, 1);
      octx.fillStyle = SHARK_MAP.I;
      octx.fillRect(29, 11, 1, 1);
      octx.fillRect(31, 11, 1, 1);
      octx.fillRect(33, 10, 1, 1);

      // 7. Three crisp vertical gill slits
      octx.fillStyle = SHARK_MAP.G;
      octx.fillRect(23, 9, 1, 3);
      octx.fillRect(25, 9, 1, 3);
      octx.fillRect(27, 9, 1, 3);

      // 8. Glossy expressive eye
      octx.fillStyle = SHARK_MAP.K;
      octx.fillRect(30, 8, 2, 2);
      octx.fillStyle = SHARK_MAP.I;
      octx.fillRect(31, 8, 1, 1);

      // 9. Long swept-back pectoral fin
      octx.fillStyle = SHARK_MAP.D;
      octx.fillRect(20, 12, 5, 2);
      octx.fillRect(18, 13 + Math.min(1, py), 5, 2);
      octx.fillRect(16, 14 + Math.min(1, py), 4, 2);
      octx.fillStyle = SHARK_MAP.M;
      octx.fillRect(20, 12, 4, 1);
      octx.fillRect(18, 13 + Math.min(1, py), 3, 1);

      // Auto crisp 1px dark outline
      applyOutline(octx, w, h, SHARK_MAP.K);
      frames.push(off);
    }
    return { right: frames, left: flipCanvases(frames), w, h };
  };

  // =========================================================================
  // 9. VERY RARE COLOSSAL DISTANT WHALE SHARK (92x34, 6 slow frames)
  //    Inspired by user's spotted Whale Shark reference — atmospheric deep palette,
  //    huge rounded head, wing-like pectoral fin, enormous forked tail & pale spots
  // =========================================================================
  const WS_MAP = {
    K: '#092A42', // soft deep outline
    D: '#0F3D5C', // deep belly/under-fin
    M: '#175276', // main atmospheric blue
    L: '#226A91', // upper back tone
    H: '#2F80AA', // sunlit dorsal crest
    B: '#1E6080', // soft pale ventral edge
    S: '#5BB3CF', // classic whale shark spot/dash
    T: '#8AD6E8', // sunlit upper dorsal spot
  };
  const bakeWhaleSharkFrames = () => {
    const frames = [];
    const w = 92;
    const h = 34;

    // Pre-generate deterministic whale shark spots & dashes across the dorsal flank
    const spotSeeds = [];
    for (let x = 22; x <= 82; x += 4) {
      for (let row = 0; row < 4; row++) {
        if (seeded(x * 7 + row * 19) > 0.34) {
          spotSeeds.push({
            x: x + (row % 2) * 2,
            yOff: row * 3,
            dash: seeded(x * 11 + row * 23) > 0.52,
            bright: row <= 1,
          });
        }
      }
    }

    for (let f = 0; f < 6; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;

      const phase = (f / 6) * Math.PI * 2;
      const tailWave = Math.round(Math.sin(phase) * 3);
      const pecWave = Math.round(Math.cos(phase) * 1.4);

      // 1. Massive asymmetrical forked tail fin (upper lobe taller)
      const tailX = 5;
      const tMid = 16 + Math.round(tailWave * 0.5);
      // Upper sweeping lobe
      octx.fillStyle = WS_MAP.M;
      octx.fillRect(tailX - 2, 3 + tailWave, 4, 4);
      octx.fillRect(tailX, 6 + tailWave, 5, 4);
      octx.fillRect(tailX + 3, 9 + Math.round(tailWave * 0.8), 5, 5);
      octx.fillRect(tailX + 6, 12 + Math.round(tailWave * 0.6), 7, 5);
      octx.fillStyle = WS_MAP.L;
      octx.fillRect(tailX - 1, 4 + tailWave, 2, 4);
      octx.fillRect(tailX + 2, 7 + tailWave, 3, 3);
      // Lower tail lobe (smaller, swept back)
      octx.fillStyle = WS_MAP.D;
      octx.fillRect(tailX + 6, 17 + Math.round(tailWave * 0.6), 7, 4);
      octx.fillRect(tailX + 3, 20 + Math.round(tailWave * 0.8), 5, 4);
      octx.fillRect(tailX + 1, 23 + tailWave, 4, 3);
      // Tail peduncle bridge
      octx.fillStyle = WS_MAP.M;
      octx.fillRect(12, tMid - 2, 8, 5);

      // 2. Broad primary dorsal fin + smaller secondary dorsal fin
      octx.fillStyle = WS_MAP.M;
      octx.fillRect(42, 4, 4, 6);
      octx.fillRect(46, 5, 4, 5);
      octx.fillRect(50, 7, 5, 3);
      octx.fillStyle = WS_MAP.H;
      octx.fillRect(42, 4, 2, 4);
      octx.fillRect(45, 5, 2, 2);
      // Small secondary dorsal fin
      octx.fillStyle = WS_MAP.M;
      octx.fillRect(25, 8, 3, 4);
      octx.fillRect(28, 9, 3, 3);

      // 3. Colossal gently arched torpedo body & broad flat snout
      for (let x = 18; x < 89; x++) {
        const t = (x - 18) / (89 - 18); // 0 tail .. 1 head
        let topY, botY;
        if (t < 0.25) {
          const p = t / 0.25;
          topY = 14 - p * 4;
          botY = 19 + p * 4;
        } else if (t < 0.72) {
          const p = (t - 0.25) / 0.47;
          topY = 10 - Math.sin(p * Math.PI) * 2.2;
          botY = 23 + Math.sin(p * Math.PI) * 2.5;
        } else {
          // Broad rounded-flat whale shark head
          const p = (t - 0.72) / 0.28;
          topY = 9 + Math.pow(p, 1.9) * 5;
          botY = 23 - Math.pow(p, 2.2) * 3.5;
        }
        const iy = Math.round(topY);
        const ih = Math.max(3, Math.round(botY - topY));

        octx.fillStyle = WS_MAP.M;
        octx.fillRect(x, iy, 1, ih);

        // Upper lit dorsal band
        octx.fillStyle = WS_MAP.L;
        octx.fillRect(x, iy, 1, Math.max(2, Math.floor(ih * 0.42)));
        octx.fillStyle = WS_MAP.H;
        octx.fillRect(x, iy, 1, 2);

        // Shaded lower flank & pale ventral edge
        octx.fillStyle = WS_MAP.D;
        octx.fillRect(x, iy + ih - 3, 1, 3);
        octx.fillStyle = WS_MAP.B;
        octx.fillRect(x, iy + ih - 1, 1, 1);
      }

      // 4. Subtle distant gill slits along wide flank
      octx.fillStyle = WS_MAP.K;
      for (let gx = 68; gx <= 76; gx += 2) {
        octx.fillRect(gx, 14, 1, 6);
      }

      // 5. Iconic pale spots & vertical dashes following back curvature
      for (const sp of spotSeeds) {
        const yBase = sp.x > 66 ? 11 : 10;
        const sy = yBase + sp.yOff;
        if (sy > 21) continue;
        octx.fillStyle = sp.bright ? WS_MAP.T : WS_MAP.S;
        octx.fillRect(sp.x, sy, sp.dash ? 2 : 1, 1);
        if (sp.dash && sp.yOff < 8) {
          octx.fillRect(sp.x, sy + 2, 1, 1);
        }
      }

      // 6. Tiny distant eye near broad snout
      octx.fillStyle = WS_MAP.K;
      octx.fillRect(83, 15, 2, 2);

      // 7. Huge wing-like pectoral fin (gentle vertical glide tilt)
      const pfY = 21 + pecWave;
      octx.fillStyle = WS_MAP.D;
      octx.fillRect(58, pfY, 10, 3);
      octx.fillRect(54, pfY + 2, 11, 3);
      octx.fillRect(50, pfY + 4, 10, 3);
      octx.fillRect(46, pfY + 6, 8, 3);
      octx.fillRect(43, pfY + 8, 5, 2);
      octx.fillStyle = WS_MAP.M;
      octx.fillRect(58, pfY, 8, 2);
      octx.fillRect(54, pfY + 2, 7, 2);
      octx.fillStyle = WS_MAP.S;
      octx.fillRect(59, pfY + 1, 1, 1);
      octx.fillRect(55, pfY + 3, 2, 1);
      octx.fillRect(51, pfY + 5, 1, 1);

      // Soft 1px atmospheric deep outline
      applyOutline(octx, w, h, WS_MAP.K);
      frames.push(off);
    }
    return { right: frames, left: flipCanvases(frames), w, h };
  };

  // =========================================================================
  // 10. REBUILT BRASS-YELLOW EXPLORER SUBMARINE (44x22, 3 spinning propeller frames)
  //     Clean rounded pill hull, coral trim, conning tower & curved periscope,
  //     3 crisp golden portholes, glowing front panoramic dome, 3-frame propeller
  // =========================================================================
  const SUB_MAP = {
    K: '#0B1522', // crisp outer outline
    H: '#FFE580', // top sunlit brass shine
    Y: '#F4BE37', // brass yellow hull
    D: '#D9961E', // mid-lower curvature
    B: '#9E6312', // deep belly shadow
    C: '#E85D4A', // coral-red trim band
    R: '#A83226', // shaded coral trim
    M: '#8DA9BD', // steel periscope / rims / propeller
    S: '#D6E8F2', // steel highlight
    G: '#FFE885', // warm golden porthole glass
    A: '#7CEEFB', // glowing panoramic front dome
    W: '#FFFFFF', // crisp glass reflection
    Z: '#324E63', // dark steel keel
    N: '#1D3242', // deep steel nozzle/keel shade
  };
  const bakeSubmarineFrames = () => {
    const frames = [];
    const w = 44;
    const h = 22;

    for (let f = 0; f < 3; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;

      // 1. Curved metallic periscope
      octx.fillStyle = SUB_MAP.M;
      octx.fillRect(22, 2, 2, 4);
      octx.fillRect(23, 1, 4, 2);
      octx.fillStyle = SUB_MAP.S;
      octx.fillRect(26, 1, 1, 2);

      // 2. Streamlined conning tower
      octx.fillStyle = SUB_MAP.Y;
      octx.fillRect(19, 5, 9, 4);
      octx.fillStyle = SUB_MAP.H;
      octx.fillRect(20, 5, 7, 1);
      octx.fillStyle = SUB_MAP.C;
      octx.fillRect(19, 7, 9, 1);
      octx.fillStyle = SUB_MAP.A;
      octx.fillRect(25, 6, 2, 1);

      // 3. Tapered stern nozzle & 3-frame spinning rear propeller
      octx.fillStyle = SUB_MAP.Z;
      octx.fillRect(6, 11, 3, 4);
      octx.fillStyle = SUB_MAP.N;
      octx.fillRect(6, 14, 3, 1);

      // Rear propeller shaft
      octx.fillStyle = SUB_MAP.M;
      octx.fillRect(4, 12, 2, 2);
      // Animated spinning blades (3 distinct crisp frames)
      octx.fillStyle = SUB_MAP.S;
      if (f === 0) {
        octx.fillRect(2, 8, 2, 4);
        octx.fillRect(2, 14, 2, 4);
        octx.fillStyle = SUB_MAP.M;
        octx.fillRect(3, 12, 1, 2);
      } else if (f === 1) {
        octx.fillRect(2, 10, 2, 2);
        octx.fillRect(2, 14, 2, 2);
        octx.fillStyle = SUB_MAP.M;
        octx.fillRect(1, 12, 3, 2);
      } else {
        octx.fillRect(3, 9, 1, 3);
        octx.fillRect(1, 12, 3, 2);
        octx.fillRect(3, 14, 1, 3);
      }

      // 4. Rounded pill-shaped brass-yellow hull
      const hullSlices = [
        { x: 9, y: 10, hw: 2, hh: 6 },
        { x: 11, y: 9, hw: 3, hh: 8 },
        { x: 14, y: 8, hw: 22, hh: 10 },
        { x: 36, y: 9, hw: 3, hh: 8 },
      ];
      for (const s of hullSlices) {
        octx.fillStyle = SUB_MAP.Y;
        octx.fillRect(s.x, s.y, s.hw, s.hh);
        octx.fillStyle = SUB_MAP.H;
        octx.fillRect(s.x, s.y, s.hw, 2);
        octx.fillStyle = SUB_MAP.D;
        octx.fillRect(s.x, s.y + s.hh - 3, s.hw, 2);
        octx.fillStyle = SUB_MAP.B;
        octx.fillRect(s.x, s.y + s.hh - 1, s.hw, 1);
      }

      // 5. Coral-red midline trim stripe
      octx.fillStyle = SUB_MAP.C;
      octx.fillRect(10, 14, 28, 1);
      octx.fillStyle = SUB_MAP.R;
      octx.fillRect(10, 15, 28, 1);

      // 6. Dark steel bottom keel & dive planes
      octx.fillStyle = SUB_MAP.Z;
      octx.fillRect(14, 18, 20, 2);
      octx.fillStyle = SUB_MAP.N;
      octx.fillRect(15, 19, 18, 1);

      // 7. Three crisp circular steel-framed portholes with warm golden glow
      for (const px of [15, 22, 29]) {
        // Steel frame ring
        octx.fillStyle = SUB_MAP.M;
        octx.fillRect(px, 10, 4, 4);
        // Inner warm golden glass
        octx.fillStyle = SUB_MAP.G;
        octx.fillRect(px + 1, 11, 2, 2);
        // Specular gleam
        octx.fillStyle = SUB_MAP.W;
        octx.fillRect(px + 1, 11, 1, 1);
      }

      // 8. Front panoramic glowing glass dome viewport
      octx.fillStyle = SUB_MAP.M;
      octx.fillRect(37, 10, 2, 6);
      octx.fillStyle = SUB_MAP.A;
      octx.fillRect(39, 10, 2, 6);
      octx.fillRect(41, 11, 1, 4);
      octx.fillStyle = SUB_MAP.W;
      octx.fillRect(39, 11, 2, 1);
      octx.fillRect(40, 12, 1, 1);

      // Auto crisp 1px dark outline
      applyOutline(octx, w, h, SUB_MAP.K);
      frames.push(off);
    }
    return { right: frames, left: flipCanvases(frames), w, h };
  };

  // Pre-bake all creature sprite packs ONCE at startup
  const SPRITES = {
    blueFish: makeCreaturePack(BLUE_FISH_FRAMES, BLUE_FISH_MAP),
    angler: makeCreaturePack(ANGLER_FRAMES, ANGLER_MAP),
    goldTang: makeCreaturePack(GOLD_TANG_FRAMES, GOLD_TANG_MAP),
    idol: makeCreaturePack(IDOL_FRAMES, IDOL_MAP),
    clown: makeCreaturePack(CLOWN_FRAMES, CLOWN_MAP),
    octoCoral: makeCreaturePack(OCTO_FRAMES, OCTO_CORAL_MAP),
    octoPurple: makeCreaturePack(OCTO_FRAMES, OCTO_PURPLE_MAP),
    turtle: makeCreaturePack(TURTLE_FRAMES, TURTLE_MAP),
    shark: bakeSharkFrames(),
    whaleShark: bakeWhaleSharkFrames(),
    submarine: bakeSubmarineFrames(),
  };

  // Pre-bake 3 pixel bubble sprites (2px, 4px, 6px)
  const bakeBubble = (size) => {
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (size === 2) {
      octx.fillStyle = '#DDFBFF';
      octx.fillRect(0, 0, 2, 2);
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, 1, 1);
    } else if (size === 4) {
      octx.fillStyle = '#B8F6FF';
      octx.fillRect(1, 0, 2, 4);
      octx.fillRect(0, 1, 4, 2);
      octx.fillStyle = 'rgba(22, 127, 158, 0.5)';
      octx.fillRect(1, 1, 2, 2);
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(1, 1, 1, 1);
    } else {
      octx.fillStyle = '#DDFBFF';
      octx.fillRect(1, 0, 4, 6);
      octx.fillRect(0, 1, 6, 4);
      octx.fillStyle = 'rgba(15, 90, 120, 0.48)';
      octx.fillRect(1, 1, 4, 4);
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(1, 1, 2, 1);
      octx.fillRect(1, 2, 1, 1);
    }
    return off;
  };
  const BUBBLE_SPRITES = [bakeBubble(2), bakeBubble(4), bakeBubble(6)];

  // Pre-bake slender 6-frame swaying kelp ribbons
  const bakeKelpFrames = (heightPx) => {
    const frames = [];
    for (let f = 0; f < 6; f++) {
      const off = document.createElement('canvas');
      off.width = 9;
      off.height = heightPx;
      const octx = off.getContext('2d');
      const phase = (f / 6) * Math.PI * 2;
      for (let y = 0; y < heightPx; y += 2) {
        const ratio = 1 - y / heightPx;
        const sway = Math.round(Math.sin(phase + ratio * 3.4) * ratio * 2.4);
        const x = 4 + sway;
        octx.fillStyle = PAL.kelpDark;
        octx.fillRect(x, y, 2, 2);
        octx.fillStyle = PAL.kelpMid;
        octx.fillRect(x, y, 1, 2);
        if (y % 6 === 0 && ratio > 0.22 && ratio < 0.92) {
          octx.fillStyle = PAL.kelpLight;
          octx.fillRect(x + (sway >= 0 ? -1 : 2), y, 1, 2);
        }
      }
      frames.push(off);
    }
    return frames;
  };
  const KELP_TALL = bakeKelpFrames(36);
  const KELP_MED = bakeKelpFrames(24);
  const KELP_SHORT = bakeKelpFrames(16);

  // Pre-bake 2-frame glowing sea pickles
  const bakeSeaPickleFrames = () => {
    const frames = [];
    for (let f = 0; f < 2; f++) {
      const off = document.createElement('canvas');
      off.width = 8;
      off.height = 10;
      const octx = off.getContext('2d');
      octx.fillStyle = f === 0 ? 'rgba(124, 247, 212, 0.28)' : 'rgba(124, 247, 212, 0.44)';
      octx.fillRect(1, 0, 6, 8);
      octx.fillRect(0, 2, 8, 5);
      octx.fillStyle = '#2B785A';
      octx.fillRect(2, 4, 2, 5);
      octx.fillRect(5, 5, 2, 4);
      octx.fillStyle = f === 0 ? '#7CF7D4' : '#B8FFF0';
      octx.fillRect(2, 3, 2, 2);
      octx.fillRect(5, 4, 2, 2);
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(2, 3, 1, 1);
      octx.fillRect(5, 4, 1, 1);
      frames.push(off);
    }
    return frames;
  };
  const SEA_PICKLE_FRAMES = bakeSeaPickleFrames();

  // Offscreen full-scene caches (rebuilt only on resize)
  let waterBgCanvas = null;
  let farSilhouetteCanvas = null;
  let midReefFrameCanvas = null;
  let reefFloorCanvas = null;
  let viewW = 384;
  let viewH = 220;
  let kelpAnchors = [];
  let pickleAnchors = [];
  let coralVents = [];
  let reefCorals = [];
  let distantFish = [];
  let plankton = [];

  // Deep ocean stepped water bands + bright sunlit canyon surface opening at top center
  const bakeWaterBg = () => {
    const off = document.createElement('canvas');
    off.width = viewW;
    off.height = viewH;
    const octx = off.getContext('2d');
    const bandCount = PAL.waterBands.length;
    const bandH = Math.ceil(viewH / bandCount);

    for (let i = 0; i < bandCount; i++) {
      const y = i * bandH;
      octx.fillStyle = PAL.waterBands[i];
      octx.fillRect(0, y, viewW, bandH + 2);

      if (i > 0) {
        octx.fillStyle = PAL.waterBands[i - 1];
        for (let x = 0; x < viewW; x += 2) {
          octx.fillRect(x, y, 1, 1);
        }
        octx.fillStyle = PAL.waterBands[i];
        for (let x = 1; x < viewW; x += 2) {
          octx.fillRect(x, y - 1, 1, 1);
        }
      }
    }

    const cx = Math.floor(viewW / 2);
    const maxGlowW = Math.floor(viewW * 0.72);
    for (let row = 0; row < Math.floor(viewH * 0.36); row += 2) {
      const ratio = 1 - row / (viewH * 0.36);
      const halfW = Math.round((maxGlowW * (0.45 + 0.55 * ratio)) / 2);
      octx.fillStyle = `rgba(92, 225, 230, ${(ratio * ratio * 0.25).toFixed(3)})`;
      octx.fillRect(cx - halfW, row, halfW * 2, 2);
    }

    octx.fillStyle = PAL.surfaceBright;
    for (let x = Math.floor(viewW * 0.14); x < Math.floor(viewW * 0.86); x += 6) {
      const dist = Math.abs(x - cx) / (viewW * 0.36);
      if (dist < 1) {
        const w = Math.max(2, Math.round((1 - dist) * 6));
        octx.fillRect(x, 0, w, 2);
        if (seeded(x + 9) > 0.45) {
          octx.fillStyle = PAL.surfaceGlow;
          octx.fillRect(x + 1, 1, Math.max(1, w - 2), 2);
          octx.fillStyle = PAL.surfaceBright;
        }
      }
    }
    octx.fillStyle = PAL.surfaceWhite;
    for (let x = Math.floor(viewW * 0.26); x < Math.floor(viewW * 0.74); x += 14) {
      const w = seeded(x) > 0.5 ? 6 : 4;
      octx.fillRect(x, 0, w, 1);
      octx.fillRect(x + 2, 2, Math.max(2, w - 2), 1);
    }

    waterBgCanvas = off;
  };

  // Far parallax layer (0.08x): hazy dark-teal distant underwater ridges & kelp silhouettes
  const bakeFarSilhouettes = () => {
    const h = Math.round(viewH * 0.56);
    const off = document.createElement('canvas');
    off.width = viewW;
    off.height = h;
    const octx = off.getContext('2d');

    for (let x = 0; x < viewW; x += 2) {
      const norm = (x / viewW - 0.5) * 2;
      const canyonBowl = Math.pow(Math.abs(norm), 2.1) * (h * 0.72);
      const ridgeH = Math.round(12 + canyonBowl + Math.sin(x * 0.042) * 6 + Math.cos(x * 0.11) * 3);
      const y = h - ridgeH;
      octx.fillStyle = PAL.farBack;
      octx.fillRect(x, y, 2, ridgeH);
      octx.fillStyle = PAL.farMid;
      octx.fillRect(x, y, 2, 3);
    }

    for (let x = 8; x < viewW - 8; x += 18) {
      const norm = (x / viewW - 0.5) * 2;
      if (Math.abs(norm) < 0.3 && seeded(x) < 0.65) {
        continue;
      }
      const canyonBowl = Math.pow(Math.abs(norm), 2.1) * (h * 0.72);
      const baseY = h - Math.round(12 + canyonBowl + Math.sin(x * 0.042) * 6);
      const spireH = 8 + Math.round(seeded(x + 21) * 14);
      octx.fillStyle = PAL.farKelp;
      octx.fillRect(x, baseY - spireH, 2, spireH);
      if (seeded(x + 5) > 0.45) {
        octx.fillRect(x - 2, baseY - Math.round(spireH * 0.6), 2, 4);
        octx.fillRect(x + 2, baseY - Math.round(spireH * 0.75), 2, 5);
      }
    }

    farSilhouetteCanvas = off;
  };

  // Organic curved top-corner rocky grotto overhangs (0.14x parallax)
  // Completely replaces the old stacked rectangular cliff blocks!
  const bakeMidReefFrame = () => {
    const off = document.createElement('canvas');
    off.width = viewW;
    off.height = viewH;
    const octx = off.getContext('2d');

    const edgeScale = viewW < 300 ? 0.5 : 1.0;
    const archWLeft = Math.round(viewW * 0.24 * edgeScale);
    const archWRight = Math.round(viewW * 0.20 * edgeScale);
    const archHLeft = Math.round(viewH * 0.32 * edgeScale);
    const archHRight = Math.round(viewH * 0.26 * edgeScale);

    // Top-left organic curving grotto overhang
    for (let x = 0; x < archWLeft; x++) {
      const t = x / Math.max(1, archWLeft); // 0 edge -> 1 tip
      const curve = Math.pow(1 - t, 1.55);
      const noise = Math.sin(x * 0.21) * 3.5 + Math.cos(x * 0.47) * 2;
      const drop = Math.max(0, Math.round(archHLeft * curve + noise * (1 - t * 0.7)));
      if (drop <= 0) continue;

      octx.fillStyle = PAL.rockDeep;
      octx.fillRect(x, 0, 1, drop);
      octx.fillStyle = PAL.rockDark;
      octx.fillRect(x, 0, 1, Math.max(0, drop - 3));
      octx.fillStyle = PAL.rockMid;
      octx.fillRect(x, 0, 1, Math.max(0, drop - 9));
      // Lit outer silhouette edge catching center light
      if (t > 0.22 && seeded(x * 3) > 0.35) {
        octx.fillStyle = PAL.rockLit;
        octx.fillRect(x, drop - 2, 1, 2);
      }
      // Subtle organic dangling moss / kelp wisps
      if (x % 7 === 0 && t > 0.12 && t < 0.85 && seeded(x + 13) > 0.42) {
        const wisp = 3 + Math.floor(seeded(x + 29) * 6);
        octx.fillStyle = PAL.rockMid;
        octx.fillRect(x, drop, 1, wisp);
        octx.fillStyle = PAL.kelpDark;
        octx.fillRect(x, drop + wisp, 1, 2);
      }
    }

    // Top-right organic curving grotto overhang (asymmetric!)
    for (let i = 0; i < archWRight; i++) {
      const x = viewW - 1 - i;
      const t = i / Math.max(1, archWRight);
      const curve = Math.pow(1 - t, 1.6);
      const noise = Math.cos(i * 0.19 + 1.2) * 3 + Math.sin(i * 0.43) * 2;
      const drop = Math.max(0, Math.round(archHRight * curve + noise * (1 - t * 0.7)));
      if (drop <= 0) continue;

      octx.fillStyle = PAL.rockDeep;
      octx.fillRect(x, 0, 1, drop);
      octx.fillStyle = PAL.rockDark;
      octx.fillRect(x, 0, 1, Math.max(0, drop - 3));
      octx.fillStyle = PAL.rockMid;
      octx.fillRect(x, 0, 1, Math.max(0, drop - 8));
      if (t > 0.2 && seeded(x * 5) > 0.38) {
        octx.fillStyle = PAL.rockLit;
        octx.fillRect(x, drop - 2, 1, 2);
      }
      if (i % 8 === 0 && t > 0.15 && t < 0.82 && seeded(i + 41) > 0.46) {
        const wisp = 3 + Math.floor(seeded(i + 17) * 5);
        octx.fillStyle = PAL.rockMid;
        octx.fillRect(x, drop, 1, wisp);
        octx.fillStyle = PAL.kelpDark;
        octx.fillRect(x, drop + wisp, 1, 2);
      }
    }

    midReefFrameCanvas = off;
  };

  // =========================================================================
  // PRE-BAKED ANIMATED PIXEL-ART CORAL SPRITE LIBRARY
  // Modeled directly on the 3 uploaded coral references:
  //   1. Finger Coral (Ref 1 — 22x22, 4 gentle sway frames)
  //   2. Staghorn Coral (Ref 2 — 24x24, 4 gentle sway frames)
  //   3. Fluffy Puff Coral Mound (Ref 3 — 26x20, 4 sway/breathe frames)
  //   4. Lacy Sea Fan Coral (Ref 3 — 20x22, 4 gentle sway frames)
  //   5. Brain Boulder Dome Coral (Ref 3 — 22x14, 2 caustic shimmer frames)
  // =========================================================================

  // Shared helper: shift already-painted rows above rootY to create smooth rooted sway
  const bakeSwayingVariant = (w, h, drawBaseFn, outlineColor, swayProfile) => {
    const base = document.createElement('canvas');
    base.width = w;
    base.height = h;
    const bctx = base.getContext('2d');
    bctx.imageSmoothingEnabled = false;
    drawBaseFn(bctx);

    const frames = [];
    for (let f = 0; f < swayProfile.length; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;

      const { dxTop, dyTop, dxMid } = swayProfile[f];
      for (let y = 0; y < h; y++) {
        let sx = 0;
        let dy = 0;
        if (y < Math.floor(h * 0.44)) {
          sx = dxTop;
          dy = dyTop;
        } else if (y < Math.floor(h * 0.72)) {
          sx = dxMid;
          dy = 0;
        }
        const destY = y + dy;
        if (destY >= 0 && destY < h) {
          octx.drawImage(base, 0, y, w, 1, sx, destY, w, 1);
        }
      }
      applyOutline(octx, w, h, outlineColor);
      frames.push(off);
    }
    return { frames, w, h };
  };

  // 1. Finger Coral (Reference Image 1 — overlapping golden/vibrant upright fronds)
  const bakeFingerCoralFrames = (pal) => {
    const w = 22;
    const h = 22;
    const drawBase = (octx) => {
      // Dark crevice rooted base
      octx.fillStyle = pal.deep;
      octx.fillRect(6, 15, 10, 5);
      octx.fillRect(5, 13, 12, 4);

      // Back recessed fronds (darker shade for rich 3D depth)
      octx.fillStyle = pal.shade;
      octx.fillRect(4, 7, 2, 9);
      octx.fillRect(7, 5, 2, 10);
      octx.fillRect(13, 4, 2, 11);
      octx.fillRect(16, 6, 2, 9);

      // Mid overlapping fronds (bright body)
      const fronds = [
        { x: 3, y: 11, fw: 3, fh: 6, lean: -1 },
        { x: 6, y: 7, fw: 3, fh: 11, lean: -1 },
        { x: 9, y: 4, fw: 3, fh: 14, lean: 0 },
        { x: 12, y: 5, fw: 3, fh: 13, lean: 1 },
        { x: 15, y: 8, fw: 3, fh: 10, lean: 1 },
        { x: 17, y: 12, fw: 2, fh: 5, lean: 1 },
      ];
      for (const fr of fronds) {
        for (let r = 0; r < fr.fh; r++) {
          const ratio = 1 - r / fr.fh;
          const ox = Math.round(fr.lean * ratio);
          const py = fr.y + r;
          const px = fr.x + ox;
          octx.fillStyle = r > fr.fh - 3 ? pal.deep : r > fr.fh - 5 ? pal.shade : pal.mid;
          octx.fillRect(px, py, fr.fw, 1);
          // Warm side rim shading
          octx.fillStyle = pal.shade;
          octx.fillRect(px + fr.fw - 1, py, 1, 1);
        }
        // Bright sunlit rounded tip crown
        const tx = fr.x + fr.lean;
        octx.fillStyle = pal.tip;
        octx.fillRect(tx, fr.y, Math.max(1, fr.fw - 1), 2);
      }

      // Rounded front anchor fronds overlapping the center base (Ref 1 iconic look)
      octx.fillStyle = pal.mid;
      octx.fillRect(7, 13, 3, 7);
      octx.fillRect(11, 12, 3, 8);
      octx.fillRect(14, 15, 3, 5);
      octx.fillStyle = pal.tip;
      octx.fillRect(7, 13, 2, 2);
      octx.fillRect(11, 12, 2, 2);
      octx.fillRect(14, 15, 2, 1);
      // Warm base shadow pocket
      octx.fillStyle = pal.deep;
      octx.fillRect(6, 18, 2, 2);
      octx.fillRect(14, 18, 2, 2);
      octx.fillRect(10, 17, 1, 3);
    };

    const sway = [
      { dxTop: -1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
      { dxTop: 1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
    ];
    return bakeSwayingVariant(w, h, drawBase, pal.outline, sway);
  };

  // 2. Staghorn Coral (Reference Image 2 — iconic Y-branched antler silhouette)
  const bakeStaghornCoralFrames = (pal) => {
    const w = 24;
    const h = 24;
    const drawBranch = (octx, pts, thickness) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let s = 0; s <= steps; s++) {
          const t = steps === 0 ? 0 : s / steps;
          const px = Math.round(x0 + (x1 - x0) * t);
          const py = Math.round(y0 + (y1 - y0) * t);
          octx.fillStyle = pal.dark;
          octx.fillRect(px, py, thickness, thickness);
          octx.fillStyle = pal.mid;
          octx.fillRect(px, py, Math.max(1, thickness - 1), Math.max(1, thickness - 1));
          // Crisp highlight on upper-left facing sunlit surface
          if (s % 2 === 0 || s === 0) {
            octx.fillStyle = pal.light;
            octx.fillRect(px, py, 1, 1);
          }
        }
      }
    };

    const drawBase = (octx) => {
      // Main rooted trunk rising upward
      drawBranch(octx, [[10, 21], [10, 17], [11, 13], [12, 8], [12, 4]], 3);
      // Left wide Y-fork branch
      drawBranch(octx, [[10, 17], [7, 14], [4, 11], [3, 9]], 2);
      drawBranch(octx, [[7, 14], [6, 9], [6, 6]], 2);
      drawBranch(octx, [[7, 11], [9, 8]], 2);
      // Right sweeping Y-fork branch
      drawBranch(octx, [[12, 16], [16, 13], [18, 9], [18, 6]], 2);
      drawBranch(octx, [[16, 13], [19, 11], [20, 10]], 2);
      drawBranch(octx, [[14, 14], [19, 14]], 2);
      // Small inner top crown bud
      octx.fillStyle = pal.light;
      octx.fillRect(12, 4, 2, 1);
      octx.fillRect(6, 6, 1, 1);
      octx.fillRect(18, 6, 1, 1);
      octx.fillRect(3, 9, 1, 1);
    };

    const sway = [
      { dxTop: -1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
      { dxTop: 1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
    ];
    return bakeSwayingVariant(w, h, drawBase, pal.outline, sway);
  };

  // 3. Fluffy Puff Coral Mound (Reference Image 3 — lush multi-lobe polyp cluster)
  const bakePuffCoralFrames = (pal) => {
    const w = 26;
    const h = 20;
    const drawBase = (octx) => {
      // Deep shadowed base body
      octx.fillStyle = pal.deep;
      octx.fillRect(4, 12, 18, 6);
      octx.fillRect(3, 10, 20, 5);

      // Rounded overlapping polyp lobes
      const lobes = [
        { x: 5, y: 8, lw: 6, lh: 7 },
        { x: 10, y: 5, lw: 7, lh: 9 },
        { x: 15, y: 7, lw: 6, lh: 8 },
        { x: 2, y: 11, lw: 6, lh: 6 },
        { x: 18, y: 10, lw: 6, lh: 7 },
        { x: 8, y: 11, lw: 10, lh: 6 },
      ];
      for (const lb of lobes) {
        octx.fillStyle = pal.mid;
        octx.fillRect(lb.x, lb.y + 1, lb.lw, lb.lh - 1);
        octx.fillRect(lb.x + 1, lb.y, lb.lw - 2, lb.lh);
        octx.fillStyle = pal.deep;
        octx.fillRect(lb.x + 1, lb.y + lb.lh - 1, lb.lw - 2, 1);
      }

      // Rich dappled polyp petal tufts & crevices
      const brightDots = [
        [6, 8], [7, 9], [5, 11], [4, 12], [9, 12], [11, 11],
        [10, 6], [12, 5], [14, 6], [13, 8], [16, 7], [17, 9],
        [19, 11], [21, 12], [15, 12], [12, 13], [7, 14], [18, 14],
      ];
      octx.fillStyle = pal.bright;
      for (const [bx, by] of brightDots) {
        octx.fillRect(bx, by, 2, 2);
      }

      // Shadow crevices between polyp mounds
      octx.fillStyle = pal.deep;
      const crevices = [[9, 9], [14, 10], [6, 13], [11, 14], [16, 13], [20, 14]];
      for (const [cx, cy] of crevices) {
        octx.fillRect(cx, cy, 2, 1);
      }

      // Sunlit pastel crown florets along the top arch (Ref 3 fluffy white-pink / lime glow)
      octx.fillStyle = pal.crown;
      const crowns = [[6, 7], [11, 4], [13, 5], [16, 6], [10, 6], [19, 10], [3, 10]];
      for (const [kx, ky] of crowns) {
        octx.fillRect(kx, ky, 2, 1);
      }
      octx.fillRect(12, 3, 2, 1);
    };

    const sway = [
      { dxTop: -1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: -1, dxMid: 0 },
      { dxTop: 1, dyTop: 0, dxMid: 0 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
    ];
    return bakeSwayingVariant(w, h, drawBase, pal.outline, sway);
  };

  // 4. Lacy Sea Fan Coral (Reference Image 3 — airy feathery fan with water gaps)
  const bakeFanCoralFrames = (pal) => {
    const w = 20;
    const h = 22;
    const drawBase = (octx) => {
      // Slender rooted stem
      octx.fillStyle = pal.dark;
      octx.fillRect(9, 16, 2, 4);
      // Center rib
      octx.fillStyle = pal.mid;
      octx.fillRect(9, 5, 2, 12);
      // Curved left & right lacy veins with open water gaps
      octx.fillRect(6, 7, 2, 9);
      octx.fillRect(3, 10, 2, 5);
      octx.fillRect(12, 7, 2, 9);
      octx.fillRect(15, 10, 2, 5);
      // Delicate diagonal cross-links
      octx.fillRect(7, 6, 2, 1);
      octx.fillRect(11, 6, 2, 1);
      octx.fillRect(5, 9, 2, 1);
      octx.fillRect(13, 9, 2, 1);
      octx.fillRect(7, 13, 2, 1);
      octx.fillRect(11, 13, 2, 1);
      octx.fillRect(5, 14, 2, 1);
      octx.fillRect(13, 14, 2, 1);
      // Bright airy tips
      octx.fillStyle = pal.light;
      octx.fillRect(9, 4, 2, 2);
      octx.fillRect(6, 6, 2, 1);
      octx.fillRect(12, 6, 2, 1);
      octx.fillRect(3, 9, 2, 1);
      octx.fillRect(15, 9, 2, 1);
      octx.fillRect(8, 10, 1, 1);
      octx.fillRect(11, 10, 1, 1);
    };

    const sway = [
      { dxTop: -1, dyTop: 0, dxMid: -1 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
      { dxTop: 1, dyTop: 0, dxMid: 1 },
      { dxTop: 0, dyTop: 0, dxMid: 0 },
    ];
    return bakeSwayingVariant(w, h, drawBase, pal.outline, sway);
  };

  // 5. Ridged Brain Boulder Coral (Reference Image 3 — grounded blue/coral dome)
  const bakeBrainCoralFrames = (pal) => {
    const frames = [];
    const w = 22;
    const h = 14;
    for (let f = 0; f < 2; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;

      // Rounded boulder silhouette
      octx.fillStyle = pal.dark;
      octx.fillRect(3, 6, 16, 6);
      octx.fillRect(5, 3, 12, 9);
      octx.fillStyle = pal.mid;
      octx.fillRect(4, 6, 14, 5);
      octx.fillRect(6, 3, 10, 8);
      // Wavy brain ridge grooves
      octx.fillStyle = pal.dark;
      octx.fillRect(6, 5, 4, 1);
      octx.fillRect(12, 5, 3, 1);
      octx.fillRect(5, 8, 5, 1);
      octx.fillRect(11, 8, 5, 1);
      octx.fillRect(8, 10, 4, 1);
      // Sunlit caustic shimmer crests (alternating subtle highlight between 2 frames)
      octx.fillStyle = pal.light;
      if (f === 0) {
        octx.fillRect(6, 3, 5, 1);
        octx.fillRect(13, 4, 3, 1);
        octx.fillRect(7, 6, 4, 1);
        octx.fillRect(12, 7, 3, 1);
      } else {
        octx.fillRect(8, 3, 5, 1);
        octx.fillRect(11, 4, 3, 1);
        octx.fillRect(5, 6, 4, 1);
        octx.fillRect(14, 7, 3, 1);
      }

      applyOutline(octx, w, h, pal.outline);
      frames.push(off);
    }
    return { frames, w, h };
  };

  // Pre-bake ALL colorful coral variants ONCE at startup
  const CORAL_SPRITES = {
    // Finger Corals (Ref 1)
    fingerGold: bakeFingerCoralFrames({
      outline: '#180D0A', deep: '#7D2B1E', shade: '#D97824', mid: '#F7B93E', tip: '#FFF0A6',
    }),
    fingerOrange: bakeFingerCoralFrames({
      outline: '#1E0B0A', deep: '#751F14', shade: '#D94D1E', mid: '#FF8F38', tip: '#FFE394',
    }),
    fingerPink: bakeFingerCoralFrames({
      outline: '#240A19', deep: '#6E103B', shade: '#C9246A', mid: '#FF5C9E', tip: '#FFD1EC',
    }),
    fingerViolet: bakeFingerCoralFrames({
      outline: '#1A0A2E', deep: '#3D1066', shade: '#7A24BD', mid: '#B44CFF', tip: '#F0C2FF',
    }),

    // Staghorn Corals (Ref 2)
    stagRed: bakeStaghornCoralFrames({
      outline: '#1A0709', dark: '#A61614', mid: '#E82A1E', light: '#FF7A5C',
    }),
    stagPink: bakeStaghornCoralFrames({
      outline: '#240A19', dark: '#B02261', mid: '#F54E91', light: '#FFC4E1',
    }),
    stagPeach: bakeStaghornCoralFrames({
      outline: '#331910', dark: '#C97342', mid: '#FFB87A', light: '#FFF2D6',
    }),
    stagPurple: bakeStaghornCoralFrames({
      outline: '#1D103D', dark: '#6A3AB8', mid: '#A66BFF', light: '#EAD1FF',
    }),

    // Fluffy Puff Coral Mounds (Ref 3)
    puffPink: bakePuffCoralFrames({
      outline: '#24091B', deep: '#6E1242', mid: '#EB3B8B', bright: '#FF8AC4', crown: '#FFF0FA',
    }),
    puffLime: bakePuffCoralFrames({
      outline: '#0B2418', deep: '#1B6B3A', mid: '#4CC95A', bright: '#A8F060', crown: '#E6FFB3',
    }),
    puffCoral: bakePuffCoralFrames({
      outline: '#260D0B', deep: '#8C2318', mid: '#F25C3B', bright: '#FFA26B', crown: '#FFE3B8',
    }),
    puffAqua: bakePuffCoralFrames({
      outline: '#082433', deep: '#146685', mid: '#2BC4D9', bright: '#7AF0FA', crown: '#DDFBFF',
    }),

    // Lacy Sea Fan Corals (Ref 3)
    fanPink: bakeFanCoralFrames({
      outline: '#240A19', dark: '#9E1E59', mid: '#F24D94', light: '#FFC2DE',
    }),
    fanGold: bakeFanCoralFrames({
      outline: '#24140A', dark: '#A86214', mid: '#F5B841', light: '#FFF2B2',
    }),
    fanTeal: bakeFanCoralFrames({
      outline: '#07222E', dark: '#136078', mid: '#2FC4CF', light: '#A8FAFF',
    }),

    // Ridged Brain Boulder Corals (Ref 3)
    brainBlue: bakeBrainCoralFrames({
      outline: '#07172B', dark: '#0F3361', mid: '#2B72C2', light: '#8CCFFF',
    }),
    brainCoral: bakeBrainCoralFrames({
      outline: '#240916', dark: '#781A40', mid: '#DB4879', light: '#FFB5CF',
    }),
  };

  // Build solid two-tier rocky seabed + clean, firmly rooted 2-layer rainbow coral garden
  const bakeReefFloor = () => {
    const edgeScale = viewW < 300 ? 0.55 : 1.0;
    const floorH = viewW < 300 ? 36 : 44;
    const off = document.createElement('canvas');
    off.width = viewW;
    off.height = floorH;
    const octx = off.getContext('2d');
    kelpAnchors = [];
    pickleAnchors = [];
    coralVents = [];
    reefCorals = [];

    // Smooth low front rocky seabed (~11px center rising gently to ~19px desktop / ~15px mobile)
    const getFrontBedHeight = (x) => {
      const clampedX = Math.max(0, Math.min(viewW - 1, Math.round(x)));
      const norm = Math.abs(clampedX - viewW / 2) / (viewW / 2); // 0 center .. 1 outer edges
      const sideLift = Math.pow(norm, 2.0) * (8 * edgeScale);
      const bump = Math.sin(clampedX * 0.048 + 0.6) * 2 + Math.cos(clampedX * 0.11) * 1;
      return Math.round(11 + sideLift + bump);
    };

    // Slightly taller solid dark back rock ridge (supports Layer 0 corals with zero floating!)
    const getBackBedHeight = (x) => getFrontBedHeight(x) + 5;

    // 1. Draw dark back rock ridge FIRST
    for (let x = 0; x < viewW; x++) {
      const bh = getBackBedHeight(x);
      const by = floorH - bh;
      octx.fillStyle = PAL.rockDeep;
      octx.fillRect(x, by, 1, bh);
      octx.fillStyle = PAL.rockDark;
      octx.fillRect(x, by, 1, Math.max(0, bh - 4));
      octx.fillStyle = PAL.rockMid;
      octx.fillRect(x, by, 1, Math.min(bh, 3));
    }

    // 2. Draw slightly brighter/shaded front rocky shelf IN FRONT
    for (let x = 0; x < viewW; x++) {
      const fh = getFrontBedHeight(x);
      const fy = floorH - fh;
      octx.fillStyle = PAL.rockDark;
      octx.fillRect(x, fy, 1, fh);
      octx.fillStyle = PAL.rockMid;
      octx.fillRect(x, fy, 1, Math.min(fh, 6));
      if (seeded(x * 5) > 0.44) {
        octx.fillStyle = PAL.rockLit;
        octx.fillRect(x, fy, 1, 2);
      }
      if (seeded(x * 9) > 0.78) {
        octx.fillStyle = PAL.rockRim;
        octx.fillRect(x, fy, 2, 1);
      }
      // Tiny sunlit sand specks tucked into low central crevices
      if (fh < 15 && seeded(x + 23) > 0.74) {
        octx.fillStyle = seeded(x + 41) > 0.5 ? PAL.sandShade : PAL.sandDeep;
        octx.fillRect(x, fy + 2, 2, 1);
      }
    }

    const pushCoral = (layer, kind, cx, bottomAnchor, seedVal) => {
      const sp = CORAL_SPRITES[kind];
      const dx = Math.round(cx - sp.w / 2);
      reefCorals.push({
        layer,
        kind,
        x: dx,
        bottomAnchor: Math.round(bottomAnchor),
        phase: cx * 0.035 + seedVal * 3.1,
      });
      if (layer === 1 && seeded(cx + 13) > 0.58) {
        coralVents.push({
          x: Math.round(cx),
          yOffsetFromBottom: Math.round(bottomAnchor + sp.h * 0.78),
        });
      }
    };

    // --- LAYER 0: Back Accent Row (firmly seated on the back rock ridge, staggered in gaps!) ---
    const backKinds = ['stagPink', 'fanTeal', 'stagPurple', 'fanGold', 'stagPeach', 'fingerGold'];
    const backStep = 48;
    let bIdx = 0;
    for (let x = 20; x <= viewW - 14; x += backStep) {
      const jx = x + Math.round((seeded(x + 7) - 0.5) * 4);
      const kind = backKinds[bIdx % backKinds.length];
      pushCoral(0, kind, jx, getBackBedHeight(jx) - 3, seeded(x + 29));
      bIdx++;
    }

    // --- LAYER 1: Clean Main Edge-to-Edge Rainbow Row (firmly rooted in front rock!) ---
    const mainPalette = [
      'puffPink', 'stagRed', 'fingerGold', 'brainBlue', 'puffLime',
      'fingerOrange', 'stagPeach', 'puffCoral', 'puffAqua', 'fingerPink',
      'brainCoral', 'puffLime', 'fingerViolet', 'stagPurple',
    ];
    const mainStep = 28;
    let mIdx = 0;
    for (let x = 14; x <= viewW - 8; x += mainStep) {
      const jx = x + Math.round((seeded(x + 11) - 0.5) * 4);
      const kind = mainPalette[mIdx % mainPalette.length];
      pushCoral(1, kind, jx, getFrontBedHeight(jx) - 5, seeded(x + 43));
      mIdx++;
    }

    // Slender swaying kelp ribbons (4 clean anchors rooted solidly in back rock ridge)
    const kelpSpots = [0.09, 0.34, 0.67, 0.91];
    kelpSpots.forEach((rx, idx) => {
      const kx = Math.round(viewW * rx);
      kelpAnchors.push({
        x: kx - 4,
        yOffsetFromBottom: getBackBedHeight(kx) - 3,
        size: idx % 3 === 0 ? 2 : idx % 3 === 1 ? 1 : 0,
        phase: idx % 6,
      });
    });

    // Glowing sea pickles (3 clean anchors rooted solidly in front crevices)
    const pickleSpots = [0.24, 0.54, 0.82];
    pickleSpots.forEach((rx, idx) => {
      const px = Math.round(viewW * rx);
      pickleAnchors.push({
        x: px - 4,
        yOffsetFromBottom: getFrontBedHeight(px) - 3,
        phase: idx % 2,
      });
    });

    if (coralVents.length < 2) {
      coralVents.push({ x: Math.round(viewW * 0.25), yOffsetFromBottom: 22 });
      coralVents.push({ x: Math.round(viewW * 0.75), yOffsetFromBottom: 22 });
    }

    reefFloorCanvas = off;
  };

  // Dynamic everyday reef creatures
  let creatures = [];
  const initCreatures = () => {
    creatures = [
      // Upper sunlit canyon: Emerald Sea Turtle + Moorish Idol pair
      { kind: 'turtle', x: viewW * 0.16, yRatio: 0.22, speed: 11, dir: 1, bobAmp: 4, bobFreq: 0.85, phase: 0.2, animMs: 175, depth: 0.1 },
      { kind: 'idol', x: viewW * 0.64, yRatio: 0.25, speed: 15, dir: -1, bobAmp: 3, bobFreq: 1.35, phase: 0.5, animMs: 170, depth: 0.14 },
      { kind: 'idol', x: viewW * 0.71, yRatio: 0.29, speed: 15, dir: -1, bobAmp: 3, bobFreq: 1.35, phase: 1.6, animMs: 170, depth: 0.14 },

      // Upper-mid water: Golden Tang & Preserved Shimmering Blue Fish
      { kind: 'goldTang', x: viewW * 0.76, yRatio: 0.42, speed: 14, dir: -1, bobAmp: 4, bobFreq: 1.25, phase: 0.9, animMs: 170, depth: 0.18 },
      { kind: 'blueFish', x: viewW * 0.12, yRatio: 0.46, speed: 19, dir: 1, bobAmp: 4.5, bobFreq: 1.4, phase: 0.4, animMs: 145, depth: 0.22 },
      { kind: 'idol', x: viewW * 0.24, yRatio: 0.61, speed: 12.5, dir: 1, bobAmp: 3, bobFreq: 1.2, phase: 2.3, animMs: 185, depth: 0.2 },

      // Mid-lower water: Cute Octopuses + Clownfish + Gold Tang
      { kind: 'octoCoral', x: viewW * 0.14, yRatio: 0.58, speed: 5.5, dir: 1, bobAmp: 7, bobFreq: 1.15, phase: 0.1, animMs: 190, depth: 0.25 },
      { kind: 'octoPurple', x: viewW * 0.84, yRatio: 0.63, speed: 4.8, dir: -1, bobAmp: 6.5, bobFreq: 1.05, phase: 2.6, animMs: 205, depth: 0.26 },
      { kind: 'clown', x: viewW * 0.58, yRatio: 0.69, speed: 13.5, dir: -1, bobAmp: 3.5, bobFreq: 1.55, phase: 1.1, animMs: 175, depth: 0.28 },
      { kind: 'goldTang', x: viewW * 0.38, yRatio: 0.54, speed: 12, dir: 1, bobAmp: 3.5, bobFreq: 1.15, phase: 3.0, animMs: 185, depth: 0.21 },

      // Deep trench layer: Rebuilt Cute-Retro Anglerfish
      { kind: 'angler', x: viewW * 0.30, yRatio: 0.78, speed: 10.5, dir: 1, bobAmp: 3.5, bobFreq: 0.85, phase: 1.3, animMs: 200, depth: 0.34 },
    ];
  };

  // Dedicated Shark state machine (natural calm intervals so it never crowds the screen)
  const shark = {
    active: false,
    x: -50,
    yRatio: 0.45,
    dir: 1,
    speed: 19,
    timer: 7 + Math.random() * 5, // 7-12s initial appearance
  };

  // Very rare colossal distant Whale Shark state machine
  // First pass: 35-55s after load. Subsequent cooldown: 90-140s.
  const whaleShark = {
    active: false,
    x: -110,
    yRatio: 0.32,
    dir: 1,
    speed: 7.2,
    timer: 35 + Math.random() * 20, // 35-55s initial appearance
  };

  // Rare brass-yellow Explorer Submarine state machine
  // First pass: 15-20s after load. Subsequent cooldown: 45-75s.
  const sub = {
    active: false,
    x: -60,
    yRatio: 0.44,
    dir: 1,
    speed: 13.5,
    timer: 15 + Math.random() * 5, // 15-20s initial appearance
    bubbleTimer: 0,
  };

  // Tiny distant background fish silhouettes
  const initDistantFish = () => {
    distantFish = [];
    for (let i = 0; i < 8; i++) {
      distantFish.push({
        x: Math.random() * viewW,
        yRatio: 0.24 + (i % 4) * 0.08 + Math.random() * 0.04,
        speed: 5 + Math.random() * 4.5,
        dir: i % 2 === 0 ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
      });
    }
  };

  // Slow-drifting faint plankton / marine snow dust (1-2px)
  const initPlankton = () => {
    plankton = [];
    for (let i = 0; i < 28; i++) {
      plankton.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        speedX: (Math.random() - 0.5) * 3.5,
        speedY: 1.4 + Math.random() * 2.8,
        size: seeded(i + 5) > 0.72 ? 2 : 1,
        alpha: 0.16 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
      });
    }
  };

  // Rising pixel bubbles
  const bubbles = [];
  let bubbleTimer = 0;

  const spawnBubble = (x, y, sizeIdx, customSpeed) => {
    if (bubbles.length >= 34) {
      return;
    }
    bubbles.push({
      x,
      y,
      baseX: x,
      sizeIdx: sizeIdx !== undefined ? sizeIdx : Math.floor(Math.random() * 3),
      speed: customSpeed !== undefined ? customSpeed : 10 + Math.random() * 14,
      amp: 1.8 + Math.random() * 2.8,
      freq: 1.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  };

  const seedInitialBubbles = () => {
    bubbles.length = 0;
    for (let i = 0; i < 16; i++) {
      spawnBubble(Math.random() * viewW, Math.random() * viewH);
    }
  };

  let targetScrollY = window.scrollY || 0;
  let smoothScrollY = targetScrollY;
  let elapsed = 0;
  let lastNow = 0;
  let rafId = null;

  const resize = () => {
    const targetW = window.innerWidth < 640 ? 260 : 384;
    const aspect = window.innerHeight / Math.max(1, window.innerWidth);
    viewW = targetW;
    viewH = Math.max(160, Math.min(480, Math.round(targetW * aspect)));
    canvas.width = viewW;
    canvas.height = viewH;
    ctx.imageSmoothingEnabled = false;

    bakeWaterBg();
    bakeFarSilhouettes();
    bakeMidReefFrame();
    bakeReefFloor();

    if (creatures.length === 0) {
      initCreatures();
      initDistantFish();
      initPlankton();
      seedInitialBubbles();
    }
    drawFrame();
  };

  // Diagonal undulating pixel God Rays radiating from sunlit canyon opening
  const drawGodRays = (scrollOffset) => {
    const sway = Math.sin(elapsed * 0.0005) * 6;
    const cx = viewW * 0.5;
    const rays = [
      { offset: -viewW * 0.2, w: 18, alpha: 0.1, drift: -1.6 },
      { offset: -viewW * 0.07, w: 28, alpha: 0.14, drift: -0.7 },
      { offset: viewW * 0.05, w: 24, alpha: 0.13, drift: 0.6 },
      { offset: viewW * 0.19, w: 16, alpha: 0.09, drift: 1.5 },
    ];
    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      const baseX = cx + r.offset + sway * (i % 2 === 0 ? 1 : -0.7) - scrollOffset * 0.03;
      const bands = 9;
      const stripH = Math.ceil((viewH * 0.88) / bands);
      for (let b = 0; b < bands; b++) {
        const fade = Math.max(0.015, r.alpha * (1 - b / bands));
        ctx.fillStyle = `rgba(180, 250, 255, ${fade.toFixed(3)})`;
        const rx = Math.round(baseX + b * r.drift * 2.2);
        const ry = b * stripH;
        const rw = Math.max(4, Math.round(r.w + b * 1.4));
        ctx.fillRect(rx, ry, rw, stripH + 1);
      }
    }
  };

  // Draw the rare colossal distant Whale Shark (behind God Rays & foreground reef)
  const drawWhaleShark = (s) => {
    if (!whaleShark.active) {
      return;
    }
    const pack = SPRITES.whaleShark;
    const frames = whaleShark.dir >= 0 ? pack.right : pack.left;
    const frameIdx = Math.floor(elapsed / 260) % frames.length;
    const bob = Math.sin(elapsed * 0.00055) * 2.5;
    const dx = Math.round(whaleShark.x);
    const dy = Math.round(whaleShark.yRatio * viewH + bob - s * 0.02);
    ctx.drawImage(frames[frameIdx], dx, dy);
  };

  // Draw the rebuilt rare brass-yellow Explorer Submarine + soft headlight cone
  const drawSubmarine = (s) => {
    if (!sub.active) {
      return;
    }
    const pack = SPRITES.submarine;
    const frames = sub.dir >= 0 ? pack.right : pack.left;
    const frameIdx = Math.floor(elapsed / 90) % frames.length;
    const bob = Math.sin(elapsed * 0.0014) * 3;
    const dx = Math.round(sub.x);
    const dy = Math.round(sub.yRatio * viewH + bob - s * 0.04);

    // Soft stepped headlight beam ahead of panoramic front dome
    const beamDir = sub.dir >= 0 ? 1 : -1;
    const originX = beamDir > 0 ? dx + pack.w - 3 : dx + 3;
    const originY = dy + 13;
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const dist = k * 8;
      const halfSpread = 2 + k * 2;
      const alpha = Math.max(0.02, 0.16 - k * 0.024);
      ctx.fillStyle = k < 2
        ? `rgba(255, 232, 138, ${alpha.toFixed(3)})`
        : `rgba(110, 240, 255, ${alpha.toFixed(3)})`;
      const bx = beamDir > 0 ? originX + dist : originX - dist - 8;
      ctx.fillRect(bx, originY - halfSpread + k, 8, halfSpread * 2);
    }

    ctx.drawImage(frames[frameIdx], dx, dy);
  };

  // Draw the sleek Pixel-Art Shark in mid-deep water
  const drawShark = (s) => {
    if (!shark.active) {
      return;
    }
    const pack = SPRITES.shark;
    const frames = shark.dir >= 0 ? pack.right : pack.left;
    const frameIdx = Math.floor(elapsed / 155) % frames.length;
    const bob = Math.sin(elapsed * 0.0011) * 3;
    const dx = Math.round(shark.x);
    const dy = Math.round(shark.yRatio * viewH + bob - s * 0.16);
    ctx.drawImage(frames[frameIdx], dx, dy);
  };

  const drawFrame = () => {
    const s = Math.max(0, Math.min(smoothScrollY, 1400));

    // 1. Stepped deep-ocean background + sunlit surface opening
    if (waterBgCanvas) {
      ctx.drawImage(waterBgCanvas, 0, 0);
    }

    // 2. Far hazy canyon ridges & kelp silhouettes (0.08x)
    if (farSilhouetteCanvas) {
      const fy = viewH - farSilhouetteCanvas.height - Math.round(s * 0.03);
      ctx.drawImage(farSilhouetteCanvas, 0, Math.max(Math.round(viewH * 0.25), fy));
    }

    // 3. Tiny distant fish silhouettes
    ctx.fillStyle = PAL.farFish;
    for (let i = 0; i < distantFish.length; i++) {
      const df = distantFish[i];
      const fx = Math.round(df.x);
      const fy = Math.round(df.yRatio * viewH + Math.sin(elapsed * 0.001 + df.phase) * 2 - s * 0.02);
      ctx.fillRect(fx, fy, 4, 2);
      ctx.fillRect(df.dir > 0 ? fx - 1 : fx + 4, fy - 1, 1, 4);
    }

    // 4. VERY RARE COLOSSAL DISTANT WHALE SHARK (gliding majestically in far haze!)
    drawWhaleShark(s);

    // 5. Diagonal undulating pixel God Rays (washing gently over distant whale shark)
    drawGodRays(s);

    // 6. Rare brass-yellow explorer submarine (mid-deep canyon layer)
    drawSubmarine(s);

    // 7. Organic curved top-corner rocky grotto overhangs (0.14x)
    if (midReefFrameCanvas) {
      const my = -Math.round(s * 0.04);
      ctx.drawImage(midReefFrameCanvas, 0, Math.max(-24, my));
    }

    // 8. Mid-deep Pixel-Art Shark
    drawShark(s);

    // 9. Everyday swimming creatures (pre-baked offscreen sprite blits)
    for (let i = 0; i < creatures.length; i++) {
      const c = creatures[i];
      const pack = SPRITES[c.kind];
      const frames = c.dir >= 0 ? pack.right : pack.left;
      const frameIdx = Math.floor(elapsed / c.animMs + i) % frames.length;
      const bob = Math.sin(elapsed * 0.001 * c.bobFreq + c.phase) * c.bobAmp;
      const dx = Math.round(c.x);
      const dy = Math.round(c.yRatio * viewH + bob - s * c.depth * 0.12);
      if (dx > -pack.w - 6 && dx < viewW + 6 && dy > -pack.h - 6 && dy < viewH + 6) {
        ctx.drawImage(frames[frameIdx], dx, dy);
      }
    }

    // 10. Slow-drifting faint plankton / marine dust (1-2px)
    for (let i = 0; i < plankton.length; i++) {
      const p = plankton[i];
      ctx.fillStyle = `rgba(190, 245, 255, ${p.alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // 11. Rising S-curve pixel bubbles
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const sprite = BUBBLE_SPRITES[b.sizeIdx];
      const bx = Math.round(b.x);
      const by = Math.round(b.y - s * 0.06);
      if (by > -8 && by < viewH + 8) {
        ctx.drawImage(sprite, bx, by);
      }
    }

    // 12. Clean, firmly rooted 2-layer swaying rainbow coral garden (0.28x)
    if (reefFloorCanvas) {
      const floorY = viewH - reefFloorCanvas.height;
      const kelpTick = Math.floor(elapsed / 260);
      const pickleTick = Math.floor(elapsed / 680);
      const coralTick = reducedMotion ? 0 : elapsed / 320;

      const drawCoralLayer = (layerIdx, withRootShadow) => {
        for (let i = 0; i < reefCorals.length; i++) {
          const c = reefCorals[i];
          if (c.layer !== layerIdx) {
            continue;
          }
          const pack = CORAL_SPRITES[c.kind];
          const frameIdx = reducedMotion
            ? 0
            : Math.floor(coralTick + c.phase) % pack.frames.length;
          const dx = Math.round(c.x);
          const dy = Math.round(viewH - c.bottomAnchor - pack.h);
          if (withRootShadow) {
            ctx.fillStyle = PAL.castShadow;
            ctx.fillRect(dx + 3, dy + pack.h - 2, pack.w - 6, 2);
          }
          ctx.drawImage(pack.frames[frameIdx], dx, dy);
        }
      };

      // Solid 2-tier rocky seabed base
      ctx.drawImage(reefFloorCanvas, 0, floorY);

      // Layer 0: back accent corals firmly seated on back rock ridge
      drawCoralLayer(0, false);

      // Slender swaying kelp ribbons peeking cleanly from behind main row
      for (let i = 0; i < kelpAnchors.length; i++) {
        const k = kelpAnchors[i];
        const kFrames = k.size === 2 ? KELP_TALL : k.size === 1 ? KELP_MED : KELP_SHORT;
        const kf = reducedMotion ? 0 : (kelpTick + k.phase) % kFrames.length;
        const ky = viewH - k.yOffsetFromBottom - kFrames[kf].height + 2;
        ctx.drawImage(kFrames[kf], Math.round(k.x), Math.round(ky));
      }

      // Layer 1: clean edge-to-edge rainbow coral row with grounded root contact shadows
      drawCoralLayer(1, true);

      // Glowing sea pickles seated in front rocky crevices
      for (let i = 0; i < pickleAnchors.length; i++) {
        const sp = pickleAnchors[i];
        const pf = reducedMotion ? 0 : (pickleTick + sp.phase) % SEA_PICKLE_FRAMES.length;
        const py = viewH - sp.yOffsetFromBottom - SEA_PICKLE_FRAMES[pf].height + 2;
        ctx.drawImage(SEA_PICKLE_FRAMES[pf], Math.round(sp.x), Math.round(py));
      }
    }
  };

  const loop = (now) => {
    if (!lastNow) {
      lastNow = now;
    }
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;

    if (!document.hidden && !reducedMotion) {
      elapsed += dt * 1000;

      // Smooth damped parallax scroll interpolation
      smoothScrollY += (targetScrollY - smoothScrollY) * (1 - Math.exp(-10 * dt));

      // Update distant silhouette fish
      for (let i = 0; i < distantFish.length; i++) {
        const df = distantFish[i];
        df.x += df.speed * df.dir * dt;
        if (df.dir > 0 && df.x > viewW + 10) {
          df.x = -10;
        } else if (df.dir < 0 && df.x < -10) {
          df.x = viewW + 10;
        }
      }

      // Update plankton / marine dust
      for (let i = 0; i < plankton.length; i++) {
        const p = plankton[i];
        p.x += (p.speedX + Math.sin(elapsed * 0.0008 + p.phase) * 1.6) * dt;
        p.y += p.speedY * dt;
        if (p.y > viewH + 4) {
          p.y = -4;
          p.x = Math.random() * viewW;
        }
        if (p.x < -4) {
          p.x = viewW + 4;
        } else if (p.x > viewW + 4) {
          p.x = -4;
        }
      }

      // Update everyday reef creatures
      for (let i = 0; i < creatures.length; i++) {
        const c = creatures[i];
        const pack = SPRITES[c.kind];
        c.x += c.speed * c.dir * dt;
        if (c.dir > 0 && c.x > viewW + pack.w + 18) {
          c.x = -pack.w - 14;
        } else if (c.dir < 0 && c.x < -pack.w - 18) {
          c.x = viewW + 14;
        }
      }

      // Update pixel-art Shark schedule (7-12s initial, 18-32s natural cooldown)
      const sharkPack = SPRITES.shark;
      if (!shark.active) {
        shark.timer -= dt;
        if (shark.timer <= 0) {
          shark.active = true;
          shark.dir = Math.random() > 0.5 ? 1 : -1;
          shark.yRatio = 0.36 + Math.random() * 0.22;
          shark.speed = 17 + Math.random() * 4;
          shark.x = shark.dir > 0 ? -sharkPack.w - 14 : viewW + 14;
        }
      } else {
        shark.x += shark.speed * shark.dir * dt;
        if (
          (shark.dir > 0 && shark.x > viewW + sharkPack.w + 20) ||
          (shark.dir < 0 && shark.x < -sharkPack.w - 20)
        ) {
          shark.active = false;
          shark.timer = 18 + Math.random() * 14; // 18-32s cooldown
        }
      }

      // Update very rare colossal Whale Shark (35-55s initial, 90-140s cooldown)
      // Mutual spacing guard: waits +5s if submarine is currently crossing
      const wsPack = SPRITES.whaleShark;
      if (!whaleShark.active) {
        whaleShark.timer -= dt;
        if (whaleShark.timer <= 0) {
          if (sub.active) {
            whaleShark.timer = 5;
          } else {
            whaleShark.active = true;
            whaleShark.dir = Math.random() > 0.5 ? 1 : -1;
            whaleShark.yRatio = 0.22 + Math.random() * 0.22;
            whaleShark.speed = 6.5 + Math.random() * 1.5;
            whaleShark.x = whaleShark.dir > 0 ? -wsPack.w - 18 : viewW + 18;
          }
        }
      } else {
        whaleShark.x += whaleShark.speed * whaleShark.dir * dt;
        if (
          (whaleShark.dir > 0 && whaleShark.x > viewW + wsPack.w + 24) ||
          (whaleShark.dir < 0 && whaleShark.x < -wsPack.w - 24)
        ) {
          whaleShark.active = false;
          whaleShark.timer = 90 + Math.random() * 50; // 90-140s cooldown
        }
      }

      // Update rare Explorer Submarine (15-20s initial, 45-75s cooldown)
      // Mutual spacing guard: waits +5s if colossal whale shark is currently crossing
      const subPack = SPRITES.submarine;
      if (!sub.active) {
        sub.timer -= dt;
        if (sub.timer <= 0) {
          if (whaleShark.active) {
            sub.timer = 5;
          } else {
            sub.active = true;
            sub.dir = Math.random() > 0.5 ? 1 : -1;
            sub.yRatio = 0.34 + Math.random() * 0.24;
            sub.x = sub.dir > 0 ? -subPack.w - 18 : viewW + 18;
            sub.speed = 12 + Math.random() * 3;
          }
        }
      } else {
        sub.x += sub.speed * sub.dir * dt;
        sub.bubbleTimer -= dt;
        if (sub.bubbleTimer <= 0) {
          sub.bubbleTimer = 0.24 + Math.random() * 0.16;
          const tailX = sub.dir > 0 ? sub.x + 2 : sub.x + subPack.w - 4;
          const tailY = sub.yRatio * viewH + 12 + (Math.random() - 0.5) * 4;
          spawnBubble(tailX, tailY, Math.random() > 0.7 ? 1 : 0, 12 + Math.random() * 6);
        }
        if (
          (sub.dir > 0 && sub.x > viewW + subPack.w + 26) ||
          (sub.dir < 0 && sub.x < -subPack.w - 26)
        ) {
          sub.active = false;
          sub.timer = 45 + Math.random() * 30; // 45-75s cooldown
        }
      }

      // Periodically spawn bubbles from coral vents or creatures' mouths
      bubbleTimer -= dt;
      if (bubbleTimer <= 0) {
        bubbleTimer = 0.45 + Math.random() * 0.48;
        if (Math.random() > 0.42 && coralVents.length > 0) {
          const vent = coralVents[Math.floor(Math.random() * coralVents.length)];
          spawnBubble(vent.x, viewH - vent.yOffsetFromBottom);
        } else if (creatures.length > 0) {
          const cr = creatures[Math.floor(Math.random() * creatures.length)];
          const pack = SPRITES[cr.kind];
          const mx = cr.dir > 0 ? cr.x + pack.w - 1 : cr.x;
          const my = cr.yRatio * viewH + pack.h * 0.45;
          spawnBubble(mx, my, Math.random() > 0.5 ? 0 : 1);
        }
      }

      // Update rising S-curve bubbles
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        b.x = b.baseX + Math.sin(elapsed * 0.001 * b.freq + b.phase) * b.amp;
        if (b.y < -8) {
          bubbles.splice(i, 1);
        }
      }

      drawFrame();
    }

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  const onScroll = () => {
    targetScrollY = window.scrollY || 0;
    if (reducedMotion) {
      smoothScrollY = targetScrollY;
      drawFrame();
    }
  };

  const onMotionChange = (event) => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      smoothScrollY = targetScrollY;
      drawFrame();
    } else if (rafId === null) {
      lastNow = 0;
      rafId = window.requestAnimationFrame(loop);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', onMotionChange);
  }

  resize();
  if (!reducedMotion) {
    rafId = window.requestAnimationFrame(loop);
  }
})();
