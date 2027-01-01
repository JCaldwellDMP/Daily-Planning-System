// ── Section 12: Schedule Tab ──
// Shows the daily schedule in 15-minute slots. The block editor links tasks to time slots, and coverage
// alerts use roster and absence data.

/**
 * Edits a time block in a scrollable panel anchored below the planner header.
 * Shows existing block contents, quick-add defaults, and tasks available to schedule.
 * @param {string} slot - Time slot label being edited (e.g. "8:00 AM").
 * @param {Object} timeBlocks - Full day timeBlocks map {slot: tasks[]}.
 * @param {Object[]} allTasks - All active tasks available to schedule.
 * @param {string[]} blockDefaults - Default task labels for quick-add.
 * @param {Function} onSaveDefaults - Persist updated block defaults.
 * @param {Function} onSave - Persist updated time block.
 * @param {Function} onClose - Modal close handler.
 * @param {Object} headerRef - Planner header element used to position the panel.
 */
function BlockEditor({ slot, timeBlocks, allTasks, date, blockDefaults, onSaveDefaults, onSave, onClose, headerRef }) {
  const slotIdx = ALL_TIME_SLOTS.indexOf(slot);
  const nextSlot = ALL_TIME_SLOTS[slotIdx + 1] || slot;
  const [startSlot, setStartSlot] = useState(slot);
  const [endSlot, setEndSlot] = useState(nextSlot);
  const [items, setItems] = useState(() =>
    slotArr(timeBlocks[slot]).map((entry) => {
      const item = typeof entry === 'string' ? { text: entry } : entry;
      return { item, text: item.text || '' };
    })
  );
  const [custom, setCustom] = useState('');
  const [saveError,setSaveError]=useState('');
  const [taskSearch,setTaskSearch]=useState('');
  const [taskScope,setTaskScope]=useState('all');
  const [selTaskId, setSelTaskId] = useState(null);
  const [flashId, setFlashId] = useState(null);
  const [showDefaultsEditor, setShowDefaultsEditor] = useState(false);
  const [top, setTop] = useState(12);
  useLayoutEffect(() => {
    const header = headerRef.current;
    const position = () => setTop(Math.max(12, Math.ceil(header.getBoundingClientRect().bottom) + 8));
    position();
    const observer = new ResizeObserver(position);
    observer.observe(header);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position);
    };
  }, [headerRef]);
  const triggerFlash = (id) => {
    setFlashId(null);
    setTimeout(() => setFlashId(id), 10);
  };
  const addItem = (text, itemId) => {
    const t = nz(text, custom).trim(),
      id = nz(itemId, selTaskId);
    if (!t) return;
    setItems((p) => isTaskId(id)&&p.some(row=>String(row.item.itemId)===String(id)) ? p : [...p, { item: { text: t, itemId: id }, text: t }]);
    setCustom('');
    setSelTaskId(null);
  };
  const pickDefault = (text) => {
    triggerFlash('default-' + text);
    addItem(text, null);
    if (text === 'Lunch') {
      const si = ALL_TIME_SLOTS.indexOf(startSlot);
      const lunchEnd = si >= 0 ? ALL_TIME_SLOTS[Math.min(si + 4, ALL_TIME_SLOTS.length - 1)] : null;
      if (lunchEnd) {
        setEndSlot(lunchEnd);
      }
    }
  };
  const pickTask = (task) => {
    triggerFlash(task.id);
    addItem(task.text, task.id);
  };
  const removeItem = (idx) => setItems((p) => p.filter((_, i) => i !== idx));
  const editItemTitle = (index, text) => setItems((current) => {
    const { itemId } = current[index].item;
    return current.map((draft, position) =>
      position === index || (isTaskId(itemId) && String(itemId) === String(draft.item.itemId))
        ? { ...draft, text }
        : draft
    );
  });
  const snapshot=JSON.stringify([startSlot,endSlot,items]),original=useRef(snapshot);
  const dirty=!!custom.trim()||snapshot!==original.current;
  const allow=useDraftGuard(dirty,'schedule block');
  // This portal leaves the planner header and backdrop clickable.
  React.useLayoutEffect(()=>{
    if(!dirty)return;
    const outside=e=>{
      if(e.target.closest('.dps-block-editor'))return;
      if(!allow()){e.preventDefault();e.stopPropagation();}
    };
    document.addEventListener('click',outside,true);
    return ()=>document.removeEventListener('click',outside,true);
  },[dirty,allow]);
  const canSave = !custom.trim()&&items.every(({ text }) => text.trim());
  const save = () => {
    if (!canSave) return;
    const si = ALL_TIME_SLOTS.indexOf(startSlot),
      ei = ALL_TIME_SLOTS.indexOf(endSlot);
    const nb = { ...timeBlocks };
    const renames = new Map();
    const val = items.length ? items.map(({ item, text }) => {
      const title = text.trim();
      if (isTaskId(item.itemId) && title !== item.text) renames.set(String(item.itemId), title);
      return { ...item, text: title };
    }) : undefined;
    if (si >= 0 && ei > si) {
      for (let i = si; i < ei; i++) nb[ALL_TIME_SLOTS[i]] = val;
    } else if (si >= 0) {
      nb[ALL_TIME_SLOTS[si]] = val;
    }
    if(onSave(nb, renames)!==false)onClose();else setSaveError('The schedule could not be saved. Review the current task links and retry. Your draft is retained.');
  };
  const clearAll = () => {
    if(!allow())return;
    const si = ALL_TIME_SLOTS.indexOf(startSlot),
      ei = ALL_TIME_SLOTS.indexOf(endSlot);
    const nb = { ...timeBlocks };
    if (si >= 0 && ei > si) {
      for (let i = si; i < ei; i++) nb[ALL_TIME_SLOTS[i]] = undefined;
    } else if (si >= 0) {
      nb[ALL_TIME_SLOTS[si]] = undefined;
    }
    if(onSave(nb)!==false)onClose();else setSaveError('The block could not be cleared. No successful change was reported; review and retry.');
  };
  const inpStyle = {
    fontFamily: MO,
    fontSize: 12,
    background: '#1a1d26',
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '7px 10px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  };
  const tagStyle = (active) => ({
    fontFamily: MO,
    fontSize: 11,
    padding: '5px 10px',
    borderRadius: 5,
    cursor: 'pointer',
    border: '1px solid ' + (active ? C.or : C.bo),
    background: active ? C.or + '22' : C.ca,
    color: active ? C.or : C.tx,
    transition: 'all .12s',
  });
  const scheduledIds = new Set(
    Object.values(timeBlocks)
      .flatMap((v) => slotArr(v).map((i) => i.itemId))
      .filter(Boolean)
  );
  const unscheduled = [...allTasks].filter((t) => !scheduledIds.has(t.id)).sort(priSort);
  const scheduled = [...allTasks].filter((t) => scheduledIds.has(t.id)).sort(priSort);
  const sortedTasks = [...unscheduled, ...scheduled].filter(t=>(taskScope==='all'||(taskScope==='day'?t.scheduleOptionDate===date:t.isMainTask))&&
    (t.text+' '+(t.scheduleSourceDate||'')).toLowerCase().includes(taskSearch.trim().toLowerCase()));
  return ReactDOM.createPortal(React.createElement(
    'div',
    {
      role: 'region',
      'aria-label': 'Block editor',
      className: 'dps-block-editor',
      onClick: (e) => e.stopPropagation(),
      style: {
        position: 'fixed',
        top,
        right: 'clamp(12px, 2vw, 24px)',
        width: 'min(50%, max(480px, 42%))',
        maxHeight: 'calc(100dvh - ' + (top + 12) + 'px)',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        background: '#1a1d26',
        border: '1px solid ' + C.or + '88',
        borderRadius: 10,
        zIndex: 500,
        boxShadow: '0 8px 32px rgba(0,0,0,.6)',
        fontFamily: MO,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '10px 14px',
          borderBottom: '1px solid ' + C.bo,
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: C.or, letterSpacing: 2 } },
        'BLOCK EDITOR'
      ),
      (!canSave||saveError)&&React.createElement('span',{role:'status',style:{color:C.yl,fontSize:11}},saveError|| (custom.trim()?'Add the typed activity or clear the input before saving.':'Enter a title for each activity.')),
      React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            disabled: !canSave,
            onClick: (e) => {
              flash(e);
              save();
            },
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '7px 12px',
              background: canSave ? C.or : C.bo,
              color: canSave ? '#000' : C.mu,
              border: 'none',
              borderRadius: 6,
              cursor: canSave ? 'pointer' : 'default',
              fontWeight: 'bold',
            },
          },
          'Save'
        ),
        slotArr(timeBlocks[startSlot]).length > 0 &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: clearAll,
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '7px 10px',
                background: 'transparent',
                color: C.rd,
                border: '1px solid ' + C.rd + '44',
                borderRadius: 6,
                cursor: 'pointer',
              },
            },
            'Clear All'
          ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: ()=>{if(allow())onClose();},
            'aria-label': 'Close block editor',
            style: {
              background: 'none',
              border: 'none',
              color: C.mu,
              cursor: 'pointer',
              fontSize: 14,
              padding: '0 2px',
            },
          },
          '\u2715'
        )
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 14, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' },
        role: 'region', 'aria-label': 'Block editor contents', tabIndex: 0 },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 115px), 1fr))',
          gap: 8, marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
            'START'
          ),
          /*#__PURE__*/ React.createElement(
            'select',
            {
              value: startSlot,
              onChange: (e) => {
                const v = e.target.value;
                setStartSlot(v);
                const si = ALL_TIME_SLOTS.indexOf(v),
                  ei = ALL_TIME_SLOTS.indexOf(endSlot);
                if (ei <= si) setEndSlot(ALL_TIME_SLOTS[Math.min(si + 1, ALL_TIME_SLOTS.length - 1)]);
              },
              style: inpStyle,
            },
            ALL_TIME_SLOTS.map((s) => /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s))
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
            'END'
          ),
          /*#__PURE__*/ React.createElement(
            'select',
            { value: endSlot, onChange: (e) => setEndSlot(e.target.value), style: inpStyle },
            ALL_TIME_SLOTS.slice(ALL_TIME_SLOTS.indexOf(startSlot) + 1).map((s) =>
              /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s)
            )
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
          'CUSTOM'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6 } },
          /*#__PURE__*/ React.createElement('input', {
            value: custom,
            onChange: (e) => {
              setCustom(e.target.value);
              setSelTaskId(null);
            },
            onKeyDown: (e) => submitRapidEntry(e,()=>addItem()),
            placeholder: 'Type custom and press Enter or +',
            style: {
              flex: 1,
              minWidth: 0,
              fontFamily: MO,
              fontSize: 12,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '7px 8px',
              outline: 'none',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: e=>{addItem();e.currentTarget.parentElement.querySelector('input')?.focus();},
              disabled: !custom.trim(),
              style: {
                fontFamily: MO,
                fontSize: 13,
                padding: '7px 10px',
                background: custom.trim() ? C.or : C.mu,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: custom.trim() ? 'pointer' : 'default',
                fontWeight: 'bold',
                flexShrink: 0,
              },
            },
            '+'
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2 } },
            'DEFAULTS'
          ),
          onSaveDefaults &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setShowDefaultsEditor(true);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  padding: '1px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: C.mu,
                  cursor: 'pointer',
                  lineHeight: 1,
                },
              },
              '\u270E'
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
          (blockDefaults || DEFAULTS).map((d) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                key: d,
                onClick: () => pickDefault(d),
                className: flashId === 'default-' + d ? 'dps-flash' : '',
                style: tagStyle(!selTaskId && custom === d),
              },
              d
            )
          )
        )
      ),
      showDefaultsEditor &&
        onSaveDefaults &&
        /*#__PURE__*/ React.createElement(BlockDefaultsEditorModal, {
          current: blockDefaults || DEFAULTS,
          onSave: function (arr) {
            if(onSaveDefaults(arr)===false)return;
            setShowDefaultsEditor(false);
          },
          onClose: function () {
            setShowDefaultsEditor(false);
          },
        }),
      items.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 12 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 } },
            'IN THIS BLOCK'
          ),
          items.map(({ text, item }, i) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: i,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  marginBottom: 4,
                },
              },
              React.createElement('input', {
                type: 'text',
                'aria-label': items.length === 1 ? 'Block title' : 'Block title ' + (i + 1),
                placeholder: 'Block title',
                value: text,
                onChange: (event) => editItemTitle(i, event.target.value),
                style: { ...inpStyle, flex: 1, minWidth: 0, fontSize: 11, padding: '4px 6px' },
              }),
              React.createElement('label',{style:{fontSize:11,whiteSpace:'nowrap'}},React.createElement('input',{type:'checkbox',checked:!!item.timerDraftEnabled,onChange:e=>setItems(p=>p.map((row,j)=>j===i?{...row,item:{...row.item,timerDraftEnabled:e.target.checked,timerDraftEventId:row.item.timerDraftEventId||String(nid()),timerDraftCategory:row.item.timerDraftCategory||timerDraftDefaultDef()?.id}}:row))}),'Timer draft'),
              item.timerDraftEnabled&&React.createElement('select',{'aria-label':'Draft timer category',value:item.timerDraftCategory||'',onChange:e=>setItems(p=>p.map((row,j)=>j===i?{...row,item:{...row.item,timerDraftCategory:e.target.value}}:row))},...loadTimerDefs().filter(d=>!d.retiredDate).map(d=>React.createElement('option',{key:d.id,value:d.id},d.label))),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => removeItem(i),
                  style: {
                    background: 'none',
                    border: 'none',
                    color: C.mu,
                    cursor: 'pointer',
                    fontSize: 12,
                    flexShrink: 0,
                    padding: '0 2px',
                  },
                  onMouseEnter: (e) => (e.currentTarget.style.color = C.rd),
                  onMouseLeave: (e) => (e.currentTarget.style.color = C.mu),
                },
                '\u2715'
              )
            )
          )
        ),
      allTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 12 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 } },
            'ADD FROM TASKS'
          ),
          React.createElement('input',{style:inpStyle,placeholder:'Search active tasks', 'aria-label':'Search active schedule tasks',value:taskSearch,onChange:e=>setTaskSearch(e.target.value)}),
          React.createElement('select',{style:{...inpStyle,margin:'5px 0'},value:taskScope,'aria-label':'Schedule task scope',onChange:e=>setTaskScope(e.target.value)},
            React.createElement('option',{value:'all'},'All active dates'),React.createElement('option',{value:'day'},'Selected date'),React.createElement('option',{value:'master'},'Master tasks')),
          !sortedTasks.length&&React.createElement('div',{style:{color:C.mu,fontSize:11}},'No matching tasks.'),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              role: 'group',
              'aria-label': 'Tasks available for this block',
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              },
            },
            sortedTasks.map((task) => {
              const active = selTaskId === task.id,
                isSched = scheduledIds.has(task.id);
              const col = { High: C.rd, Medium: C.yl, Low: C.gr }[task.priority] || C.mu;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: task.id,
                  onClick: () => pickTask(task),
                  className: flashId === task.id ? 'dps-flash' : '',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    border: '1px solid ' + (active ? C.or : isSched ? C.bo + '88' : C.bo),
                    background: active ? C.or + '22' : isSched ? C.bg : C.ca,
                    color: active ? C.or : isSched ? C.mu : C.tx,
                    textAlign: 'left',
                    width: '100%',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6,
                    lineHeight: 1.4,
                    opacity: isSched ? 0.5 : 1,
                  },
                },
                /*#__PURE__*/ React.createElement('span', {
                  style: {
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: isSched ? C.mu : col,
                    flexShrink: 0,
                    marginTop: 4,
                    display: 'inline-block',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { flex: 1, wordBreak: 'break-word' } },
                  task.isMainTask && React.createElement('span', { style: { color: C.te, marginRight: 6 } }, 'Master'),
                  todoTaskTitle(task.text),
                  task.scheduleOptionDate!==date&&React.createElement('span',{style:{color:C.te,marginLeft:8}},task.scheduleOptionDate)
                ),
                isSched &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 8, color: C.mu, flexShrink: 0, marginTop: 3 } },
                    '\u2713'
                  )
              );
            })
          )
        )
    )
  ), document.body);
}

