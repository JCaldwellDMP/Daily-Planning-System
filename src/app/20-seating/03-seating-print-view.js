/**
 * SeatingChartPrintView — full-page 11x17 landscape print/export layout for the
 * physical seating chart. Reuses the private floor plan background and the exact
 * same seat positions/roles as the interactive Configure Seats view, so the printed
 * layout never drifts from what's shown on screen. Legend groups agents by
 * the roster’s supervisor teams and leadership roles.
 * @param {Object[]} agents - Full agent roster.
 * @param {Array} SEATS - [seatId, x, y, fixed?] tuples, already resolved by the parent
 *   SeatingChart (includes calibration/added/deleted-seat state).
 * @param {Object} seatRoles - Map of seatId -> {label, color} for open special seats.
 * @param {Function} onClose - Close handler.
 */
function SeatingChartPrintView({ agents, SEATS, seatRoles, seatNames, floorPlan, departmentName, onClose }) {
  var FW = 1120,
    FH = 540;
  var activeAgents = agents.filter(function (a) {
    return a.status !== 'inactive';
  });
  const directors = getDirectors(activeAgents);
  var seatMap = {};
  activeAgents
    .filter(function (a) {
      return a.seatId;
    })
    .forEach(function (a) {
      seatMap[a.seatId] = a;
    }); // Auto-fit-to-one-page (v32.44.0 rewrite): v32.39.0-v32.42.0 all shrank the WHOLE
  // page (header+legend AND floor plan together) to a computed width, but the
  // header/legend's own height depends on that same width (legend text re-wraps
  // narrower), which the floor-plan width was computed FROM — a circular dependency
  // that only ever got measured once, so the committed width never matched the
  // page's actual rendered height. That's what caused the "blank page 1, floor plan
  // dumped to page 2" symptom even when the math looked right.
  // Fix: decouple them. The page (and header/legend inside it) is now a FIXED full
  // page width always — its height never depends on anything computed. Only the
  // floor plan is sized dynamically, computed from the header's now-stable height,
  // so there's a single one-way dependency instead of a loop. Still deliberately NOT
  // using CSS transform:scale() (confirmed unreliable in Chrome's print pipeline —
  // works on screen, ignored when actually printing) — this sets a real `width` in
  // inches, which print always respects. useLayoutEffect (not useEffect) so the
  // measurement/re-render happens synchronously before paint, removing the async
  // race between the prior beforeprint-triggered state update and window.print().
  var PAGE_PAD_IN = 0.15; // page's own padding, one side
  var PAGE_CONTENT_W_IN = 16.5 - PAGE_PAD_IN * 2; // full printable width minus page's own left+right padding
  var headerLegendRef = useRef(null);
  var floorplanWidthState = useState(PAGE_CONTENT_W_IN);
  var floorplanWidthIn = floorplanWidthState[0],
    setFloorplanWidthIn = floorplanWidthState[1];
  var recomputeFloorplanWidth = function () {
    if (!headerLegendRef.current) return;
    var headerLegendHpx = headerLegendRef.current.offsetHeight;
    if (!headerLegendHpx) return;
    var headerLegendHin = headerLegendHpx / 96;
    var availableHeightIn = 10.5 - PAGE_PAD_IN * 2 - headerLegendHin;
    var floorplanAspect = FH / FW;
    var requiredWidth = availableHeightIn / floorplanAspect;
    var finalWidth = Math.max(6, Math.min(requiredWidth, PAGE_CONTENT_W_IN));
    setFloorplanWidthIn(finalWidth);
  };
  useLayoutEffect(
    function () {
      recomputeFloorplanWidth();
      window.addEventListener('beforeprint', recomputeFloorplanWidth);
      window.addEventListener('resize', recomputeFloorplanWidth);
      return function () {
        window.removeEventListener('beforeprint', recomputeFloorplanWidth);
        window.removeEventListener('resize', recomputeFloorplanWidth);
      };
    },
    [agents, SEATS, seatRoles]
  );
  var agentColor = function (a) {
    if (!a) return '#6b7280';
    if (isLeadershipAgent(a, directors)) return '#eab308';
    var tc = supervisorColor(a.supervisor);
    return teamHex(tc) || '#6b7280';
  };
  var SPEC_LABELS = {
    supervisor: 'Supervisor',
    advTech: 'Adv Technician',
    trainer: 'Tech Support Trainer',
  };
  var textColorFor = function (bgHex) {
    if (!bgHex || bgHex[0] !== '#') return '#ffffff';
    var hex = bgHex.replace('#', '');
    if (hex.length === 3)
      hex = hex
        .split('')
        .map(function (c) {
          return c + c;
        })
        .join('');
    var r = parseInt(hex.substr(0, 2), 16),
      g = parseInt(hex.substr(2, 2), 16),
      b = parseInt(hex.substr(4, 2), 16);
    var luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? '#111111' : '#ffffff';
  };
  var supTeams = Array.from(
    new Set(
      activeAgents.filter((a) => !isLeadershipAgent(a, directors) && a.supervisor).map((a) => a.supervisor)
    )
  )
    .sort()
    .map(function (n) {
      return {
        name: n,
        color: teamHex(supervisorColor(n)) || '#6b7280',
        list: activeAgents
          .filter((a) => !isLeadershipAgent(a, directors) && a.supervisor === n)
          .sort(function (a, b) {
            return a.name.localeCompare(b.name);
          }),
      };
    });
  var leadershipTeam = activeAgents
    .filter((a) => isLeadershipAgent(a, directors))
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  var todayStr = new Date().toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: '2-digit',
  });
  var legendCol = function (title, list, uniformColor) {
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: '10pt', fontWeight: 'bold', textDecoration: 'underline', marginBottom: 3 } },
        title
      ),
      list.length === 0 &&
        /*#__PURE__*/ React.createElement('div', { style: { fontSize: '7pt', color: '#999' } }, '\u2014'),
      list.map(function (a) {
        var suffix = a.title || SPEC_LABELS[a.specializedRole] || '';
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: a.id, style: { fontSize: '7pt', lineHeight: 1.1, marginBottom: 0.3 } },
          '\u2022 ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: uniformColor || agentColor(a) } },
            a.name
          ),
          suffix
            ? /*#__PURE__*/ React.createElement('span', { style: { color: '#111' } }, ' — ' + suffix)
            : null
        );
      })
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      id: 'dps-print-root',
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: '#fff',
        zIndex: 9999,
        overflow: 'auto',
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'no-print',
        style: {
          padding: '10px 16px',
          background: '#111318',
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        },
      },
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            window.print();
          },
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '7px 16px',
            borderRadius: 5,
            border: '1px solid #22c55e',
            background: '#22c55e22',
            color: '#22c55e',
            cursor: 'pointer',
          },
        },
        '\uD83D\uDDA8 Print / Save as PDF'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onClose,
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '7px 16px',
            borderRadius: 5,
            border: '1px solid #8b90a8',
            background: 'transparent',
            color: '#8b90a8',
            cursor: 'pointer',
          },
        },
        '\u2715 Close'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: '#8b90a8' } },
        'Print target: 11\xD717 tabloid, landscape (in the print dialog, choose "Save as PDF" and set paper size to Tabloid / 11x17)'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'dps-print-page',
        style: {
          width: '16.5in',
          margin: '12px auto',
          padding: PAGE_PAD_IN + 'in',
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif',
          color: '#111',
          position: 'relative',
          background: '#fff',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { ref: headerLegendRef },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              borderBottom: '2px solid #111',
              paddingBottom: 3,
              marginBottom: 6,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: '14pt', fontWeight: 'bold' } },
            departmentName + ' Seating Chart'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: '9pt', textDecoration: 'underline' } },
            'Last Updated: ',
            todayStr
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 14, marginBottom: 8 } },
          supTeams.map(function (t) {
            return /*#__PURE__*/ React.createElement(
              React.Fragment,
              { key: t.name },
              legendCol(t.name + "'s Team", t.list, t.color)
            );
          }),
          legendCol('Leadership Team', leadershipTeam, null)
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'relative',
            width: floorplanWidthIn + 'in',
            margin: '0 auto',
            aspectRatio: FW + '/' + FH,
            border: '2px solid #111',
            borderRadius: 4,
            overflow: 'hidden',
          },
        },
        floorPlan && /*#__PURE__*/ React.createElement('img', {
          src: floorPlan,
          alt: 'Floor plan',
          style: {
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
          },
        }),
        SEATS.map(function (s) {
          var sid = s[0],
            sx = s[1],
            sy = s[2];
          var agent = seatMap[sid];
          var role = seatRoles ? seatRoles[sid] : null;
          var bg = agent ? agentColor(agent) : role ? role.color : '#e5e7eb';
          var label = agent ? agent.name : role ? role.label.replace(' Seat', '') : seatNames.get(sid);
          var txtColor = agent || role ? textColorFor(bg) : '#6b7280';
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: sid,
              style: {
                position: 'absolute',
                left: (sx / FW) * 100 + '%',
                top: (sy / FH) * 100 + '%',
                width: (52 / FW) * 100 + '%',
                height: (44 / FH) * 100 + '%',
                background: bg,
                border: '1px solid #333',
                borderRadius: 3,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                fontSize: '6pt',
                fontWeight: 'bold',
                color: txtColor,
                lineHeight: 1.05,
                padding: '1px',
                overflow: 'hidden',
                boxSizing: 'border-box',
              },
            },
            (agent || role) &&
              /*#__PURE__*/ React.createElement('div', { style: { fontSize: '7pt' } }, '\uD83D\uDC64'),
            /*#__PURE__*/ React.createElement('div', null, label || 'Open')
          );
        })
      )
    )
  );
}

// ── CoverageGrid ──────────────────────────────────────────────────────────────
// ── Absence record helpers ─────────────────────────────────────────────────
