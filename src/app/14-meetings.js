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
              onClick: () => setEditing(true),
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
            setShowNotes((p) => !p);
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
      /*#__PURE__*/ React.createElement(SendToDatePicker, {
        itemId: item.id,
        label: `${meetingLabel}: ${topicTitle} - ${item.text}`,
        onSend: onSend,
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onDelete,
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
          title: 'Delete action item',
        },
        '\xD7'
      )
    ),
    hasNotes && !showNotes && React.createElement('button',{
      type:'button',onClick:()=>setShowNotes(true),'aria-label':'Edit notes for '+item.text,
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
  meetingLabel,
  onUpdate,
  onDelete,
  onSend,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}) {
  const [expanded, setExpanded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [titleDraft, setTitleDraft] = useState(topic.title);
  const [dueDraft, setDueDraft] = useState(topic.dueDate || '');
  const [addingItem, setAddingItem] = useState(false);
  const [itemInp, setItemInp] = useState('');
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
    onUpdate({ resolved: !topic.resolved });
  };
  const items = topic.actionItems || [];
  const deleteItem = (iid) => {
    const item=items.find(s=>s.id===iid);
    if (item && confirmPlannerDeletion('meeting action',item.text,'Existing copies sent to To-Do are retained.')) onUpdate({actionItems:items.filter(s=>s.id!==iid)});
  };
  const moveActionItem = (iid, dir) => {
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
  };
  const updateActionItem = (iid, changes) => {
    onUpdate({
      actionItems: items.map(function (s) {
        return s.id === iid ? { ...s, ...changes } : s;
      }),
    });
  };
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
    { style: { marginBottom: 6, border: `1px solid ${C.bo}`, borderRadius: 6, overflow: 'hidden' } },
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
              isFirst: si === 0,
              isLast: si === activeItems.length - 1,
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
                  isFirst: si === 0,
                  isLast: si === doneItems.length - 1,
                });
              })
          ),
        addingItem
          ? /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 },
                onBlur:event=>{if(!event.currentTarget.contains(event.relatedTarget)){setAddingItem(false);setItemInp('');}} },
              /*#__PURE__*/ React.createElement('input', {
                autoFocus: true,
                placeholder: 'Action item\u2026',
                value: itemInp,
                onChange: (e) => setItemInp(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter') addActionItem();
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
/**
 * toLocalDT — format a Date/ISO string as a local-time 'YYYY-MM-DDTHH:mm'
 * string for datetime-local inputs. toISOString() returns UTC, which was
 * silently shifting displayed/saved meeting times by the local UTC offset
 * (5 hours for the operator’s Central timezone) — this is the fix for that bug.
 * @param {Date|string} d - Date object or ISO string.
 */
const toLocalDT = (d) => {
  var dt = d instanceof Date ? d : new Date(d);
  var pad = (n) => String(n).padStart(2, '0');
  return (
    dt.getFullYear() +
    '-' +
    pad(dt.getMonth() + 1) +
    '-' +
    pad(dt.getDate()) +
    'T' +
    pad(dt.getHours()) +
    ':' +
    pad(dt.getMinutes())
  );
};
/**
 * AttendeeTagInput — type a name and press Enter to add it as an individual
 * chip; click a chip's × to remove it. Backing value is a string array.
 * @param {string[]} names - Current attendee names.
 * @param {Function} onChange - Called with the updated names array.
 */
function AttendeeTagInput({ names, onChange, listId = 'dps-owner-options', showTags = true }) {
  const [inp, setInp] = useState('');
  const add = () => {
    var v = inp.trim();
    if (!v) return;
    if (!names.includes(v)) onChange([...names, v]);
    setInp('');
  };
  const remove = (i) => onChange(names.filter((_, idx) => idx !== i));
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    showTags && names.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 } },
        names.map((n, i) =>
          /*#__PURE__*/ React.createElement(
            'span',
            {
              key: i,
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.tx,
                background: C.su,
                border: '1px solid ' + C.bo,
                borderRadius: 10,
                padding: '2px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              },
            },
            n,
            /*#__PURE__*/ React.createElement(
              'span',
              {
                onClick: () => remove(i),
                style: { cursor: 'pointer', color: C.mu, fontSize: 11, lineHeight: 1 },
              },
              '\xD7'
            )
          )
        )
      ),
    /*#__PURE__*/ React.createElement('input', {
      value: inp,
      onChange: (e) => setInp(e.target.value),
      placeholder: 'Type a name, press Enter\u2026',
      list: listId,
      onKeyDown: (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          add();
        }
      },
      onBlur: add,
      style: {
        fontFamily: MO,
        fontSize: 11,
        color: C.tx,
        background: C.su,
        border: '1px solid ' + C.bo,
        borderRadius: 4,
        padding: '4px 7px',
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
      },
    })
  );
}
/** normAttendees — normalize a meeting's attendees field to an array, for backward compatibility with pre-fix records saved as a single comma string. */
const normAttendees =
  (a) =>
    Array.isArray(a)
      ? a
      : a
        ? String(a)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

