// ── Section 09: Shared UI Components ──
// Provides reusable controls for time entry, priority, expandable content, and modal layout.

// ── Shared small components ───────────────────────────────────────────────────
/**
 * SrcBadge — colored chip badge showing a task's source (TASK, ROUTINE, etc.).
 * @param {string} source - Source label string.
 */
const SrcBadge = ({ source }) => {
  const cfg = {
    teams: { icon: '👥', label: 'teams', bg: '#1a0d2e', bd: '#6b3fa0', color: C.pu },
    email: { icon: '📧', label: 'email', bg: '#0d1520', bd: '#1e4d6b', color: C.bl },
    dump: { icon: '🧠', label: 'dump', bg: '#1a1000', bd: '#6b4a00', color: C.or },
    brain: { icon: '🧠', label: 'dump', bg: '#1a1000', bd: '#6b4a00', color: C.or },
    capture: { icon: '⚡', label: 'capture', bg: '#0d1a12', bd: '#1e5c30', color: C.gr },
  };
  const c = cfg[source] || cfg['dump'];
  return /*#__PURE__*/ React.createElement(
    'span',
    {
      style: {
        fontFamily: MO,
        fontSize: 9,
        padding: '1px 5px',
        borderRadius: 3,
        background: c.bg,
        border: `1px solid ${c.bd}`,
        color: c.color,
        flexShrink: 0,
        whiteSpace: 'nowrap',
      },
    },
    c.icon,
    ' ',
    c.label
  );
};
/**
 * Btn — orange-filled primary action button.
 * @param {React.ReactNode} children - Button label content.
 * @param {Function} onClick - Click handler.
 * @param {Object} [style] - Additional inline style overrides.
 * @param {boolean} [disabled] - Disables the button when true.
 */
const Btn = ({ children, onClick, style = {}, disabled = false }) =>
  /*#__PURE__*/ React.createElement(
    'button',
    {
      onClick: (e) => {
        flash(e);
        onClick && onClick(e);
      },
      disabled: disabled,
      style: {
        fontFamily: MO,
        fontSize: 12,
        cursor: disabled ? 'not-allowed' : 'pointer',
        border: `1px solid ${C.bo}`,
        borderRadius: 6,
        padding: '6px 14px',
        background: C.ca,
        color: disabled ? C.mu : C.tx,
        opacity: disabled ? 0.5 : 1,
        transition: 'all .15s',
        ...style,
      },
    },
    children
  );
/**
 * OBtn — outline secondary action button (bordered, no fill).
 * @param {React.ReactNode} children - Button label content.
 * @param {Function} onClick - Click handler.
 * @param {Object} [style] - Additional inline style overrides.
 * @param {boolean} [disabled] - Disables the button when true.
 */
const OBtn = ({ children, onClick, style = {}, disabled = false }) =>
  /*#__PURE__*/ React.createElement(
    'button',
    {
      onClick: (e) => {
        flash(e);
        onClick && onClick(e);
      },
      disabled: disabled,
      style: {
        fontFamily: MO,
        fontSize: 12,
        fontWeight: 'bold',
        cursor: disabled ? 'not-allowed' : 'pointer',
        border: 'none',
        borderRadius: 6,
        padding: '7px 16px',
        background: disabled ? C.mu : C.or,
        color: '#fff',
        opacity: disabled ? 0.5 : 1,
        transition: 'all .15s',
        ...style,
      },
    },
    children
  );
/**
 * PriBadge — small colored priority label badge (High / Medium / Low).
 * @param {string} p - Priority string: "High", "Medium", or "Low".
 */
function PriBadge({ p, taskTitle, onChange, allowClear = false }) {
  const style = {
    fontFamily: MO, fontSize: 10, padding: '2px 7px', borderRadius: 3,
    border: `1px solid ${PD[p] || C.mu}`, color: PD[p] || C.mu, whiteSpace: 'nowrap',
  };
  if (!onChange || !Object.hasOwn(priOrder, p)) return React.createElement('span', { style }, p || '—');
  return React.createElement(
    'select',
    {
      value: p, 'aria-label': 'Priority for ' + taskTitle, title: 'Change priority',
      style: { ...style, background: 'transparent', colorScheme: 'dark', appearance: 'none', cursor: 'pointer' },
      onClick: (event) => event.stopPropagation(),
      onChange: (event) => onChange(event.target.value),
    },
    allowClear && React.createElement('option', { value: '' }, 'No priority'),
    Object.keys(priOrder).map((priority) => React.createElement(
      'option', { key: priority, value: priority, style: { background: C.ca, color: C.tx } }, priority
    ))
  );
}
/**
 * Dot — tiny circular priority indicator dot.
 * @param {string} p - Priority string: "High", "Medium", or "Low".
 * @param {number} [size=8] - Dot diameter in pixels.
 */
