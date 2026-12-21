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
    React.createElement(TaskWebLink,{task,onUpdate:(_,webUrl)=>onUpdate({webUrl})}));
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
        checked: !!step.done,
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
      )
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
        checked: !!task.done,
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
/**
 * MilestoneRow — accordion milestone row with inline step management.
 * Renders the milestone header with status, steps list, and add-step form.
 * Supports reorder, status change, send-to-date, move steps between milestones.
 * @param {Object} milestone - Milestone object {id, title, status, steps, tasks}.
 * @param {string} projectTitle - Parent project title (for display context).
 * @param {Function} onUpdate - Called with the updated milestone on any change.
 */
function MilestoneRow({
  milestone,
  projectTitle,
  onUpdate,
  onDelete,
  onSend,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  otherMilestones,
  onMoveStep,
}) {
  const [expanded, setExpanded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [titleDraft, setTitleDraft] = useState(milestone.title);
  const [dueDraft, setDueDraft] = useState(milestone.dueDate || '');
  const [addingStep, setAddingStep] = useState(false);
  const [stepInp, setStepInp] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(milestone.notes || '');
  const commitNotes = () => {
    onUpdate({ notes: notesVal });
  };
  const hasNotes = !!(milestone.notes && milestone.notes.trim());
  const saveEdit = () => {
    if (titleDraft.trim()) onUpdate({ title: titleDraft.trim(), dueDate: dueDraft || null });
    setEditMode(false);
  };
  const cancelEdit = () => {
    setTitleDraft(milestone.title);
    setDueDraft(milestone.dueDate || '');
    setEditMode(false);
  }; // Checkbox done toggle: check → done, uncheck → in-progress
  const toggleDone = (e) => {
    e.stopPropagation();
    onUpdate({ done: !milestone.done, status: !milestone.done ? 'done' : 'in-progress' });
  };
  const steps = milestone.steps || [];
  const deleteStep = (sid) => {
    const step=steps.find(s=>s.id===sid);
    if (step && confirmPlannerDeletion('project step',step.text,'Existing copies sent to To-Do are retained.')) onUpdate({steps:steps.filter(s=>s.id!==sid)});
  };
  const moveStep = (sid, dir) => {
    var idx = steps.findIndex((s) => s.id === sid);
    var j = idx + dir;
    if (idx < 0 || j < 0 || j >= steps.length) return;
    var next = steps.slice();
    var tmp = next[idx];
    next[idx] = next[j];
    next[j] = tmp;
    onUpdate({ steps: next });
  };
  const addStep = () => {
    const text = stepInp.trim();
    if (!text) return;
    onUpdate({ steps: [...steps, { id: nid(), text, done: false, notes: '' }] });
    setStepInp('');
  };
  const isDone = !!milestone.done;
  const effStatus = isDone ? 'done' : milestone.status || 'not-started';
  const col = MS_STATUS_COLOR[effStatus] || C.mu;
  const stepsDone = steps.filter((s) => s.done).length;
  const stepsPct = steps.length > 0 ? Math.round((stepsDone / steps.length) * 100) : 0;
  const stepsBarCol = stepsPct === 100 ? C.gr : stepsPct >= 50 ? C.te : C.mu;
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
  const updateStep = (sid, changes) => {
    var newSteps = steps.map(function (s) {
      return s.id === sid ? { ...s, ...changes } : s;
    });
    var allDone =
      newSteps.length > 0 &&
      newSteps.every(function (s) {
        return s.done;
      });
    if (allDone && !isDone) {
      onUpdate({ steps: newSteps, done: true, status: 'done' });
      setExpanded(false);
    } else if (!allDone && isDone) {
      onUpdate({ steps: newSteps, done: false, status: 'in-progress' });
    } else {
      onUpdate({ steps: newSteps });
    }
  };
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
          flexWrap: 'wrap',
          background: C.ca,
          cursor: 'pointer',
        },
        onClick: () => setExpanded((p) => !p),
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          onClick: toggleDone,
          style: {
            width: 16,
            height: 16,
            borderRadius: 4,
            border: '2px solid ' + (isDone ? C.gr : C.bo),
            background: isDone ? C.gr : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            cursor: 'pointer',
          },
        },
        isDone &&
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
            color: isDone ? C.mu : C.tx,
            flex: 1,
            textDecoration: isDone ? 'line-through' : 'none',
            padding: '2px 0',
          },
        },
        todoTaskTitle(milestone.title)
      ),
      React.createElement(SharedTaskDetails,{task:{...milestone,text:milestone.title},completed:isDone,onUpdate}),
      React.createElement(ProjectCreatedControl, { item: milestone, onChange: (dateCreated) => onUpdate({ dateCreated }) }),
      /*#__PURE__*/ React.createElement(
        'select',
        {
          value: effStatus,
          onClick: (e) => e.stopPropagation(),
          onChange: (e) => {
            e.stopPropagation();
            onUpdate({ status: e.target.value, done: e.target.value === 'done' });
          },
          style: {
            fontFamily: MO,
            fontSize: 10,
            color: col,
            background: C.ca,
            border: `1px solid ${col}44`,
            borderRadius: 4,
            padding: '2px 5px',
            cursor: 'pointer',
            outline: 'none',
            flexShrink: 0,
          },
        },
        MS_STATUS_OPTS.map((s) =>
          /*#__PURE__*/ React.createElement('option', { key: s, value: s }, MS_STATUS_LABEL[s])
        )
      ),
      steps.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { width: 48, height: 4, background: C.bo, borderRadius: 2, overflow: 'hidden' } },
            /*#__PURE__*/ React.createElement('div', {
              style: {
                height: '100%',
                width: stepsPct + '%',
                background: stepsBarCol,
                borderRadius: 2,
                transition: 'width .3s',
              },
            })
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: stepsBarCol, minWidth: 24 } },
            stepsDone,
            '/',
            steps.length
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
            setTitleDraft(milestone.title);
            setDueDraft(milestone.dueDate || '');
            setEditMode(true);
            setExpanded(true);
          },
          title: 'Edit milestone',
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
        'div',
        { onClick: (e) => e.stopPropagation(), style: { flexShrink: 0 } },
        /*#__PURE__*/ React.createElement(SendToDatePicker, {
          itemId: milestone.id,
          label: `${projectTitle}: ${milestone.title}`,
          onSend: onSend,
        })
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
          title: 'Delete milestone',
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
                'due date'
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
              (milestone.notes || '').trim()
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
              placeholder: 'Milestone notes...',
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
        steps.length === 0 &&
          !addingStep &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, paddingBottom: 4 } },
            'No steps yet.'
          ),
        steps
          .filter((s) => !s.done)
          .map((s, si) => {
            var activeSteps = steps.filter((s) => !s.done);
            return /*#__PURE__*/ React.createElement(StepRow, {
              key: s.id,
              step: s,
              milestoneTitle: milestone.title,
              projectTitle: projectTitle,
              onToggle: () => updateStep(s.id, { done: !s.done }),
              onEditText: (text) => updateStep(s.id, { text }),
              onEditNotes: (notes) => updateStep(s.id, { notes }),
              onEditDetails: changes=>updateStep(s.id,changes),
              onSend: (date) => onSend(date, s),
              onDelete: () => deleteStep(s.id),
              onMoveUp: () => moveStep(s.id, -1),
              onMoveDown: () => moveStep(s.id, 1),
              isFirst: si === 0,
              isLast: si === activeSteps.length - 1,
              otherMilestones: otherMilestones || [],
              onMove: (toMsId) => {
                if (onMoveStep) onMoveStep(s, toMsId);
              },
            });
          }),
        steps.filter((s) => s.done).length > 0 &&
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
              'Completed (' + steps.filter(s=>s.done).length + ')'
            ),
            steps
              .filter((s) => s.done)
              .map((s, si) => {
                var doneSteps = steps.filter((s) => s.done);
                return /*#__PURE__*/ React.createElement(StepRow, {
                  key: s.id,
                  step: s,
                  milestoneTitle: milestone.title,
                  projectTitle: projectTitle,
                  onToggle: () => updateStep(s.id, { done: !s.done }),
                  onEditText: (text) => updateStep(s.id, { text }),
                  onEditNotes: (notes) => updateStep(s.id, { notes }),
              onEditDetails: changes=>updateStep(s.id,changes),
                  onSend: (date) => onSend(date, s),
                  onDelete: () => deleteStep(s.id),
                  onMoveUp: () => moveStep(s.id, -1),
                  onMoveDown: () => moveStep(s.id, 1),
                  isFirst: si === 0,
                  isLast: si === doneSteps.length - 1,
                  otherMilestones: otherMilestones || [],
                  onMove: (toMsId) => {
                    if (onMoveStep) onMoveStep(s, toMsId);
                  },
                });
              })
          ),
        addingStep
          ? /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 },
                onBlur: (event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setAddingStep(false);
                    setStepInp('');
                  }
                } },
              /*#__PURE__*/ React.createElement('input', {
                autoFocus: true,
                placeholder: 'Step text\u2026',
                value: stepInp,
                onChange: (e) => setStepInp(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter') addStep();
                  if (e.key === 'Escape') {
                    setAddingStep(false);
                    setStepInp('');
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
                  onClick: addStep,
                  disabled: !stepInp.trim(),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 8px',
                    background: C.te + '22',
                    border: `1px solid ${C.te}`,
                    borderRadius: 4,
                    color: C.te,
                    cursor: stepInp.trim() ? 'pointer' : 'default',
                  },
                },
                '\u2713'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    setAddingStep(false);
                    setStepInp('');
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
                onClick: () => setAddingStep(true),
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
              '\uFF0B Add Step'
            )
      )
  );
}

