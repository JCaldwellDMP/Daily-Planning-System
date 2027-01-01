// ── Section 16: Personal Projects Tab ──
// Tracks personal projects, milestones, and steps. Users can send project work to a selected day in the
// planner.

/**
 * SendToDatePicker — inline date picker for scheduling a milestone step to a day.
 * Appears inline within StepRow and TaskRow to send items to the Collect tab.
 * @param {string} itemId - ID of the step or task being sent.
 * @param {string} label - Display label for the picker button.
 * @param {Function} onSend - Called with (itemId, dateStr) when date is chosen.
 */
function SendToDatePicker({ itemId, label, onSend }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState('');
  const [toast, setToast] = useState(false);
  const send = () => {
    if (!date) return;
    onSend(date);
    setToast(true);
    setOpen(false);
    setDate('');
    setTimeout(() => setToast(false), 1800);
  };
  if (toast)
    return /*#__PURE__*/ React.createElement(
      'span',
      { style: { fontFamily: MO, fontSize: 10, color: C.te, flexShrink: 0 } },
      '\u2713 On date'
    );
  if (!open)
    return /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: () => {
          setDate(localISO());
          setOpen(true);
        },
        title: `Send "${label}" to a date`,
        style: {
          fontFamily: MO,
          fontSize: 10,
          padding: '2px 7px',
          borderRadius: 4,
          cursor: 'pointer',
          border: `1px solid ${C.bo}`,
          background: C.ca,
          color: C.mu,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        },
      },
      '\u2192 Date'
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 } },
    /*#__PURE__*/ React.createElement('input', {
      type: 'date',
      'aria-label': 'Planned date for ' + label,
      value: date,
      onChange: (e) => setDate(e.target.value),
      autoFocus: true,
      style: {
        fontFamily: MO,
        fontSize: 10,
        background: C.ca,
        border: `1px solid ${C.te}`,
        borderRadius: 4,
        padding: '2px 5px',
        color: C.tx,
        outline: 'none',
      },
    }),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: send,
        disabled: !date,
        style: {
          fontFamily: MO,
          fontSize: 10,
          padding: '2px 7px',
          background: date ? C.te + '33' : C.ca,
          border: `1px solid ${date ? C.te : C.bo}`,
          borderRadius: 4,
          color: date ? C.te : C.mu,
          cursor: date ? 'pointer' : 'default',
          whiteSpace: 'nowrap',
        },
      },
      '\u2713 Send'
    ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: () => {
          setOpen(false);
          setDate('');
        },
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
 * StepRow — individual step row within a project milestone.
 * Supports complete toggle, text edit, reorder, move between milestones, send-to-date,
 * delete, and notes editing.
 * @param {Object} step - Step object {id, text, complete, completeDate, notes}.
 * @param {string} milestoneTitle - Parent milestone title (for display).
 * @param {string} projectTitle - Parent project title (for display).
 */
function SharedTaskDetails({task,onUpdate,completed=false}) {
  if(!onUpdate)return null;
  return React.createElement(React.Fragment,null,
    React.createElement('select',{value:task.priority||'','aria-label':'Priority for '+task.text,onClick:e=>e.stopPropagation(),
      onChange:e=>onUpdate({priority:e.target.value||null}),style:{fontFamily:MO,fontSize:10,color:PD[task.priority]||C.mu,background:C.ca,border:'1px solid '+(PD[task.priority]||C.bo),borderRadius:4,padding:'2px 4px'}},
      React.createElement('option',{value:''},'Priority'),
      Object.keys(priOrder).map(p=>React.createElement('option',{key:p,value:p},p))),
    React.createElement(TaskDueDate,{task,completed,onUpdate:(_,dueDate)=>onUpdate({dueDate})}),
    React.createElement(TaskWebLink,{task,onUpdate:(_,webUrl)=>onUpdate({webUrl})}),
    !completed&&React.createElement(GrowthWaitingControl,{task,onUpdate:waitingOn=>onUpdate({waitingOn})}),
    !completed&&React.createElement(GrowthPriorityOrder,{task,onUpdate,allowPin:true}));
}