const Dot = ({ p, size = 8 }) =>
  /*#__PURE__*/ React.createElement('span', {
    title: p,
    style: {
      display: 'inline-block',
      width: size,
      height: size,
      borderRadius: '50%',
      background: PD[p] || C.mu,
      flexShrink: 0,
      boxShadow: p ? `0 0 4px ${PD[p]}44` : 'none',
    },
  });
/**
 * DeferPicker — inline date picker for deferring a task to a future date.
 * Shows a calendar dropdown; clears on re-select of the current date.
 * @param {string} taskId - ID of the task being deferred.
 * @param {Object} deferDates - Local UI state map of taskId → picked date.
 * @param {Function} setDeferDates - Setter for deferDates state.
 * @param {Object} deferred - Persisted deferred task map.
 * @param {Function} onUpdateDeferred - Callback to persist a deferral change.
 */
function DeferPicker({ taskId, deferDates, setDeferDates, deferred, onUpdateDeferred }) {
  const isActive = taskId in deferDates;
  const isDeferred = taskId in deferred;
  if (isDeferred)
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 } },
      /*#__PURE__*/ React.createElement(
        'span',
        {
          style: {
            fontFamily: MO,
            fontSize: 9,
            color: C.bl,
            border: `1px solid ${C.bl}44`,
            padding: '1px 6px',
            borderRadius: 3,
          },
        },
        '\u2192 ',
        deferred[taskId] ? inputFmt(deferred[taskId]) : 'deferred'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => {
            const nd = { ...deferred };
            delete nd[taskId];
            onUpdateDeferred(nd);
          },
          style: {
            background: 'none',
            border: 'none',
            color: C.mu,
            cursor: 'pointer',
            fontSize: 11,
            padding: '0 2px',
          },
          title: 'Un-defer',
        },
        '\u2715'
      )
    );
  if (!isActive)
    return /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: () => setDeferDates((p) => ({ ...p, [taskId]: '' })),
        style: {
          fontFamily: MO,
          fontSize: 10,
          padding: '3px 8px',
          borderRadius: 4,
          cursor: 'pointer',
          border: '1px solid ' + C.bo,
          background: C.ca,
          color: C.mu,
          transition: 'all .12s',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        },
      },
      'Defer'
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 } },
    /*#__PURE__*/ React.createElement('input', {
      type: 'date',
      value: deferDates[taskId] || '',
      onChange: (e) => setDeferDates((p) => ({ ...p, [taskId]: e.target.value })),
      style: {
        fontFamily: MO,
        fontSize: 10,
        background: C.ca,
        border: '1px solid ' + C.bl,
        borderRadius: 4,
        padding: '2px 5px',
        color: C.tx,
        outline: 'none',
      },
    }),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: () => {
          if (!deferDates[taskId]) {
            setDeferDates((p) => {
              const n = { ...p };
              delete n[taskId];
              return n;
            });
            return;
          }
          onUpdateDeferred({ ...deferred, [taskId]: deferDates[taskId] });
          setDeferDates((p) => {
            const n = { ...p };
            delete n[taskId];
            return n;
          });
        },
        style: {
          fontFamily: MO,
          fontSize: 10,
          padding: '3px 7px',
          background: C.bl + '33',
          border: '1px solid ' + C.bl,
          borderRadius: 4,
          color: C.bl,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        },
      },
      '\u2713 Set'
    ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: () =>
          setDeferDates((p) => {
            const n = { ...p };
            delete n[taskId];
            return n;
          }),
        style: {
          background: 'none',
          border: 'none',
          color: C.mu,
          cursor: 'pointer',
          fontSize: 11,
          padding: '0 2px',
        },
      },
      '\u2715'
    )
  );
}
/**
 * Collapser — collapsible section panel with an item count badge.
 * @param {string} title - Section heading text.
 * @param {number} count - Item count shown in the badge.
 * @param {string} color - Accent color for the badge.
 * @param {React.ReactNode[]} [items=[]] - Child elements to render when open.
 * @param {boolean} [defaultOpen=false] - Whether the section starts expanded.
 */