const EMPTY_ATTENDEE_SELECTION = { teamIds: [], individuals: [], excluded: [] };
const attendeeNameKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const STANDUP_TYPE = 'Stand-up';

/** Resolves roster members and guests from the selected teams for a new or upcoming meeting. */
function resolveMeetingAttendees(selection, teams, roster) {
  const { teamIds = [], individuals = [], excluded = [] } = selection || {};
  const selectedTeams = teams.filter((team) => teamIds.includes(team.id));
  const memberIds = new Set(selectedTeams.flatMap((team) => team.memberIds.map(String)));
  const rosterNames = roster.filter((agent) => memberIds.has(String(agent.id))).map((agent) => agent.name);
  const guestNames = selectedTeams.flatMap((team) => team.guestNames || []);
  const excludedNames = new Set(excluded);
  const attendees = new Map();
  for (const name of [...rosterNames, ...guestNames, ...individuals]) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const key = attendeeNameKey(name);
    if (!excludedNames.has(key) && !attendees.has(key)) attendees.set(key, name.trim());
  }
  return [...attendees.values()];
}

function MeetingAttendeePicker({ teams, roster, selection = EMPTY_ATTENDEE_SELECTION, onChange }) {
  const rosterListId = React.useId();
  const attendees = resolveMeetingAttendees(selection, teams, roster);
  const { teamIds = [], individuals = [], excluded = [] } = selection;
  return React.createElement(
    'fieldset', { style: { margin: '0 0 10px', border: '1px solid ' + C.bo, borderRadius: 6, padding: 8, minWidth: 0 } },
    React.createElement('legend', null, 'Attendees'),
    teams.length > 0 && React.createElement('div', { style: { display: 'flex', gap: '5px 12px', flexWrap: 'wrap', marginBottom: 8 } },
      teams.map((team) => React.createElement('label', { key: team.id },
        React.createElement('input', {
          type: 'checkbox', checked: teamIds.includes(team.id),
          onChange: (event) => onChange({ ...selection, teamIds: event.target.checked
            ? [...teamIds, team.id] : teamIds.filter((id) => id !== team.id) }),
        }), team.name))),
    React.createElement('datalist', { id: rosterListId },
      [...new Set(roster.map((agent) => agent.name))].map((name) => React.createElement('option', { key: name, value: name }))),
    React.createElement(AttendeeTagInput, {
      names: individuals, listId: rosterListId, showTags: false,
      onChange: (names) => {
        const added = new Set(names.filter((name) => !individuals.includes(name)).map(attendeeNameKey));
        onChange({ ...selection, individuals: names, excluded: excluded.filter((name) => !added.has(name)) });
      },
    }),
    attendees.length > 0 && React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 } },
      attendees.map((name) => React.createElement('button', {
        key: attendeeNameKey(name), type: 'button', style: snapshotButtonStyle,
        'aria-label': 'Remove ' + name + ' from attendees',
        onClick: () => onChange({ ...selection, excluded: [...excluded, attendeeNameKey(name)],
          individuals: individuals.filter((item) => attendeeNameKey(item) !== attendeeNameKey(name)) }),
      }, name + ' ×'))),
    excluded.length > 0 && React.createElement('button', {
      type: 'button', onClick: () => onChange({ ...selection, excluded: [] }), style: snapshotButtonStyle,
    }, 'Restore removed team attendees')
  );
}

