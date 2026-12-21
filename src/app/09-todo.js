// ── Section 11: Collect Tab ──
// Captures, prioritizes, defers, and completes daily tasks. Its task list feeds Schedule and Wrap Up.

/** Sorts dated tasks first, then uses the planner's existing priority and title order. */
function compareTodoTasks(a, b) {
  const first = isPlannerDate(a.dueDate) ? a.dueDate : '9999-99-99';
  const second = isPlannerDate(b.dueDate) ? b.dueDate : '9999-99-99';
  return first.localeCompare(second) || priSort(a, b);
}

/** Prioritized rows: pinning changes display order only. */
function comparePinnedTodoRows(a, b) {
  return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || compareTodoTasks(a.item, b.item);
}

function TodoPinControl({ task, onToggle }) {
  const pinned = task.pinned === true;
  return React.createElement('button', {
    type: 'button', 'aria-label': (pinned ? 'Unpin ' : 'Pin ') + task.text,
    'aria-pressed': pinned, title: pinned ? 'Unpin task' : 'Pin task independently of priority',
    onClick: () => onToggle(!pinned),
    style: { ...snapshotButtonStyle, padding: '2px 6px', fontSize: 10,
      color: pinned ? C.yl : C.mu, borderColor: pinned ? C.yl : C.bo,
      background: pinned ? C.yl + '18' : C.ca },
  }, pinned ? 'Pinned' : 'Pin');
}

/** One bullet per member, with nested notes and preserved line breaks. */
function formatMainTaskClipboard(date,format,group,activeSubtasks,deferred) {
  // Use exactly the full-list formatting and filtering rules, restricted to this master task.
  return buildTodoClipboard(date,format,[group],[],[],deferred,activeSubtasks,false);
}

function MainTaskCopyControl({ group, date, activeSubtasks, deferred }) {
  const parent=group.parent;
  const [open,setOpen]=useState(false);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState(null);
  useEffect(()=>{setOpen(false);setStatus('');setManual(null);},[date,group.id]);
  const copy = async (format) => {
    setOpen(false);setStatus('');setManual(null);
    const content=formatMainTaskClipboard(date,format,group,activeSubtasks,deferred);
    if(!content){setStatus(format==='completed'?'No completed tasks to copy':'No tasks to copy');return;}
    try {
      await navigator.clipboard.writeText(content);
      setStatus('Copied');
    } catch (error) {
      setManual(content);
      setStatus('Select and copy the text below');
    }
  };
  return React.createElement(React.Fragment, null,
    React.createElement('button', { type: 'button', style: snapshotButtonStyle,
      'aria-label': 'Copy main task '+parent.text,'aria-expanded':open,onClick:()=>setOpen(value=>!value),
      onKeyDown:event=>{if(event.key==='Escape')setOpen(false);}
    }, 'Copy list'),
    open&&React.createElement('span',{role:'group','aria-label':'Copy format for '+parent.text,
      style:{display:'inline-flex',alignItems:'center',gap:4,flexWrap:'wrap'},onKeyDown:event=>{if(event.key==='Escape')setOpen(false);}},
      ...[['detailed','Detailed'],['simple','Simple'],['completed','Completed']].map(([format,label])=>
        React.createElement('button',{key:format,type:'button',style:snapshotButtonStyle,onClick:()=>copy(format)},label))
    ),
    status && React.createElement('span', { role: 'status', style: { color: status==='Copied'?C.gr:C.mu, fontSize: 10 } }, status),
    manual !== null && React.createElement('textarea', { readOnly: true, value: manual, rows: 5,
      'aria-label': 'Copyable task list', onFocus: (e) => e.target.select(),
      style: { width: '100%', background: C.bg, color: C.tx, fontFamily: MO } })
  );
}

function isTaskPastDue(dueDate, today) {
  return isPlannerDate(dueDate) && dueDate < today;
}

