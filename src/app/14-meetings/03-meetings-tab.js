function MeetingsTab({
  plannerState,
  plannerDate,
  meetings,
  initialMeetingId, initialTopicId,
  setMeetings,
  upcomingStandups,
  meetingTeams,
  setMeetingTeams,
  meetingRoster,
  meetingTypes,
  setMeetingTypes,
  agents,
  setSd,
  isCompact,
}) {
  const [selectedId, setSelectedId] = useState(initialMeetingId ?? null);
  const [showNew, setShowNew] = useState(false);
  const [showTeams, setShowTeams] = useState(false);
  const [showEmptyStandups, setShowEmptyStandups] = useState(false);
  const [newType, setNewType] = useState(meetingTypes[0] || '');
  const [newWhen, setNewWhen] = useState(() => toLocalDT(new Date()));
  const [newAttendees, setNewAttendees] = useState(EMPTY_ATTENDEE_SELECTION);
  const [newTitle, setNewTitle] = useState('');
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerType, setHeaderType] = useState('');
  const [headerWhen, setHeaderWhen] = useState('');
  const [headerAttendees, setHeaderAttendees] = useState(EMPTY_ATTENDEE_SELECTION);
  const [addingTopic, setAddingTopic] = useState(false);
  const [importDate,setImportDate] = useState(plannerDate);
  const [importKey,setImportKey] = useState('');
  const [importStatus,setImportStatus] = useState('');
  const [topicInp, setTopicInp] = useState('');
  const topicEntryRef=useRef(null);
  const [notesVal, setNotesVal] = useState('');
  const selected = meetings.find((m) => m.id === selectedId && !m.cancelled) || null;
  useEffect(() => {
    setEditingHeader(false);
    setAddingTopic(false);
    setTopicInp('');
    setImportDate(plannerDate); setImportKey(''); setImportStatus('');
    setNotesVal(selected ? selected.notes || '' : '');
  }, [selectedId]);
  const commitNotes = () => {
    if (selected) updateMeeting(selected.id, { notes: notesVal });
  };
  const importOptions = React.useMemo(()=>selected && isPlannerDate(importDate)
    ? meetingTodoImportOptions(plannerState,importDate,localISO()) : [],[plannerState,importDate,selectedId]);
  const importOption = importOptions.find(option=>option.key===importKey);
  const copyToMeeting = () => {
    if (!selected || !importOption) return;
    const next = importPlannerTaskToMeeting(selected,importOption);
    if(next===selected){setImportStatus('Already in this meeting.');return;}
    setMeetings(current=>current.map(m=>m.id===selected.id?importPlannerTaskToMeeting(m,importOption):m));
    setImportKey('');setImportStatus('Copied to meeting. Original To-Do unchanged.');
  };
  const linkMaster = () => {
    if(!selected||!importOption?.key.startsWith('group:'))return;
    const original=(selected.topics||[]).find(t=>t.plannerSourceKey===importOption.key&&!t.plannerSyncGroup);
    if(original&&!window.confirm('Link this existing topic to the live To-Do master? The original copied action items remain saved as a snapshot, while the linked view displays current To-Do items. Meeting notes stay unchanged.'))return;
    setMeetings(current=>current.map(m=>m.id===selected.id?linkPlannerMasterToMeeting(m,importOption):m));
    setImportStatus('Master linked. Changes in either view update the same To-Do tasks.');setImportKey('');
  };
  const ownerOptions = React.useMemo(() => {
    var roster = (agents || []).filter(
      (a) => (a.status === 'active' || a.status === 'trainee') && !a.specializedRole
    );
    var specialized = (agents || []).filter((a) => !!a.specializedRole && a.status !== 'inactive');
    var names = [...roster, ...specialized].map((a) => a.name).filter(Boolean);
    return [...new Set(names)].sort();
  }, [agents]);
  const meetingIds = new Set(meetings.map((meeting) => meeting.id));
  const now = Date.now();
  const sorted = [...meetings.filter((meeting) => !meeting.cancelled),
    ...upcomingStandups.filter((meeting) => !meetingIds.has(meeting.id))]
    .sort((a, b) => {
      const first = Date.parse(a.timestamp);
      const second = Date.parse(b.timestamp);
      return Number(second >= now) - Number(first >= now) || (first >= now ? first - second : second - first);
    });
  const openMeeting = (meeting) => {
    if (!meetingIds.has(meeting.id)) {
      setMeetings((current) => current.some((item) => item.id === meeting.id) ? current : [...current, meeting]);
    }
    setSelectedId(meeting.id);
  };
  const createMeeting = () => {
    const when = newWhen ? new Date(newWhen) : new Date();
    if (!Number.isFinite(when.getTime())) return;
    const standup = isStandupType(newType);
    var m = {
      id: nid(),
      timestamp: when.toISOString(),
      type: standup ? STANDUP_TYPE : newType.trim() || 'Meeting',
      ...(standup && newTitle.trim() ? { title: newTitle.trim() } : {}),
      attendees: resolveMeetingAttendees(newAttendees, meetingTeams, meetingRoster),
      topics: [],
    };
    setMeetings((current) => [...current, m]);
    if (!standup && newType.trim() && !meetingTypes.includes(newType.trim()))
      setMeetingTypes([...meetingTypes, newType.trim()]);
    setSelectedId(m.id);
    setShowNew(false);
    setNewType(meetingTypes[0] || '');
    setNewWhen(toLocalDT(new Date()));
    setNewAttendees(EMPTY_ATTENDEE_SELECTION);
    setNewTitle('');
  };
  const deleteMeeting = (id) => {
    if (!confirmPlannerDeletion('meeting',meetings.find(m=>m.id===id)?.title,'Includes all topics and action items.')) return;
    setMeetings((current) => current.flatMap((meeting) => {
      if (meeting.id !== id) return [meeting];
      return meeting.routineId ? [{ id, routineId: meeting.routineId, routineDate: meeting.routineDate, cancelled: true }] : [];
    }));
    if (selectedId === id) setSelectedId(null);
  };
  const updateMeeting = (id, changes) =>
    setMeetings((current) => current.map((m) => (m.id === id ? { ...m, ...changes } : m)));
  const updateTopic = (mid, tid, changes) => {
    const topic=meetings.find(m=>m.id===mid)?.topics?.find(t=>t.id===tid);
    if(topic?.plannerSyncGroup){
      setSd(current=>updateLinkedMeetingMaster(current,topic,changes,plannerDate,localISO()));
      if(!Object.hasOwn(changes,'notes'))return;
      changes={notes:changes.notes};
    }
    setMeetings((current) =>
      current.map((m) =>
        m.id !== mid
          ? m
          : { ...m, topics: (m.topics || []).map((t) => (t.id === tid ? { ...t, ...changes } : t)) }
      )
    );
  };
  const deleteTopic = (mid, tid) => {
    const topic=meetings.find(m=>m.id===mid)?.topics?.find(t=>t.id===tid);
    if (!topic || !confirmPlannerDeletion('meeting topic',topic.title || topic.text,topic.plannerSyncGroup?'Removes this meeting link only; the original master and all To-Do tasks remain.':'Includes '+(topic.actionItems||[]).length+' action item(s). Existing copies sent to To-Do are retained.')) return;
    setMeetings(current=>current.map(m=>m.id!==mid?m:{...m,topics:(m.topics||[]).filter(t=>t.id!==tid)}));
  };
  const moveTopic = (mid, idx, dir) => {
    setMeetings((current) =>
      current.map((m) => {
        if (m.id !== mid) return m;
        var topics = (m.topics || []).slice();
        var j = idx + dir;
        if (j < 0 || j >= topics.length) return m;
        var tmp = topics[idx];
        topics[idx] = topics[j];
        topics[j] = tmp;
        return { ...m, topics };
      })
    );
  };
  const addTopic = () => {
    if (!topicInp.trim() || !selected) return;
    var topics = selected.topics || [];
    updateMeeting(selected.id, {
      topics: [
        ...topics,
        { id: nid(), title: topicInp.trim(), dueDate: null, notes: '', resolved: false, actionItems: [] },
      ],
    });
    setTopicInp('');
    topicEntryRef.current?.focus();
  };
  const sendActionItemToDate = (date, meeting, item, topic) => {
    if (!item?.text||topic?.plannerSyncGroup)return;
    const details={...item,dueDate:item.dueDate||topic?.dueDate,notes:item.notes||topic?.notes,priority:item.priority||topic?.priority,webUrl:item.webUrl||topic?.webUrl};
    setSd(prev=>sendLinkedPlannerTask(prev,date,{meetingId:meeting.id,meetingActionId:item.id},details,item.owner?`${item.text} (${item.owner})`:item.text,'meeting'));
  };
  const saveHeaderEdit = () => {
    const when = headerWhen ? new Date(headerWhen) : new Date(selected.timestamp);
    if (!Number.isFinite(when.getTime())) return;
    updateMeeting(selected.id, {
      type: isStandupType(headerType) ? STANDUP_TYPE : headerType.trim() || 'Meeting',
      timestamp: when.toISOString(),
      attendees: resolveMeetingAttendees(headerAttendees, meetingTeams, meetingRoster),
      ...(selected.routineId ? { routineDetailsEdited: true } : {}),
    });
    if (!isStandupType(headerType) && headerType.trim() && !meetingTypes.includes(headerType.trim()))
      setMeetingTypes([...meetingTypes, headerType.trim()]);
    setEditingHeader(false);
  };
  const fmtWhen = (iso) => {
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: '2-digit',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (e) {
      return iso;
    }
  };
  // Keep the newest five Mon–Fri days and all upcoming meetings in the main list.
  const cutoff = new Date(localISO() + 'T12:00:00');
  for (let days = 5; ; cutoff.setDate(cutoff.getDate() - 1)) {
    if (cutoff.getDay() >= 1 && cutoff.getDay() <= 5 && --days === 0) break;
  }
  const firstRecentDay = localISO(cutoff);
  const recent = [];
  const weeks = new Map();
  let hiddenEmptyStandups = 0;
  for (const meeting of sorted) {
    const date = new Date(meeting.timestamp);
    if (!Number.isFinite(date.getTime()) || localISO(date) >= firstRecentDay) {
      recent.push(meeting);
      continue;
    }
    // Teams can populate attendees automatically. Keep meetings edited by hand and any with an agenda.
    if (meeting.routineId && isStandupType(meeting.type) && !meeting.held && !meeting.routineDetailsEdited &&
      !meeting.notes?.trim() && !meeting.topics?.length) {
      hiddenEmptyStandups++;
      if (!showEmptyStandups) continue;
    }
    date.setDate(date.getDate() - (date.getDay() + 6) % 7);
    const week = localISO(date);
    if (!weeks.has(week)) weeks.set(week, []);
    weeks.get(week).push(meeting);
  }
  const renderMeeting = (m) => {
      var topics = m.topics || [];
      var openItems = topics.reduce((n, t) => n + (t.actionItems || []).filter((a) => !a.done).length, 0);
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          key: m.id,
          'data-meeting-id':m.id,
          onClick: () => openMeeting(m),
          style: {
            padding: '8px 10px',
            marginBottom: 6,
            borderRadius: 6,
            cursor: 'pointer',
            border: `1px solid ${selectedId === m.id ? C.yl : C.bo}`,
            background: selectedId === m.id ? C.yl + '15' : C.ca,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 12, fontWeight: 'bold', color: C.tx } },
            m.title || (isStandupType(m.type) ? null : m.type),
            isStandupType(m.type) && React.createElement('span', { style: { marginLeft: m.title ? 6 : 0 } },
              React.createElement(StandupBadge))
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
            fmtWhen(m.timestamp)
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
          m.routineId && m.held ? 'Held · ' : m.routineId && !m.routineDetailsEdited && !m.notes?.trim() && !topics.length ? 'Draft · ' : '',
          topics.length,
          ' topic',
          topics.length !== 1 ? 's' : '',
          openItems > 0 ? ` · ${openItems} open action item${openItems !== 1 ? 's' : ''}` : ''
        )
      );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', gap: 16, flexWrap: isCompact ? 'wrap' : 'nowrap' } },
    /*#__PURE__*/ React.createElement(
      'datalist',
      { id: 'dps-owner-options' },
      ownerOptions.map((n) => /*#__PURE__*/ React.createElement('option', { key: n, value: n }))
    ),
    /*#__PURE__*/ React.createElement(
      'datalist',
      { id: 'dps-meeting-type-options' },
      [STANDUP_TYPE, ...meetingTypes.filter((type) => !isStandupType(type))]
        .map((t) => /*#__PURE__*/ React.createElement('option', { key: t, value: t }))
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: '1 1 260px', minWidth: 220 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.yl } },
          '\uD83D\uDDD2 STANDUP & MEETINGS'
        ),
        React.createElement('button', { type: 'button', style: snapshotButtonStyle, onClick: () => setShowTeams(true) },
          'Manage Teams'),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => setShowNew((p) => !p),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 10px',
              borderRadius: 6,
              cursor: 'pointer',
              border: `1px solid ${C.yl}`,
              background: showNew ? C.yl : C.yl + '22',
              color: showNew ? '#111' : C.yl,
              fontWeight: 'bold',
            },
          },
          '\uFF0B New Meeting'
        )
      ),
      showTeams && React.createElement(MeetingTeamsEditor, { teams: meetingTeams, roster: meetingRoster,
        onChange: setMeetingTeams, onClose: () => setShowTeams(false) }),
      showNew &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: `1px solid ${C.bo}`,
              borderRadius: 6,
              padding: 10,
              marginBottom: 12,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 8 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
              'TYPE (pick or type new)'
            ),
            /*#__PURE__*/ React.createElement('input', {
              value: newType,
              onChange: (e) => setNewType(e.target.value),
              list: 'dps-meeting-type-options',
              'aria-label': 'Meeting type',
              placeholder: 'Stand-up, 1:1, \u2026',
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                background: C.su,
                border: `1px solid ${C.bo}`,
                borderRadius: 4,
                padding: '4px 7px',
                outline: 'none',
                width: '100%',
                boxSizing: 'border-box',
              },
            })
          ),
          isStandupType(newType) && React.createElement('input', {
            'aria-label': 'Stand-up title', placeholder: 'Stand-up title (optional)', value: newTitle,
            onChange: (event) => setNewTitle(event.target.value),
            style: { ...snapshotButtonStyle, width: '100%', boxSizing: 'border-box', marginBottom: 8, cursor: 'text' },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 8 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
              'TIMESTAMP (editable)'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'datetime-local',
              value: newWhen,
              onChange: (e) => setNewWhen(e.target.value),
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                background: C.su,
                border: `1px solid ${C.bo}`,
                borderRadius: 4,
                padding: '4px 7px',
                outline: 'none',
                width: '100%',
                boxSizing: 'border-box',
                colorScheme: 'dark',
              },
            })
          ),
          React.createElement(MeetingAttendeePicker, {
            teams: meetingTeams, roster: meetingRoster, selection: newAttendees, onChange: setNewAttendees,
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: createMeeting,
                style: {
                  flex: 1,
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '6px 0',
                  background: C.yl + '22',
                  border: `1px solid ${C.yl}`,
                  borderRadius: 4,
                  color: C.yl,
                  cursor: 'pointer',
                  fontWeight: 'bold',
                },
              },
              'Create Meeting'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => setShowNew(false),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '6px 10px',
                  background: 'transparent',
                  border: `1px solid ${C.bo}`,
                  borderRadius: 4,
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              'Cancel'
            )
          )
        ),
      sorted.length === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
          'No meetings logged yet.'
        ),
      recent.map(renderMeeting),
      [...weeks].map(([week, records]) => React.createElement('details', {
        key: week, style: { marginBottom: 6, border: `1px solid ${C.bo}`, borderRadius: 6, padding: '6px 10px' },
      },
        React.createElement('summary', {
          style: { cursor: 'pointer', color: C.tx, fontFamily: MO, fontSize: 11, padding: '3px 0' },
        }, 'Week of ' + fmtShortDate(week) + ' (' + records.length + ')'),
        React.createElement('div', { style: { marginTop: 6 } }, records.map(renderMeeting))
      )),
      hiddenEmptyStandups > 0 && React.createElement('button', {
        type: 'button', 'aria-expanded': showEmptyStandups, style: snapshotButtonStyle,
        onClick: () => setShowEmptyStandups((current) => !current),
      }, (showEmptyStandups ? 'Hide empty stand-ups' : 'Show empty stand-ups') + ' (' + hiddenEmptyStandups + ')')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: '2 1 360px', minWidth: 280 } },
      !selected &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu, padding: '20px 0', textAlign: 'center' } },
          'Select a meeting, or create a new one.'
        ),
      selected &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          selected.routineId && React.createElement('button', { type: 'button', style: { ...snapshotButtonStyle, marginBottom: 8 }, disabled: Boolean(selected.held), onClick: () => updateMeeting(selected.id, { held: true, draft: false }) }, selected.held ? '✓ Meeting held' : 'Mark meeting held'),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 10,
                gap: 8,
                flexWrap: 'wrap',
              },
            },
            !editingHeader
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
                    selected.title || (isStandupType(selected.type) ? null : selected.type),
                    isStandupType(selected.type) && React.createElement('span', { style: { marginLeft: selected.title ? 6 : 0 } },
                      React.createElement(StandupBadge))
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginTop: 2 } },
                    fmtWhen(selected.timestamp)
                  ),
                  normAttendees(selected.attendees).length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
                      '\uD83D\uDC65 ',
                      normAttendees(selected.attendees).join(', ')
                    )
                )
              : /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.ca,
                      border: `1px solid ${C.bo}`,
                      borderRadius: 6,
                      padding: 10,
                      flex: 1,
                      minWidth: 220,
                    },
                  },
                  /*#__PURE__*/ React.createElement('input', {
                    value: headerType,
                    onChange: (e) => setHeaderType(e.target.value),
                    list: 'dps-meeting-type-options',
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      color: C.tx,
                      background: C.su,
                      border: `1px solid ${C.bo}`,
                      borderRadius: 4,
                      padding: '4px 7px',
                      outline: 'none',
                      width: '100%',
                      boxSizing: 'border-box',
                      marginBottom: 6,
                    },
                  }),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'datetime-local',
                    value: headerWhen,
                    onChange: (e) => setHeaderWhen(e.target.value),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.tx,
                      background: C.su,
                      border: `1px solid ${C.bo}`,
                      borderRadius: 4,
                      padding: '4px 7px',
                      outline: 'none',
                      width: '100%',
                      boxSizing: 'border-box',
                      marginBottom: 6,
                      colorScheme: 'dark',
                    },
                  }),
                  React.createElement(MeetingAttendeePicker, {
                    teams: meetingTeams, roster: meetingRoster, selection: headerAttendees,
                    onChange: setHeaderAttendees,
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6 } },
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: saveHeaderEdit,
                        style: {
                          flex: 1,
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '5px 0',
                          background: C.te + '22',
                          border: `1px solid ${C.te}`,
                          borderRadius: 4,
                          color: C.te,
                          cursor: 'pointer',
                          fontWeight: 'bold',
                        },
                      },
                      'Save'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => setEditingHeader(false),
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '5px 10px',
                          background: 'transparent',
                          border: `1px solid ${C.bo}`,
                          borderRadius: 4,
                          color: C.mu,
                          cursor: 'pointer',
                        },
                      },
                      'Cancel'
                    )
                  )
                ),
            !editingHeader &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => {
                      setHeaderType(selected.type);
                      setHeaderWhen(toLocalDT(selected.timestamp));
                      setHeaderAttendees({ ...EMPTY_ATTENDEE_SELECTION, individuals: normAttendees(selected.attendees) });
                      setEditingHeader(true);
                    },
                    style: {
                      background: 'transparent',
                      border: `1px solid ${C.bl}`,
                      color: C.bl,
                      cursor: 'pointer',
                      fontSize: 11,
                      padding: '4px 8px',
                      borderRadius: 4,
                    },
                  },
                  '\u270F Edit'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => deleteMeeting(selected.id),
                    style: {
                      background: 'transparent',
                      border: `1px solid ${C.bo}`,
                      color: C.mu,
                      cursor: 'pointer',
                      fontSize: 11,
                      padding: '4px 8px',
                      borderRadius: 4,
                    },
                  },
                  '\uD83D\uDDD1 Delete'
                )
              )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3, letterSpacing: 1 } },
              'NOTES'
            ),
            /*#__PURE__*/ React.createElement('textarea', {
              value: notesVal,
              onChange: (e) => setNotesVal(e.target.value),
              onBlur: commitNotes,
              placeholder: 'General notes for this meeting \u2014 anything outside a specific topic\u2026',
              rows: 4,
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                background: C.ca,
                border: `1px solid ${C.bo}`,
                borderRadius: 4,
                padding: '6px 8px',
                outline: 'none',
                width: '100%',
                resize: 'vertical',
                boxSizing: 'border-box',
                lineHeight: 1.5,
              },
            })
          ),
          React.createElement('details', { key:'todo-import-'+selected.id, style:{border:'1px solid '+C.bo,borderRadius:6,padding:8,marginBottom:10} },
            React.createElement('summary',{style:{cursor:'pointer',color:C.te,fontSize:11}},'Add from To-Do'),
            React.createElement('div',{style:{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center',marginTop:8}},
              React.createElement('input',{type:'date',value:importDate,'aria-label':'To-Do source date',onChange:e=>{setImportDate(e.target.value);setImportKey('');setImportStatus('');},style:{background:C.ca,color:C.tx,border:'1px solid '+C.bo,colorScheme:'dark',padding:4}}),
              React.createElement('select',{value:importKey,'aria-label':'Select master task or subtask',onChange:e=>{setImportKey(e.target.value);setImportStatus('');},style:{background:C.ca,color:C.tx,border:'1px solid '+C.bo,flex:'1 1 200px',minWidth:0,padding:5}},
                React.createElement('option',{value:''},'Select task…'),
                importOptions.map(option=>React.createElement('option',{key:option.key,value:option.key},option.label))),
              React.createElement('button',{type:'button',style:snapshotButtonStyle,disabled:!importOption,onClick:copyToMeeting},'Copy to meeting'),
              importOption?.key.startsWith('group:')&&React.createElement('button',{type:'button',style:{...snapshotButtonStyle,color:C.te},onClick:linkMaster},'Link master (live)')),
            React.createElement('div',{style:{color:C.mu,fontSize:10,marginTop:5}},'Copy creates an independent agenda. Link master shares the original To-Do tasks, including future additions.'),
            importStatus && React.createElement('div',{role:'status',style:{color:C.te,fontSize:11,marginTop:5}},importStatus)),
          (selected.topics || []).length === 0 &&
            !addingTopic &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 8 } },
              'No topics yet.'
            ),
          (selected.topics || []).map((t, idx) =>
            /*#__PURE__*/ React.createElement(MeetingTopicRow, {
              key: t.id,
              focusTopic:initialMeetingId===selected.id&&isTaskId(initialTopicId)&&initialTopicId===t.id,
              topic: t.plannerSyncGroup?projectLinkedMeetingTopic(plannerState,t,localISO()):t,
                missingLinkedMaster: !!t.plannerSyncGroup&&!linkedMeetingMaster(plannerState,t,localISO()),
                meetingLabel: `${selected.title || selected.type} ${fmtWhen(selected.timestamp)}`,
              onUpdate: (changes) => updateTopic(selected.id, t.id, changes),
              onDelete: () => deleteTopic(selected.id, t.id),
              onUnlink: () => {
                if(!window.confirm('Unlink this master? Current To-Do tasks remain unchanged. The original saved agenda (if any) will be displayed again.'))return;
                setMeetings(current=>current.map(m=>m.id!==selected.id?m:{...m,topics:(m.topics||[]).map(topic=>{
                  if(topic.id!==t.id)return topic;
                  const {plannerSyncGroup,...saved}=topic;return saved;
                })}));
              },
              onSend: (date, item, topic) => sendActionItemToDate(date, selected, item, topic),
              onMoveUp: () => moveTopic(selected.id, idx, -1),
              onMoveDown: () => moveTopic(selected.id, idx, 1),
              isFirst: idx === 0,
              isLast: idx === (selected.topics || []).length - 1,
            })
          ),
          addingTopic
            ? /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 },
                  onBlur:event=>{if(!event.currentTarget.contains(event.relatedTarget)){setAddingTopic(false);setTopicInp('');}} },
                /*#__PURE__*/ React.createElement('input', {
                  ref:topicEntryRef,
                  autoFocus: true,
                  placeholder: 'Topic\u2026',
                  value: topicInp,
                  onChange: (e) => setTopicInp(e.target.value),
                  onKeyDown: (e) => {
                    submitRapidEntry(e,addTopic);
                    if (e.key === 'Escape') {
                      setAddingTopic(false);
                      setTopicInp('');
                    }
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    color: C.tx,
                    background: C.ca,
                    border: `1px solid ${C.te}66`,
                    borderRadius: 4,
                    padding: '4px 8px',
                    outline: 'none',
                    flex: 1,
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: addTopic,
                    disabled: !topicInp.trim(),
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '4px 9px',
                      background: C.te + '22',
                      border: `1px solid ${C.te}`,
                      borderRadius: 4,
                      color: C.te,
                      cursor: topicInp.trim() ? 'pointer' : 'default',
                    },
                  },
                  '\u2713'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => {
                      setAddingTopic(false);
                      setTopicInp('');
                    },
                    style: {
                      background: 'none',
                      border: 'none',
                      color: C.mu,
                      cursor: 'pointer',
                      fontSize: 11,
                    },
                  },
                  '\u2715'
                )
              )
            : /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => setAddingTopic(true),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '4px 12px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: `1px dashed ${C.bo}`,
                    background: 'transparent',
                    color: C.mu,
                    marginTop: 4,
                  },
                },
                '\uFF0B Add Topic'
              )
        )
    )
  );
}