function appendTeamGuest(names, input) {
  const name = input.trim();
  if (!name || names.some((existing) => attendeeNameKey(existing) === attendeeNameKey(name))) return names;
  return [...names, name];
}

function MeetingTeamsEditor({ teams, roster, onChange, onClose }) {
  const [draft, setDraft] = useState(null);
  const [guestInput, setGuestInput] = useState('');
  const name = draft?.name.trim() || '';
  const guestNames = draft?.guestNames || [];
  const duplicateName = teams.some((team) => team.id !== draft?.id && attendeeNameKey(team.name) === attendeeNameKey(name));
  const editTeam = (team) => {
    setDraft(team);
    setGuestInput('');
  };
  const addGuest = () => {
    setDraft({ ...draft, guestNames: appendTeamGuest(guestNames, guestInput) });
    setGuestInput('');
  };
  return React.createElement(
    Modal, { onClose, width: 550 },
    React.createElement('section', { role: 'dialog', 'aria-label': 'Manage meeting teams', style: { padding: 16 } },
      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' } },
        React.createElement('h2', { style: { margin: '0 0 8px', fontSize: 17 } }, 'Manage Teams'),
        React.createElement('button', { type: 'button', onClick: onClose, style: snapshotButtonStyle }, 'Close')),
      React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' } },
        teams.map((team) => React.createElement('button', {
          key: team.id, type: 'button', style: snapshotButtonStyle, onClick: () => editTeam(team),
        }, team.name)),
        React.createElement('button', { type: 'button', style: snapshotButtonStyle,
          onClick: () => editTeam({ id: nid(), name: '', memberIds: [] }) }, 'New Team')),
      draft && React.createElement('form', { onSubmit: (event) => {
        event.preventDefault();
        if (!name || duplicateName) return;
        const team = { ...draft, name, guestNames: appendTeamGuest(guestNames, guestInput) };
        onChange((current) => current.some((item) => item.id === team.id)
          ? current.map((item) => item.id === team.id ? team : item) : [...current, team]);
        editTeam(null);
      } },
        React.createElement('input', { 'aria-label': 'Team name', placeholder: 'Team name', value: draft.name,
          onChange: (event) => setDraft({ ...draft, name: event.target.value }),
          style: { ...snapshotButtonStyle, width: '100%', boxSizing: 'border-box', cursor: 'text' } }),
        duplicateName && React.createElement('p', { role: 'status', style: { color: C.yl } }, 'A team already has that name.'),
        React.createElement('div', { style: { display: 'grid', gap: 4, maxHeight: '35vh', overflowY: 'auto', margin: '10px 0' } },
          roster.map((agent) => {
            const id = String(agent.id);
            const selected = draft.memberIds.map(String).includes(id);
            return React.createElement('label', { key: id },
              React.createElement('input', { type: 'checkbox', checked: selected,
                onChange: () => setDraft({ ...draft, memberIds: selected
                  ? draft.memberIds.filter((item) => String(item) !== id) : [...draft.memberIds, id] }) }),
              agent.name);
          })),
        React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 } },
          guestNames.map((guest) => React.createElement('button', {
            key: attendeeNameKey(guest), type: 'button', style: snapshotButtonStyle,
            'aria-label': 'Remove ' + guest + ' from team',
            onClick: () => setDraft({ ...draft, guestNames: guestNames.filter((item) => item !== guest) }),
          }, guest + ' ×'))),
        React.createElement('div', { style: { display: 'flex', gap: 6, marginBottom: 10 } },
          React.createElement('input', {
            'aria-label': 'Name outside the roster', placeholder: 'Name outside the roster',
            value: guestInput, onChange: (event) => setGuestInput(event.target.value),
            onKeyDown: (event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              addGuest();
            },
            style: { ...snapshotButtonStyle, flex: 1, minWidth: 0, cursor: 'text' },
          }),
          React.createElement('button', { type: 'button', style: snapshotButtonStyle,
            onClick: addGuest, disabled: !guestInput.trim() }, 'Add Guest')),
        React.createElement('div', { style: { display: 'flex', gap: 6 } },
          React.createElement('button', { type: 'submit', style: snapshotButtonStyle, disabled: !name || duplicateName }, 'Save Team'),
          teams.some((team) => team.id === draft.id) && React.createElement('button', {
            type: 'button', style: snapshotButtonStyle, onClick: () => {
              if (window.confirm('Delete team "' + draft.name + '"?')) {
                onChange((current) => current.filter((team) => team.id !== draft.id));
                editTeam(null);
              }
            },
          }, 'Delete Team'))))
  );
}