/** Accepts web addresses for To-Do links, including links loaded from saved planner data. */
function plannerTaskWebUrl(value) {
  if (typeof value !== 'string') return null;
  const address = value.trim();
  if (!address || address.length > 4096 || /[\s\x00-\x1f\x7f\\]/u.test(address)) return null;
  const candidate = /^(?:[a-z0-9-]+\.)+[a-z0-9-]+(?::\d{1,5})?(?:[/?#]|$)/i.test(address)
    ? 'https://' + address
    : address;
  if (!/^https?:\/\/[^/?#]/i.test(candidate)) return null;
  try {
    const url = new URL(candidate);
    return url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const TODO_TASK_LABEL = /^[^:\r\n]+:/;

function plannerTaskTag(title) {
  if (typeof title !== 'string') return '';
  const prefix = title.match(TODO_TASK_LABEL)?.[0] || '';
  // Do not mistake a bare web address or clock time for a task tag.
  return prefix.slice(0,-1).trim() && !/^\s*(?:https?|mailto):/i.test(title) &&
    !/^\s*\d{1,2}:\d{2}(?:\b|\s)/.test(title) ? prefix : '';
}

/** Uniform confirmation for deletion of saved content; cancel makes no changes. */
function confirmPlannerDeletion(kind, title, detail='') {
  const name = typeof title === 'string' ? title.trim().slice(0,100) : '';
  return window.confirm('Delete ' + kind + (name ? ' "' + name + '"' : '') + '?' + (detail ? '\n' + detail : '') + '\nThis removes saved content.');
}

/** Accents a recognized label while keeping the full task title as selectable text. */
function todoTaskTitle(title) {
  const prefix = plannerTaskTag(title);
  return prefix ? React.createElement(React.Fragment, null,
    React.createElement('span', { style: { color: '#8caee3' } }, prefix),
    title.slice(prefix.length)) : title;
}

/** Saves through the note field’s existing blur handler before closing the editor. */
function closeTaskNotesOnEnter(event, setShowNotes) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
  event.preventDefault();
  event.currentTarget.blur();
  setShowNotes(false);
}

/** Lists the tasks counted by the Past Due filter in To-Do and Snapshot. */
function plannerPastDueRows(openItems, taskGroups, day, today) {
  const groupIds = new Set(taskGroups.map((group) => group.id));
  return [
    ...openItems.filter((item) => !groupIds.has(item.taskGroupId) && isTaskPastDue(item.dueDate, today))
      .map((item) => ({ item, day })),
    ...taskGroups.flatMap(({ parent, parentDay, completed, total, pastDueMembers }) => {
      const rows = pastDueMembers.map(({ item, day }) => ({ item, day, parent }));
      if ((!total || completed < total) && isTaskPastDue(parent.dueDate, today)) {
        rows.push({ item: parent, day: parentDay });
      }
      return rows;
    }),
  ];
}

/** Shows an overdue count and optionally toggles the To-Do filter. */
function PastDueBadge({ count, active = false, onToggle }) {
  if (!count && !active) return null;
  return React.createElement(
    onToggle ? 'button' : 'span',
    {
      ...(onToggle && {
        type: 'button', onClick: onToggle, 'aria-pressed': active,
        title: active ? 'Show all tasks' : 'Show only past-due tasks',
      }),
      style: {
        display: 'inline-block', padding: '2px 6px', borderRadius: 4,
        color: C.rd, background: C.rd + (active ? '32' : '16'), border: '1px solid ' + C.rd + '55',
        fontSize: 10, fontWeight: 'bold', letterSpacing: 0, whiteSpace: 'nowrap',
        ...(onToggle && { fontFamily: 'inherit', cursor: 'pointer' }),
      },
    },
    count + ' Past Due' + (active ? ' · Show all tasks' : '')
  );
}

/** Shows the deadline and lets the To-Do list edit it without changing task priority or deferral. */
function TaskDueDate({ task, onUpdate, completed = false }) {
  const date = isPlannerDate(task.dueDate) ? task.dueDate : '';
  const [draft, setDraft] = useState(null);
  const today = localISO();
  const overdue = !completed && isTaskPastDue(date, today);
  const dueToday = date === today && !completed;
  const label = dueToday ? 'Due Today' : date ? (overdue ? 'Past Due · ' : '') + fmtShortDate(date) : '+ Due';
  const buttonStyle = {
    fontFamily: MO, fontSize: 10, color: C.mu, whiteSpace: 'nowrap', cursor: 'pointer',
    background: 'none', border: '1px solid ' + C.bo, borderRadius: 4, padding: '2px 6px',
  };
  return React.createElement(
    'div',
    { onClick: (event) => event.stopPropagation(), style: { flexShrink: 0, maxWidth: '100%' } },
    draft === null
      ? React.createElement(
          'button',
          {
            type: 'button',
            'aria-label': (date ? 'Edit due date for ' : 'Set due date for ') + task.text,
            title: date ? 'Edit due date' : 'Set due date',
            style: { ...buttonStyle, color: overdue ? C.rd : dueToday ? C.yl : date ? C.tx : C.mu },
            onClick: () => setDraft(date || today),
          },
          label
        )
      : React.createElement(
          'form',
          {
            style: { display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' },
            onSubmit: (event) => {
              event.preventDefault();
              if (draft && !isPlannerDate(draft)) return;
              onUpdate(task.id, draft);
              setDraft(null);
            },
          },
          React.createElement('input', {
            type: 'date',
            'aria-label': 'Due date for ' + task.text,
            max: '9999-12-31',
            value: draft,
            autoFocus: true,
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.form.requestSubmit();
              }
              if (event.key === 'Escape') setDraft(null);
            },
            style: { ...buttonStyle, color: C.tx, padding: '3px 5px', colorScheme: 'dark' },
          }),
          React.createElement('button', { type: 'submit', style: buttonStyle }, 'Save'),
          date && React.createElement(
            'button',
            { type: 'button', style: buttonStyle, onClick: () => { onUpdate(task.id, ''); setDraft(null); } },
            'Clear'
          ),
          React.createElement(
            'button',
            { type: 'button', style: buttonStyle, onClick: () => setDraft(null) },
            'Cancel'
          )
        )
  );
}

/** Opens the saved task URL or exposes a small editor for the task's optional link. */
function TaskWebLink({ task, onUpdate }) {
  const address = plannerTaskWebUrl(task.webUrl);
  const [draft, setDraft] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const close = () => { setDraft(null); setInvalid(false); };
  const control = {
    font: 'inherit', fontSize: 10, color: C.mu, whiteSpace: 'nowrap', cursor: 'pointer',
    background: 'none', border: '1px solid ' + C.bo, borderRadius: 4, padding: '2px 6px',
  };
  if (!address && !onUpdate) return null;
  return React.createElement(
    'div',
    { onClick: (event) => event.stopPropagation(),
      style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, maxWidth: '100%' } },
    draft === null ? React.createElement(React.Fragment, null,
      address && React.createElement('a', {
        href: address, target: '_blank', rel: 'noopener noreferrer',
        'aria-label': 'Open link for ' + task.text + ' in a new tab',
        title: 'Open ' + new URL(address).hostname + ' in a new tab',
        style: {
          display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 24,
          color: '#8caee3', padding: '2px 9px', fontSize: 11, whiteSpace: 'nowrap',
          border: '1px solid ' + C.bl + '55', borderRadius: 999, background: C.bl + '15', textDecoration: 'none',
        },
      }, React.createElement('span', { 'aria-hidden': true }, '🔗'), 'Link'),
      onUpdate && React.createElement('button', {
        type: 'button', 'aria-label': (address ? 'Edit link for ' : 'Add link for ') + task.text,
        title: address ? 'Edit link' : 'Add link',
        onClick: () => setDraft(address || ''), style: control,
      }, address ? '✏' : '+ Link')
    ) : React.createElement('form', {
      style: { display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%' },
      onSubmit: (event) => {
        event.preventDefault();
        const value = draft.trim();
        if (value && !plannerTaskWebUrl(value)) {
          setInvalid(true);
          return;
        }
        onUpdate(task.id, value);
        close();
      },
    },
      React.createElement('input', {
        type: 'text', inputMode: 'url', placeholder: 'https://example.com',
        'aria-label': 'Web address for ' + task.text, 'aria-invalid': invalid,
        value: draft, maxLength: 4096, autoFocus: true,
        onChange: (event) => { setDraft(event.target.value); setInvalid(false); },
        onKeyDown: (event) => { if (event.key === 'Escape') close(); },
        style: { ...control, color: C.tx, width: 'min(220px, 100%)', cursor: 'text', padding: '3px 5px' },
      }),
      React.createElement('button', { type: 'submit', style: control }, 'Save'),
      address && React.createElement('button', {
        type: 'button', style: control, onClick: () => { onUpdate(task.id, ''); close(); },
      }, 'Remove'),
      React.createElement('button', { type: 'button', style: control, onClick: close }, 'Cancel'),
      invalid && React.createElement('span', { role: 'alert', style: { color: C.rd, fontSize: 10 } },
        'Enter a valid web address like https://example.com.')
    )
  );
}

/**
 * CollectTaskRow — single task row in the Collect tab.
 * Renders task text, priority badge, done toggle, defer picker, and edit/delete controls.
 * @param {Object} item - Task object to render.
 * @param {string|null} editId - ID of the task currently in edit mode.
 * @param {Function} onToggleDone - Toggle task completion state.
 * @param {Function} onUpdateDeferred - Persist a task deferral change.
 * @param {Function} onDelete - Delete this task.
 * @param {Function} onSkipRoutine - Skip this routine occurrence for today.
 */
function CollectTaskRow({
  item,
  editId,
  setEditId,
  editDraft,
  setEditDraft,
  done,
  onToggleDone,
  deferred,
  onUpdateDeferred,
  deferDates,
  setDeferDates,
  tasks,
  onUpdateTasks,
  onDelete,
  onSkipRoutine,
  onUpdateTaskDueDate,
  onUpdateTaskWebUrl,
  projectControl,
  dueDateCompleted,
  onRenameTask,
  batchChecked,
  onBatchSelect,
  batchAction,
  onSubtaskAction,
  onPinTask,
}) {
  var TODAY = localISO();
  var isDone = done.indexOf(String(item.id)) !== -1;
  var isEditing = editId === item.id;
  var txtColor = isDone ? C.mu : C.tx;
  var txtDecor = isDone ? 'line-through' : 'none';
  var rowBg = isDone ? '#1a2010' : C.ca;
  var rowBorder = isDone ? C.gr + '33' : C.bo;
  var [showNotes, setShowNotes] = useState(false);
  var [notesVal, setNotesVal] = useState(item.notes || '');
  var hasNotes = !!(item.notes && item.notes.trim());
  var commitEdit = function () {
    if (editDraft.trim()) onRenameTask(item.id, editDraft.trim());
    setEditId(null);
    setEditDraft('');
  };
  var commitNotes = function () {
    onUpdateTasks(
      tasks.map(function (i) {
        return i.id === item.id ? Object.assign({}, i, { notes: notesVal }) : i;
      })
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { 'data-todo-task-id': item.id, tabIndex: -1, style: { marginBottom: 4 } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          background: rowBg,
          border: '1px solid ' + rowBorder,
          borderRadius: showNotes ? '5px 5px 0 0' : 5,
          padding: '8px 10px',
          flexWrap: 'wrap',
        },
      },
      onBatchSelect &&
        React.createElement('input', {
          type: 'checkbox',
          checked: batchChecked,
          'aria-label': 'Select ' + item.text + ' for batch ' + batchAction,
          onChange: (event) => onBatchSelect(item.id, event.target.checked),
          style: { accentColor: C.bl, flexShrink: 0, cursor: 'pointer' },
        }),
      onSubtaskAction &&
        React.createElement(
          'details',
          { style: { position: 'relative', flexShrink: 0 } },
          React.createElement(
            'summary',
            {
              'aria-label': 'Sub-task options for ' + item.text,
              style: { cursor: 'pointer', color: C.mu, fontSize: 11, listStyle: 'none', padding: '0 4px' },
            },
            '⋯'
          ),
          React.createElement(
            'div',
            {
              style: {
                position: 'absolute', zIndex: 5, top: '100%', left: 0, display: 'grid', gap: 4,
                background: C.su, border: '1px solid ' + C.bo, borderRadius: 5, padding: 6,
              },
            },
            (item.subtaskId
              ? [['move', 'Move as a Sub-task'], ['detach', 'Remove from Main Task']]
              : [['move', 'Move as a Sub-task'], ['add', 'Add Sub-task']]
            ).map(([action, label]) => React.createElement(
              'button',
              {
                key: action,
                type: 'button',
                style: {
                  font: 'inherit', fontSize: 10, background: C.ca, color: C.tx, cursor: 'pointer',
                  border: '1px solid ' + C.bo, borderRadius: 4, padding: '4px 6px', whiteSpace: 'nowrap',
                },
                onClick: (event) => {
                  event.currentTarget.closest('details').open = false;
                  onSubtaskAction(action, item);
                },
              },
              label
            ))
          )
        ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            if (!isEditing) {
              setEditId(item.id);
              setEditDraft(item.text);
            } else {
              setEditId(null);
              setEditDraft('');
            }
          },
          style: {
            background: 'none',
            border: '1px solid ' + C.bo,
            color: isEditing ? C.or : C.mu,
            cursor: 'pointer',
            fontSize: 10,
            padding: '1px 5px',
            borderRadius: 3,
            flexShrink: 0,
            fontFamily: MO,
          },
        },
        '\u270F'
      ),
      isEditing
        ? /*#__PURE__*/ React.createElement('input', {
            value: editDraft,
            onChange: function (e) {
              setEditDraft(e.target.value);
            },
            onKeyDown: function (e) {
              if (e.key === 'Enter') commitEdit();
              if (e.key === 'Escape') {
                setEditId(null);
                setEditDraft('');
              }
            },
            onBlur: commitEdit,
            style: {
              fontFamily: MO,
              fontSize: 12,
              color: C.tx,
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid ' + C.or,
              outline: 'none',
              flex: 1,
              minWidth: 100,
              padding: '2px 0',
            },
          })
        : /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: function () {
                onToggleDone(item.id);
              },
              style: {
                fontFamily: MO,
                fontSize: 14,
                fontWeight: 600,
                color: txtColor,
                flex: 1,
                lineHeight: 1.3,
                cursor: 'pointer',
                minWidth: 100,
                overflowWrap: 'anywhere',
                textDecoration: txtDecor,
              },
            },
            todoTaskTitle(item.text)
          ),
      !isEditing && !isDone && onPinTask && React.createElement(TodoPinControl, { task: item, onToggle: (value) => onPinTask(item.id, value) }),
      !isEditing && React.createElement(TaskWebLink, { task: item, onUpdate: onBatchSelect ? null : onUpdateTaskWebUrl }),
      !isEditing && projectControl,
      !isEditing && React.createElement(TaskDueDate, {
        task: item,
        onUpdate: onUpdateTaskDueDate,
        completed: dueDateCompleted,
      }),
      item.carried &&
        !isEditing &&
        (function () {
          var _age = item.carrySrcDate
            ? Math.floor(
                (new Date(TODAY + 'T12:00:00') - new Date(item.carrySrcDate + 'T12:00:00')) / 86400000
              )
            : 0;
          var _exp = _age >= 7;
          return /*#__PURE__*/ React.createElement(
            React.Fragment,
            null,
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  color: _exp ? C.rd : C.yl,
                  border: '1px solid ' + (_exp ? C.rd : C.yl) + '44',
                  padding: '1px 5px',
                  borderRadius: 3,
                  flexShrink: 0,
                  fontWeight: _exp ? 'bold' : 'normal',
                },
              },
              _exp ? '🔴 ' + _age + 'd' : 'carried'
            ),
            _exp &&
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    onUpdateTasks(
                      tasks.map(function (i) {
                        return i.id === item.id ? Object.assign({}, i, { carrySrcDate: TODAY }) : i;
                      })
                    );
                  },
                  title: 'Reset 7-day carry counter',
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    padding: '1px 6px',
                    borderRadius: 3,
                    cursor: 'pointer',
                    border: '1px solid ' + C.or + '66',
                    background: C.or + '11',
                    color: C.or,
                    flexShrink: 0,
                  },
                },
                '+ Extend'
              )
          );
        })(),
      !isEditing &&
        !item.priority &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 3, flexShrink: 0 } },
          ['High', 'Medium', 'Low'].map(function (l) {
            var col = { High: C.rd, Medium: C.yl, Low: C.gr }[l];
            return /*#__PURE__*/ React.createElement(
              'button',
              {
                key: l,
                onClick: function () {
                  onUpdateTasks(
                    tasks.map(function (i) {
                      return i.id === item.id ? Object.assign({}, i, { priority: l }) : i;
                    })
                  );
                },
                style: {
                  fontFamily: 'monospace',
                  fontSize: 9,
                  padding: '2px 5px',
                  borderRadius: 3,
                  cursor: 'pointer',
                  border: '1px solid ' + col + '66',
                  background: col + '11',
                  color: col,
                },
              },
              l[0]
            );
          })
        ),
      isEditing &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 3, flexShrink: 0 } },
          ['High', 'Medium', 'Low'].map(function (l) {
            var col = { High: C.rd, Medium: C.yl, Low: C.gr }[l];
            var active = item.priority === l;
            return /*#__PURE__*/ React.createElement(
              'button',
              {
                key: l,
                onClick: function () {
                  onUpdateTasks(
                    tasks.map(function (i) {
                      return i.id === item.id ? Object.assign({}, i, { priority: l }) : i;
                    })
                  );
                },
                style: {
                  fontFamily: 'monospace',
                  fontSize: 9,
                  padding: '2px 5px',
                  borderRadius: 3,
                  cursor: 'pointer',
                  border: '1px solid ' + col + (active ? '' : ' 66'),
                  background: active ? col + '44' : col + '11',
                  color: col,
                  fontWeight: active ? 'bold' : 'normal',
                },
              },
              l[0]
            );
          })
        ),
      !isEditing && item.priority && React.createElement(PriBadge, {
        p: item.priority, taskTitle: item.text,
        onChange: onBatchSelect ? null : (priority) => onUpdateTasks(tasks.map((task) =>
          task.id === item.id ? { ...task, priority } : task)),
      }),
      !isEditing &&
        /*#__PURE__*/ React.createElement(DeferPicker, {
          taskId: item.id,
          deferDates: deferDates,
          setDeferDates: setDeferDates,
          deferred: deferred,
          onUpdateDeferred: onUpdateDeferred,
        }),
      !isEditing &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              setShowNotes(function (p) {
                return !p;
              });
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
      !isEditing && item.source === 'routine'
        ? /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                onSkipRoutine && onSkipRoutine(item);
              },
              title: 'Skip this routine occurrence',
              style: {
                fontFamily: MO,
                fontSize: 9,
                padding: '2px 7px',
                borderRadius: 3,
                cursor: 'pointer',
                border: '1px solid ' + C.or + '66',
                background: C.or + '11',
                color: C.or,
                flexShrink: 0,
              },
            },
            '\u2298 Skip'
          )
        : !isEditing &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  onDelete(item.id);
                },
                style: {
                  background: 'none',
                  border: 'none',
                  color: C.mu,
                  cursor: 'pointer',
                  fontSize: 13,
                  flexShrink: 0,
                },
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
            background: rowBg,
            borderRadius: '0 0 5px 5px',
            padding: '3px 10px 4px 10px',
            border: '1px solid ' + rowBorder,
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
          (item.notes || '').trim()
        )
      ),
    showNotes &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: rowBg,
            borderRadius: '0 0 5px 5px',
            padding: '4px 10px 6px 10px',
            border: '1px solid ' + rowBorder,
            borderTop: 'none',
          },
        },
        /*#__PURE__*/ React.createElement('textarea', {
          value: notesVal,
          onChange: function (e) {
            setNotesVal(e.target.value);
          },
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
/**
 * CompletedTaskRow — renders one completed task in the Collect tab's
 * completed list. Click anywhere toggles the task back to active. If the
 * task has notes, a notes icon (same footprint as the checkmark) appears;
 * hovering it after a short delay shows a floating preview of the note
 * text without needing to un-complete the task first. Icon is omitted
 * entirely when there's no note.
 * @param {Object} item - Completed task object.
 * @param {Function} onToggle - Toggle task completion state.
 */
function CompletedTaskRow({ item, onToggle, onUpdateTaskDueDate, onUpdateTaskWebUrl, completionDateControl, projectControl }) {
  var hasNotes = !!(item.notes && item.notes.trim());
  var [showTip, setShowTip] = useState(false);
  var [tipPos, setTipPos] = useState(null);
  var iconRef = useRef(null);
  var timerRef = useRef(null);
  var handleEnter = function () {
    timerRef.current = setTimeout(function () {
      if (iconRef.current) {
        var r = iconRef.current.getBoundingClientRect();
        var boxW = 280,
          boxMaxH = 200;
        var left = Math.max(8, Math.min(r.left, window.innerWidth - boxW - 12));
        var top = r.bottom + 6;
        if (top + boxMaxH > window.innerHeight) top = r.top - boxMaxH - 6;
        setTipPos({ top: top, left: left });
      }
      setShowTip(true);
    }, 250);
  };
  var handleLeave = function () {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setShowTip(false);
  };
  useEffect(function () {
    return function () {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      'data-todo-task-id': item.id, tabIndex: -1,
      onClick: function () {
        onToggle(item.id);
      },
      style: {
        display: 'flex',
        gap: 8,
        alignItems: 'center',
        background: '#1a2010',
        border: '1px solid ' + C.gr + '33',
        borderRadius: 5,
        padding: '8px 10px',
        marginBottom: 4,
        cursor: 'pointer',
        opacity: 0.65,
        flexWrap: 'wrap',
      },
    },
    /*#__PURE__*/ React.createElement(
      'button',
      {
        type: 'button',
        'aria-label': 'Reopen ' + item.text,
        onClick: (event) => {
          event.stopPropagation();
          onToggle(item.id);
        },
        style: {
          width: 20,
          height: 20,
          borderRadius: 3,
          border: '2px solid ' + C.gr,
          background: C.gr,
          padding: 0,
          cursor: 'pointer',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { color: '#fff', fontSize: 10, lineHeight: 1 } },
        '\u2713'
      )
    ),
    /*#__PURE__*/ React.createElement(Dot, { p: item.priority, size: 6 }),
    /*#__PURE__*/ React.createElement(
      'span',
      { style: { fontFamily: MO, fontSize: 12, color: C.mu, flex: 1, textDecoration: 'line-through' } },
      todoTaskTitle(item.text)
    ),
    React.createElement(TaskWebLink, { task: item, onUpdate: onUpdateTaskWebUrl }),
    projectControl,
    completionDateControl,
    React.createElement(TaskDueDate, { task: item, onUpdate: onUpdateTaskDueDate, completed: true }),
    hasNotes &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          ref: iconRef,
          onMouseEnter: handleEnter,
          onMouseLeave: handleLeave,
          style: {
            width: 20,
            height: 20,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 15,
            color: C.yl,
          },
        },
        '\uD83D\uDCDD'
      ),
    showTip &&
      tipPos &&
      ReactDOM.createPortal(
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              position: 'fixed',
              top: tipPos.top,
              left: tipPos.left,
              maxWidth: 280,
              background: C.su,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 10px',
              boxShadow: '0 4px 14px rgba(0,0,0,.4)',
              zIndex: 9999,
              fontFamily: MO,
              fontSize: 11,
              color: C.tx,
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
              pointerEvents: 'none',
            },
          },
          item.notes
        ),
        document.body
      )
  );
}
/** One place to manage recurring work and existing or new one-time tours. */
function RoutinesPanel({ routines, tours, onAddRoutine, onEditRoutine, onArchiveRoutine,
  onEditTour, onArchiveTour, onDeleteTour }) {
  const { createElement } = React;
  const [showArchive, setShowArchive] = useState(false);
  const today = localISO();
  const uniqueTours = [...new Map(tours.map((tour) => [tour.id, tour])).values()];
  const routineEntries = routines.filter((routine) => !!routine.archived === showArchive);
  const tourEntries = uniqueTours
    .filter((tour) => (Boolean(tour.archived) || tour.date < today) === showArchive)
    .sort((a, b) => showArchive ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  const button = { padding: '4px 10px', borderRadius: 5, font: 'inherit', fontSize: 11,
    color: C.tx, background: C.ca, border: '1px solid ' + C.bo, cursor: 'pointer' };
  const action = (label, run, name) => createElement('button', {
    key: label, type: 'button', onClick: run, style: button,
    'aria-label': name ? label + ' ' + name : undefined,
  }, label);
  const row = (key, name, detail, actions) => createElement('div', { key, style: {
    display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 10px',
    background: C.ca, border: '1px solid ' + C.bo, borderRadius: 6, marginBottom: 6,
  } }, createElement('div', { style: { flex: 1, minWidth: 125 } },
    createElement('strong', { style: { color: C.tx, fontSize: 12 } }, name),
    createElement('div', { style: { color: C.mu, fontSize: 11, marginTop: 3 } }, detail)),
    actions);
  const heading = (title) => createElement('h3', { style: { fontSize: 12, color: C.mu, margin: '14px 0 7px' } }, title);
  return createElement('div', null,
    createElement('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
      action(showArchive ? 'Back to active' : 'View archive', () => setShowArchive(!showArchive)),
      !showArchive && action('+ New Routine', onAddRoutine),
      !showArchive && action('+ One-time Tour', () => onEditTour(null))),
    showArchive && heading('Archived and past entries'),
    routineEntries.length > 0 && heading('Recurring'),
    routineEntries.map((routine) => row(routine.id, routine.title, routineDescription(routine),
      showArchive ? [action('Restore', () => onArchiveRoutine(routine.id, false), routine.title)] : [
        action('Edit', () => onEditRoutine(routine), routine.title),
        action('Archive', () => onArchiveRoutine(routine.id, true), routine.title),
      ])),
    tourEntries.length > 0 && heading('One-time tours'),
    tourEntries.map((tour) => row(tour.id, tour.dealer, [fmtShortDate(tour.date), toSlot(tour.time),
      tour.dndEnabled !== false && tour.dndTime ? 'DND ' + toSlot(tour.dndTime) : '',
    ].filter(Boolean).join(' · '), showArchive ? [
      tour.archived && tour.date >= today
        ? action('Restore', () => onArchiveTour(tour, false), tour.dealer) : null,
      action('Delete', () => {
        if (window.confirm('Delete this tour definition? Completed and edited planner history is retained; untouched future projections are removed.')) onDeleteTour(tour);
      }, tour.dealer),
    ] : [
      action('Edit', () => onEditTour(tour), tour.dealer),
      action('Archive', () => onArchiveTour(tour, true), tour.dealer),
    ])),
    !routineEntries.length && !tourEntries.length && createElement('p',
      { style: { color: C.mu, fontSize: 12 } }, showArchive ? 'The archive is empty.' : 'No active routines or tours.')
  );
}

/** Summarizes a recurrence and its time block for the Routines list. */
function routineDescription(routine) {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeks = ['', '1st', '2nd', '3rd', '4th', '5th'];
  const every = routineInterval(routine);
  const repeating = routine.frequency !== 'monthly'
    ? (routine.days || []).map((day) => weekdays[day]).filter(Boolean).join(', ') + (every===1 ? ' weekly' : ' every '+every+' weeks')
    : routine.monthlyType === 'date'
      ? 'Day ' + routine.monthDay + (every===1 ? ' of each month' : ' every '+every+' months') + (routine.skipWeekends ? ' (next weekday)' : '')
      : (routine.monthWeek === -1 ? 'Last' : weeks[routine.monthWeek]) + ' ' + weekdays[routine.monthDow] + (every===1 ? ' of each month' : ' every '+every+' months');
  return [routine.kind === 'tour' ? 'Tour' : routine.kind === 'standup' ? 'Stand-up' : '', repeating,
    routineDefaultPriority(routine),
    (routine.kind === 'tour' || routine.kind === 'standup' || routine.timeBlock) && routine.startTime && routine.endTime
      ? toSlot(routine.startTime) + '–' + toSlot(routine.endTime) : '',
    routine.kind === 'tour' && routine.tourPrep !== false && routine.startTime
      ? 'DND ' + toSlot(routine.tourDndTime || subtractMins(routine.startTime, 30)) : '',
    routine.indefinite ? '' : routine.startDate + (routine.endDate ? '–' + routine.endDate : ''),
  ].filter(Boolean).join(' · ');
}

/** Edits one planner date with an explicit save, including keyboard submission. */
function PlannerDateControl({ buttonText, fieldLabel, context, initialDate, min, max, onSave }) {
  const [draft, setDraft] = useState(null);
  const h = React.createElement;
  const control = { ...snapshotButtonStyle, padding: '3px 6px', fontSize: 10 };
  const stopClick = (event) => event.stopPropagation();
  if (draft === null) {
    return h('button', {
      type: 'button', style: control, 'aria-label': fieldLabel + ' for ' + context,
      onClick: (event) => { stopClick(event); setDraft(initialDate); },
    }, buttonText);
  }
  const valid = isPlannerDate(draft) && (!min || draft >= min) && (!max || draft <= max);
  return h('form', {
    'aria-label': fieldLabel + ' for ' + context, onClick: stopClick,
    onKeyDown: (event) => { if (event.key === 'Escape') setDraft(null); },
    onSubmit: (event) => {
      event.preventDefault();
      if (!valid) return;
      onSave(draft);
      setDraft(null);
    },
    style: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  },
    h('input', { type: 'date', 'aria-label': fieldLabel, value: draft, min, max, autoFocus: true, required: true,
      style: { ...control, colorScheme: 'dark' }, onChange: (event) => setDraft(event.target.value) }),
    h('button', { type: 'submit', style: control, disabled: !valid }, 'Save'),
    h('button', { type: 'button', style: control, onClick: () => setDraft(null) }, 'Cancel')
  );
}

/** Renders a collapsible main task and its progress without adding a daily completion. */
function MainTaskCard({ group, children, editor, deferControl, deferredCount, onAdd, onEdit, onDelete, onUpdateTaskDueDate, onUpdateTaskWebUrl, onUpdatePriority, selectingTasks, expanded, onExpand, onPin, copyContext }) {
  const showChildren = expanded || selectingTasks;
  const { parent, completed, total } = group;
  const isComplete = total > 0 && completed === total;
  const control = {
    font: 'inherit', fontSize: 10, color: C.mu, cursor: 'pointer',
    border: '1px solid ' + C.bo, borderRadius: 4, padding: '3px 6px', background: C.ca,
  };
  return React.createElement(
    'section',
    {
      'aria-label': 'Main task ' + parent.text,
      'data-todo-task-id': parent.id, tabIndex: -1,
      style: { padding: 8, marginBottom: 6, border: '1px solid ' + C.bo, borderRadius: 6, background: C.su },
    },
    React.createElement(
      'div',
      { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } },
      React.createElement(
        'button',
        {
          type: 'button', 'aria-expanded': showChildren, disabled: selectingTasks,
          onClick: () => onExpand(!expanded),
          style: { ...control, fontSize: 14, fontWeight: 600, color: isComplete ? C.gr : C.tx, overflowWrap: 'anywhere', textAlign: 'left' },
        },
        (showChildren ? '▾ ' : '▸ ') + (isComplete ? '✓ ' : ''), todoTaskTitle(parent.text)
      ),
      React.createElement(
        'span',
        { style: { fontSize: 10, color: isComplete ? C.gr : C.mu } },
        completed + ' of ' + total + ' complete' + (deferredCount ? ' · ' + deferredCount + ' deferred' : '')
      ),
      React.createElement(PastDueBadge, { count: group.pastDue }),
      Object.hasOwn(priOrder, parent.priority) && React.createElement(PriBadge, {
        p: parent.priority, taskTitle: parent.text, allowClear: true,
        onChange: selectingTasks ? null : onUpdatePriority,
      }),
      React.createElement(TaskWebLink, { task: parent, onUpdate: selectingTasks ? null : onUpdateTaskWebUrl }),
      !selectingTasks && React.createElement(TaskDueDate, { task: parent, onUpdate: onUpdateTaskDueDate, completed: isComplete }),
      deferControl,
      !selectingTasks && !isComplete && onPin && React.createElement(TodoPinControl, { task: parent, onToggle: onPin }),
      !selectingTasks && React.createElement(MainTaskCopyControl, { group, ...copyContext }),
      !selectingTasks && React.createElement(
        'button',
        { type: 'button', onClick: () => { onExpand(true); onAdd(); }, style: control },
        '+ Add Sub-task'
      ),
      !selectingTasks && React.createElement(
        'button',
        {
          type: 'button', 'aria-label': 'Edit main task ' + parent.text,
          title: 'Edit main task title and priority',
          onClick: () => { onExpand(true); onEdit(); }, style: control,
        },
        '✏'
      ),
      !selectingTasks && React.createElement(
        'button',
        {
          type: 'button', 'aria-label': 'Delete main task ' + parent.text,
          onClick: onDelete, style: { ...control, color: C.rd },
        },
        'Delete main task'
      )
    ),
    showChildren && React.createElement('div', { style: { margin: '6px 0 0 12px' } }, editor, children)
  );
}

