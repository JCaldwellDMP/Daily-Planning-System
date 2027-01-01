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
  objectives = [],
  onAssignObjective,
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
  const stepEntryRef=useRef(null);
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
    onUpdate({ done: !isDone, status: !isDone ? 'done' : 'in-progress' });
  };
  const steps = milestone.steps || [];
  const deleteStep = (sid) => {
    const step=steps.find(s=>s.id===sid);
    if (step && confirmPlannerDeletion('project step',step.text,'Any nested subtasks will also be deleted. Existing copies sent to To-Do are retained.')) onUpdate({steps:steps.filter(s=>s.id!==sid)});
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
    stepEntryRef.current?.focus();
  };
  const isDone = Boolean(milestone.done||milestone.status==='done');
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
      return s.id === sid ? projectCompletionUpdate(s,changes) : s;
    });
    var allDone =
      newSteps.length > 0 &&
      newSteps.every(function (s) {
        return s.done;
      });
    if (Object.hasOwn(changes,'done')&&allDone && !isDone) {
      onUpdate({ steps: newSteps, done: true, status: 'done' });
      setExpanded(false);
    } else if (Object.hasOwn(changes,'done')&&!allDone && isDone) {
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
      onAssignObjective && objectives.length > 0 && React.createElement('select', {
        'aria-label': 'Objective for ' + milestone.title,
        title: 'Assign milestone to objective',
        value: milestone.objectiveId == null ? '' : String(milestone.objectiveId),
        onClick: e => e.stopPropagation(),
        onChange: e => onAssignObjective(e.target.value === '' ? null : e.target.value),
        style: {fontFamily:MO,fontSize:10,color:C.tx,background:C.ca,border:'1px solid '+C.bo,borderRadius:4,padding:'2px 5px',maxWidth:180}
      }, React.createElement('option',{value:''},'No objective'),
      ...objectives.map(o => React.createElement('option',{key:String(o.id),value:String(o.id)},o.title))),
      React.createElement(SharedTaskDetails,{task:{...milestone,text:milestone.title},completed:isDone,onUpdate}),
      React.createElement(ProjectCreatedControl, { item: milestone, onChange: (dateCreated) => onUpdate({ dateCreated }) }),
      React.createElement(ProjectCompletionControl,{item:milestone,onChange:onUpdate}),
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
                ref:stepEntryRef,
                autoFocus: true,
                placeholder: 'Step text\u2026',
                value: stepInp,
                onChange: (e) => setStepInp(e.target.value),
                onKeyDown: (e) => {
                  submitRapidEntry(e,addStep);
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