/** Gives legacy, manually created and recurring stand-ups the same label. */
function isStandupType(type) {
  return typeof type === 'string' && /^stand[ -]?up$/i.test(type.trim());
}

function StandupBadge() {
  return React.createElement('span', {
    style: { color: C.te, background: C.te + '15', border: '1px solid ' + C.te + '55',
      borderRadius: 4, padding: '2px 6px', fontSize: 10, whiteSpace: 'nowrap' },
  }, STANDUP_TYPE);
}
/**
 * MeetingsTab — Standup & Meetings log. Master-detail layout: meetings list
 * (sorted newest-first) on the left, selected meeting's topics/action items
 * on the right using the same accordion pattern as Personal Projects.
 * @param {Object[]} meetings - Array of meeting objects.
 * @param {Function} setMeetings - State setter for meetings array.
 * @param {string[]} meetingTypes - Editable predefined meeting type list.
 * @param {Function} setMeetingTypes - State setter for meeting types list.
 * @param {Object[]} agents - Agent roster (for owner autocomplete).
 * @param {Function} setSd - DPS state setter (used for day-level task injection).
 */
/** Read-only dated options, with durable group and linked task identities. */
function meetingTodoImportOptions(state,date,today) {
  if (!isPlannerDate(date)) return [];
  const tasks=plannerTasksForDate(state,date);
  const groups=plannerTaskGroupsForDate(state,date,today);
  const grouped=new Set(groups.map(g=>g.id));
  const done=new Set((state['done-'+date]||[]).map(String));
  const queue=state['deferred-'+date]||{};
  const active=new Map(tasks.filter(t=>t.subtaskId&&!t.backlogArchived&&!t.subtaskMovedTo&&!Object.hasOwn(queue,t.id)&&!done.has(String(t.id))).map(t=>[t.subtaskId,t]));
  const links=plannerTaskLinkIndex(Object.entries(state).filter(([k,v])=>k.startsWith('tasks-')&&Array.isArray(v)));
  const options=[];
  for(const group of groups) {
    const groupKey='group:'+group.id;
    const children=group.members.map(m=>{
      const view=todoGroupMemberView(m,active);
      return {key:'subtask:'+m.item.subtaskId,item:view==='completed'?(m.completion?.item||m.item):view==='active'?active.get(m.item.subtaskId):m.item,done:m.completed,status:view};
    });
    options.push({key:groupKey,topicKey:groupKey,parent:group.parent,children,label:'Master: '+group.parent.text+' ('+children.length+')'});
    for(const child of children) options.push({key:child.key,topicKey:groupKey,parent:group.parent,children:[child],label:'  ↳ '+group.parent.text+' / '+child.item.text+(child.status==='active'?'':' · '+child.status)});
  }
  for(const item of [...tasks].sort((a,b)=>Number(!!a.subtaskMovedTo)-Number(!!b.subtaskMovedTo))) {
    if(item.isMainTask||grouped.has(item.taskGroupId)||item.backlogArchived)continue;
    const key='task:'+([...plannerIdentityKeys(links,date,item)].sort()[0]);
    if(options.some(o=>o.key===key))continue;
    options.push({key,topicKey:key,parent:item,children:null,done:done.has(String(item.id)),label:item.text+(done.has(String(item.id))?' · completed':item.subtaskMovedTo||Object.hasOwn(queue,item.id)?' · deferred':'')});
  }
  return options;
}