/** Shows dated copies and all their notes so the user can compare them before editing To-Do. */
function CarryForwardReview({ groups, onClose }) {
  return React.createElement(
    Modal, { onClose, width: 780 },
    React.createElement(
      'section',
      {
        role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'dps-carry-review-title',
        onKeyDown: (event) => { if (event.key === 'Escape') onClose(); },
        style: { padding: 16 },
      },
      React.createElement(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 } },
        React.createElement('h2', { id: 'dps-carry-review-title', style: { margin: 0, fontSize: 18 } }, 'Review carry-forward copies'),
        React.createElement('button', { type: 'button', autoFocus: true, onClick: onClose, style: snapshotButtonStyle }, 'Close')
      ),
      groups.map(({ source, sourceDate, copies }) => React.createElement(
        'div', { key: source, style: { borderTop: '1px solid ' + C.bo, padding: '10px 0' } },
        React.createElement('h3', { style: { color: C.yl, fontSize: 12, margin: '0 0 8px' } },
          'Shared source · ' + inputFmt(sourceDate)),
        React.createElement(
          'div',
          { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 8 } },
          copies.map(({ task, sourceDates }) => React.createElement(
            'article',
            {
              key: task.id,
              style: { minWidth: 0, background: C.ca, border: '1px solid ' + C.bo, borderRadius: 6, padding: 10 },
            },
            React.createElement('h4', { style: { color: C.tx, fontSize: 12, margin: '0 0 5px', overflowWrap: 'anywhere' } }, task.text),
            React.createElement('div', { style: { color: C.mu, fontSize: 11, lineHeight: 1.5 } },
              isPlannerDate(task.dueDate) ? 'Due ' + inputFmt(task.dueDate) : 'No due date',
              task.priority && ' · ' + task.priority),
            React.createElement('div', { style: { color: C.mu, fontSize: 11, lineHeight: 1.5 } },
              'From ' + sourceDates.map(inputFmt).join(', ')),
            React.createElement('div', {
              style: { color: C.tx, fontSize: 11, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 6 },
            }, typeof task.notes === 'string' && task.notes.trim() ? task.notes : 'No notes')
          ))
        )
      ))
    )
  );
}