function NestedProjectSubtasks({step,onUpdate}) {
  const [draft,setDraft]=useState('');
  const children=step.subtasks||[];
  const update=(id,changes)=>onUpdate({subtasks:children.map(c=>c.id===id?projectCompletionUpdate(c,changes):c)});
  const add=()=>{if(!draft.trim())return;onUpdate({subtasks:[...children,{id:nid(),text:draft.trim(),done:false,notes:''}]});setDraft('');};
  return React.createElement('div',{style:{marginLeft:28,borderLeft:'1px solid '+C.bo,paddingLeft:8}},
    children.map(c=>React.createElement('div',{key:c.id,style:{display:'flex',gap:6,alignItems:'center',margin:'3px 0'}},
      React.createElement('input',{type:'checkbox',checked:!!c.done,'aria-label':'Complete subtask '+c.text,onChange:()=>update(c.id,{done:!c.done})}),
      React.createElement('input',{key:c.text,defaultValue:c.text,'aria-label':'Edit subtask '+c.text,onBlur:e=>{const text=e.target.value.trim();if(text&&text!==c.text)update(c.id,{text});else e.target.value=c.text;},style:{flex:1,background:C.ca,color:C.tx,border:'1px solid '+C.bo}}),
      React.createElement('button',{onClick:()=>{if(confirmPlannerDeletion('project subtask',c.text,''))onUpdate({subtasks:children.filter(x=>x.id!==c.id)});}},'Delete'))),
    React.createElement('div',{style:{display:'flex',gap:4}},React.createElement('input',{value:draft,placeholder:'New subtask',onChange:e=>setDraft(e.target.value),onKeyDown:e=>{if(e.key==='Enter'){e.preventDefault();add();}},style:{flex:1,background:C.ca,color:C.tx,border:'1px solid '+C.bo}}),React.createElement('button',{onClick:add,disabled:!draft.trim()},'Add subtask')));
}

function StepRow({
  step,
  milestoneTitle,
  projectTitle,
  onToggle,
  onEditText,
  onSend,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  onMove,
  otherMilestones,
  onEditNotes,
  onEditDetails,
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(step.text);
  const [showNotes, setShowNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(step.notes || '');
  const [showMoveSelect, setShowMoveSelect] = useState(false);
  const commit = () => {
    if (val.trim()) onEditText(val.trim());
    setEditing(false);
  };
  const commitNotes = () => {
    if (onEditNotes) onEditNotes(notesVal);
  };
  const hasNotes = !!(step.notes && step.notes.trim());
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
          flexWrap:'wrap',
          alignItems: 'center',
          padding: '5px 8px',
          borderRadius: showNotes ? '5px 5px 0 0' : 5,
          background: C.su,
        },
      },
      /*#__PURE__*/ React.createElement('input', {
        type: 'checkbox',
        checked: !!step.done,'aria-label':'Complete '+step.text,
        onChange: onToggle,
        style: { accentColor: C.te, flexShrink: 0, cursor: 'pointer' },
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
                setVal(step.text);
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
              flex: 1,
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
                color: step.done ? C.mu : C.tx,
                flex: 1,
                cursor: 'text',
                textDecoration: step.done ? 'line-through' : 'none',
                padding: '2px 0',
                borderBottom: `1px dashed ${C.bo}`,
              },
            },
            todoTaskTitle(step.text)
          ),
      React.createElement(SharedTaskDetails,{task:step,completed:!!step.done,onUpdate:onEditDetails}),
      React.createElement(ProjectCompletionControl,{item:step,onChange:onEditDetails}),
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
      otherMilestones &&
        otherMilestones.length > 0 &&
        (showMoveSelect
          ? /*#__PURE__*/ React.createElement(
              'select',
              {
                autoFocus: true,
                defaultValue: '',
                onChange: (e) => {
                  if (e.target.value && onMove) {
                    onMove(e.target.value);
                    setShowMoveSelect(false);
                  }
                },
                onBlur: () => setShowMoveSelect(false),
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  background: C.ca,
                  color: C.tx,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 4,
                  padding: '2px 4px',
                  maxWidth: 110,
                },
              },
              /*#__PURE__*/ React.createElement('option', { value: '' }, 'Move to\u2026'),
              otherMilestones.map((m) =>
                /*#__PURE__*/ React.createElement('option', { key: m.id, value: m.id }, m.title)
              )
            )
          : /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  setShowMoveSelect(true);
                },
                title: 'Move to another milestone',
                style: {
                  background: 'transparent',
                  border: 'none',
                  color: C.pu,
                  cursor: 'pointer',
                  fontSize: 10,
                  padding: '0 2px',
                  flexShrink: 0,
                },
              },
              '\u21C4'
            )),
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
        itemId: step.id,
        label: `${projectTitle}: ${milestoneTitle} - ${step.text}`,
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
          title: 'Delete step',
        },
        '\xD7'
      )
    ),
    hasNotes && !showNotes && React.createElement('button',{
      type:'button',onClick:()=>setShowNotes(true),'aria-label':'Edit notes for '+step.text,
      style:{display:'block',width:'100%',textAlign:'left',fontFamily:MO,fontSize:10,color:C.mu,background:C.ca,border:'1px solid '+C.bo,borderRadius:4,padding:'4px 8px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',cursor:'pointer'}
    }, step.notes.trim()),
    showNotes &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: C.su,
            borderRadius: '0 0 5px 5px',
            padding: '4px 8px 6px 28px',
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
          placeholder: 'Step notes\u2026',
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
      ),
    onEditDetails && React.createElement(NestedProjectSubtasks,{step,onUpdate:onEditDetails})
  );
}
/**
 * TaskRow — individual task row within a project (non-milestone task).
 * Supports complete toggle, text edit, reorder, send-to-date, delete, and notes.
 * @param {Object} task - Task object {id, text, complete, completeDate, notes}.
 * @param {string} projectTitle - Parent project title (for display).
 */