function Collapser({ title, count, color, items = [], defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { marginBottom: 8 } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: () => setOpen(!open),
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: open ? '6px 6px 0 0' : 6,
          padding: '10px 16px',
          cursor: 'pointer',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, alignItems: 'center' } },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 12, color } },
          title === 'COMPLETED' ? '✓ ' : '✗ '
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color, letterSpacing: 2 } },
          title
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 10, alignItems: 'center' } },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color } },
          count
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          open ? '▲' : '▼'
        )
      )
    ),
    open &&
      items.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            border: `1px solid ${C.bo}`,
            borderTop: 'none',
            borderRadius: '0 0 6px 6px',
            overflow: 'hidden',
          },
        },
        items.map((item, i) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: item.id || i,
              style: {
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                padding: '7px 16px',
                background: i % 2 === 0 ? C.ca : '#191c28',
                borderBottom: i < items.length - 1 ? `1px solid ${C.bo}` : 'none',
              },
            },
            /*#__PURE__*/ React.createElement(Dot, { p: item.priority }),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 12, color: C.tx, flex: 1, lineHeight: 1.4 } },
              item.text
            ),
            item.carried &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.yl,
                    border: `1px solid ${C.yl}44`,
                    padding: '1px 5px',
                    borderRadius: 3,
                  },
                },
                'carried'
              )
          )
        )
      ),
    open &&
      items.length === 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            border: `1px solid ${C.bo}`,
            borderTop: 'none',
            borderRadius: '0 0 6px 6px',
            padding: '12px 16px',
            background: C.ca,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 12, color: C.mu } },
          'None.'
        )
      )
  );
}
/**
 * Modal — base full-screen backdrop modal wrapper.
 * All DPS modals are built on this component.
 * @param {React.ReactNode} children - Modal body content.
 * @param {Function} onClose - Callback fired when backdrop or close button is clicked.
 * @param {number} [width=600] - Modal panel width in pixels.
 * @param {string} [maxH='90vh'] - Maximum modal panel height CSS value.
 * @param {boolean} [flex=false] - Use flex layout for the inner panel.
 */
/** Ignore repeated keydowns and IME composition during rapid data entry. */
function submitRapidEntry(event, submit) {
  if(event.key!=='Enter'||event.repeat||event.isComposing||event.nativeEvent?.isComposing)return;
  event.preventDefault();submit();
}
function useRapidEntryDismiss(open, close) {
  const ref=useRef(null),closeRef=useRef(close);closeRef.current=close;
  useEffect(()=>{
    if(!open)return;
    const dismiss=e=>{if(ref.current&&!ref.current.contains(e.target))closeRef.current();};
    document.addEventListener('pointerdown',dismiss);
    return ()=>document.removeEventListener('pointerdown',dismiss);
  },[open]);
  return ref;
}
const dirtyEditors=new Set();
function useDraftGuard(dirty,label){
  React.useLayoutEffect(()=>{
    if(!dirty)return;
    const warn=e=>{e.preventDefault();e.returnValue='';};
    dirtyEditors.add(warn);
    window.addEventListener('beforeunload',warn);
    return ()=>{dirtyEditors.delete(warn);window.removeEventListener('beforeunload',warn);};
  },[!!dirty]);
  return ()=>!dirty||window.confirm('Discard unsaved '+label+' changes?');
}
function useEditorClose(value,label,onClose,extra=false){
  const snapshot=JSON.stringify(value),original=useRef(snapshot);
  const allow=useDraftGuard(extra||original.current!==snapshot,label);
  return ()=>{if(allow())onClose();};
}
function Modal({ children, onClose, width = 600, maxH = '90vh', flex = false, height, contentClassName }) {
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      onClick: onClose,
      style: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px',
        boxSizing: 'border-box',
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: (e) => e.stopPropagation(),
        className:contentClassName,
        style: {
          background: C.su,
          border: `1px solid ${C.bo}`,
          borderRadius: 10,
          width,
          maxWidth: '100%',
          height,
          maxHeight: '100%',
          overflow: flex ? 'hidden' : 'auto',
          display: flex ? 'flex' : 'block',
          flexDirection: flex ? 'column' : undefined,
          fontFamily: MO,
        },
      },
      children
    )
  );
}
/**
 * TimePicker — 12h AM/PM time input with dropdown clock picker.
 * Accepts and emits values in HH:MM 24h format for storage.
 * @param {string} value - Current time value in HH:MM format.
 * @param {Function} onChange - Callback with new HH:MM value on change.
 */