/** Collects tasks for the selected day and manages their priority, deferral, and group controls. */
function PlannerBacklogModal({ rows, onClose, onRestore, onArchive }) {
  const [archived,setArchived]=useState(false);
  const visible=rows.filter(row=>Boolean(row.archived)===archived);
  const h=React.createElement;
  return h(Modal,{onClose,width:640},h('div',{style:{padding:16,fontFamily:MO,color:C.tx,display:'grid',gap:10}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},h('strong',null,'Open task backlog'),h(Btn,{onClick:onClose},'Close')),
    h('div',{style:{fontSize:11,color:C.mu}},'Unfinished work from previous dates that is not currently scheduled. Bring it to today or deliberately archive it. Original records and completed siblings are retained.'),
    h('div',{style:{display:'flex',gap:8}},h('button',{style:snapshotButtonStyle,onClick:()=>setArchived(false)},'Open ('+rows.filter(row=>!row.archived).length+')'),h('button',{style:snapshotButtonStyle,onClick:()=>setArchived(true)},'Archived ('+rows.filter(row=>row.archived).length+')')),
    h('div',{style:{maxHeight:'65vh',overflowY:'auto'}},visible.length?visible.map(row=>h('div',{key:row.day+':'+row.item.id,style:{padding:9,marginBottom:5,background:C.ca,border:'1px solid '+C.bo,borderRadius:6}},
      h('div',{style:{fontSize:12}},(row.parent?row.parent+' / ':'')+row.item.text),
      h('div',{style:{fontSize:10,color:C.mu,margin:'4px 0'}},'Last saved: '+fmtDate(row.day)+(row.target?' · Recorded return: '+fmtDate(row.target):'')+(row.item.dueDate?' · Due: '+fmtDate(row.item.dueDate):'')),
      row.item.notes&&h('div',{style:{whiteSpace:'pre-wrap',fontSize:11,margin:'4px 0'}},row.item.notes),
      h('div',{style:{display:'flex',gap:6}},h('button',{style:snapshotButtonStyle,onClick:()=>onRestore(row.day,row.item.id)},'Bring to today'),h('button',{style:snapshotButtonStyle,onClick:()=>onArchive(row.day,row.item.id,!archived)},archived?'Unarchive':'Archive'))
    )):h('p',{style:{color:C.mu,fontSize:12}},'No '+(archived?'archived':'open')+' backlog tasks.'))
  ));
}

function formatTodoClipboardItem(item, indent, status, statusDate, format='detailed') {
  if(format!=='detailed')return [indent+item.text];
  const fields=[
    status==='deferred'?'Deferred to '+(statusDate||'another date'):status==='archived'?'Archived':status==='other'?'Planned on '+statusDate:'',
    Object.hasOwn(priOrder,item.priority)?'Priority: '+item.priority:'',
    isPlannerDate(item.dueDate)?'Due: '+item.dueDate:'',
  ].filter(Boolean);
  const badge=status==='done'?' [Completed - '+(isPlannerDate(statusDate)?statusDate.slice(5,7)+'/'+statusDate.slice(8,10)+'/'+statusDate.slice(0,4):'Date not recorded')+']':'';
  const lines=[indent+(status==='heading'?'':status==='done'?'[x] ':'[ ] ')+item.text+badge+(fields.length?' ('+fields.join('; ')+')':'')];
  if(typeof item.notes==='string'&&item.notes.trim()){
    const notes=item.notes.replace(/\r\n?/g,'\n').split('\n');
    lines.push(indent+'  Notes: '+notes[0],...notes.slice(1).map(line=>indent+'    '+line));
  }
  if(plannerTaskWebUrl(item.webUrl))lines.push(indent+'  URL: '+item.webUrl);
  return lines;
}
function buildTodoClipboard(date,format,groups,workItems,done,deferred,activeSubtasks,includeDateHeading=true) {
  const lines=[];
  const doneSet=new Set(done.map(String)),visibleGroupIds=new Set(groups.map(group=>group.id));
  const included=status=>format==='detailed'||(format==='completed'?status==='done':status!=='done'&&status!=='archived');
  const completionDate=(item,day)=>isPlannerDate(item.completedOn)?item.completedOn:day;
  const append=(item,indent,status,day)=>lines.push(...formatTodoClipboardItem(item,indent,status,day,format));
  const order=(a,b)=>Number(a.status==='done')-Number(b.status==='done')||compareTodoTasks(a.item,b.item);
  for(const group of [...groups].sort((a,b)=>compareTodoTasks(a.parent,b.parent))){
    const members=group.members.map(member=>{
      const active=activeSubtasks.get(member.item.subtaskId);
      const item=member.completed?member.completion?.item||member.item:active||member.item;
      const target=active?deferred[item.id]||item.subtaskMovedTo:member.deferredTo;
      const day=member.completed?completionDate(item,member.completion?.day||member.day):target||(active?date:member.day);
      const status=member.completed?'done':item.backlogArchived?'archived':target?'deferred':day===date?'open':'other';
      return {item,day,status};
    }).filter(member=>included(member.status)).sort(order);
    if(!members.length&&!(format!=='completed'&&group.members.length===0))continue;
    append(group.parent,'','heading',null);
    for(const member of members)append(member.item,'  - ',member.status,member.day);
    lines.push('');
  }
  const standalone=workItems.filter(task=>!task.isMainTask&&!visibleGroupIds.has(task.taskGroupId)).map(item=>{
    const target=deferred[item.id]||item.subtaskMovedTo;
    const status=doneSet.has(String(item.id))?'done':item.backlogArchived?'archived':target?'deferred':'open';
    return {item,status,day:status==='done'?completionDate(item,date):target||date};
  }).filter(row=>included(row.status)).sort(order);
  for(const {item,status,day} of standalone)append(item,'',status,day);
  if(!lines.length)return '';
  return (format==='detailed'&&includeDateHeading?['To-Do — '+date,'',...lines]:lines).join('\n').trim();
}

