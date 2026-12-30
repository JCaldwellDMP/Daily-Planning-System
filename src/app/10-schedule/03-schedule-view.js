/**
 * ScheduleTab — visual 15-minute schedule grid for the current day.
 * Renders time blocks, allows block editing via BlockEditor, and shows
 * coverage alerts for the agent roster.
 * @param {Object} timeBlocks - Map of time slot labels to scheduled task arrays.
 * @param {Function} getTaskPriority - Reads the current priority of a task linked to a block.
 * @param {Object[]} agents - Agent roster for coverage checking.
 * @param {boolean} isCompact - Compact layout mode flag.
 * @param {string} date - Current date string (YYYY-MM-DD).
 */
/**
 * Plan independent lanes for logged timer intervals, using actual durations (including sub-minute
 * precision) and union coverage when several other sessions overlap the same session.
 */
function scheduleTimerLanes(logs) {
  const parse=value=>{
    if(typeof value!=='string')return null;
    const m=value.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if(!m)return null;
    let h=Number(m[1]),minutes=Number(m[2]);
    if(minutes>59||h>23||(m[3]&&(h<1||h>12)))return null;
    if(m[3])h=h%12+(m[3].toUpperCase()==='PM'?12:0);
    return h*60+minutes;
  };
  const intervals=(logs||[]).flatMap((log,index)=>{
    let start=parse(log.startTime);
    if(start===null)return [];
    if(Number.isFinite(log.startedAt)){
      const at=new Date(log.startedAt);
      if(Number.isFinite(at.getTime())&&Math.floor(start)===at.getHours()*60+at.getMinutes())start+=at.getSeconds()/60+at.getMilliseconds()/60000;
    }
    const duration=Number.isFinite(log.elapsedMs)?log.elapsedMs/60000:Number(log.duration);
    if(!Number.isFinite(duration)||duration<=0)return [];
    return [{log,index,start,end:start+duration,duration}];
  }).sort((a,b)=>a.start-b.start||a.end-b.end||a.index-b.index);
  const laneEnds=[];
  return intervals.map(current=>{
    let lane=laneEnds.findIndex(end=>end<=current.start);
    if(lane<0)lane=laneEnds.length;
    laneEnds[lane]=current.end;
    const intersections=intervals.filter(x=>x.index!==current.index&&x.start<current.end&&x.end>current.start)
      .map(x=>({log:x.log,start:Math.max(x.start,current.start),end:Math.min(x.end,current.end)}));
    let overlap=0,mergedEnd=-Infinity;
    for(const piece of intersections.sort((a,b)=>a.start-b.start)){
      overlap+=Math.max(0,piece.end-Math.max(piece.start,mergedEnd));mergedEnd=Math.max(mergedEnd,piece.end);
    }
    return {...current,lane,overlap,intersections};
  });
}
function scheduleTimerDuration(minutes) {
  const seconds=Math.round(minutes*60),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
  return (h?h+'h ':'')+(m?m+'m ':'')+(s||!h&&!m?s+'s':'');
}
function ScheduleTab({
  timeBlocks,
  tasks,
  blockTaskOptions,
  getScheduledTaskState,
  done,
  dismissed = [],
  timerLogs,
  timerDefs = [],
  onOpenTimerLog,
  deferred = {},
  agents = [],
  blockDefaults,
  onSaveDefaults,
  onUpdateTime,
  isCompact,
  date,
  features = {},
  editSlot,
  setEditSlot,
  headerRef,
}) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [compactSidebarOpen, setCompactSidebarOpen] = useState(false);
  const [nowMin, setNowMin] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });
  const [nowLabel, setNowLabel] = useState(() =>
    new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
  const slotRefs = useRef({});
  const [overlays, setOverlays] = useState([]);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const dragState = useRef(null);
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      setNowMin(n.getHours() * 60 + n.getMinutes());
      setNowLabel(n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
    };
    const ms = 60000 - (Date.now() % 60000);
    let iv;
    const to = setTimeout(() => {
      tick();
      iv = setInterval(tick, 60000);
    }, ms);
    return () => {
      clearTimeout(to);
      clearInterval(iv);
    };
  }, []);
  const deferredTaskIds = new Set(Object.keys(deferred).map(String));
  const timerColor = (type) => {
    const d = timerDefs.find((x) => x.logType === type);
    if (d) return timerDefColor(d);
    return type === 'Away'
      ? C.rd
      : type === 'Training'
        ? C.pu
        : type === 'Watching'
          ? C.bl
          : type === 'Pull Calls'
            ? C.yl
            : C.mu;
  };
  const legendDefs = timerDefs.filter((d) =>
    timerVisibleOn(
      d,
      date,
      (timerLogs || []).some((r) => r.type === d.logType)
    )
  );
  useLayoutEffect(()=>{
    const measure=()=>{
      const out=[];
      for(const interval of scheduleTimerLanes(timerLogs)){
        const {start:ls,end:le,log,index}=interval;
        let fi=-1,la=-1;
        SCHEDULE_GRID_SLOTS.forEach((slot,i)=>{const sm=slotToMin(slot);if(ls<sm+15&&le>sm){if(fi<0)fi=i;la=i;}});
        if(fi<0)continue;
        const first=slotRefs.current[SCHEDULE_GRID_SLOTS[fi]],last=slotRefs.current[SCHEDULE_GRID_SLOTS[la]];
        if(!first||!last)continue;
        const fsm=slotToMin(SCHEDULE_GRID_SLOTS[fi]),lsm=slotToMin(SCHEDULE_GRID_SLOTS[la]);
        const top=first.offsetTop+Math.max(0,(ls-fsm)/15)*first.offsetHeight;
        const bottom=last.offsetTop+Math.min(1,(le-lsm)/15)*last.offsetHeight;
        const height=Math.max(3,bottom-top);
        // Tiny neighboring sessions can touch visually even without a time overlap.
        let lane=interval.lane;while(out.some(o=>o.lane===lane&&o.top+o.height>top&&o.top<top+height))lane++;
        const def=timerDefs.find(d=>d.id===log.timerId)||timerDefs.find(d=>d.logType===log.type);
        const label=def?.label||log.type||'Timer',col=def?timerDefColor(def):timerColor(log.type);
        const details=label+' · '+(log.startTime||'')+'–'+(log.endTime||'')+' · '+scheduleTimerDuration(interval.duration)
          +(interval.overlap>0?' · Overlap '+scheduleTimerDuration(interval.overlap)+': '+interval.intersections.map(x=>(timerDefs.find(d=>d.id===x.log.timerId||d.logType===x.log.type)?.label||x.log.type)+' '+scheduleTimerDuration(x.end-x.start)).join(', '):' · No overlap');
        out.push({col,top,height,key:index,lane,details,id:log.id,overlap:interval.overlap});
      }
      setOverlays(out);
    };
    measure();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
    if(observer)Object.values(slotRefs.current).filter(Boolean).forEach(el=>observer.observe(el));
    window.addEventListener('resize',measure);
    return ()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
  },[timerLogs,timerDefs,timeBlocks]);
  const timerGutter=features.timers===false?0:overlays.reduce((width,o)=>Math.max(width,(o.lane+1)*9),0);
  const removeSlotItem = (slot, idx, e) => {
    e.stopPropagation();
    const cur = slotArr(timeBlocks[slot]),
      nb = { ...timeBlocks },
      next = cur.filter((_, i) => i !== idx);
    nb[slot] = next.length > 0 ? next : undefined;
    onUpdateTime(nb);
  };
  const doneSet = new Set((done || []).map(String));
  const dismissedSet = new Set((dismissed || []).map(String));
  const deferredSet = new Set(Object.keys(deferred || {}).map(String));
  const scheduledIds = new Set(
    Object.values(timeBlocks)
      .flatMap((v) => slotArr(v).map((i) => i.itemId))
      .filter(isTaskId)
  );
  const scheduledTaskStates = new Map([...scheduledIds].map((id) => [String(id), getScheduledTaskState(id)]));
  const visible = tasks.filter(
    (t) => !doneSet.has(String(t.id)) && !dismissedSet.has(String(t.id)) && !deferredSet.has(String(t.id))
  );
  const unscheduled = visible.filter((t) => !scheduledIds.has(t.id)).sort(priSort);
  const scheduledSB = visible.filter((t) => scheduledIds.has(t.id)).sort(priSort);
  const sidebarTasks = [...unscheduled, ...scheduledSB];
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { position: 'relative' } },
    /*#__PURE__*/ React.createElement(
      'h2',
      { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: '0 0 6px' } },
      'Time Block Your Day'
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 13, color: C.mu, margin: '0 0 14px' } },
      'Click any slot to assign tasks. Multiple items per slot supported.'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 10,
          justifyContent: 'space-between',
          marginBottom: 12,
          flexWrap: 'wrap',
        },
      },
      sidebarTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            className: 'dps-wide-schedule-toggle',
            onClick: () => setShowSidebar((p) => !p),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 12px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + (showSidebar ? C.or : C.bo),
              background: showSidebar ? C.or + '22' : C.ca,
              color: showSidebar ? C.or : C.mu,
            },
          },
          showSidebar ? 'Hide Tasks ▸' : 'Show Tasks ◂'
        ),
      sidebarTasks.length > 0 && React.createElement('button', {
        type: 'button', className: 'dps-auto-schedule-toggle', style: snapshotButtonStyle,
        'aria-expanded': compactSidebarOpen, onClick: () => setCompactSidebarOpen((open) => !open),
      }, compactSidebarOpen ? 'Hide Tasks' : 'Show Tasks')
    ),
    features.deptCoverage !== false &&
      /*#__PURE__*/ React.createElement(CoverageAlertPanel, { agents: agents, date: date, nowMin }),
    features.timers !== false &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            marginBottom: 8,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
            padding: '4px 12px',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 12, flexWrap: 'wrap' } },
          legendDefs
            .map((d) => ({ c: timerDefColor(d), l: d.label }))
            .map((x) =>
              /*#__PURE__*/ React.createElement(
                'span',
                { key: x.l, style: { display: 'flex', alignItems: 'center', gap: 5 } },
                /*#__PURE__*/ React.createElement('span', {
                  style: {
                    width: 3,
                    height: 14,
                    background: x.c,
                    borderRadius: 2,
                    display: 'inline-block',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: x.c } },
                  x.l
                )
              )
            )
        )
      ),
    editSlot &&
      /*#__PURE__*/ React.createElement('div', {
        onClick: () => setEditSlot(null),
        style: { position: 'fixed', inset: 0, zIndex: 499 },
      }),
    /*#__PURE__*/ React.createElement(
      'div',
      { className: 'dps-schedule-grid', style: { display: 'flex', gap: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { className: 'dps-schedule-main', style: { flex: 1, minWidth: 0 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { position: 'relative' } },
          SCHEDULE_GRID_SLOTS.map((slot) => {
            const m = slotToMin(slot),
              isCurrentSlot = nowMin >= m && nowMin < m + 15;
            const measuredSlotH = (slotRefs.current[slot] && slotRefs.current[slot].offsetHeight) || 40;
            const nowOffset = isCurrentSlot ? Math.round(((nowMin - m) / 15) * measuredSlotH) : null;
            const slotItems = slotArr(timeBlocks[slot]);
            const isEditing = editSlot === slot,
              hasItems = slotItems.length > 0;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: slot,
                'data-dps-schedule-minute':m,
                ref: (el) => {
                  slotRefs.current[slot] = el;
                },
                style: {
                  position: 'relative',
                  minHeight: 40,
                  borderTop: '1px solid ' + C.bo + '66',
                  background: C.bg,
                },
              },
              isCurrentSlot &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: nowOffset,
                      height: 1,
                      background: '#22d3ee',
                      zIndex: 3,
                      pointerEvents: 'none',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        position: 'absolute',
                        right: 6,
                        top: -9,
                        fontFamily: MO,
                        fontSize: 9,
                        color: '#22d3ee',
                        background: C.bg,
                        padding: '0 4px',
                        lineHeight: '16px',
                        whiteSpace: 'nowrap',
                      },
                    },
                    nowLabel
                  )
                ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    position: 'absolute',
                    top: -9,
                    left: Math.max(8,timerGutter+3),
                    fontFamily: MO,
                    fontSize: 10,
                    color: C.mu,
                    background: C.bg,
                    padding: '0 4px',
                    lineHeight: '18px',
                    zIndex: 2,
                    whiteSpace: 'nowrap',
                  },
                },
                slot
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    marginLeft: 78+Math.max(0,timerGutter-6),
                    paddingTop: 4,
                    paddingBottom: 4,
                    minHeight: 36,
                    paddingRight: 4,
                  },
                },
                hasItems
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
                      slotItems.map((item, idx) => {
                        const isItemDeferred = item.itemId && deferredTaskIds.has(String(item.itemId));
                        const taskState = scheduledTaskStates.get(String(item.itemId));
                        const isDone = taskState?.done;
                        const crossedOut = isItemDeferred || isDone;
                        const priority = taskState?.priority;
                        const priorityColor = Object.hasOwn(PD, priority) ? PD[priority] : null;
                        const itemKey = slot + '-' + idx;
                        const isHov = hoveredItem === itemKey;
                        const isDragTarget = dragOver && dragOver.slot === slot && dragOver.idx === idx;
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: idx,
                            title: priorityColor ? priority + ' priority' : undefined,
                            draggable: !isItemDeferred,
                            onMouseEnter: () => setHoveredItem(itemKey),
                            onMouseLeave: () => setHoveredItem(null),
                            onDragStart: (e) => {
                              dragState.current = { slot, idx };
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', '');
                            },
                            onDragOver: (e) => {
                              e.preventDefault();
                              if (!dragState.current || dragState.current.slot !== slot) return;
                              setDragOver({ slot, idx });
                            },
                            onDrop: (e) => {
                              e.preventDefault();
                              if (!dragState.current || dragState.current.slot !== slot) return;
                              const { idx: fi } = dragState.current;
                              if (fi === idx) return;
                              const cur = slotArr(timeBlocks[slot]);
                              const next = [...cur];
                              const [moved] = next.splice(fi, 1);
                              next.splice(idx, 0, moved);
                              onUpdateTime({ ...timeBlocks, [slot]: next });
                              dragState.current = null;
                              setDragOver(null);
                            },
                            onDragEnd: () => {
                              dragState.current = null;
                              setDragOver(null);
                            },
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '4px 8px',
                              background: priorityColor ? priorityColor + '2b' : (isDragTarget || isEditing ? C.su : C.ca),
                              border: isDragTarget
                                ? '1px solid ' + C.or + '66'
                                : isEditing
                                  ? '1px solid ' + C.or + '44'
                                  : '1px solid transparent',
                              borderRadius: 4,
                              opacity: isItemDeferred ? 0.35 : isDone ? 0.65 : 1,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 13,
                                color: C.mu,
                                cursor: 'grab',
                                flexShrink: 0,
                                opacity: isHov && !isItemDeferred ? 1 : 0,
                                transition: 'opacity .12s',
                                userSelect: 'none',
                                padding: '0 2px',
                              },
                            },
                            '\u283F'
                          ),
                          isItemDeferred &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                title: 'Deferred',
                                style: {
                                  fontFamily: MO,
                                  fontSize: 8,
                                  color: C.bl,
                                  border: '1px solid ' + C.bl + '44',
                                  borderRadius: 2,
                                  padding: '0 3px',
                                  flexShrink: 0,
                                },
                              },
                              'defer'
                            ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              onClick: () => setEditSlot(slot),
                              style: {
                                fontFamily: MO,
                                fontSize: 12,
                                color: crossedOut ? C.mu : C.tx,
                                flex: 1,
                                cursor: 'pointer',
                                lineHeight: 1.4,
                                textDecoration: crossedOut ? 'line-through' : 'none',
                              },
                            },
                            item.text
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: (e) => removeSlotItem(slot, idx, e),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                lineHeight: 1,
                                padding: '2px 5px',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: 3,
                                color: C.mu,
                                cursor: 'pointer',
                                flexShrink: 0,
                                transition: 'all .15s',
                              },
                              onMouseEnter: (e) => {
                                e.currentTarget.style.color = C.rd;
                                e.currentTarget.style.borderColor = C.rd + '44';
                                e.currentTarget.style.background = '#2a1515';
                              },
                              onMouseLeave: (e) => {
                                e.currentTarget.style.color = C.mu;
                                e.currentTarget.style.borderColor = 'transparent';
                                e.currentTarget.style.background = 'transparent';
                              },
                            },
                            '\u2715'
                          )
                        );
                      }),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          onClick: () => setEditSlot(slot),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            color: C.or + '88',
                            cursor: 'pointer',
                            padding: '2px 8px',
                            lineHeight: 1.4,
                          },
                        },
                        '+ add more\u2026'
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 4, minHeight: 28 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          onClick: () => setEditSlot(slot),
                          style: {
                            fontFamily: MO,
                            fontSize: 12,
                            color: C.mu + '66',
                            padding: '5px 8px',
                            cursor: 'pointer',
                            flex: 1,
                            background: isEditing ? C.su : 'transparent',
                            border: isEditing ? '1px solid ' + C.or : '1px solid transparent',
                            borderRadius: 4,
                            minHeight: 28,
                            display: 'flex',
                            alignItems: 'center',
                          },
                        },
                        'click to add\u2026'
                      )
                    )
              )
            );
          }),
          features.timers !== false &&
            overlays.map((o) =>
              React.createElement('button',{
                key:o.key,type:'button','aria-label':o.details,title:o.details,
                'data-timer-lane':o.lane,'data-timer-overlap':o.overlap,'data-timer-session':o.id,
                onClick:e=>{e.stopPropagation();if(isTaskId(o.id))onOpenTimerLog?.(o.id);},
                style:{position:'absolute',left:o.lane*9,top:o.top,height:o.height,width:7,
                  background:o.col,border:'none',padding:0,boxShadow:'0 0 6px '+o.col+'88',
                  borderRadius:2,zIndex:4,cursor:isTaskId(o.id)&&onOpenTimerLog?'pointer':'default'},
              })
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              borderTop: '1px solid ' + C.bo + '66',
              position: 'relative',
              height: 18,
              marginBottom: 2,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                position: 'absolute',
                top: -9,
                left: 8,
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                background: C.bg,
                padding: '0 4px',
                lineHeight: '18px',
              },
            },
            SCHEDULE_GRID_END
          )
        )
      ),
      sidebarTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-schedule-tasks', 'data-wide-open': showSidebar, 'data-auto-open': compactSidebarOpen,
            role: 'region', 'aria-label': 'Schedule tasks', style: { width: 180, flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                letterSpacing: 2,
                marginBottom: 8,
                paddingBottom: 6,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            'TASKS'
          ),
          sidebarTasks.map((item) => {
            const sched = scheduledIds.has(item.id);
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: item.id,
                style: {
                  display: 'flex',
                  gap: 6,
                  alignItems: 'flex-start',
                  marginBottom: 5,
                  padding: '5px 8px',
                  borderRadius: 5,
                  background: sched ? '#1a1c22' : 'transparent',
                  border: sched ? '1px solid ' + C.bo : '1px solid transparent',
                  opacity: sched ? 0.5 : 1,
                },
              },
              sched
                ? /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.gr, flexShrink: 0, marginTop: 2, fontFamily: MO } },
                    '\u2713'
                  )
                : /*#__PURE__*/ React.createElement(Dot, { p: item.priority, size: 7 }),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    flex: 1,
                    lineHeight: 1.4,
                    color: sched ? C.mu : C.tx,
                    textDecoration: sched ? 'line-through' : 'none',
                  },
                },
                item.text
              )
            );
          }),
          scheduledIds.size > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  color: C.mu,
                  marginTop: 8,
                  paddingTop: 6,
                  borderTop: '1px solid ' + C.bo,
                },
              },
              scheduledIds.size,
              ' of ',
              sidebarTasks.length,
              ' scheduled'
            )
        )
    ),
    editSlot &&
      /*#__PURE__*/ React.createElement(BlockEditor, {
        key: editSlot,
        slot: editSlot,
        headerRef,
        timeBlocks: timeBlocks,
        allTasks: blockTaskOptions, date,
        blockDefaults: blockDefaults,
        onSaveDefaults: onSaveDefaults,
        onSave: onUpdateTime,
        onClose: () => setEditSlot(null),
      })
  );
}