function TimePicker({ value, onChange, ariaLabel, disabled=false }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef();
  const popRef = useRef();
  const parse = (v) => {
    const [h, m] = (v || '00:00').split(':').map(Number);
    const hh = isNaN(h) ? 0 : h,
      mm = isNaN(m) ? 0 : m;
    const ap = hh >= 12 ? 'PM' : 'AM',
      h12 = hh % 12 === 0 ? 12 : hh % 12;
    return { h12, mm, ap };
  };
  const toVal = (h12, mm, ap) => {
    let hh = h12 % 12;
    if (ap === 'PM') hh += 12;
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  };
  const { h12, mm, ap } = parse(value);
  useEffect(() => {
    const handler = (e) => {
      if (
        popRef.current &&
        !popRef.current.contains(e.target) &&
        btnRef.current &&
        !btnRef.current.contains(e.target)
      )
        setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);
  const handleOpen = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const popH = 320,
        popW = 210;
      const spaceBelow = window.innerHeight - r.bottom - 8;
      const spaceAbove = r.top - 8;
      const top =
        spaceBelow >= popH
          ? r.bottom + 4
          : spaceAbove >= popH
            ? r.top - popH - 4
            : Math.max(8, window.innerHeight - popH - 8);
      const left = Math.min(r.left, window.innerWidth - popW - 8);
      setPos({ top, left });
    }
    setOpen(!open);
  };
  const set = (newH12, newMm, newAp) => onChange(toVal(newH12, newMm, newAp));
  const inp = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '5px 7px',
    outline: 'none',
  };
  const popup =
    open &&
    ReactDOM.createPortal(
      /*#__PURE__*/ React.createElement(
        'div',
        {
          ref: popRef,
          style: {
            position: 'fixed',
            top: pos.top,
            left: pos.left,
            zIndex: 10000,
            background: '#1a1d26',
            border: '1px solid ' + C.or + '88',
            borderRadius: 8,
            padding: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,.7)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            minWidth: 180,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 2, marginBottom: 2 } },
          'SELECT TIME'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'HOUR'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: h,
                  onClick: () => set(h, mm, ap),
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    width: 32,
                    height: 26,
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (h12 === h ? C.or : C.bo),
                    background: h12 === h ? C.or + '33' : C.ca,
                    color: h12 === h ? C.or : C.tx,
                  },
                },
                h
              )
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'MINUTE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4 } },
            [0, 15, 30, 45].map((m) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: m,
                  onClick: () => set(h12, m, ap),
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    flex: 1,
                    height: 26,
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (mm === m ? C.or : C.bo),
                    background: mm === m ? C.or + '33' : C.ca,
                    color: mm === m ? C.or : C.tx,
                  },
                },
                String(m).padStart(2, '0')
              )
            )
          ),
          /*#__PURE__*/ React.createElement('input', {
            type: 'number',
            min: 0,
            max: 59,
            value: mm,
            onChange: (e) => set(h12, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)), ap),
            style: { ...inp, width: '100%', boxSizing: 'border-box', marginTop: 5, fontSize: 11 },
            placeholder: 'Custom minute (0\u201359)',
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'AM / PM'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6 } },
            ['AM', 'PM'].map((a) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: a,
                  onClick: () => set(h12, mm, a),
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 12,
                    fontWeight: 'bold',
                    height: 28,
                    borderRadius: 5,
                    cursor: 'pointer',
                    border: '1px solid ' + (ap === a ? C.or : C.bo),
                    background: ap === a ? C.or + '33' : C.ca,
                    color: ap === a ? C.or : C.tx,
                  },
                },
                a
              )
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => setOpen(false),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 0',
              background: C.or,
              color: '#000',
              border: 'none',
              borderRadius: 5,
              cursor: 'pointer',
              fontWeight: 'bold',
              marginTop: 2,
            },
          },
          'Done'
        )
      ),
      document.body
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { position: 'relative', display: 'flex', alignItems: 'center', gap: 4 } },
    /*#__PURE__*/ React.createElement('input', {
      type: 'text',
      value: value || '',
      placeholder: 'HH:MM',
      'aria-label':ariaLabel,
      readOnly:disabled||!onChange,
      onChange: (e) => onChange?.(e.target.value),
      style: { ...inp, width: 70, boxSizing: 'border-box' },
    }),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        ref: btnRef,
        disabled:disabled||!onChange,
        title:ariaLabel,
        'aria-label':ariaLabel,
        onClick: handleOpen,
        style: {
          width: 24,
          height: 28,
          background: open ? C.or + '22' : C.ca,
          border: '1px solid ' + (open ? C.or : C.bo),
          borderRadius: 5,
          color: open ? C.or : C.mu,
          cursor: 'pointer',
          fontSize: 12,
          padding: 0,
          flexShrink: 0,
        },
      },
      '\uD83D\uDD50'
    ),
    popup
  );
}
/**
 * HireCard — compact agent card for the training roster list.
 * Shows name, phase, and shift; highlights when selected.
 * @param {Object} hire - Agent object.
 * @param {boolean} selected - True if this card is currently selected.
 * @param {Function} onSelect - Called when card is clicked to select.
 * @param {Function} onSelectTraining - Called to open agent detail view.
 */