function CollectTab({
  tasks,
  focusedTaskId,
  onTaskFocused,
  personalProjects = [],
  onOpenProject,
  collapsedGroups,
  setCollapsedGroups,
  meetingTeams,
  meetingRoster,
  taskGroups = [],
  getCarryForwardCopies,
  pastDueOnly,
  onTogglePastDue,
  onAssignSubtask,
  onGroupTasks,
  onDetachSubtask,
  onEditMainTask,
  onDeleteMainTask,
  onDeferMainTask,
  onUndeferTask,
  onUndeferGroup,
  onPinTask,
  onEditCompletedDate,
  onOpenTaskDay,
  done = [],
  dismissed,
  lastSum,
  deferred = {},
  onUpdateTasks,
  onUpdateTaskDueDate,
  onUpdateTaskWebUrl,
  onRenameTask,
  onUpdateDone,
  onUpdateDismissed,
  onUpdateDeferred,
  onBatchDefer,
  onRejectCarry,
  onResetCarry,
  backlog = [], onRestoreBacklog, onArchiveBacklog,
  tours = [],
  onUpdateTours,
  onSaveOneTimeTour,
  onArchiveOneTimeTour,
  onDeleteOneTimeTour,
  onUpdateTime,
  onAddTimeBlock,
  onRemoveTimeBlockIds,
  timeBlocks = {},
  ds,
  routines = [],
  onSaveRoutineEdit,
  onDeleteRoutine,
  onArchiveRoutine,
  onSkipRoutine,

  features = {},
}) {
  const boardRef = useRef(null);
  useEffect(() => {
    if (focusedTaskId == null) return;
    const row = Array.from(boardRef.current?.querySelectorAll('[data-todo-task-id]') || [])
      .find((element) => element.dataset.todoTaskId === String(focusedTaskId));
    if (!row) return;
    const details = row.closest('details');
    if (details) details.open = true;
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'center' });
    onTaskFocused();
  }, [focusedTaskId, collapsedGroups, onTaskFocused]);
  const [compactAgendaOpen, setCompactAgendaOpen] = useState(false);
  const [compactLabelsOpen, setCompactLabelsOpen] = useState(false);
  const [brainInp, setBrainInp] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(null);
  const [dueDate, setDueDate] = useState('');
  const [source, setSource] = useState('dump');
  const [editId, setEditId] = useState(null);
  const [deferDates, setDeferDates] = useState({});
  const [batch, setBatch] = useState(null);
  const [subtaskEditor, setSubtaskEditor] = useState(null);
  const [showCarryReview, setShowCarryReview] = useState(false);
  const [showBacklog,setShowBacklog] = useState(false);
  const [showCopyFormats,setShowCopyFormats]=useState(false);
  const [copyTodoStatus, setCopyTodoStatus] = useState('');
  const [copyTodoManual, setCopyTodoManual] = useState(null);
  useEffect(() => {
    setBatch(null);
    setSubtaskEditor(null);
    setShowCarryReview(false);
    setShowBacklog(false);
    setShowCopyFormats(false);
    setCopyTodoStatus(''); setCopyTodoManual(null);
  }, [ds]);
  const [showTourModal, setShowTourModal] = useState(false);
  const [editingTour, setEditingTour] = useState(null);
  const [editingRoutine, setEditingRoutine] = useState(null); // null=closed, false=new, obj=edit
  const [editDraft, setEditDraft] = useState('');
  const [showSchedule, setShowSchedule] = useState(function () {
    try {
      var v = store.getItem('dps-collect-showSchedule');
      return v === null ? true : v === 'true';
    } catch (e) {
      return true;
    }
  });
  const [showLabels, setShowLabels] = useState(function () {
    try {
      var v = store.getItem('dps-collect-showLabels');
      return v === null ? true : v === 'true';
    } catch (e) {
      return true;
    }
  });
  const SOURCES = [
    { k: 'teams', label: '👥 Teams', color: C.pu },
    { k: 'email', label: '📧 Email', color: C.bl },
    { k: 'dump', label: '🧠 Dump', color: C.or },
    { k: 'capture', label: '⚡ Capture', color: C.gr },
  ];
  const handleTourSave = function (tour) {
    onSaveOneTimeTour(tour);
    setShowTourModal(false); setEditingTour(null);
  };
  const handleTourDelete = function (tour) { onDeleteOneTimeTour(tour); };
  const deferredSet = new Set(Object.keys(deferred));
  const doneIds = done.map(String);
  const doneSet = new Set(doneIds);
  const workItems = plannerWorkItems(tasks);
  const openItems = workItems.filter((item) => !doneSet.has(String(item.id)));
  const isDeferred = (item) => deferredSet.has(String(item.id)) || item.subtaskMovedTo;
  const deferredItems = openItems.filter(isDeferred).sort(compareTodoTasks);
  const completedItems = workItems.filter((item) => doneSet.has(String(item.id)));
  const activeItems = openItems.filter((item) => !isDeferred(item)).sort(compareTodoTasks);
  const visibleGroupIds = new Set(taskGroups.map((group) => group.id));
  const standaloneCompleted = completedItems.filter((item) => !visibleGroupIds.has(item.taskGroupId));
  const completedHere = new Map(completedItems.filter((item) => item.subtaskId).map((item) => [item.subtaskId, item]));
  const completedSubtaskIds = new Set(taskGroups.flatMap((group) => group.completedSubtaskIds));
  const dismissedIds = new Set((dismissed || []).map(String));
  const carryCopyGroups = getCarryForwardCopies(activeItems.filter((item) =>
    !dismissedIds.has(String(item.id)) && !completedSubtaskIds.has(item.subtaskId)
  ));
  const carryCopyCount = carryCopyGroups.reduce((count, group) => count + group.copies.length, 0);
  const today = localISO();
  const pastDueRows = plannerPastDueRows(openItems, taskGroups, ds, today);
  const standalone = activeItems.filter(item => !visibleGroupIds.has(item.taskGroupId));
  const activeSubtasks = new Map(activeItems.filter(item => item.subtaskId).map(item => [item.subtaskId, item]));
  const memberView = member => todoGroupMemberView(member, activeSubtasks);
  const groupsFor = view => taskGroups.filter(group =>
    (view === 'active' && !group.members.length) || group.members.some(member => memberView(member) === view));
  const activeGroups = groupsFor('active');
  const deferredGroups = groupsFor('deferred');
  const completedGroups = groupsFor('completed');
  const standaloneDeferred = deferredItems.filter(item => !visibleGroupIds.has(item.taskGroupId));
  const groupDeferredDate = ({ item, day, deferredTo }) =>
    deferredTo || (day > ds && isPlannerDate(item.deferSrcDate) ? day : null);
  const groupNeedsPriority = ({ members, parent }) => members.length === 0
    ? !parent.priority
    : members.some(member => memberView(member) === 'active' && !activeSubtasks.get(member.item.subtaskId).priority);
  const openRows = [
    ...standalone.map((item) => ({ item, needsPriority: !item.priority, pinned: item.pinned === true })),
    ...activeGroups
      .map((group) => ({ item: group.parent, group, needsPriority: groupNeedsPriority(group),
        pinned: group.parent.pinned === true || group.members.some(({ item, completed }) =>
          !completed && activeSubtasks.get(item.subtaskId)?.pinned === true) })),
  ].sort((a, b) => compareTodoTasks(a.item, b.item));
  const openSections = [
    { title: 'New – Assign Priority', needsPriority: true, rows: openRows.filter(({ needsPriority }) => needsPriority) },
    { title: 'Prioritized', needsPriority: false, rows: openRows.filter(({ needsPriority }) => !needsPriority).sort(comparePinnedTodoRows) },
  ];
  const nextBatchDay = new Date((ds > today ? ds : today) + 'T12:00:00');
  nextBatchDay.setDate(nextBatchDay.getDate() + 1);
  const defaultBatchDate = localISO(nextBatchDay);
  const minBatchDate = ds < today ? today : defaultBatchDate;
  const batchDateValid = batch && isPlannerDate(batch.date) && batch.date >= minBatchDate;
  const batchControlStyle = {
    font: 'inherit',
    fontSize: 11,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '4px 7px',
    colorScheme: 'dark',
  };
  const parentOptions = [
    ...standalone.filter((item) => !item.subtaskId).map((item) => ({ item, day: ds })),
    ...taskGroups.map(({ parent, parentDay }) => ({ item: parent, day: parentDay })),
  ].sort((a, b) => a.item.text.localeCompare(b.item.text));
  const parentOptionElements = (options) => options.map(({ day, item }) => {
    const key = plannerTaskKey(day, item.id);
    return React.createElement('option', { key, value: key }, item.text);
  });
  const copyTodoList = async (format) => {
    setShowCopyFormats(false);
    setCopyTodoStatus('');setCopyTodoManual(null);
    const content=buildTodoClipboard(ds,format,taskGroups,workItems,done,deferred,activeSubtasks);
    if(!content){setCopyTodoStatus(format==='completed'?'No completed tasks to copy':'No tasks to copy');return;}
    try {
      await navigator.clipboard.writeText(content);
      setCopyTodoStatus('Copied');
      setCopyTodoManual(null);
    } catch (error) {
      setCopyTodoStatus('Select and copy the text below');
      setCopyTodoManual(content);
    }
  };
  const isGrouping = batch?.action === 'group';
  const batchParent = isGrouping && parentOptions.find(({ day, item }) => plannerTaskKey(day, item.id) === batch.parent);
  const canSelectForBatch = (item, parent = batchParent) =>
    !parent || (
      plannerTaskKey(ds, item.id) !== plannerTaskKey(parent.day, parent.item.id) &&
      (!parent.item.taskGroupId || item.taskGroupId !== parent.item.taskGroupId)
    );
  const selectedForBatch = batch
    ? activeItems.filter((item) => batch.selected.has(String(item.id)) && canSelectForBatch(item))
    : [];
  const canApplyBatch = selectedForBatch.length > 0 && (isGrouping ? !!batchParent : batchDateValid);
  const openSubtaskEditor = (action, item, day = ds) => {
    if (action === 'detach') {
      onDetachSubtask(item.id);
      return;
    }
    setSubtaskEditor(action === 'edit'
      ? { action, item, day, value: item.text, priority: Object.hasOwn(priOrder, item.priority) ? item.priority : '' }
      : { action, item, day, value: '' });
  };
  const renderSubtaskEditor = (item, day) => {
    if (!subtaskEditor || subtaskEditor.day !== day || subtaskEditor.item.id !== item.id) return null;
    const { action, value, priority } = subtaskEditor;
    const targets = action === 'move' ? parentOptions.filter(({ item: parent, day: parentDay }) =>
      plannerTaskKey(parentDay, parent.id) !== plannerTaskKey(day, item.id) &&
      (!item.taskGroupId || parent.taskGroupId !== item.taskGroupId)
    ) : [];
    const submit = (event) => {
      event.preventDefault();
      const title = value.trim();
      if (!title) return;
      if (action === 'add') {
        onAssignSubtask(day, item.id, null, title);
        setSubtaskEditor({ ...subtaskEditor, value: '' });
      } else if (action === 'edit') {
        onEditMainTask(item.id, day, title, priority);
        setSubtaskEditor(null);
      } else {
        const target = targets.find(({ day: parentDay, item: parent }) => plannerTaskKey(parentDay, parent.id) === value);
        if (!target) return;
        onAssignSubtask(target.day, target.item.id, item.id);
        setSubtaskEditor(null);
      }
    };
    const changeValue = (event) => {
      const value = event.target.value;
      setSubtaskEditor((current) => current && { ...current, value });
    };
    return React.createElement(
      'form',
      {
        onSubmit: submit,
        'aria-label': action === 'move' ? 'Move sub-task' : action === 'edit' ? 'Edit main task' : 'Add sub-task',
        style: { display: 'flex', flexWrap: 'wrap', gap: 6, padding: '4px 0 8px', alignItems: 'center' },
      },
      action === 'move'
        ? React.createElement(
            'select',
            { 'aria-label': 'Main task', autoFocus: true, value, onChange: changeValue, style: batchControlStyle },
            React.createElement('option', { value: '' }, targets.length ? 'Choose a main task' : 'No other main tasks available'),
            parentOptionElements(targets)
          )
        : React.createElement('input', {
            'aria-label': action === 'edit' ? 'Main task title' : 'Sub-task title',
            placeholder: action === 'edit' ? 'Main task title' : 'Type a sub-task and press Enter',
            value, autoFocus: true, onChange: changeValue,
            style: { ...batchControlStyle, flex: '1 1 180px' },
          }),
      action === 'edit' && React.createElement(
        'select',
        {
          'aria-label': 'Main task priority', value: priority, style: batchControlStyle,
          onChange: (event) => {
            const priority = event.target.value;
            setSubtaskEditor((current) => current && { ...current, priority });
          },
        },
        React.createElement('option', { value: '' }, 'No priority'),
        Object.keys(priOrder).map((level) => React.createElement('option', { key: level, value: level }, level))
      ),
      React.createElement(
        'button',
        { type: 'submit', disabled: !value.trim(), style: batchControlStyle },
        action === 'move' ? 'Move under task' : action === 'edit' ? 'Save main task' : 'Add'
      ),
      React.createElement(
        'button',
        { type: 'button', onClick: () => setSubtaskEditor(null), style: batchControlStyle },
        'Cancel'
      )
    );
  };
  const selectForBatch = (id, checked) => setBatch((current) => {
    if (!current) return current;
    const selected = new Set(current.selected);
    if (checked) selected.add(String(id));
    else selected.delete(String(id));
    return { ...current, selected };
  });
  const toggle = function (id) {
    onUpdateDone(
      doneSet.has(String(id))
        ? done.filter(function (x) {
            return String(x) !== String(id);
          })
        : [...done, String(id)]
    );
  };
  const delTask = function (id) {
    var task = tasks.find(function (i) {
      return i.id === id;
    });
    onUpdateTasks(
      tasks.filter(function (i) {
        return i.id !== id;
      })
    );
    if (task && task.carrySrcId) onRejectCarry(task.carrySrcId, task.carrySrcDate);
  }; // Sidebar: schedule blocks
  const endLabel = function (slot) {
    var m = slotToMin(slot) + 15,
      hh = Math.floor(m / 60),
      mm = m % 60,
      ap = hh >= 12 ? 'PM' : 'AM',
      hd = hh > 12 ? hh - 12 : hh === 0 ? 12 : hh;
    return hd + ':' + (mm === 0 ? '00' : mm) + ' ' + ap;
  };
  const sortedBlocks = ALL_TIME_SLOTS.filter(function (s) {
    return slotArr(timeBlocks[s]).length > 0;
  }).map(function (s) {
    return { slot: s, items: slotArr(timeBlocks[s]), min: slotToMin(s) };
  });
  const groups = [];
  sortedBlocks.forEach(function (b) {
    var last = groups[groups.length - 1];
    var same =
      last &&
      last.items.length === b.items.length &&
      last.items.length === 1 &&
      last.items[0].text === b.items[0].text &&
      b.min - last.endMin === 15;
    if (same) {
      last.endMin = b.min;
      last.endSlot = b.slot;
    } else
      groups.push({ items: b.items, startSlot: b.slot, endSlot: b.slot, startMin: b.min, endMin: b.min });
  }); // Sidebar: tag labels (from active tasks)
  const tagCounts = {};
  activeItems.forEach(function (item) {
    var m = item.text.match(TODO_TASK_LABEL);
    if (m) {
      var tag = m[1].trim();
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  });
  const tagEntries = Object.entries(tagCounts).sort(function (a, b) {
    return b[1] - a[1];
  });
  const selectBatchLabel = (label) => setBatch((current) => {
    if (!current || !label) return current;
    const ids = activeItems
      .filter((item) => canSelectForBatch(item) && item.text.match(TODO_TASK_LABEL)?.[1].trim() === label)
      .map(({ id }) => String(id));
    return { ...current, selected: new Set([...current.selected, ...ids]) };
  });
  const chooseBatchParent = (event) => {
    const parent = event.target.value;
    const target = parentOptions.find(({ day, item }) => plannerTaskKey(day, item.id) === parent);
    setBatch((current) => {
      if (!current) return current;
      const selected = new Set(activeItems
        .filter((item) => current.selected.has(String(item.id)) && canSelectForBatch(item, target || false))
        .map(({ id }) => String(id)));
      return { ...current, parent, selected };
    });
  };
  const startBatch = (action) => {
    setSubtaskEditor(null);
    setBatch({ action, date: defaultBatchDate, parent: '', selected: new Set() });
  };
  const applyBatch = (event) => {
    event.preventDefault();
    if (!canApplyBatch) return;
    const ids = selectedForBatch.map(({ id }) => String(id));
    if (isGrouping) onGroupTasks(batchParent.day, batchParent.item.id, ids);
    else onBatchDefer(ids, batch.date);
    setBatch(null);
  };
  const addTask = function () {
    if (!brainInp.trim() || (dueDate && !isPlannerDate(dueDate)) ||
      (effectiveDate && !isPlannerDate(effectiveDate))) return;
    const newTask = { id: nid(), text: brainInp.trim(), priority: null, source };
    if (dueDate) newTask.dueDate = dueDate;
    onUpdateTasks([...tasks, newTask]);
    if (effectiveDate && effectiveDate !== ds) onUpdateDeferred({ ...deferred, [newTask.id]: effectiveDate });
    setBrainInp('');
    setEffectiveDate(null);
    setDueDate('');
  };
  const toggleShowSchedule = function (v) {
    setShowSchedule(v);
    try {
      store.setItem('dps-collect-showSchedule', String(v));
    } catch (e) {}
  };
  const toggleShowLabels = function (v) {
    setShowLabels(v);
    try {
      store.setItem('dps-collect-showLabels', String(v));
    } catch (e) {}
  };
  const projectById = new Map(personalProjects.map((project) => [String(project.id), project]));
  const renderProjectLink = (task) => {
    if (!isTaskId(task.projectMilestoneId) || !onOpenProject) return null;
    const project = projectById.get(String(task.projectId));
    if (!project) return null;
    return React.createElement('button', {
      type: 'button', title: project.title, 'aria-label': 'Open project ' + project.title,
      onClick: (event) => { event.stopPropagation(); onOpenProject(project.id); },
      style: { ...snapshotButtonStyle, color: C.te, padding: '2px 7px' },
    }, 'Project ↗');
  };
  const renderTask = (item) => React.createElement(
    React.Fragment,
    { key: item.id },
    React.createElement(CollectTaskRow, {
      item, editId, setEditId, editDraft, setEditDraft, done: doneIds, onToggleDone: toggle,
      deferred, onUpdateDeferred, deferDates, setDeferDates, tasks, onUpdateTasks,
      onDelete: delTask, onSkipRoutine, onUpdateTaskDueDate, onUpdateTaskWebUrl, onRenameTask,
      projectControl: renderProjectLink(item),
      dueDateCompleted: completedSubtaskIds.has(item.subtaskId),
      batchChecked: batch?.selected.has(String(item.id)),
      batchAction: isGrouping ? 'grouping' : 'defer',
      onBatchSelect: batch && canSelectForBatch(item) ? selectForBatch : null,
      onSubtaskAction: batch ? null : openSubtaskEditor,
      onPinTask: batch ? null : (id, value) => onPinTask(id, ds, value),
    }),
    renderSubtaskEditor(item, ds)
  );
  const renderCompletionDate = (item, day) => {
    const date = plannerCompletedDate(item, day);
    return React.createElement(PlannerDateControl, {
      buttonText: 'Completed ' + fmtShortDate(date), fieldLabel: 'Completed date', context: item.text,
      initialDate: date, max: today, onSave: (value) => onEditCompletedDate(day, item.id, value),
    });
  };
  const renderMainTask = (group, view = 'active') => {
    // Each row corresponds to one subtask in the group total, even across multiple saved days.
    const members = group.members.filter(member => memberView(member) === view).map((member) => {
      const { item, day, completed, completion } = member;
      const active = activeSubtasks.get(item.subtaskId);
      if (active && !completed) return { item: active, active: true };
      const movedTo = groupDeferredDate(member);
      return {
        item, day, completed, completion, deferred: !completed && !!movedTo,
        date: completion?.day || movedTo || day,
      };
    }).sort((a, b) => compareTodoTasks(a.item, b.item));
    const unfinished = members.filter(({ completed }) => !completed).sort((a, b) =>
      Number(Boolean(b.active && b.item.pinned && b.item.priority)) - Number(Boolean(a.active && a.item.pinned && a.item.priority)) || compareTodoTasks(a.item, b.item));
    const renderMember = ({ item, day, active, completed, completion, deferred: moved, date }) => {
      if (active) return renderTask(item);
      const doneItem = completed && completedHere.get(item.subtaskId);
      if (doneItem) return React.createElement(CompletedTaskRow, {
        key: item.subtaskId, item: doneItem, onToggle: toggle, onUpdateTaskDueDate, onUpdateTaskWebUrl,
        projectControl: renderProjectLink(doneItem), completionDateControl: renderCompletionDate(doneItem, ds),
      });
      const status = (completed ? 'Open task day ' : moved ? 'Deferred to ' : 'On ') + fmtShortDate(date);
      const statusStyle = { color: completed ? C.gr : C.bl, fontSize: 10, whiteSpace: 'nowrap' };
      return React.createElement(
        'div',
        { key: item.subtaskId, 'data-todo-task-id': completion?.item.id || item.id, tabIndex: -1, style: {
          display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 10px', marginBottom: 4,
          background: C.ca, border: '1px solid ' + C.bo, borderRadius: 5,
        } },
        React.createElement('span', { style: {
          flex: 1, minWidth: 100, color: completed ? C.mu : C.tx, fontSize: 12,
          textDecoration: completed ? 'line-through' : undefined,
        } }, todoTaskTitle(item.text)),
        React.createElement(TaskWebLink, {
          task: completion?.item || item,
          onUpdate: (id, value) => onUpdateTaskWebUrl(id, value, completion?.day || day),
        }),
        renderProjectLink(item),
        completion && renderCompletionDate(completion.item, completion.day),
        date !== ds && isPlannerDate(date)
          ? React.createElement('button', {
              type: 'button', onClick: () => onOpenTaskDay(date),
              'aria-label': status + ' · Open date for ' + item.text,
              style: { ...statusStyle, fontFamily: 'inherit', textDecoration: 'underline', background: 'none',
                border: 'none', padding: 0, cursor: 'pointer' },
            }, status)
          : React.createElement('span', { style: statusStyle }, status),
        !batch && !completed && React.createElement('button', {
          type: 'button', style: snapshotButtonStyle, 'aria-label': 'Un-defer ' + item.text + ' to this day',
          onClick: () => onUndeferTask(day, item.id),
        }, 'Un-defer')
      );
    };
    if (view !== 'active') return React.createElement('section', {
      key: group.id, style: { border: '1px solid ' + C.bo, borderRadius: 6, padding: 8, marginBottom: 6 },
    }, React.createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 } },
      React.createElement('strong', { style: { flex: 1, fontSize: 12, color: C.tx } }, todoTaskTitle(group.parent.text)),
      view === 'deferred' && !batch && React.createElement('button', {
        type: 'button', style: snapshotButtonStyle, onClick: () => onUndeferGroup(group.id),
        'aria-label': 'Un-defer all in ' + group.parent.text + ' to this day',
      }, 'Un-defer all')
    ), members.map(renderMember));
    return React.createElement(
      MainTaskCard,
      {
        key: group.id,
        group,
        onPin: (value) => onPinTask(group.parent.id, group.parentDay, value),
        copyContext: { date:ds, activeSubtasks, deferred },
        expanded: !collapsedGroups.has(group.id),
        onExpand: (expanded) => setCollapsedGroups((current) => {
          const next = new Set(current);
          if (expanded) next.delete(group.id);
          else next.add(group.id);
          return next;
        }),
        editor: renderSubtaskEditor(group.parent, group.parentDay),
        selectingTasks: !!batch,
        onUpdatePriority: (priority) => onEditMainTask(group.parent.id, group.parentDay, group.parent.text, priority),
        onUpdateTaskDueDate: (id, value) => onUpdateTaskDueDate(id, value, group.parentDay),
        onUpdateTaskWebUrl: (id, value) => onUpdateTaskWebUrl(id, value, group.parentDay),
        deferControl: !batch && group.completed < group.total && React.createElement(PlannerDateControl, {
          buttonText: 'Defer main task', fieldLabel: 'Defer main task', context: group.parent.text,
          initialDate: defaultBatchDate, min: minBatchDate,
          onSave: (value) => onDeferMainTask(group.id, value),
        }),
        deferredCount: group.members.filter(member => memberView(member) === 'deferred').length,
        onAdd: () => openSubtaskEditor('add', group.parent, group.parentDay),
        onEdit: () => openSubtaskEditor('edit', group.parent, group.parentDay),
        onDelete: () => {
          const prompt = 'Delete the main task "' + group.parent.text + '"?' +
            (group.total ? ' Its subtasks will stay on their existing dates as separate tasks.' : '');
          if (window.confirm(prompt)) {
            setSubtaskEditor(null);
            onDeleteMainTask(group.id);
          }
        },
      },
      unfinished.map(renderMember),
      members.length === 0 && React.createElement('div', { style: { color: C.mu, fontSize: 11 } }, 'No subtasks in this group.')
    );
  };
  const renderPastDueTask = ({ item, day, parent }) => {
    // The task editor can update only active copies on the selected day.
    const editable = !item.isMainTask && day === ds && !isDeferred(item);
    const deferredTo = item.subtaskMovedTo || (day === ds && deferred[item.id]);
    return React.createElement(
      'li',
      { key: plannerTaskKey(day, item.id), style: { marginBottom: 6 } },
      parent && React.createElement(
        'div',
        { style: { color: C.mu, fontSize: 10, padding: '0 10px 3px' } },
        'Under ', parent.text
      ),
      editable ? renderTask(item) : React.createElement(
        'div',
        {
          style: {
            display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center',
            background: C.ca, border: '1px solid ' + C.bo, borderRadius: 5, padding: '8px 10px',
          },
        },
        React.createElement('span', { style: { color: C.tx, fontSize: 12, flex: 1 } }, todoTaskTitle(item.text)),
        React.createElement(TaskWebLink, { task: item, onUpdate: (id, value) => onUpdateTaskWebUrl(id, value, day) }),
        renderProjectLink(item),
        item.isMainTask
          ? React.createElement(TaskDueDate, { task: item, onUpdate: (id, value) => onUpdateTaskDueDate(id, value, day) })
          : React.createElement('span', { style: { color: C.rd, fontSize: 10 } }, 'Past Due · ' + inputFmt(item.dueDate)),
        React.createElement(
          'span',
          { style: { color: C.mu, fontSize: 10 } },
          item.isMainTask ? 'Main task' : deferredTo ? 'Deferred to ' + inputFmt(deferredTo) : 'On ' + inputFmt(day)
        )
      )
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 } },
      /*#__PURE__*/ React.createElement(
        'h2',
        { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: 0, flex: 1 } },
        'Collect & Prioritize'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.mu } },
        completedItems.length,
        '/',
        workItems.length,
        ' done'
      ),
      React.createElement('button', { type:'button', onClick:()=>setShowBacklog(true), style:snapshotButtonStyle }, 'Open backlog (' + backlog.filter(row=>!row.archived).length + ')'),
      showBacklog && React.createElement(PlannerBacklogModal,{rows:backlog,onClose:()=>setShowBacklog(false),onRestore:onRestoreBacklog,onArchive:onArchiveBacklog}),
      onResetCarry &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onResetCarry,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 9px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + C.rd + '44',
              background: C.rd + '11',
              color: C.rd,
              whiteSpace: 'nowrap',
            },
            title: 'Refresh open carried tasks',
          },
          '\u21BA Re-pull'
        ),
      groups.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            className: 'dps-wide-agenda-toggle',
            onClick: function () {
              toggleShowSchedule(!showSchedule);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 9px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + (showSchedule ? C.or : C.bo),
              background: showSchedule ? C.or + '22' : C.ca,
              color: showSchedule ? C.or : C.mu,
            },
          },
          '\uD83D\uDCC5 Schedule'
        ),
      tagEntries.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            className: 'dps-wide-labels-toggle',
            onClick: function () {
              toggleShowLabels(!showLabels);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 9px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + (showLabels ? C.or : C.bo),
              background: showLabels ? C.or + '22' : C.ca,
              color: showLabels ? C.or : C.mu,
            },
          },
          '\uD83C\uDFF7 Labels'
        ),
      groups.length > 0 && React.createElement('button', {
        type: 'button', className: 'dps-auto-agenda-toggle', style: snapshotButtonStyle,
        'aria-expanded': compactAgendaOpen, onClick: () => setCompactAgendaOpen((open) => !open),
      }, 'Schedule preview'),
      tagEntries.length > 0 && React.createElement('button', {
        type: 'button', className: 'dps-auto-labels-toggle', style: snapshotButtonStyle,
        'aria-expanded': compactLabelsOpen, onClick: () => setCompactLabelsOpen((open) => !open),
      }, 'Task Labels')
    ),
    carryCopyCount > 0 &&
      React.createElement(
        'div',
        {
          style: {
            fontFamily: MO,
            fontSize: 11,
            color: C.yl,
            background: C.yl + '11',
            border: '1px solid ' + C.yl + '44',
            borderRadius: 6,
            padding: '6px 10px',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          },
        },
        React.createElement('span', { role: 'status' }, carryCopyCount + ' tasks may be carry-forward copies.'),
        React.createElement('button', {
          type: 'button', onClick: () => setShowCarryReview(true),
          style: { ...snapshotButtonStyle, color: C.yl, borderColor: C.yl + '55' },
        }, 'Review copies')
      ),
    showCarryReview && carryCopyCount > 0 &&
      React.createElement(CarryForwardReview, { groups: carryCopyGroups, onClose: () => setShowCarryReview(false) }),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'dps-todo-capture',
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
        },
      },
      React.createElement('div', { className: 'dps-capture-heading' },
        React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.or, letterSpacing: 2, marginBottom: 10 } },
          source === 'routines' ? '🔁 ROUTINES' : '📋 TASK DUMP'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6, justifyContent: 'flex-end', marginBottom: 10 } },
          features.routines !== false &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => setSource(source === 'routines' ? 'dump' : 'routines'),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: '1px solid ' + (source === 'routines' ? C.gr : C.bo),
                  background: source === 'routines' ? C.gr + '22' : C.ca,
                  color: source === 'routines' ? C.gr : C.mu,
                  fontWeight: source === 'routines' ? 'bold' : 'normal',
                  transition: 'all .12s',
                },
              },
              '\uD83D\uDD01 Routines'
            )
        )
      ),
      source !== 'routines' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 8 } },
            /*#__PURE__*/ React.createElement('input', {
              value: brainInp,
              onChange: (e) => setBrainInp(e.target.value),
              onKeyDown: (e) => e.key === 'Enter' && addTask(),
              placeholder: 'Type a task\u2026 press Enter to add',
              style: {
                fontFamily: MO,
                fontSize: 13,
                color: C.tx,
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '8px 12px',
                flex: 1,
                outline: 'none',
                minWidth: 0,
              },
            }),
            /*#__PURE__*/ React.createElement(
              OBtn,
              { onClick: addTask, style: { padding: '8px 14px', fontSize: 18, flexShrink: 0 } },
              '+'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 } },
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, flexShrink: 0 } },
              'EFFECTIVE DATE'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              'aria-label': 'Effective date',
              value: effectiveDate ?? ds,
              onChange: (e) => setEffectiveDate(e.target.value),
              style: {
                fontFamily: MO,
                fontSize: 11,
                background: C.ca,
                border: '1px solid ' + (effectiveDate ? C.bl : C.bo),
                borderRadius: 5,
                padding: '3px 7px',
                color: effectiveDate ? C.tx : C.mu,
                outline: 'none',
                colorScheme: 'dark',
              },
            }),
            effectiveDate && effectiveDate !== ds &&
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => setEffectiveDate(null),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    background: 'none',
                    border: 'none',
                    color: C.mu,
                    cursor: 'pointer',
                    padding: '0 2px',
                  },
                },
                '\u2715 Use selected day'
              ),
            React.createElement(
              'label',
              { style: { display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 } },
              React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2 } },
                'DUE DATE'
              ),
              React.createElement('input', {
                type: 'date',
                'aria-label': 'Due date (optional)',
                max: '9999-12-31',
                value: dueDate,
                onChange: (event) => setDueDate(event.target.value),
                style: {
                  fontFamily: MO, fontSize: 11, background: C.ca, color: dueDate ? C.tx : C.mu,
                  border: '1px solid ' + (dueDate ? C.bl : C.bo),
                  borderRadius: 5, padding: '3px 7px', colorScheme: 'dark',
                },
              })
            )
          )
        ),
      source === 'routines' && React.createElement(RoutinesPanel, {
        routines,
        tours,
        onAddRoutine: () => setEditingRoutine(false),
        onEditRoutine: setEditingRoutine,
        onArchiveRoutine,
        onEditTour: (tour) => {
          setEditingTour(tour);
          setShowTourModal(true);
        },
        onArchiveTour: onArchiveOneTimeTour,
        onDeleteTour: handleTourDelete,
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'dps-todo-board', ref: boardRef,
        style: {
          display: source === 'routines' ? 'none' : 'flex',
          gap: 16,
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          marginBottom: 16,
        },
      },
      groups.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-todo-agenda', 'data-wide-open': showSchedule, 'data-auto-open': compactAgendaOpen,
            role: 'region', 'aria-label': 'Schedule preview', style: { width: 220, flexShrink: 0, minWidth: 160 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                letterSpacing: 2,
                marginBottom: 8,
                paddingBottom: 5,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            'SCHEDULE'
          ),
          groups.map(function (g, i) {
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: i,
                style: {
                  marginBottom: 5,
                  padding: '7px 10px',
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.or, marginBottom: 4 } },
                g.startSlot,
                g.startSlot !== g.endSlot ? ' - ' + endLabel(g.endSlot) : ''
              ),
              g.items.map(function (item, idx) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: idx,
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      color: C.tx,
                      lineHeight: 1.4,
                      paddingLeft: g.items.length > 1 ? 8 : 0,
                      borderLeft: g.items.length > 1 ? '2px solid ' + C.bo : 'none',
                      marginBottom: idx < g.items.length - 1 ? 3 : 0,
                    },
                  },
                  g.items.length > 1 &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: C.mu, marginRight: 4 } },
                      '-'
                    ),
                  item.text
                );
              })
            );
          })
        ),
      showSchedule &&
        groups.length > 0 &&
        /*#__PURE__*/ React.createElement('div', {
          className: 'dps-todo-divider',
          style: { width: 1, background: C.bo, alignSelf: 'stretch', flexShrink: 0, minHeight: 200 },
        }),
      /*#__PURE__*/ React.createElement(
        'div',
        { className: 'dps-todo-main', style: { flex: 1, minWidth: 0 } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              fontFamily: MO,
              fontSize: 10,
              color: C.mu,
              letterSpacing: 2,
              marginBottom: 8,
              paddingBottom: 5,
              borderBottom: '1px solid ' + C.bo,
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 8,
            },
          },
          React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
            React.createElement('span', null, 'TASKS - ' + completedItems.length + '/' + workItems.length + ' DONE'),
            React.createElement(PastDueBadge, {
              count: pastDueRows.length,
              active: pastDueOnly,
              onToggle: () => {
                setBatch(null);
                setSubtaskEditor(null);
                onTogglePastDue();
              },
            })
          ),
          activeItems.length > 0 && !batch && !pastDueOnly &&
            React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
              React.createElement(
                'button',
                { type: 'button', onClick: () => startBatch('defer'), style: { ...batchControlStyle, cursor: 'pointer' } },
                'Batch Defer'
              ),
              parentOptions.length > 0 && (activeItems.length > 1 || taskGroups.length > 0) &&
                React.createElement(
                  'button',
                  { type: 'button', onClick: () => startBatch('group'), style: { ...batchControlStyle, cursor: 'pointer' } },
                  'Batch Group'
                )
            )
        ),
        !batch&&(workItems.length>0||taskGroups.length>0)&&React.createElement('div',{
          style:{display:'flex',alignItems:'center',gap:5,flexWrap:'wrap',marginBottom:5},
          onKeyDown:event=>{if(event.key==='Escape')setShowCopyFormats(false);}
        },
          React.createElement('button',{
            type:'button',onClick:()=>setShowCopyFormats(open=>!open),
            'aria-expanded':showCopyFormats,'aria-controls':'todo-copy-formats',
            title:'Choose a To-Do copy format',
            style:{...batchControlStyle,cursor:'pointer'}
          },'📋 Copy List'),
          showCopyFormats&&React.createElement('span',{id:'todo-copy-formats',role:'group','aria-label':'Copy format',style:{display:'inline-flex',gap:4,flexWrap:'wrap'}},
            ...[['detailed','Detailed','All visible tasks with priority, due dates, links, notes and completed dates'],
              ['simple','Simple','Unfinished task titles only'],
              ['completed','Completed','Completed task titles only']].map(([format,label,title])=>React.createElement('button',{
              key:format,type:'button',title,onClick:()=>copyTodoList(format),style:{...batchControlStyle,cursor:'pointer'}
            },label))
          ),
          copyTodoStatus&&React.createElement('span',{role:'status',style:{fontSize:11,color:copyTodoStatus==='Copied'?C.gr:C.mu}},copyTodoStatus==='Copied'?'✓ Copied':copyTodoStatus)
        ),
        copyTodoManual !== null && React.createElement('textarea', {
          readOnly: true, value: copyTodoManual, rows: 7,
          'aria-label': 'Copyable complete To-Do list', onFocus: (event) => event.target.select(),
          style: { width: '100%', marginBottom: 8, background: C.bg, color: C.tx, fontFamily: MO },
        }),
        batch &&
          React.createElement(
            'form',
            {
              'aria-label': isGrouping ? 'Batch Group' : 'Batch Defer',
              onSubmit: applyBatch,
              style: {
                display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8, padding: 8,
                fontSize: 11, background: C.su, border: '1px solid ' + C.bo, borderRadius: 5,
              },
            },
            tagEntries.length > 0 &&
              React.createElement(
                'select',
                {
                  'aria-label': 'Select tasks by label',
                  value: '',
                  onChange: (event) => selectBatchLabel(event.target.value),
                  style: batchControlStyle,
                },
                React.createElement('option', { value: '' }, 'Select by label'),
                tagEntries.map(([label]) => React.createElement('option', { key: label, value: label }, label))
              ),
            isGrouping
              ? React.createElement(
                  'select',
                  { 'aria-label': 'Main task', value: batch.parent, onChange: chooseBatchParent, style: batchControlStyle },
                  React.createElement('option', { value: '' }, 'Choose a main task'),
                  parentOptionElements(parentOptions)
                )
              : React.createElement(
                  'label',
                  { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                  'Defer until',
                  React.createElement('input', {
                    type: 'date',
                    required: true,
                    min: minBatchDate,
                    value: batch.date,
                    onChange: (event) => {
                      const date = event.target.value;
                      setBatch((current) => current && { ...current, date });
                    },
                    style: batchControlStyle,
                  })
                ),
            React.createElement(
              'button',
              {
                type: 'submit',
                disabled: !canApplyBatch,
                style: {
                  ...batchControlStyle,
                  color: canApplyBatch ? C.bl : C.mu,
                },
              },
              (isGrouping ? 'Group ' : 'Defer ') + selectedForBatch.length + ' selected'
            ),
            selectedForBatch.length > 0 && React.createElement(
              'button',
              {
                type: 'button',
                onClick: () => setBatch((current) => current && { ...current, selected: new Set() }),
                style: batchControlStyle,
              },
              'Clear selection'
            ),
            React.createElement(
              'button',
              { type: 'button', onClick: () => setBatch(null), style: batchControlStyle },
              'Cancel'
            )
          ),
        pastDueOnly
          ? React.createElement(
              'section',
              { 'aria-label': 'Past-due tasks' },
              pastDueRows.length
                ? React.createElement(
                    'ul',
                    { style: { listStyle: 'none', margin: 0, padding: 0 } },
                    pastDueRows.sort((a, b) => compareTodoTasks(a.item, b.item)).map(renderPastDueTask)
                  )
                : React.createElement(
                    'div',
                    { style: { fontSize: 12, color: C.mu, padding: '20px 0', textAlign: 'center' } },
                    'No past-due tasks.'
                  )
            )
          : workItems.length === 0 && taskGroups.length === 0
          ? /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                  padding: '20px 0',
                  textAlign: 'center',
                },
              },
              'No tasks yet. Add one above.'
            )
          : /*#__PURE__*/ React.createElement(
              React.Fragment,
              null,
              openSections.filter(({ rows }) => rows.length).map(({ title, needsPriority, rows }) =>
                React.createElement(
                  'section',
                  { key: title, 'aria-label': title, style: { marginBottom: 12 } },
                  React.createElement(
                    'h3',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        letterSpacing: 2,
                        textTransform: 'uppercase',
                        margin: '0 0 6px',
                        color: needsPriority ? C.yl : C.mu,
                        ...(needsPriority ? {
                          padding: '6px 10px',
                          background: C.yl + '18',
                          border: '1px solid ' + C.yl + '55',
                          borderRadius: 6,
                        } : { paddingBottom: 4, borderBottom: '1px solid ' + C.bo }),
                      },
                    },
                    title
                  ),
                  rows.map(({ item, group }) => group ? renderMainTask(group) : renderTask(item))
                )
              ),
              (standaloneDeferred.length > 0 || deferredGroups.length > 0) &&
                /*#__PURE__*/ React.createElement(
                  'details',
                  { key: 'deferred-' + ds, 'aria-label': 'Deferred' },
                  /*#__PURE__*/ React.createElement(
                    'summary',
                    {
                      style: {
                        cursor: 'pointer',
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.bl,
                        letterSpacing: 2,
                        margin: '10px 0 5px',
                        paddingTop: 6,
                        borderTop: '1px solid ' + C.bo,
                      },
                    },
                    'DEFERRED (' + (standaloneDeferred.length + deferredGroups.reduce((n,g)=>n+g.members.filter(m=>memberView(m)==='deferred').length,0)) + ')'
                  ),
                  deferredGroups.map(group => renderMainTask(group, 'deferred')),
                  standaloneDeferred.map(function (item) {
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: item.id, 'data-todo-task-id': item.id, tabIndex: -1,
                        style: {
                          display: 'flex',
                          gap: 8,
                          alignItems: 'center',
                          background: '#0d1520',
                          border: '1px solid ' + C.bl + '33',
                          borderRadius: 5,
                          padding: '8px 10px',
                          marginBottom: 4,
                          opacity: 0.75,
                          flexWrap: 'wrap',
                        },
                      },
                      /*#__PURE__*/ React.createElement(Dot, { p: item.priority, size: 6 }),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 12, color: C.mu, flex: 1, minWidth: 100 } },
                        todoTaskTitle(item.text)
                      ),
                      React.createElement(TaskWebLink, { task: item, onUpdate: onUpdateTaskWebUrl }),
                      renderProjectLink(item),
                      React.createElement(TaskDueDate, {
                        task: item,
                        onUpdate: onUpdateTaskDueDate,
                        completed: completedSubtaskIds.has(item.subtaskId),
                      }),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.bl,
                            border: '1px solid ' + C.bl + '44',
                            padding: '1px 6px',
                            borderRadius: 3,
                            whiteSpace: 'nowrap',
                          },
                        },
                        '-> ' + inputFmt(deferred[item.id] || item.subtaskMovedTo)
                      ),
                      !batch && /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => onUndeferTask(ds, item.id),
                          style: {
                            background: 'none',
                            border: 'none',
                            color: C.mu,
                            cursor: 'pointer',
                            fontSize: 11,
                            padding: '0 2px',
                          },
                          title: 'Un-defer to this day',
                        },
                        'Un-defer'
                      )
                    );
                  })
                ),
              (standaloneCompleted.length > 0 || completedGroups.length > 0) &&
                /*#__PURE__*/ React.createElement(
                  'details',
                  { key: 'completed-' + ds, 'aria-label': 'Completed' },
                  /*#__PURE__*/ React.createElement(
                    'summary',
                    {
                      style: {
                        cursor: 'pointer',
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.mu,
                        letterSpacing: 2,
                        margin: '10px 0 5px',
                        paddingTop: 6,
                        borderTop: '1px solid ' + C.bo,
                      },
                    },
                    'COMPLETED (' + (standaloneCompleted.length + completedGroups.reduce((n,g)=>n+g.members.filter(m=>memberView(m)==='completed').length,0)) + ')'
                  ),
                  completedGroups.map(group => renderMainTask(group, 'completed')),
                  standaloneCompleted.map(function (item) {
                    return /*#__PURE__*/ React.createElement(CompletedTaskRow, {
                      key: item.id,
                      item: item,
                      onToggle: toggle,
                      onUpdateTaskDueDate,
                      onUpdateTaskWebUrl,
                      projectControl: renderProjectLink(item),
                      completionDateControl: renderCompletionDate(item, ds),
                    });
                  })
                )
            )
      ),
      tagEntries.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-todo-labels', 'data-wide-open': showLabels, 'data-auto-open': compactLabelsOpen,
            role: 'region', 'aria-label': 'Task Labels', style: { width: 180, flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                letterSpacing: 2,
                marginBottom: 8,
                paddingBottom: 5,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            'TASK LABELS'
          ),
          tagEntries.map(function (entry) {
            var tag = entry[0],
              count = entry[1];
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: tag,
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '5px 8px',
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  marginBottom: 4,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.tx, flex: 1, wordBreak: 'break-word' } },
                tag,
                ':'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    fontWeight: 'bold',
                    color: C.or,
                    flexShrink: 0,
                    marginLeft: 6,
                  },
                },
                count
              )
            );
          }),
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
            tagEntries.reduce(function (s, e) {
              return s + e[1];
            }, 0),
            ' unfinished'
          )
        )
    ),
    showTourModal &&
      /*#__PURE__*/ React.createElement(TourModal, {
        onSave: handleTourSave,
        onClose: function () {
          setShowTourModal(false);
          setEditingTour(null);
        },
        existing: editingTour,
      }),
    editingRoutine !== null &&
      /*#__PURE__*/ React.createElement(RoutineEditModal, {
        routine: editingRoutine || null,
        meetingTeams, meetingRoster,
        onSave: function (draft, keepOccurrences) {
          if (onSaveRoutineEdit) onSaveRoutineEdit(draft, editingRoutine || null, keepOccurrences);
          setEditingRoutine(null);
        },
        onDelete: function (id) {
          if (onDeleteRoutine) onDeleteRoutine(id);
          setEditingRoutine(null);
        },
        onClose: function () {
          setEditingRoutine(null);
        },
      })
  );
}