// ── DailyPlanner ──────────────────────────────────────────────────────────────
const STATUS_OPTS = ['active', 'on-hold', 'complete'];
const STATUS_LABEL = { active: 'Active', 'on-hold': 'On Hold', complete: 'Complete' };
const STATUS_COLOR = { active: C.bl, 'on-hold': C.or, complete: C.gr };
const ARCHIVED_PROJECT_COLOR = '#858da1';
const projectStatusColor = (project) => project.archived === true
  ? ARCHIVED_PROJECT_COLOR : STATUS_COLOR[project.status] || C.bo;

/** Existing projects have an ISO creation timestamp; legacy items with no date remain unknown. */
function projectCreatedDate(item) {
  if (isPlannerDate(item.dateCreated)) return item.dateCreated;
  if (typeof item.created === 'string') {
    if (isPlannerDate(item.created)) return item.created;
    const original = new Date(item.created);
    if (Number.isFinite(original.getTime())) return localISO(original);
  }
  return '';
}
function projectMatchesFilter(project, filter) {
  if (filter === 'archived') return project.archived === true;
  return project.archived !== true && (filter === 'all' || project.status === filter);
}
function ProjectCreatedControl({ item, onChange }) {
  const actual = projectCreatedDate(item);
  return React.createElement(PlannerDateControl, {
    buttonText: actual ? 'Created ' + inputFmt(actual) : 'Set Date Created',
    fieldLabel: 'Date Created', context: item.title || item.text,
    initialDate: actual || localISO(), onSave: onChange,
  });
}
function ProjectPriorityControl({ item, onChange }) {
  const hasPriority = Object.hasOwn(priOrder, item.priority);
  return React.createElement('select', {
    value: hasPriority ? item.priority : '', 'aria-label': 'Priority for ' + (item.title || item.text),
    title: 'Set or change priority', onClick: (event) => event.stopPropagation(),
    onChange: (event) => onChange(event.target.value),
    style: { ...snapshotButtonStyle, fontSize: 10, padding: '3px 6px', colorScheme: 'dark',
      color: hasPriority ? PD[item.priority] : C.mu, borderColor: hasPriority ? PD[item.priority] : C.bo },
  }, React.createElement('option', { value: '' }, hasPriority ? 'No priority' : '+ Priority'),
    Object.keys(priOrder).map((priority) => React.createElement('option', { key: priority, value: priority }, priority)));
}

/** Matches the title written to To-Do by both personal and department project date pickers. */
function projectPlannerTitle(project, item, step) {
  const title = item.type === 'milestone' ? item.title : item.text;
  return project.title + ': ' + title + (step ? ' - ' + step.text : '');
}