function HireCard({ hire, selected, onSelect, onSelectTraining }) {
  const hcOutline = trainingOutlineFor(hire);
  const totalDays = hcOutline.length;
  const comp = countCompletedDays(hire, hcOutline);
  const dayPct = Math.round((comp / Math.max(totalDays, 1)) * 100);
  const mockGoal = hire.mockCallsGoal || 15;
  const mockLen = mockCallsDoneCount(hire);
  const mockPct = Math.min(100, Math.round((mockLen / mockGoal) * 100));
  const bLen = (hire.buddyCalls || []).length;
  const bGoal = hire.buddyCallsGoal || 25;
  const bPct = Math.min(100, Math.round((bLen / bGoal) * 100));
  const complete = hire.trainingEval && hire.trainingEval.signedOff; // Current phase progress for bar
  const curPhasePct = complete
    ? 100
    : comp < totalDays
      ? dayPct
      : mockLen < mockGoal
        ? mockPct
        : bLen < bGoal
          ? bPct
          : 100;
  const barColor = curPhasePct >= 100 ? C.gr : comp < totalDays ? C.or : mockLen < mockGoal ? C.bl : C.pu;
  const dayQuizPcts = hcOutline
    .map((td) => {
      const d = hire.days[td.id];
      const c = parseFloat(d && d.quizCorrect),
        t = parseFloat(d && d.quizTotal);
      return (!c && c !== 0) || !t || t === 0 ? null : Math.round((c / t) * 100);
    })
    .filter((s) => s != null);
  const avgQuiz =
    dayQuizPcts.length > 0 ? Math.round(dayQuizPcts.reduce((a, b) => a + b, 0) / dayQuizPcts.length) : null;
  const fqPct =
    hire.finalQuizCorrect != null && hire.finalQuizTotal != null && hire.finalQuizTotal > 0
      ? Math.round((hire.finalQuizCorrect / hire.finalQuizTotal) * 100)
      : null;
  const mu10 = { fontFamily: MO, fontSize: 10, color: C.mu }; // Penmac helpers
  const isPenmac = hire.hireType === 'penmac';
  const isInEval = isPenmac && !hire.penmacGraduatedDate;
  const evalDays =
    isPenmac && hire.penmacHireDate
      ? Math.max(0, Math.round((Date.now() - new Date(hire.penmacHireDate + 'T12:00:00')) / 86400000))
      : 0;
  const eligHours = hire.penmacEligibleHours || 480;
  const elapsedHours = hire.penmacHireDate
    ? Math.round((Date.now() - new Date(hire.penmacHireDate + 'T12:00:00')) / 3600000)
    : 0;
  const hoursLeft = Math.max(0, eligHours - elapsedHours);
  const daysLeft = Math.floor(hoursLeft / 24);
  const hrsLeft = hoursLeft % 24;
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      onClick: () => onSelect(hire.id),
      style: {
        background: selected ? '#1c1f2b' : C.ca,
        border: `2px solid ${selected ? C.or : isPenmac ? C.or + '88' : C.bo}`,
        borderRadius: 10,
        padding: 14,
        cursor: 'pointer',
        transition: 'all .15s',
        flex: '1 1 190px',
        maxWidth: 280,
      },
    },
    isInEval &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: C.or + '18',
            border: '1px solid ' + C.or + '44',
            borderRadius: 5,
            padding: '3px 8px',
            marginBottom: 6,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 1 } },
          '\uD83D\uDCCB EVALUATION PERIOD'
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 9, color: C.or, fontWeight: 'bold' } },
          'Day ',
          evalDays
        )
      ),
    isPenmac &&
      !isInEval &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.gr, marginBottom: 4 } },
        '\u2713 Penmac \u2014 Graduated to Standard'
      ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 4,
          gap: 6,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 14, fontWeight: 'bold', color: C.tx } },
        hire.name
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        {
          style: {
            fontFamily: MO,
            fontSize: 9,
            padding: '2px 7px',
            borderRadius: 3,
            border: `1px solid ${hire.status === 'active' ? C.gr : hire.status === 'trainee' ? C.yl : C.mu}44`,
            color: hire.status === 'active' ? C.gr : hire.status === 'trainee' ? C.yl : C.mu,
            flexShrink: 0,
          },
        },
        hire.status
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 6,
          gap: 6,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
          'Started ',
          fmtShortDate(hire.startDate)
        ),
        hire.discProfile &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.pu, marginTop: 1 } },
            'DISC: ',
            hire.discProfile
          )
      ),
      fqPct != null &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { textAlign: 'right', flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 8, color: C.or, letterSpacing: 1 } },
            '\uD83C\uDFC1 FINAL QUIZ'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 12,
                fontWeight: 'bold',
                color: fqPct >= 90 ? C.gr : fqPct >= 75 ? C.yl : C.rd,
              },
            },
            fqPct,
            '%'
          )
        )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 10, color: C.or, marginBottom: 6 } },
      phaseLabel(hire)
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { height: 4, background: C.bo, borderRadius: 2, marginBottom: 8 } },
      /*#__PURE__*/ React.createElement('div', {
        style: {
          height: '100%',
          width: `${curPhasePct}%`,
          background: barColor,
          borderRadius: 2,
          transition: 'width .4s',
        },
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: mu10 },
        'Training Days: ',
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { color: comp >= totalDays ? C.gr : C.tx, fontWeight: 'bold' } },
          comp,
          '/',
          totalDays
        ),
        comp >= totalDays &&
          /*#__PURE__*/ React.createElement('span', { style: { color: C.gr } }, ' \u2713')
      ),
      comp >= totalDays &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: mu10 },
          'Mock Calls: ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: mockLen >= mockGoal ? C.gr : C.tx, fontWeight: 'bold' } },
            mockLen,
            '/',
            mockGoal
          ),
          mockLen >= mockGoal &&
            /*#__PURE__*/ React.createElement('span', { style: { color: C.gr } }, ' \u2713')
        ),
      mockLen >= mockGoal &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: mu10 },
          'Buddy Calls: ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: bLen >= bGoal ? C.gr : C.tx, fontWeight: 'bold' } },
            bLen,
            '/',
            bGoal
          ),
          bLen >= bGoal && /*#__PURE__*/ React.createElement('span', { style: { color: C.gr } }, ' \u2713')
        ),
      avgQuiz != null &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: mu10 },
          'Avg Quiz: ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: avgQuiz >= 90 ? C.gr : avgQuiz >= 75 ? C.yl : C.rd, fontWeight: 'bold' } },
            avgQuiz,
            '%'
          )
        ),
      isPenmac &&
        hoursLeft > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { ...mu10, marginTop: 4, paddingTop: 4, borderTop: '1px solid ' + C.bo + '66' } },
          'DMP Eligible: ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: C.yl, fontWeight: 'bold' } },
            daysLeft,
            'd ',
            hrsLeft,
            'h'
          )
        ),
      isPenmac &&
        hoursLeft === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...mu10,
              marginTop: 4,
              paddingTop: 4,
              borderTop: '1px solid ' + C.gr + '66',
              color: C.gr,
            },
          },
          '\u2713 DMP Eligible Now'
        )
    )
  );
}
/**
 * AddForm — new agent entry form for the training roster.
 * Collects name, start date, supervisor, and DISC profile.
 * @param {boolean} isAlumni - If true, adds as a graduated (alumni) agent.
 * @param {Function} onSave - Called with validated agent data on submit.
 * @param {Function} onCancel - Called when the form is dismissed.
 */