/** Copy agenda data without altering original To-Do records or overwriting edited meeting notes. */
function importPlannerTaskToMeeting(meeting,option) {
  if (!option || !option.parent || !option.topicKey) return meeting;
  const topics=meeting.topics||[];
  const existing=topics.find(t=>t.plannerSourceKey===option.topicKey);
  const details=item=>({
    ...(typeof item.notes==='string'&&{notes:item.notes}),
    ...(isPlannerDate(item.dueDate)&&{dueDate:item.dueDate}),
    ...(Object.hasOwn(priOrder,item.priority)&&{priority:item.priority}),
    ...(plannerTaskWebUrl(item.webUrl)&&{webUrl:plannerTaskWebUrl(item.webUrl)}),
  });
  const imported=new Set(topics.flatMap(t=>(t.actionItems||[]).map(a=>a.plannerSourceKey)));
  const additions=(option.children||[]).filter(c=>!imported.has(c.key)).map(c=>({
    id:nid(),text:c.item.text,owner:'',done:!!c.done,...details(c.item),plannerSourceKey:c.key,
  }));
  if(existing) {
    if(!additions.length)return meeting;
    return {...meeting,topics:topics.map(t=>t===existing?{...t,actionItems:[...(t.actionItems||[]),...additions],resolved:!!t.resolved&&additions.every(a=>a.done)}:t)};
  }
  const topic={id:nid(),title:option.parent.text,notes:'',...details(option.parent),resolved:option.children===null?!!option.done:!!(additions.length&&additions.every(a=>a.done)),plannerSourceKey:option.topicKey,actionItems:additions};
  return {...meeting,topics:[...topics,topic]};
}

function MeetingsTab({
  plannerState,
  plannerDate,
  meetings,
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
  const [selectedId, setSelectedId] = useState(null);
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
  const updateTopic = (mid, tid, changes) =>
    setMeetings((current) =>
      current.map((m) =>
        m.id !== mid
          ? m
          : { ...m, topics: (m.topics || []).map((t) => (t.id === tid ? { ...t, ...changes } : t)) }
      )
    );
  const deleteTopic = (mid, tid) => {
    const topic=meetings.find(m=>m.id===mid)?.topics?.find(t=>t.id===tid);
    if (!topic || !confirmPlannerDeletion('meeting topic',topic.title || topic.text,'Includes '+(topic.actionItems||[]).length+' action item(s). Existing copies sent to To-Do are retained.')) return;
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
  };
  const sendActionItemToDate = (date, meeting, item, topic) => {
    if(!item?.text)return;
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
              React.createElement('button',{type:'button',style:snapshotButtonStyle,disabled:!importOption,onClick:copyToMeeting},'Copy to meeting')),
            React.createElement('div',{style:{color:C.mu,fontSize:10,marginTop:5}},'Master tasks include all saved subtasks and completion states. Choose one subtask to copy only that item.'),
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
              topic: t,
              meetingLabel: `${selected.title || selected.type} ${fmtWhen(selected.timestamp)}`,
              onUpdate: (changes) => updateTopic(selected.id, t.id, changes),
              onDelete: () => deleteTopic(selected.id, t.id),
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
                  autoFocus: true,
                  placeholder: 'Topic\u2026',
                  value: topicInp,
                  onChange: (e) => setTopicInp(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === 'Enter') addTopic();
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

