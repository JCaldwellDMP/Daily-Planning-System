// ── Section 17: Standup and Meetings Tab ──
// Tracks meetings, attendees, topics, and action items. Users can send action items to a selected day
// in the planner.

/**
 * MeetingActionItemRow — individual action item row within a meeting topic.
 * Mirrors StepRow's UX (complete toggle, text edit, reorder, send-to-date,
 * comments/notes, delete) plus an owner field (free text with roster autocomplete).
 * @param {Object} item - Action item object {id, text, owner, done, notes}.
 */
function MeetingActionItemRow({
  item,
  topicTitle,
  meetingLabel,
  onToggle,
  onEditText,
  onEditOwner,
  onEditNotes,
  onEditDetails,
  onSend,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(item.text);
  const [showNotes, setShowNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(item.notes || '');
  const commit = () => {
    if (val.trim()) onEditText(val.trim());
    setEditing(false);
  };
  const commitNotes = () => {
    if (onEditNotes) onEditNotes(notesVal);
  };
  const hasNotes = !!(item.notes && item.notes.trim());
  const arrowBtn = (disabled) => ({
    background: 'transparent',
    border: 'none',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: 11,
    padding: '0 2px',
    lineHeight: 1,
    color: disabled ? C.bo : C.mu,
    flexShrink: 0,
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { marginBottom: 3 } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 4,
          alignItems: 'center',
          padding: '5px 8px',
          borderRadius: showNotes ? '5px 5px 0 0' : 5,
          background: C.su,
          flexWrap: 'wrap',
        },
      },
      /*#__PURE__*/ React.createElement('input', {
        type: 'checkbox',
        checked: !!item.done,
        onChange: onToggle,
        style: { accentColor: C.yl, flexShrink: 0, cursor: 'pointer' },
      }),
      editing
        ? /*#__PURE__*/ React.createElement('input', {
            autoFocus: true,
            value: val,
            onChange: (e) => setVal(e.target.value),
            onBlur: commit,
            onKeyDown: (e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setEditing(false);
                setVal(item.text);
              }
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              color: C.tx,
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${C.bo}`,
              outline: 'none',
              flex: '1 1 140px',
              padding: '2px 0',
            },
          })
        : /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: () => {setVal(item.text);setEditing(true);},
              title: 'Click to edit',
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: item.done ? C.mu : C.tx,
                flex: '1 1 140px',
                cursor: 'text',
                textDecoration: item.done ? 'line-through' : 'none',
                padding: '2px 0',
                borderBottom: `1px dashed ${C.bo}`,
              },
            },
            todoTaskTitle(item.text)
          ),
      React.createElement(SharedTaskDetails,{task:item,completed:!!item.done,onUpdate:onEditDetails}),
      /*#__PURE__*/ React.createElement('input', {
        value: item.owner || '',
        onChange: (e) => onEditOwner(e.target.value),
        placeholder: 'Owner\u2026',
        list: 'dps-owner-options',
        style: {
          fontFamily: MO,
          fontSize: 10,
          color: item.owner ? C.tx : C.mu,
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: 4,
          padding: '2px 5px',
          outline: 'none',
          width: 110,
          flexShrink: 0,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            if(!showNotes)setNotesVal(item.notes||'');setShowNotes((p) => !p);
          },
          title: showNotes ? 'Hide notes' : 'Notes',
          style: {
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 11,
            padding: '0 2px',
            flexShrink: 0,
            opacity: hasNotes ? 1 : 0.4,
            color: hasNotes ? C.yl : C.mu,
          },
        },
        '\uD83D\uDCDD'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            if (!isFirst && onMoveUp) onMoveUp();
          },
          disabled: !!isFirst,
          style: arrowBtn(!!isFirst),
          title: 'Move up',
        },
        '\u25B2'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            if (!isLast && onMoveDown) onMoveDown();
          },
          disabled: !!isLast,
          style: arrowBtn(!!isLast),
          title: 'Move down',
        },
        '\u25BC'
      ),
      /*#__PURE__*/ !item.plannerLinked&&React.createElement(SendToDatePicker, {
        itemId: item.id,
        label: `${meetingLabel}: ${topicTitle} - ${item.text}`,
        onSend: onSend,
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onDelete, disabled:!!item.plannerLinked,
          style: {
            background: 'none',
            border: 'none',
            color: C.mu,
            cursor: 'pointer',
            fontSize: 12,
            padding: '0 2px',
            flexShrink: 0,
            opacity: 0.6,
          },
          title: item.plannerLinked?'Remove or move this linked task in To-Do':'Delete action item',
        },
        '\xD7'
      )
    ),
    hasNotes && !showNotes && React.createElement('button',{
      type:'button',onClick:()=>{setNotesVal(item.notes||'');setShowNotes(true);},'aria-label':'Edit notes for '+item.text,
      style:{display:'block',width:'100%',textAlign:'left',fontFamily:MO,fontSize:10,color:C.mu,background:C.ca,border:'1px solid '+C.bo,borderRadius:4,padding:'4px 8px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',cursor:'pointer'}
    }, item.notes.trim()),
    showNotes &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: C.su,
            borderRadius: '0 0 5px 5px',
            padding: '4px 8px 6px 8px',
            borderTop: `1px solid ${C.bo}`,
          },
        },
        /*#__PURE__*/ React.createElement('textarea', {
          value: notesVal,
          onChange: (e) => setNotesVal(e.target.value),
          onBlur: commitNotes,
          onKeyDown:event=>closeTaskNotesOnEnter(event,setShowNotes),
          autoFocus:true,
          title:'Enter saves · Shift+Enter adds a line',
          placeholder: 'Comment on this action item\u2026',
          rows: 3,
          style: {
            fontFamily: MO,
            fontSize: 11,
            color: C.tx,
            background: C.ca,
            border: `1px solid ${C.bo}`,
            borderRadius: 4,
            padding: '5px 7px',
            outline: 'none',
            width: '100%',
            resize: 'vertical',
            boxSizing: 'border-box',
            lineHeight: 1.5,
          },
        })
      )
  );
}
/**
 * MeetingTopicRow — accordion topic row within a meeting, with inline action
 * item management. Mirrors MilestoneRow's UX (steps → action items) but
 * drops the not-started/in-progress/done status in favor of a simple
 * resolved/open checkbox, since a meeting topic is discussed once rather
 * than tracked as a multi-day goal. Optional dueDate supports follow-up.
 * @param {Object} topic - Topic object {id, title, dueDate, notes, resolved, actionItems}.
 */
function MeetingTopicRow({
  topic,
  missingLinkedMaster, focusTopic,
  onUnlink,
  meetingLabel,
  onUpdate,
  onDelete,
  onSend,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}) {
  const [expanded, setExpanded] = useState(!!focusTopic);
  const topicRef=useRef(null);
  useEffect(()=>{
    if(focusTopic&&topicRef.current){
      topicRef.current.focus({preventScroll:true});
      topicRef.current.scrollIntoView({block:'center'});
    }
  },[focusTopic]);
  const [editMode, setEditMode] = useState(false);
  const [titleDraft, setTitleDraft] = useState(topic.title);
  const [dueDraft, setDueDraft] = useState(topic.dueDate || '');
  const [addingItem, setAddingItem] = useState(false);
  const [itemInp, setItemInp] = useState('');
  const itemEntryRef=useRef(null);
  const [showNotes, setShowNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(topic.notes || '');
  const commitNotes = () => {
    onUpdate({ notes: notesVal });
  };
  const hasNotes = !!(topic.notes && topic.notes.trim());
  const saveEdit = () => {
    if (titleDraft.trim()) onUpdate({ title: titleDraft.trim(), dueDate: dueDraft || null });
    setEditMode(false);
  };
  const cancelEdit = () => {
    setTitleDraft(topic.title);
    setDueDraft(topic.dueDate || '');
    setEditMode(false);
  };
  const toggleResolved = (e) => {
    e.stopPropagation();
    if(!topic.plannerSyncGroup)onUpdate({ resolved: !topic.resolved });
  };
  const items = topic.actionItems || [];
  const deleteItem = (iid) => {
    if(topic.plannerSyncGroup)return;
    const item=items.find(s=>s.id===iid);
    if (item && confirmPlannerDeletion('meeting action',item.text,'Existing copies sent to To-Do are retained.')) onUpdate({actionItems:items.filter(s=>s.id!==iid)});
  };
  const moveActionItem = (iid, dir) => {
    if(topic.plannerSyncGroup)return;
    var idx = items.findIndex((s) => s.id === iid);
    var j = idx + dir;
    if (idx < 0 || j < 0 || j >= items.length) return;
    var next = items.slice();
    var tmp = next[idx];
    next[idx] = next[j];
    next[j] = tmp;
    onUpdate({ actionItems: next });
  };
  const addActionItem = () => {
    if (!itemInp.trim()) return;
    onUpdate({ actionItems: [...items, { id: nid(), text: itemInp.trim(), owner: '', done: false }] });
    setItemInp('');
    itemEntryRef.current?.focus();
  };
  const updateActionItem = (iid, changes) => {
    onUpdate({
      actionItems: items.map(function (s) {
        return s.id === iid ? { ...s, ...changes } : s;
      }),
    });
  };
  if(missingLinkedMaster)return React.createElement('div',{style:{padding:10,border:'1px solid '+C.bo,borderRadius:5}},React.createElement('strong',null,topic.title),React.createElement('div',{style:{color:C.or,fontSize:11}},'Linked master not found. Saved agenda retained; restore the master in To-Do or remove only this meeting link.'),React.createElement('button',{style:snapshotButtonStyle,onClick:onDelete},'Remove meeting link'),React.createElement('button',{style:snapshotButtonStyle,onClick:onUnlink},'Return to saved agenda'));
  const isResolved = !!topic.resolved;
  const itemsDone = items.filter((s) => s.done).length;
  const itemsPct = items.length > 0 ? Math.round((itemsDone / items.length) * 100) : 0;
  const itemsBarCol = itemsPct === 100 ? C.gr : itemsPct >= 50 ? C.te : C.mu;
  const arrowBtn = (disabled) => ({
    background: 'transparent',
    border: 'none',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: 11,
    padding: '0 2px',
    lineHeight: 1,
    color: disabled ? C.bo : C.mu,
    flexShrink: 0,
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    { ref:topicRef,tabIndex:-1,style: { marginBottom: 6, border: `1px solid ${focusTopic?C.yl:C.bo}`, borderRadius: 6, overflow: 'hidden' } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 5,
          flexWrap:'wrap',
          alignItems: 'center',
          padding: '7px 10px',
          background: C.ca,
          cursor: 'pointer',
        },
        onClick: () => setExpanded((p) => !p),
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          onClick: toggleResolved,
          style: {
            width: 16,
            height: 16,
            borderRadius: 4,
            border: '2px solid ' + (isResolved ? C.gr : C.bo),
            background: isResolved ? C.gr : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            cursor: 'pointer',
          },
        },
        isResolved &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: '#111', fontSize: 9, fontWeight: 'bold', lineHeight: 1 } },
            '\u2713'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0, userSelect: 'none' } },
        expanded ? '▼' : '▶'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        {
          style: {
            fontFamily: MO,
            fontSize: 12,
            fontWeight: 'bold',
            color: isResolved ? C.mu : C.tx,
            flex: 1,
            textDecoration: isResolved ? 'line-through' : 'none',
            padding: '2px 0',
          },
        },
        todoTaskTitle(topic.title)
      ),
      topic.plannerSyncGroup&&React.createElement('span',{style:{color:missingLinkedMaster?C.or:C.te,fontSize:10}},missingLinkedMaster?'Source missing - saved agenda shown':'Linked to To-Do'),
      topic.plannerSyncGroup&&React.createElement('button',{type:'button',style:snapshotButtonStyle,onClick:e=>{e.stopPropagation();onUnlink();}},'Unlink master'),
      React.createElement(SharedTaskDetails,{task:{...topic,text:topic.title},completed:isResolved,onUpdate}),
      items.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { width: 48, height: 4, background: C.bo, borderRadius: 2, overflow: 'hidden' } },
            /*#__PURE__*/ React.createElement('div', {
              style: {
                height: '100%',
                width: itemsPct + '%',
                background: itemsBarCol,
                borderRadius: 2,
                transition: 'width .3s',
              },
            })
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: itemsBarCol, minWidth: 24 } },
            itemsDone,
            '/',
            items.length
          )
        ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            setShowNotes((p) => !p);
            setExpanded(true);
          },
          title: 'Notes',
          style: {
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 11,
            padding: '0 2px',
            flexShrink: 0,
            opacity: hasNotes ? 1 : 0.4,
            color: hasNotes ? C.yl : C.mu,
          },
        },
        '\uD83D\uDCDD'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            setTitleDraft(topic.title);
            setDueDraft(topic.dueDate || '');
            setEditMode(true);
            setExpanded(true);
          },
          title: 'Edit topic',
          style: {
            background: 'transparent',
            border: 'none',
            color: C.bl,
            cursor: 'pointer',
            fontSize: 12,
            padding: '0 2px',
            flexShrink: 0,
          },
        },
        '\u270F'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            if (!isFirst && onMoveUp) onMoveUp();
          },
          disabled: !!isFirst,
          style: arrowBtn(!!isFirst),
          title: 'Move up',
        },
        '\u25B2'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            if (!isLast && onMoveDown) onMoveDown();
          },
          disabled: !!isLast,
          style: arrowBtn(!!isLast),
          title: 'Move down',
        },
        '\u25BC'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            e.stopPropagation();
            onDelete();
          },
          style: {
            background: 'none',
            border: 'none',
            color: C.mu,
            cursor: 'pointer',
            fontSize: 12,
            padding: '0 2px',
            opacity: 0.5,
            flexShrink: 0,
          },
          title: 'Delete topic',
        },
        '\uD83D\uDDD1'
      )
    ),
    expanded &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { padding: '8px 10px', background: C.su, borderTop: `1px solid ${C.bo}` } },
        editMode &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.ca,
                borderRadius: 6,
                padding: '8px 10px',
                marginBottom: 10,
                border: `1px solid ${C.bo}`,
              },
            },
            /*#__PURE__*/ React.createElement('input', {
              value: titleDraft,
              onChange: (e) => setTitleDraft(e.target.value),
              onKeyDown: (e) => {
                if (e.key === 'Enter') saveEdit();
                if (e.key === 'Escape') cancelEdit();
              },
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.tx,
                background: 'transparent',
                border: 'none',
                borderBottom: `1px solid ${C.te}`,
                outline: 'none',
                width: '100%',
                padding: '2px 0',
                marginBottom: 6,
              },
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                value: dueDraft,
                onChange: (e) => setDueDraft(e.target.value),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.tx,
                  background: C.su,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 4,
                  padding: '3px 6px',
                  outline: 'none',
                  flex: 1,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                'follow-up date (optional)'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6 } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: saveEdit,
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
                  onClick: cancelEdit,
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
        hasNotes &&
          !showNotes &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              onClick: function () {
                setShowNotes(true);
              },
              style: {
                marginBottom: 8,
                background: C.ca,
                borderRadius: 4,
                padding: '4px 8px',
                border: '1px solid ' + C.bo,
                cursor: 'pointer',
              },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  color: C.mu,
                  display: 'block',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                },
              },
              (topic.notes || '').trim()
            )
          ),
        showNotes &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 8 } },
            /*#__PURE__*/ React.createElement('textarea', {
              value: notesVal,
              onChange: (e) => setNotesVal(e.target.value),
              onBlur: commitNotes,
              onKeyDown:event=>closeTaskNotesOnEnter(event,setShowNotes),
              autoFocus:true,
              title:'Enter saves · Shift+Enter adds a line',
              placeholder: 'Topic notes...',
              rows: 3,
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 4,
                padding: '5px 7px',
                outline: 'none',
                width: '100%',
                resize: 'vertical',
                boxSizing: 'border-box',
                lineHeight: 1.5,
              },
            })
          ),
        items.length === 0 &&
          !addingItem &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, paddingBottom: 4 } },
            'No action items yet.'
          ),
        items
          .filter((s) => !s.done)
          .map((s, si) => {
            var activeItems = items.filter((s) => !s.done);
            return /*#__PURE__*/ React.createElement(MeetingActionItemRow, {
              key: s.id,
              item: s,
              topicTitle: topic.title,
              meetingLabel: meetingLabel,
              onToggle: () => updateActionItem(s.id, { done: !s.done }),
              onEditText: (text) => updateActionItem(s.id, { text }),
              onEditOwner: (owner) => updateActionItem(s.id, { owner }),
              onEditNotes: (notes) => updateActionItem(s.id, { notes }),
              onEditDetails:changes=>updateActionItem(s.id,changes),
              onSend: (date) => onSend(date, s, topic),
              onDelete: () => deleteItem(s.id),
              onMoveUp: () => moveActionItem(s.id, -1),
              onMoveDown: () => moveActionItem(s.id, 1),
              isFirst: !!topic.plannerSyncGroup||si === 0,
              isLast: !!topic.plannerSyncGroup||si === activeItems.length - 1,
            });
          }),
        items.filter((s) => s.done).length > 0 &&
          /*#__PURE__*/ React.createElement(
            'details',
            { style: { marginTop: 8 } },
            /*#__PURE__*/ React.createElement(
              'summary',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  color: C.gr,
                  letterSpacing: 1,
                  marginBottom: 4,
                  paddingLeft: 2,
                },
              },
              'Completed (' + items.filter(s=>s.done).length + ')'
            ),
            items
              .filter((s) => s.done)
              .map((s, si) => {
                var doneItems = items.filter((s) => s.done);
                return /*#__PURE__*/ React.createElement(MeetingActionItemRow, {
                  key: s.id,
                  item: s,
                  topicTitle: topic.title,
                  meetingLabel: meetingLabel,
                  onToggle: () => updateActionItem(s.id, { done: !s.done }),
                  onEditText: (text) => updateActionItem(s.id, { text }),
                  onEditOwner: (owner) => updateActionItem(s.id, { owner }),
                  onEditNotes: (notes) => updateActionItem(s.id, { notes }),
              onEditDetails:changes=>updateActionItem(s.id,changes),
                  onSend: (date) => onSend(date, s, topic),
                  onDelete: () => deleteItem(s.id),
                  onMoveUp: () => moveActionItem(s.id, -1),
                  onMoveDown: () => moveActionItem(s.id, 1),
                  isFirst: !!topic.plannerSyncGroup||si === 0,
                  isLast: !!topic.plannerSyncGroup||si === doneItems.length - 1,
                });
              })
          ),
        addingItem
          ? /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 },
                onBlur:event=>{if(!event.currentTarget.contains(event.relatedTarget)){setAddingItem(false);setItemInp('');}} },
              /*#__PURE__*/ React.createElement('input', {
                ref:itemEntryRef,
                autoFocus: true,
                placeholder: 'Action item\u2026',
                value: itemInp,
                onChange: (e) => setItemInp(e.target.value),
                onKeyDown: (e) => {
                  submitRapidEntry(e,addActionItem);
                  if (e.key === 'Escape') {
                    setAddingItem(false);
                    setItemInp('');
                  }
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.tx,
                  background: C.ca,
                  border: `1px solid ${C.te}66`,
                  borderRadius: 4,
                  padding: '3px 7px',
                  outline: 'none',
                  flex: 1,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: addActionItem,
                  disabled: !itemInp.trim(),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 8px',
                    background: C.te + '22',
                    border: `1px solid ${C.te}`,
                    borderRadius: 4,
                    color: C.te,
                    cursor: itemInp.trim() ? 'pointer' : 'default',
                  },
                },
                '\u2713'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    setAddingItem(false);
                    setItemInp('');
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
                onClick: () => setAddingItem(true),
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '3px 10px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: `1px dashed ${C.bo}`,
                  background: 'transparent',
                  color: C.mu,
                  marginTop: 4,
                },
              },
              '\uFF0B Add Action Item'
            )
      )
  );
}