const AddForm = ({
  isAlumni,
  onSave,
  onCancel,
  name,
  setName,
  start,
  setStart,
  sup,
  setSup,
  disc,
  setDisc,
}) => {
  const inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '6px 10px',
    color: C.tx,
    outline: 'none',
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        background: C.su,
        border: '1px solid ' + (isAlumni ? C.bl : C.pu),
        borderRadius: 8,
        padding: 14,
        marginBottom: 16,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          fontFamily: MO,
          fontSize: 10,
          color: isAlumni ? C.bl : C.pu,
          letterSpacing: 2,
          marginBottom: 10,
        },
      },
      isAlumni ? 'ADD PAST TRAINEE' : 'ADD CURRENT TRAINEE'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
      /*#__PURE__*/ React.createElement('input', {
        autoFocus: true,
        value: name,
        onChange: (e) => setName(e.target.value),
        onKeyDown: (e) => e.key === 'Enter' && onSave(),
        placeholder: 'Full name\u2026',
        style: { ...inpS, flex: '2 1 140px' },
      }),
      /*#__PURE__*/ React.createElement('input', {
        type: 'date',
        value: start,
        onChange: (e) => setStart(e.target.value),
        style: { ...inpS, flex: '1 1 120px', colorScheme: 'dark' },
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
      /*#__PURE__*/ React.createElement('input', {
        value: sup,
        onChange: (e) => setSup(e.target.value),
        placeholder: 'Supervisor name\u2026',
        style: { ...inpS, flex: '2 1 140px' },
      }),
      /*#__PURE__*/ React.createElement('input', {
        value: disc,
        onChange: (e) => setDisc(e.target.value),
        placeholder: 'DISC profile\u2026',
        style: { ...inpS, flex: '1 1 80px' },
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8 } },
      /*#__PURE__*/ React.createElement(
        OBtn,
        { onClick: onSave, disabled: !name.trim(), style: { background: isAlumni ? C.bl : undefined } },
        isAlumni ? 'Add to Alumni' : 'Add Trainee'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onCancel }, 'Cancel')
    )
  );
};