/** Adds just the selected steps beneath their milestone on the work date. Existing rows keep their original data. */
function linkedPlannerSendExists(state, date, identity) {
  const matches = task => !task.isMainTask && Object.entries(identity).every(([key,value]) => String(task[key]) === String(value));
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day=key.slice(6), deferred=state['deferred-'+day]||{};
    if (tasks.some(task => matches(task) && (day===date || deferred[task.id]===date || task.subtaskMovedTo===date))) return true;
  }
  return false;
}
function sendLinkedPlannerTask(state,date,identity,item,title,source,fallbackPriority='Medium') {
  if(!isPlannerDate(date)||!title?.trim()||!Object.keys(identity).length||!Object.values(identity).every(isTaskId)||linkedPlannerSendExists(state,date,identity))return state;
  const priority=Object.hasOwn(priOrder,item.priority)?item.priority:Object.hasOwn(priOrder,fallbackPriority)?fallbackPriority:'Medium';
  const url=plannerTaskWebUrl(item.webUrl);
  const task={...identity,id:nid(),text:title,priority,source,carried:false,
    ...(isPlannerDate(item.dueDate)&&{dueDate:item.dueDate}),
    ...(typeof item.notes==='string'&&item.notes.trim()&&{notes:item.notes}),
    ...(url&&{webUrl:url})};
  return {...state,['tasks-'+date]:[...plannerTasksForDate(state,date),task]};
}
function sendMilestoneStepsToDate(state, date, project, milestone, steps) {
  if (!isPlannerDate(date) || !isTaskId(project.id) || !isTaskId(milestone.id) || !milestone.title?.trim()) return state;
  const key = 'tasks-' + date;
  const tasks = plannerTasksForDate(state, date);
  const isProjectStep = (task) => !task.isMainTask && String(task.projectId) === String(project.id) &&
    isTaskId(task.projectItemId);
  const sent = new Set(tasks.filter(isProjectStep).map((task) => String(task.projectItemId)));
  // A step already deferred to this day may still be stored on its original day.
  for (const [storageKey, deferred] of Object.entries(state)) {
    if (!storageKey.startsWith('deferred-') || !isRecord(deferred) || !Object.values(deferred).includes(date)) continue;
    for (const task of plannerTasksForDate(state, storageKey.slice(9))) {
      if (deferred[task.id] === date && isProjectStep(task)) sent.add(String(task.projectItemId));
    }
  }
  const newSteps = steps.filter((step) => {
    if (!isTaskId(step.id) || !step.text?.trim() || sent.has(String(step.id)) || linkedPlannerSendExists(state,date,{projectId:project.id,projectItemId:step.id})) return false;
    sent.add(String(step.id));
    return true;
  });
  if (!newSteps.length) return state;

  const sameMilestone = (task) => task.isMainTask && String(task.projectId) === String(project.id) &&
    String(task.projectMilestoneId) === String(milestone.id);
  const parent = tasks.find(sameMilestone) ||
    plannerTaskGroupsForDate(state, date, date).find((group) => sameMilestone(group.parent))?.parent;
  const taskGroupId = parent?.taskGroupId || nid();
  const context = { projectId: project.id, projectMilestoneId: milestone.id, projectTitle: project.title };
  const heading = parent ? [] : [{
    ...context, id: nid(), text: milestone.title, taskGroupId, isMainTask: true, priority: null, source: 'project',
  }];
  const additions = newSteps.map((step) => {
    const webUrl = plannerTaskWebUrl(step.webUrl);
    return {
      ...context, id: nid(), text: step.text, taskGroupId, subtaskId: nid(),
      projectItemId: step.id, priority: [step.priority,milestone.priority,project.priority].find(p=>Object.hasOwn(priOrder,p)) || 'Medium', source: 'project', carried: false,
      ...(isPlannerDate(step.dueDate) && { dueDate: step.dueDate }),
      ...(typeof step.notes === 'string' && step.notes.trim() && { notes: step.notes }),
      ...(webUrl && { webUrl }),
    };
  });
  return { ...state, [key]: [...tasks, ...heading, ...additions] };
}

/** Finds ungrouped step families on a work date using their stored project and step IDs. */
function planPreviouslySentProjectSteps(state, date, project) {
  const moves = [];
  let skipped = 0;
  if (!isPlannerDate(date) || !isTaskId(project.id)) return { moves, skipped };
  const steps = new Map();
  for (const milestone of project.items || []) {
    if (milestone.type !== 'milestone' || !isTaskId(milestone.id) || !milestone.title?.trim()) continue;
    for (const step of milestone.steps || []) {
      if (!isTaskId(step.id)) continue;
      const id = String(step.id);
      steps.set(id, steps.has(id) ? null : { milestone, step });
    }
  }
  if (!steps.size) return { moves, skipped };

  const lists = Object.entries(state).filter(([key, tasks]) => /^tasks-\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(tasks));
  const links = plannerTaskLinkIndex(lists);
  const saved = new Map();
  const candidates = new Map();
  const matches = (task, stepId) => !task.isMainTask &&
    String(task.projectId) === String(project.id) && String(task.projectItemId) === stepId;
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    const deferred = state['deferred-' + day] || {};
    for (const task of tasks) {
      if (!task || !isTaskId(task.id)) continue;
      const identity = plannerTaskKey(day, task.id);
      saved.set(identity, saved.has(identity) ? null : task);
      const stepId = String(task.projectItemId);
      if ((day !== date && deferred[task.id] !== date) || !steps.has(stepId) || !matches(task, stepId)) continue;
      if (!candidates.has(stepId)) candidates.set(stepId, []);
      candidates.get(stepId).push({ identity, day, task });
    }
  }

  const groups = plannerTaskGroupsForDate(state, date, date);
  for (const [stepId, rows] of candidates) {
    const candidate = rows.find(({ task }) => !task.taskGroupId);
    if (!candidate) continue;
    const match = steps.get(stepId);
    const identities = linkedPlannerTaskKeys(links, candidate.day, candidate.task.id);
    const family = [...identities].filter((identity) => saved.has(identity)).map((identity) => saved.get(identity));
    const matchingGroups = match ? groups.filter(({ parent }) =>
      String(parent.projectId) === String(project.id) &&
      String(parent.projectMilestoneId) === String(match.milestone.id)) : [];
    const [group] = matchingGroups;
    if (
      !match || matchingGroups.length > 1 ||
      rows.some(({ identity }) => !identities.has(identity)) ||
      family.some((task) => !task || !matches(task, stepId) || task.taskGroupId || task.subtaskId) ||
      group?.members.some(({ item }) => matches(item, stepId))
    ) {
      skipped++;
      continue;
    }
    const { milestone, step } = match;
    // Shorten the former generated title only when every saved copy still uses it.
    const oldTitle = projectPlannerTitle(project, milestone, step);
    const title = step.text?.trim() && family.every((task) => task.text === oldTitle) ? step.text : null;
    moves.push({ ...candidate, identities, milestone, title, groupId: group?.id });
  }
  return { moves, skipped };
}

/** Attaches existing rows and their history to milestone headings without creating new task copies. */
function groupPreviouslySentProjectSteps(state, date, project) {
  const { moves } = planPreviouslySentProjectSteps(state, date, project);
  if (!moves.length) return state;
  let next = state;
  const headings = new Map();
  const assignments = new Map();
  for (const { identities, milestone, day, task, title, groupId } of moves) {
    const context = { projectId: project.id, projectMilestoneId: milestone.id, projectTitle: project.title };
    const milestoneId = String(milestone.id);
    if (!groupId && !headings.has(milestoneId)) {
      headings.set(milestoneId, {
        ...context, id: nid(), text: milestone.title, taskGroupId: nid(), isMainTask: true,
        priority: null, source: 'project',
      });
    }
    const grouping = { ...context, taskGroupId: groupId || headings.get(milestoneId).taskGroupId, subtaskId: nid() };
    for (const identity of identities) assignments.set(identity, grouping);
    if (title) next = renamePlannerTask(next, day, task.id, title);
  }
  const updated = { ...next };
  for (const [key, tasks] of Object.entries(next)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    const grouped = tasks.map((task) => {
      const grouping = task && assignments.get(plannerTaskKey(day, task.id));
      return grouping ? { ...task, ...grouping } : task;
    });
    if (grouped.some((task, index) => task !== tasks[index])) updated[key] = grouped;
  }
  const key = 'tasks-' + date;
  if (headings.size) updated[key] = [...plannerTasksForDate(updated, date), ...headings.values()];
  return updated;
}