function TaskRow({
  task,
  projectTitle,
  onToggle,
  onEditText,
  onSend,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  onEditNotes,
  onEditDetails,
  onEditDateCreated,
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(task.text);
  const [showNotes, setShowNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(task.notes || '');
  const commit = () => {
    if (val.trim()) onEditText(val.trim());
    setEditing(false);
  };
  const commitNotes = () => {
    if (onEditNotes) onEditNotes(notesVal);
  };
  const hasNotes = !!(task.notes && task.notes.trim());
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
    { style: { marginBottom: 4 } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 4,
          alignItems: 'center',
          padding: '6px 10px',
          flexWrap: 'wrap',
          borderRadius: showNotes ? '5px 5px 0 0' : 5,
          background: C.su,
          border: `1px solid ${C.bo}`,
        },
      },
      /*#__PURE__*/ React.createElement('input', {
        type: 'checkbox',
        checked: !!task.done,'aria-label':'Complete '+task.text,
        onChange: onToggle,
        style: { accentColor: C.te, flexShrink: 0, cursor: 'pointer' },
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
                setVal(task.text);
              }
            },
            style: {
              fontFamily: MO,
              fontSize: 12,
              color: C.tx,
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${C.bo}`,
              outline: 'none',
              flex: 1,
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
                fontSize: 12,
                color: task.done ? C.mu : C.tx,
                flex: 1,
                cursor: 'text',
                textDecoration: task.done ? 'line-through' : 'none',
                padding: '2px 0',
                borderBottom: `1px dashed ${C.bo}`,
              },
            },
            todoTaskTitle(task.text)
          ),
      React.createElement(SharedTaskDetails,{task:task,completed:!!task.done,onUpdate:onEditDetails}),
      React.createElement(ProjectCompletionControl,{item:task,onChange:onEditDetails}),
      onEditDateCreated && React.createElement(ProjectCreatedControl, { item: task, onChange: onEditDateCreated }),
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
        itemId: task.id,
        label: `${projectTitle}: ${task.text}`,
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
          title: 'Delete task',
        },
        '\xD7'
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
            background: C.su,
            borderRadius: '0 0 5px 5px',
            padding: '3px 10px 4px 34px',
            borderTop: '1px solid ' + C.bo,
            border: '1px solid ' + C.bo,
            borderTop: 'none',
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
          (task.notes || '').trim()
        )
      ),
    hasNotes && !showNotes && React.createElement('button',{
      type:'button',onClick:()=>setShowNotes(true),'aria-label':'Edit notes for '+task.text,
      style:{display:'block',width:'100%',textAlign:'left',fontFamily:MO,fontSize:10,color:C.mu,background:C.ca,border:'1px solid '+C.bo,borderRadius:4,padding:'4px 8px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',cursor:'pointer'}
    }, task.notes.trim()),
    showNotes &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: C.su,
            borderRadius: '0 0 5px 5px',
            padding: '4px 10px 6px 10px',
            borderTop: '1px solid ' + C.bo,
            border: '1px solid ' + C.bo,
            borderTop: 'none',
          },
        },
        /*#__PURE__*/ React.createElement('textarea', {
          value: notesVal,
          onChange: (e) => setNotesVal(e.target.value),
          onBlur: commitNotes,
          onKeyDown: (event) => closeTaskNotesOnEnter(event, setShowNotes),
          autoFocus: true,
          placeholder: 'Task notes...',
          title: 'Enter saves · Shift+Enter adds a line',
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
      )
  );
}
const MS_STATUS_OPTS = ['not-started', 'in-progress', 'done'];
const MS_STATUS_LABEL = { 'not-started': 'Not Started', 'in-progress': 'In Progress', done: 'Done' };
const MS_STATUS_COLOR = { 'not-started': C.mu, 'in-progress': C.yl, done: C.gr };