// ── Critical Thinking Components ─────────────────────────────────────────────

// Clipboard fallback stays local; no HTML interpolation and no false success indicator.
function showManualClipboard(text) {
  // Replace a previous fallback rather than stack multiple copies of the same report.
  const old=document.querySelector('dialog.dps-manual-clipboard');if(old){if(old.open)old.close();old.remove();}
  const previous=document.activeElement,dialog=document.createElement('dialog');
  dialog.className='dps-manual-clipboard';dialog.setAttribute('aria-label','Copy text manually');
  const title=document.createElement('h3');title.textContent='Copy text manually';
  const note=document.createElement('p');note.textContent='Clipboard access is unavailable. Select the text and press Ctrl+C (or your device copy command).';
  const area=document.createElement('textarea');area.readOnly=true;area.value=String(text);area.rows=10;area.setAttribute('aria-label','Text to copy');
  const close=document.createElement('button');close.type='button';close.textContent='Close';close.onclick=()=>dialog.close();
  dialog.append(title,note,area,close);document.body.appendChild(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();previous?.focus?.();},{once:true});try{dialog.showModal();}catch(error){dialog.setAttribute('open','');}area.focus();area.select();
}
async function clipboardWriteOrSelect(text) {
  try {await navigator.clipboard.writeText(text);return true;}
  catch(error){showManualClipboard(text);return false;}
}