/** Previews the selected day's eligible steps and applies the same checks again when grouping them. */
function GroupSentProjectSteps({ state, setSd, project, onClose }) {
  const h = React.createElement;
  const [date, setDate] = useState(localISO);
  const { moves, skipped } = React.useMemo(() => planPreviouslySentProjectSteps(state, date, project), [state, date, project]);
  const button = {
    font: 'inherit', padding: '5px 10px', cursor: 'pointer',
    background: C.ca, border: `1px solid ${C.bo}`, borderRadius: 5,
  };
  return h(Modal, { onClose, width: 440 },
    h('form', {
      style: { padding: 20, display: 'grid', gap: 12, fontFamily: MO, fontSize: 12 },
      onSubmit: (event) => {
        event.preventDefault();
        if (!moves.length) return;
        setSd((current) => groupPreviouslySentProjectSteps(current, date, project));
        onClose();
      },
    },
    h('strong', { style: { fontSize: 14 } }, 'Group previously sent steps'),
    h('label', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
      'To-Do date',
      h('input', {
        type: 'date', required: true, value: date,
        style: { font: 'inherit', colorScheme: 'dark' },
        onChange: (event) => setDate(event.target.value),
      })),
    h('div', { role: 'status', style: { color: C.mu } },
      moves.length ? `${moves.length} linked ${moves.length === 1 ? 'step' : 'steps'} ready to group under their milestones.`
        : 'No ungrouped steps ready on this date.',
      skipped > 0 && h('div', { style: { color: C.yl, marginTop: 6 } },
        `${skipped} ${skipped === 1 ? 'step needs' : 'steps need'} review because of conflicting saved copies or links.`)),
    h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
      h('button', { type: 'button', onClick: onClose, style: { ...button, color: C.tx } }, 'Cancel'),
      h('button', {
        type: 'submit', disabled: !moves.length,
        style: { ...button, color: moves.length ? C.te : C.mu },
      }, 'Group steps'))));
}

// Copy only project content. Planner links and history belong to the original IDs.
function copyProjectItems(items, selectedIds, keepDates, keepProgress) {
  const copyContent = (item) => ({
    id: nid(),
    done: keepProgress && Boolean(item.done || (item.type === 'milestone' && item.status === 'done')),
    ...(typeof item.notes === 'string' && { notes: item.notes }),
    ...(typeof item.webUrl === 'string' && { webUrl: item.webUrl }),
    ...(projectCreatedDate(item) && { dateCreated: projectCreatedDate(item) }),
    ...(Object.hasOwn(priOrder, item.priority) && { priority: item.priority }),
    ...(keepDates && isPlannerDate(item.dueDate) && { dueDate: item.dueDate }),
    ...(keepDates && isPlannerDate(item.plannedDate) && { plannedDate: item.plannedDate }),
  });
  return items.filter((item) => selectedIds.has(item.id)).map((item) => {
    const content = copyContent(item);
    if (item.type === 'task') return { ...content, type: 'task', text: item.text };
    return {
      ...content,
      type: 'milestone',
      title: item.title,
      status: content.done ? 'done' : keepProgress && item.status === 'in-progress' ? 'in-progress' : 'not-started',
      steps: (item.steps || []).filter(isRecord).map((step) => ({ ...copyContent(step), text: step.text })),
    };
  });
}

function CopyToProject({ project, projects, onCopy, onClose }) {
  const h = React.createElement;
  const items = (project.items || []).filter((item) => item?.type === 'milestone' || item?.type === 'task');
  const destinations = projects.filter((candidate) => candidate.id !== project.id && candidate.archived !== true);
  const [selectedIds, setSelectedIds] = useState(() => new Set(items.map((item) => item.id)));
  const [destination, setDestination] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState(project.description || '');
  const [keepDates, setKeepDates] = useState(false);
  const [keepProgress, setKeepProgress] = useState(false);
  const existing = destinations.find((candidate) => String(candidate.id) === destination);
  const creating = destination === '';
  const canCopy = selectedIds.size > 0 && (creating ? title.trim().length > 0 : Boolean(existing));
  const allSelected = items.every((item) => selectedIds.has(item.id));
  const field = { font: 'inherit', color: C.tx, colorScheme: 'dark', background: C.bg,
    border: '1px solid ' + C.bo, borderRadius: 5, padding: '7px 9px', width: '100%', boxSizing: 'border-box' };
  const label = { display: 'grid', gap: 5 };
  return h(Modal, { onClose, width: 540 },
    h('form', {
      'aria-label': 'Copy to Project',
      style: { padding: 20, display: 'grid', gap: 12, fontFamily: MO, fontSize: 12 },
      onSubmit: (event) => {
        event.preventDefault();
        if (!canCopy) return;
        const target = existing || {
          id: nid(), title: title.trim(), description: description.trim(),
          status: 'active', created: new Date().toISOString(), dateCreated: projectCreatedDate(project) || localISO(),
          ...(Object.hasOwn(priOrder, project.priority) && { priority: project.priority }), items: [],
        };
        onCopy(target, creating, selectedIds, keepDates, keepProgress);
      },
    },
    h('strong', { style: { fontSize: 15 } }, 'Copy to Project'),
    h('div', { style: { color: C.mu, overflowWrap: 'anywhere' } }, 'From ', project.title),
    h('label', { style: label }, 'Destination',
      h('select', { style: field, value: destination, onChange: (event) => setDestination(event.target.value) },
        h('option', { value: '' }, 'New Project'),
        destinations.map((candidate) => h('option', { key: candidate.id, value: String(candidate.id) }, candidate.title)))),
    creating && h('label', { style: label }, 'New project name',
      h('input', { autoFocus: true, required: true, style: field, value: title, onChange: (event) => setTitle(event.target.value) })),
    creating && h('label', { style: label }, 'Project description',
      h('textarea', { rows: 2, style: field, value: description, onChange: (event) => setDescription(event.target.value) })),
    h('fieldset', { style: { minWidth: 0, margin: 0, padding: 10, border: '1px solid ' + C.bo, borderRadius: 5 } },
      h('legend', null, 'Milestones and tasks'),
      h('label', null, h('input', { type: 'checkbox', checked: allSelected, onChange: (event) =>
        setSelectedIds(new Set(event.target.checked ? items.map((item) => item.id) : [])) }), ' Select all'),
      h('div', { style: { display: 'grid', gap: 5, marginTop: 8, maxHeight: '25vh', overflowY: 'auto' } },
        items.map((item) => h('label', { key: item.id, style: { display: 'flex', alignItems: 'flex-start', gap: 6, overflowWrap: 'anywhere' } },
          h('input', { type: 'checkbox', checked: selectedIds.has(item.id), onChange: (event) => {
            const checked = event.target.checked;
            setSelectedIds((current) => {
              const next = new Set(current);
              if (checked) next.add(item.id);
              else next.delete(item.id);
              return next;
            });
          } }),
          h('span', null, item.type === 'milestone' ? item.title : item.text,
            item.type === 'milestone' && h('small', { style: { marginLeft: 6, color: C.mu } },
              (item.steps || []).length + ' steps')))))),
    h('label', null, h('input', { type: 'checkbox', checked: keepDates,
      onChange: (event) => setKeepDates(event.target.checked) }), ' Keep planned dates and deadlines'),
    h('label', null, h('input', { type: 'checkbox', checked: keepProgress,
      onChange: (event) => setKeepProgress(event.target.checked) }), ' Keep completion status'),
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' } },
      h(Btn, { type: 'button', onClick: onClose }, 'Cancel'),
      h('button', { type: 'submit', disabled: !canCopy,
        style: { ...field, width: 'auto', color: canCopy ? C.te : C.mu, cursor: canCopy ? 'pointer' : 'default' } },
      creating ? 'Create Project and Copy' : 'Copy Selected Items'))));
}

/**
 * ProjectsTab — personal milestone project tracker tab.
 * Lists all projects with expandable milestones, step progress bars,
 * and add/edit/delete/reorder controls.
 * @param {Object[]} projects - Array of project objects.
 * @param {Function} setProjects - State setter for projects array.
 * @param {Object} state - Planner state for finding previously sent steps.
 * @param {Function} setSd - Planner state setter for sending and grouping steps.
 * @param {boolean} isCompact - Compact layout mode flag.
 */
function ProjectsTab({ projects, setProjects, state, setSd, isCompact, initialProjectId }) {
  const [filter, setFilter] = useState(() =>
    projects.some((project) => project.id === initialProjectId && project.archived === true) ? 'archived' :
    projects.some((project) => project.id === initialProjectId && project.status !== 'active') ? 'all' : 'active');
  const [selectedId, setSelectedId] = useState(initialProjectId ?? null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [addingType, setAddingType] = useState(null); // 'milestone' | 'task' | null
  const [addInp, setAddInp] = useState('');
  const [addDue, setAddDue] = useState('');
  const [sortBy, setSortBy] = useState('created');
  const [showGroupSent, setShowGroupSent] = useState(false);
  const [showCopyProject, setShowCopyProject] = useState(false);
  const save = (next) => {
    setProjects(next);
  };
  const updateItems = (pid, newItems) =>
    save(projects.map((p) => (p.id === pid ? { ...p, items: newItems } : p)));
  const moveItem = (pid, idx, dir) => {
    save(
      projects.map((p) => {
        if (p.id !== pid) return p;
        var items = (p.items || []).slice();
        var j = idx + dir;
        if (j < 0 || j >= items.length) return p;
        var tmp = items[idx];
        items[idx] = items[j];
        items[j] = tmp;
        return { ...p, items };
      })
    );
  };
  const moveStepToMilestone = (pid, fromMsId, step, toMsId) => {
    save(
      projects.map((p) => {
        if (p.id !== pid) return p;
        var items = (p.items || []).map((i) => {
          if (i.id === fromMsId) return { ...i, steps: (i.steps || []).filter((s) => s.id !== step.id) };
          if (i.id === toMsId) return { ...i, steps: [...(i.steps || []), step] };
          return i;
        });
        return { ...p, items };
      })
    );
  };
  const addItem = () => {
    if (!addInp.trim() || !selected) return;
    const items = [...(selected.items || [])];
    if (addingType === 'milestone') {
      items.push({
        id: nid(),
        type: 'milestone',
        dateCreated: localISO(),
        title: addInp.trim(),
        dueDate: addDue || null,
        status: 'not-started',
        steps: [],
      });
    } else {
      items.push({ id: nid(), type: 'task', text: addInp.trim(), done: false, dateCreated: localISO() });
    }
    updateItems(selected.id, [...items]);
    setAddInp('');
    setAddDue('');
    setAddingType(null);
  };
  const sendItemToDate = (date, project, item, taskText) => {
    setSd(prev=>sendLinkedPlannerTask(prev,date,{projectId:project.id,projectItemId:item.id},item,taskText,'project',project.priority));
  };
  const selected = projects.find((p) => p.id === selectedId) || null; // Reset transient edit/add states when the selected project changes
  useEffect(() => {
    setEditingDesc(false);
    setEditDesc('');
    setAddingType(null);
    setAddInp('');
    setAddDue('');
    setEditingId(null);
    setEditTitle('');
    setShowGroupSent(false);
    setShowCopyProject(false);
  }, [selectedId]);
  const createProject = () => {
    if (!newTitle.trim()) return;
    const p = {
      id: nid(),
      title: newTitle.trim(),
      description: newDesc.trim(),
      status: 'active',
      created: new Date().toISOString(),
      dateCreated: localISO(),
      items: [],
    };
    const next = [...projects, p];
    save(next);
    setFilter('active');
    setSelectedId(p.id);
    setShowNew(false);
    setNewTitle('');
    setNewDesc('');
  };
  const copyToProject = (target, creating, selectedIds, keepDates, keepProgress) => {
    const copies = copyProjectItems(selected.items || [], selectedIds, keepDates, keepProgress);
    if (!copies.length) return;
    setProjects((current) => creating
      ? [...current, { ...target, items: copies }]
      : current.map((project) => project.id === target.id
        ? { ...project, items: [...(project.items || []), ...copies] }
        : project));
    if (!projectMatchesFilter(target, filter)) setFilter('all');
    setSelectedId(target.id);
    setShowCopyProject(false);
  };
  const deleteProject = (id) => {
    if (!confirmPlannerDeletion('project',projects.find(p=>p.id===id)?.title,'Includes all milestones and steps. Archive instead if you want to keep the history.')) return;
    save(projects.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  };
  const updateProject = (id, changes) =>
    save(projects.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  const itemCount = (p) => {
    const ms = p.items.filter((i) => i.type === 'milestone').length;
    const ts = p.items.filter((i) => i.type === 'task').length;
    const parts = [];
    if (ms) parts.push(`${ms} milestone${ms !== 1 ? 's' : ''}`);
    if (ts) parts.push(`${ts} task${ts !== 1 ? 's' : ''}`);
    return parts.length ? parts.join(' · ') : 'No items yet';
  };
  const doneCount = (p) => {
    const milestonesDone = p.items.filter((i) => i.type === 'milestone' && i.status === 'done').length;
    const tasksDone = p.items.filter((i) => i.type === 'task' && i.done).length;
    const total = p.items.length;
    const done = milestonesDone + tasksDone;
    return total ? `${done}/${total}` : null;
  };
  const FILTER_PILLS = [
    ['all', 'All'],
    ['active', 'Active'],
    ['on-hold', 'On Hold'],
    ['complete', 'Complete'],
    ['archived', 'Archived'],
  ];
  const SORT_PILLS = [
    ['created', 'Created'],
    ['alpha', 'A–Z'],
    ['due', 'Due Date'],
  ];
  const earliestDue = (p) => {
    const dates = (p.items || []).filter((i) => i.type === 'milestone' && i.dueDate).map((i) => i.dueDate);
    return dates.length ? dates.sort()[0] : null;
  };
  const sorted = [...projects.filter((p) => projectMatchesFilter(p, filter))].sort((a, b) => {
    const pinOrder = Number(b.pinned === true) - Number(a.pinned === true);
    if (pinOrder) return pinOrder;
    if (sortBy === 'alpha') return a.title.localeCompare(b.title);
    if (sortBy === 'created') return projectCreatedDate(b).localeCompare(projectCreatedDate(a)) || (b.created || '').localeCompare(a.created || '');
    if (sortBy === 'due') {
      const da = earliestDue(a),
        db = earliestDue(b);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da.localeCompare(db);
    }
    return 0;
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        display: 'flex',
        gap: 0,
        height: isCompact ? 'calc(100vh - 220px)' : 'calc(100vh - 200px)',
        fontFamily: MO,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          width: isCompact ? 220 : 280,
          flexShrink: 0,
          borderRight: `1px solid ${C.bo}`,
          paddingRight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
          overflowY: 'auto',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 0 10px',
            marginBottom: 8,
            borderBottom: `1px solid ${C.bo}`,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.te, letterSpacing: 2 } },
          'PROJECTS'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              setShowNew((p) => !p);
              setNewTitle('');
              setNewDesc('');
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '3px 10px',
              borderRadius: 4,
              cursor: 'pointer',
              border: `1px solid ${C.te}66`,
              background: showNew ? C.te + '22' : C.ca,
              color: C.te,
            },
          },
          '\uFF0B New'
        )
      ),
      showNew &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: `1px solid ${C.te}66`,
              borderRadius: 6,
              padding: 10,
              marginBottom: 10,
            },
          },
          /*#__PURE__*/ React.createElement('input', {
            autoFocus: true,
            placeholder: 'Project title (required)',
            value: newTitle,
            onChange: (e) => setNewTitle(e.target.value),
            onKeyDown: (e) => {
              if (e.key === 'Enter') createProject();
              if (e.key === 'Escape') {
                setShowNew(false);
                setNewTitle('');
                setNewDesc('');
              }
            },
            style: {
              width: '100%',
              boxSizing: 'border-box',
              fontFamily: MO,
              fontSize: 12,
              color: C.tx,
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${C.bo}`,
              outline: 'none',
              padding: '4px 0',
              marginBottom: 6,
            },
          }),
          /*#__PURE__*/ React.createElement('input', {
            placeholder: 'Description (optional)',
            value: newDesc,
            onChange: (e) => setNewDesc(e.target.value),
            onKeyDown: (e) => {
              if (e.key === 'Enter') createProject();
              if (e.key === 'Escape') {
                setShowNew(false);
                setNewTitle('');
                setNewDesc('');
              }
            },
            style: {
              width: '100%',
              boxSizing: 'border-box',
              fontFamily: MO,
              fontSize: 11,
              color: C.mu,
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${C.bo}`,
              outline: 'none',
              padding: '4px 0',
              marginBottom: 8,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: createProject,
                disabled: !newTitle.trim(),
                style: {
                  flex: 1,
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 0',
                  borderRadius: 4,
                  cursor: newTitle.trim() ? 'pointer' : 'default',
                  border: `1px solid ${C.te}`,
                  background: newTitle.trim() ? C.te + '22' : C.ca,
                  color: newTitle.trim() ? C.te : C.mu,
                },
              },
              '\u2713 Create'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => {
                  setShowNew(false);
                  setNewTitle('');
                  setNewDesc('');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: `1px solid ${C.bo}`,
                  background: 'transparent',
                  color: C.mu,
                },
              },
              '\u2715'
            )
          )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 } },
        FILTER_PILLS.map(([k, l]) =>
          /*#__PURE__*/ React.createElement(
            'button',
            {
              key: k,
              onClick: () => { setFilter(k); if (selected && !projectMatchesFilter(selected, k)) setSelectedId(null); },
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '2px 8px',
                borderRadius: 10,
                cursor: 'pointer',
                border: `1px solid ${filter === k ? C.te : C.bo}`,
                background: filter === k ? C.te + '22' : C.ca,
                color: filter === k ? C.te : C.mu,
              },
            },
            l
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 4,
            flexWrap: 'wrap',
            marginBottom: 10,
            paddingBottom: 8,
            borderBottom: `1px solid ${C.bo}`,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 9,
              color: C.mu,
              letterSpacing: 1,
              alignSelf: 'center',
              marginRight: 2,
            },
          },
          'SORT'
        ),
        SORT_PILLS.map(([k, l]) =>
          /*#__PURE__*/ React.createElement(
            'button',
            {
              key: k,
              onClick: () => setSortBy(k),
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '2px 8px',
                borderRadius: 10,
                cursor: 'pointer',
                border: `1px solid ${sortBy === k ? C.te : C.bo}`,
                background: sortBy === k ? C.te + '22' : C.ca,
                color: sortBy === k ? C.te : C.mu,
              },
            },
            l
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 } },
        sorted.length === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 11, color: C.mu, textAlign: 'center', paddingTop: 24 } },
            'No ',
            filter === 'all' ? '' : filter === 'archived' ? 'archived ' : STATUS_LABEL[filter].toLowerCase() + ' ',
            'projects.'
          ),
        sorted.map((p) => {
          const active = selectedId === p.id;
          const dc = doneCount(p);
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: p.id,
              onClick: () => setSelectedId(p.id),
              style: {
                padding: '8px 10px',
                borderRadius: 6,
                cursor: 'pointer',
                border: `1px solid ${active ? C.te : C.bo}`,
                background: active ? C.te + '11' : C.ca,
                borderLeft: `3px solid ${projectStatusColor(p)}`,
                transition: 'all .12s',
                position: 'relative',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontSize: 12, color: C.tx, marginBottom: 3, paddingRight: 20 } },
              p.title
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  marginBottom: dc ? 5 : 0,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontSize: 9,
                    color: projectStatusColor(p),
                    border: `1px solid ${projectStatusColor(p)}44`,
                    padding: '1px 5px',
                    borderRadius: 3,
                  },
                },
                p.archived ? 'Archived' : STATUS_LABEL[p.status]
              ),
              Object.hasOwn(priOrder, p.priority) && React.createElement(PriBadge, { p: p.priority }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontSize: 9, color: C.mu } },
                itemCount(p)
              )
            ),
            (() => {
              var total = p.items.length;
              if (!total) return null;
              var done = p.items.filter(function (i) {
                return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
              }).length;
              var pct = Math.round((done / total) * 100);
              var barCol = pct === 100 ? C.gr : pct >= 50 ? C.te : C.mu;
              return /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 5 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 1, height: 4, background: C.bo, borderRadius: 2, overflow: 'hidden' } },
                  /*#__PURE__*/ React.createElement('div', {
                    style: {
                      height: '100%',
                      width: pct + '%',
                      background: barCol,
                      borderRadius: 2,
                      transition: 'width .3s',
                    },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: barCol, flexShrink: 0 } },
                  pct,
                  '%'
                )
              );
            })(),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                type: 'button',
                onClick: (e) => {
                  e.stopPropagation();
                  updateProject(p.id, { pinned: p.pinned !== true });
                },
                'aria-label': (p.pinned ? 'Unpin ' : 'Pin ') + p.title,
                title: p.pinned ? 'Unpin project' : 'Pin project',
                style: {
                  position: 'absolute',
                  top: 5,
                  right: 22,
                  background: 'none',
                  border: 'none',
                  color: p.pinned ? C.bl : C.mu,
                  cursor: 'pointer',
                  fontSize: 12,
                  padding: '0 2px',
                  opacity: p.pinned ? 1 : 0.55,
                },
              },
              '📌'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  deleteProject(p.id);
                },
                style: {
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  background: 'none',
                  border: 'none',
                  color: C.mu,
                  cursor: 'pointer',
                  fontSize: 12,
                  padding: '0 2px',
                  opacity: 0.5,
                },
                title: 'Delete project',
              },
              '\uD83D\uDDD1'
            )
          );
        })
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1, paddingLeft: isCompact ? 12 : 20, minWidth: 0, overflowY: 'auto' } },
      !selected
        ? /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 320,
                gap: 12,
                color: C.mu,
              },
            },
            /*#__PURE__*/ React.createElement('div', { style: { fontSize: 36 } }, '\uD83D\uDDC2'),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontSize: 12, letterSpacing: 1 } },
              'Select a project or create a new one'
            )
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 16, paddingBottom: 14, borderBottom: `1px solid ${C.bo}` } },
              editingId === selected.id
                ? /*#__PURE__*/ React.createElement('input', {
                    autoFocus: true,
                    value: editTitle,
                    onChange: (e) => setEditTitle(e.target.value),
                    onBlur: () => {
                      if (editTitle.trim()) updateProject(selected.id, { title: editTitle.trim() });
                      setEditingId(null);
                    },
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') {
                        if (editTitle.trim()) updateProject(selected.id, { title: editTitle.trim() });
                        setEditingId(null);
                      }
                      if (e.key === 'Escape') setEditingId(null);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 18,
                      fontWeight: 'bold',
                      color: C.tx,
                      background: 'transparent',
                      border: 'none',
                      borderBottom: `1px solid ${C.te}`,
                      outline: 'none',
                      width: '100%',
                      padding: '2px 0',
                      marginBottom: 8,
                    },
                  })
                : /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      onClick: () => {
                        setEditingId(selected.id);
                        setEditTitle(selected.title);
                      },
                      title: 'Click to edit',
                      style: {
                        fontSize: 18,
                        fontWeight: 'bold',
                        color: C.tx,
                        cursor: 'text',
                        borderBottom: `1px dashed ${C.bo}`,
                        display: 'inline-block',
                        marginBottom: 8,
                        maxWidth: '100%',
                      },
                    },
                    selected.title
                  ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'select',
                  {
                    value: selected.status,
                    onChange: (e) => updateProject(selected.id, { status: e.target.value }),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: STATUS_COLOR[selected.status],
                      background: C.ca,
                      border: `1px solid ${STATUS_COLOR[selected.status]}44`,
                      borderRadius: 4,
                      padding: '2px 6px',
                      cursor: 'pointer',
                      outline: 'none',
                    },
                  },
                  STATUS_OPTS.map((s) =>
                    /*#__PURE__*/ React.createElement('option', { key: s, value: s }, STATUS_LABEL[s])
                  )
                ),
                React.createElement(ProjectPriorityControl, { item: selected, onChange: (priority) => updateProject(selected.id, { priority }) }),
                React.createElement(ProjectCreatedControl, { item: selected, onChange: (dateCreated) => updateProject(selected.id, { dateCreated }) }),
                React.createElement('button', { type: 'button', style: snapshotButtonStyle,
                  onClick: () => {
                    const archived = selected.archived !== true;
                    updateProject(selected.id, { archived });
                    if (archived) setSelectedId(null);
                    else setFilter(selected.status || 'all');
                  },
                }, selected.archived ? 'Restore project' : 'Archive project'),
                editingDesc
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 6, alignItems: 'center', flex: 1 } },
                      /*#__PURE__*/ React.createElement('input', {
                        autoFocus: true,
                        value: editDesc,
                        onChange: (e) => setEditDesc(e.target.value),
                        placeholder: 'Project description\u2026',
                        onBlur: () => {
                          updateProject(selected.id, { description: editDesc.trim() });
                          setEditingDesc(false);
                        },
                        onKeyDown: (e) => {
                          if (e.key === 'Enter') {
                            updateProject(selected.id, { description: editDesc.trim() });
                            setEditingDesc(false);
                          }
                          if (e.key === 'Escape') setEditingDesc(false);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          color: C.tx,
                          background: 'transparent',
                          border: 'none',
                          borderBottom: `1px solid ${C.te}`,
                          outline: 'none',
                          flex: 1,
                          padding: '2px 0',
                        },
                      })
                    )
                  : selected.description
                    ? /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          onClick: () => {
                            setEditingDesc(true);
                            setEditDesc(selected.description);
                          },
                          title: 'Click to edit description',
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            color: C.mu,
                            flex: 1,
                            cursor: 'text',
                            borderBottom: `1px dashed ${C.bo}`,
                          },
                        },
                        selected.description
                      )
                    : /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          onClick: () => {
                            setEditingDesc(true);
                            setEditDesc('');
                          },
                          title: 'Add description',
                          style: { fontFamily: MO, fontSize: 11, color: C.bo, cursor: 'text' },
                        },
                        '+ description'
                      )
              ),
              (() => {
                var total = (selected.items || []).length;
                if (!total) return null;
                var done = (selected.items || []).filter(function (i) {
                  return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
                }).length;
                var pct = Math.round((done / total) * 100);
                var barCol = pct === 100 ? C.gr : pct >= 50 ? C.te : C.mu;
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: { flex: 1, height: 6, background: C.bo, borderRadius: 3, overflow: 'hidden' },
                    },
                    /*#__PURE__*/ React.createElement('div', {
                      style: {
                        height: '100%',
                        width: pct + '%',
                        background: barCol,
                        borderRadius: 3,
                        transition: 'width .4s',
                      },
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: barCol, flexShrink: 0, minWidth: 50 } },
                    done,
                    '/',
                    total,
                    ' \xB7 ',
                    pct,
                    '%'
                  )
                );
              })()
            ),
            addingType
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                      marginBottom: 12,
                      flexWrap: 'wrap',
                    },
                  },
                  /*#__PURE__*/ React.createElement('input', {
                    autoFocus: true,
                    placeholder: addingType === 'milestone' ? 'Milestone title…' : 'Task text…',
                    value: addInp,
                    onChange: (e) => setAddInp(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') addItem();
                      if (e.key === 'Escape') {
                        setAddingType(null);
                        setAddInp('');
                        setAddDue('');
                      }
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      color: C.tx,
                      background: C.ca,
                      border: `1px solid ${C.te}`,
                      borderRadius: 4,
                      padding: '4px 8px',
                      outline: 'none',
                      flex: 1,
                      minWidth: 120,
                    },
                  }),
                  addingType === 'milestone' &&
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: addDue,
                      onChange: (e) => setAddDue(e.target.value),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        background: C.ca,
                        border: `1px solid ${C.bo}`,
                        borderRadius: 4,
                        padding: '4px 6px',
                        color: C.mu,
                        outline: 'none',
                      },
                    }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: addItem,
                      disabled: !addInp.trim(),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        background: addInp.trim() ? C.te + '22' : C.ca,
                        border: `1px solid ${addInp.trim() ? C.te : C.bo}`,
                        borderRadius: 4,
                        color: addInp.trim() ? C.te : C.mu,
                        cursor: addInp.trim() ? 'pointer' : 'default',
                      },
                    },
                    '\u2713 Add'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        setAddingType(null);
                        setAddInp('');
                        setAddDue('');
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 8px',
                        background: 'transparent',
                        border: `1px solid ${C.bo}`,
                        borderRadius: 4,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '\u2715 Cancel'
                  )
                )
              : /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 } },
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setAddingType('milestone'),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: `1px solid ${C.te}66`,
                        background: C.ca,
                        color: C.te,
                      },
                    },
                    '\uFF0B Milestone'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setAddingType('task'),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: `1px solid ${C.bo}`,
                        background: C.ca,
                        color: C.mu,
                      },
                    },
                    '\uFF0B Task'
                  ),
                  selected.items?.length > 0 && React.createElement(Btn, {
                    onClick: () => setShowCopyProject(true),
                    style: { fontSize: 11, padding: '4px 10px' },
                  }, 'Copy to Project'),
                  selected.items?.some((item) => item.type === 'milestone' && item.steps?.length > 0) &&
                    React.createElement(Btn, {
                      onClick: () => setShowGroupSent(true),
                      style: { fontSize: 11, padding: '4px 10px' },
                    }, 'Group previously sent steps')
                ),
            showCopyProject && React.createElement(CopyToProject, {
              project: selected, projects, onCopy: copyToProject, onClose: () => setShowCopyProject(false),
            }),
            showGroupSent && React.createElement(GroupSentProjectSteps, {
              state, setSd, project: selected, onClose: () => setShowGroupSent(false),
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              (selected.items || []).length === 0 &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.mu,
                      textAlign: 'center',
                      padding: '24px 0',
                    },
                  },
                  'No milestones or tasks yet.'
                ),
              (() => {
                var allItems = selected.items || [];
                var activeItems = allItems.filter(function (i) {
                  return i.type === 'milestone' ? !(i.status === 'done' || i.done) : !i.done;
                });
                var doneItems = allItems.filter(function (i) {
                  return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
                });
                var renderItem = function (item, itemIdx, listLength) {
                  var globalIdx = allItems.indexOf(item);
                  var totalItems = allItems.length;
                  if (item.type === 'milestone') {
                    var otherMs = allItems.filter((i) => i.type === 'milestone' && i.id !== item.id);
                    return /*#__PURE__*/ React.createElement(MilestoneRow, {
                      key: item.id,
                      milestone: item,
                      projectTitle: selected.title,
                      onMoveUp: () => moveItem(selected.id, globalIdx, -1),
                      onMoveDown: () => moveItem(selected.id, globalIdx, 1),
                      isFirst: itemIdx === 0,
                      isLast: itemIdx === listLength - 1,
                      otherMilestones: otherMs,
                      onMoveStep: (step, toMsId) => moveStepToMilestone(selected.id, item.id, step, toMsId),
                      onUpdate: (changes) =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? { ...i, ...changes } : i))
                        ),
                      onDelete: () => {
                        if (confirmPlannerDeletion('milestone',item.title,'Includes all steps. Existing copies sent to To-Do are retained.'))
                          updateItems(
                            selected.id,
                            allItems.filter((i) => i.id !== item.id)
                          );
                      },
                      onSend: (date, step) => {
                        const steps = step ? [step] : item.steps || [];
                        if (steps.length) {
                          setSd((current) => sendMilestoneStepsToDate(current, date, selected, item, steps));
                        } else {
                          sendItemToDate(date, selected, item, projectPlannerTitle(selected, item));
                        }
                      },
                    });
                  }
                  if (item.type === 'task')
                    return /*#__PURE__*/ React.createElement(TaskRow, {
                      key: item.id,
                      task: item,
                      projectTitle: selected.title,
                      onMoveUp: () => moveItem(selected.id, globalIdx, -1),
                      onMoveDown: () => moveItem(selected.id, globalIdx, 1),
                      isFirst: itemIdx === 0,
                      isLast: itemIdx === listLength - 1,
                      onToggle: () =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i))
                        ),
                      onEditText: (text) =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? { ...i, text } : i))
                        ),
                      onEditDateCreated: (dateCreated) => updateItems(selected.id, allItems.map((i) => i.id === item.id ? { ...i, dateCreated } : i)),
                      onEditDetails:changes=>updateItems(selected.id,allItems.map(i=>i.id===item.id?{...i,...changes}:i)),
                      onEditNotes: (notes) =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? { ...i, notes } : i))
                        ),
                      onSend: (date) =>
                        sendItemToDate(date, selected, item, projectPlannerTitle(selected, item)),
                      onDelete: () => {
                        if (confirmPlannerDeletion('project task',item.text || item.title,'Existing copies sent to To-Do are retained.')) updateItems(selected.id,allItems.filter(i=>i.id!==item.id));
                      },
                    });
                  return null;
                };
                return /*#__PURE__*/ React.createElement(
                  React.Fragment,
                  null,
                  activeItems.map((item, idx) => renderItem(item, idx, activeItems.length)),
                  doneItems.length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { marginTop: 12 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.gr,
                            letterSpacing: 1,
                            marginBottom: 6,
                            paddingLeft: 2,
                            borderTop: `1px solid ${C.bo}`,
                            paddingTop: 8,
                          },
                        },
                        'COMPLETED'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { opacity: 0.5 } },
                        doneItems.map((item, idx) => renderItem(item, idx, doneItems.length))
                      )
                    )
                );
              })()
            )
          )
    )
  );
}

// ── Dept Projects components ──────────────────────────────────────────────────
