// ── Section 11: Collect Tab ──
// Captures, prioritizes, defers, and completes daily tasks. Its task list feeds Schedule and Wrap Up.

/** Overdue and due-today tasks come first; future dates break ties within priority. */
function compareTodoTasks(a, b, date=localISO()) {
  const first = isPlannerDate(a.dueDate) ? a.dueDate : '9999-99-99';
  const second = isPlannerDate(b.dueDate) ? b.dueDate : '9999-99-99';
  const rank=(item,due)=>due<date?0:due===date?1:({High:2,Medium:3,Low:4}[item.priority]??5);
  return rank(a,first)-rank(b,second)||first.localeCompare(second)||({High:0,Medium:1,Low:2}[a.priority]??3)-({High:0,Medium:1,Low:2}[b.priority]??3)||(a.text||'').localeCompare(b.text||'');
}

/** Prioritized rows: pinning changes display order only. */
function comparePinnedTodoRows(a, b, date=localISO()) {
  return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || compareTodoTasks(a.item, b.item,date);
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

/** Label text shared by the task-count sidebar and batch selection. */
function plannerTaskLabel(title) {
  return plannerTaskTag(title).slice(0, -1).trim();
}

function plannerTaskLabelEntries(items) {
  const counts = new Map();
  for (const item of items) {
    const label = plannerTaskLabel(item?.text);
    if (label) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]);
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
function MissingMasterBadge() {
  return React.createElement('span', {
    title: 'The saved sub-task link has no available master heading. Active tasks can be reassigned or have the missing link cleared through their sub-task menu.',
    style: { fontFamily: MO, fontSize: 10, color: C.or, border: '1px solid ' + C.or + '66', borderRadius: 3, padding: '2px 5px', flexShrink: 0 },
  }, 'Missing master');
}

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
  onUpdateWaiting,
  onUpdatePriorityOrder,
  projectControl,
  dueDateCompleted,
  missingMaster = false,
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
              ? [['move', missingMaster ? 'Reassign to Main Task' : 'Move as a Sub-task'], ['detach', missingMaster ? 'Clear Missing Master Link' : 'Remove from Main Task']]
              : [['move', 'Move as a Sub-task'], ['add', 'Add Sub-task']]
            ).concat([['schedule','Add to Date']]).map(([action, label]) => React.createElement(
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
      !isEditing && missingMaster && React.createElement(MissingMasterBadge),
      !isEditing && !isDone && onPinTask && React.createElement(TodoPinControl, { task: item, onToggle: (value) => onPinTask(item.id, value) }),
      !isEditing&&!isDone&&!onBatchSelect&&onUpdatePriorityOrder&&React.createElement(GrowthPriorityOrder,{task:item,onUpdate:changes=>onUpdatePriorityOrder(item.id,changes.snapshotOrder)}),
      !isEditing && !isDone && !onBatchSelect && onUpdateWaiting && React.createElement(GrowthWaitingControl,{task:item,onUpdate:value=>onUpdateWaiting(item.id,value)}),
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
function CompletedTaskRow({ item, onToggle, onUpdateTaskDueDate, onUpdateTaskWebUrl, completionDateControl, projectControl, missingMaster = false }) {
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
    missingMaster && React.createElement(MissingMasterBadge),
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
/** Explicit origin metadata only; copied tasks retain provenance without inheriting operational links. */
function todoOriginReference(task) {
  if (isTaskId(task.meetingId)) return { meetingId: task.meetingId, meetingActionId: task.meetingActionId };
  if (isTaskId(task.projectId)) return { projectId: task.projectId, projectBucketId: task.projectBucketId, projectMilestoneId: task.projectMilestoneId, projectItemId: task.projectItemId };
  if (isTaskId(task.routineId) && isPlannerDate(task.routineDate) && task.routineRole === 'main')
    return { routineId: task.routineId, routineDate: task.routineDate };
  return task.todoOrigin || null;
}
/** Resolve only existing, unambiguous source records, not matching text. */
function resolveTodoOrigin(task, projects, buckets, meetings) {
  const same = (a,b) => isTaskId(a) && isTaskId(b) && String(a) === String(b);
  const ref = todoOriginReference(task);
  if (!ref) {
    // A live meeting stores its link on the topic, not on the To-Do master.
    if(!task.isMainTask||!task.taskGroupId)return null;
    const links=meetings.filter(m=>!m.cancelled).flatMap(m=>(m.topics||[])
      .filter(t=>t.plannerSyncGroup===task.taskGroupId).map(topic=>({m,topic})));
    if(links.length!==1)return null;
    const {m,topic}=links[0];
    if(!isTaskId(m.id)||!isTaskId(topic.id)||meetings.filter(row=>!row.cancelled&&same(row.id,m.id)).length!==1||
      m.topics.filter(row=>same(row.id,topic.id)).length!==1)return null;
    return {type:'meeting',id:m.id,topicId:topic.id,label:'Linked meeting',title:m.title||m.type};
  }
  if (isTaskId(ref.meetingId) || (isTaskId(ref.routineId) && isPlannerDate(ref.routineDate))) {
    const matches = meetings.filter(m => !m.cancelled && (isTaskId(ref.meetingId)
      ? same(m.id,ref.meetingId)
      : same(m.routineId,ref.routineId) && m.routineDate === ref.routineDate && isStandupType(m.type)));
    if (matches.length !== 1) return null;
    const meeting=matches[0];
    const topics=(meeting.topics||[]).filter(t=>(t.actionItems||[]).some(a=>same(a.id,ref.meetingActionId)));
    if(isTaskId(ref.meetingActionId)&&topics.length!==1)return null;
    return { type: 'meeting', id: meeting.id, topicId:topics[0]?.id, label: isStandupType(meeting.type) ? 'Standup' : 'Meeting', title: meeting.title || meeting.type };
  }
  if (!isTaskId(ref.projectId)) return null;
  const list = isTaskId(ref.projectBucketId) ? (buckets[ref.projectBucketId] || []) : projects;
  const matches = list.filter(p => same(p.id,ref.projectId));
  if (matches.length !== 1) return null;
  const project = matches[0];
  let items = project.items || [];
  if (isTaskId(ref.projectMilestoneId)) {
    items = items.filter(i => same(i.id,ref.projectMilestoneId));
    if (items.length !== 1) return null;
  }
  if (isTaskId(ref.projectItemId) && !items.some(i => same(i.id,ref.projectItemId) || (i.steps || []).some(s => same(s.id,ref.projectItemId)))) return null;
  return { type: isTaskId(ref.projectBucketId) ? 'department' : 'project', id: project.id, bucket: ref.projectBucketId, label:'Project', title:project.title };
}
/** In-page selector: no operating-system popup, so the list stays in the DPS browser window. */
function MainTaskSelector({ options, value, onChange, style }) {
  const [open,setOpen]=useState(false);
  const trigger=useRef(null), list=useRef(null);
  useEffect(()=>{
    if (open) (list.current?.querySelector('[aria-selected="true"]') || list.current?.querySelector('[role="option"]'))?.focus();
  },[open]);
  const close=()=>{setOpen(false);trigger.current?.focus();};
  const selected=options.find(o=>plannerTaskKey(o.day,o.item.id)===value);
  const h=React.createElement;
  return h('div',{style:{position:'relative',minWidth:0,maxWidth:'100%',flex:'1 1 220px'},onKeyDown:e=>{if(e.key==='Escape'&&open){e.stopPropagation();close();}}},
    h('button',{ref:trigger,type:'button','aria-label':'Main task','aria-haspopup':'listbox','aria-expanded':open,onClick:()=>setOpen(v=>!v),onKeyDown:e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);}},style:{...style,width:'100%',textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere'}},(selected?.item.text || 'Choose a main task')+' ▾'),
    open && h('div',{style:{maxHeight:'min(440px,55vh)',overflowY:'auto',overflowX:'hidden',marginTop:4,border:'1px solid '+C.bo,borderRadius:5,background:C.ca}},
      h('div',{ref:list,role:'listbox','aria-label':'Main task options',onKeyDown:e=>{
        const rows=Array.from(list.current?.querySelectorAll('[role="option"]')||[]), index=rows.indexOf(e.target);
        const next=e.key==='ArrowDown'?index+1:e.key==='ArrowUp'?index-1:e.key==='Home'?0:e.key==='End'?rows.length-1:null;
        if(next!==null){e.preventDefault();rows[Math.max(0,Math.min(rows.length-1,next))]?.focus();}
      }},options.length ? options.map(({day,item})=>{
        const key=plannerTaskKey(day,item.id);
        return h('button',{key,type:'button',role:'option','aria-selected':value===key,onClick:()=>{onChange({target:{value:key}});close();},style:{...style,display:'block',minHeight:28,width:'100%',border:0,borderRadius:0,textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere',background:value===key?C.su:C.ca}},item.text);
      }) : h('div',{style:{padding:8,color:C.mu}},'No other main tasks available'))));
}

function MainTaskCard({ group, children, editor, originControl, deferControl, deferredCount, onAdd, onEdit, onSchedule, onDelete, onUpdateTaskDueDate, onUpdateTaskWebUrl, onUpdatePriority, onUpdateWaiting, onUpdatePriorityOrder, selectingTasks, expanded, onExpand, onPin, copyContext }) {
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
      originControl,
      !selectingTasks && React.createElement(TaskDueDate, { task: parent, onUpdate: onUpdateTaskDueDate, completed: isComplete }),
      deferControl,
      !selectingTasks && !isComplete && onPin && React.createElement(TodoPinControl, { task: parent, onToggle: onPin }),
      !selectingTasks&&!isComplete&&onUpdateWaiting&&React.createElement(GrowthWaitingControl,{task:parent,onUpdate:onUpdateWaiting}),
      !selectingTasks&&!isComplete&&onUpdatePriorityOrder&&React.createElement(GrowthPriorityOrder,{task:parent,onUpdate:changes=>onUpdatePriorityOrder(changes.snapshotOrder)}),
      !selectingTasks && React.createElement(MainTaskCopyControl, { group, ...copyContext }),
      !selectingTasks&&!isComplete&&onSchedule&&React.createElement('button',{type:'button',style:control,onClick:()=>{onExpand(true);onSchedule();}},'Add to Date'),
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
function formatDailyCompletionClipboard(rows){return rows.map(({item,parent})=>(parent?parent.text+' / ':'')+item.text).join('\n');}
function buildTodoClipboard(date,format,groups,workItems,done,deferred,activeSubtasks,includeDateHeading=true) {
  const lines=[];
  const doneSet=new Set(done.map(String)),visibleGroupIds=new Set(groups.map(group=>group.id));
  const included=status=>format==='detailed'||(format==='completed'?status==='done':status!=='done'&&status!=='archived');
  const completionDate=(item,day)=>plannerCompletedDate(item);
  const append=(item,indent,status,day)=>lines.push(...formatTodoClipboardItem(item,indent,status,day,format));
  const order=(a,b)=>Number(a.status==='done')-Number(b.status==='done')||compareTodoTasks(a.item,b.item,date);
  for(const group of [...groups].sort((a,b)=>compareTodoTasks(a.parent,b.parent,date))){
    const members=group.members.map(member=>{
      const active=activeSubtasks.get(member.item.subtaskId);
      const item=member.completed?member.completion?.item||member.item:active||member.item;
      const target=active?deferred[item.id]||item.subtaskMovedTo:member.deferredTo;
      const day=member.completed?completionDate(item,member.completion?.day||member.day):target||(active?date:member.day);
      const status=member.completed?'done':item.backlogArchived?'archived':target?'deferred':day===date?'open':'other';
      return {item,day,status};
    }).filter(member=>included(member.status)&&(format!=='completed'||member.day===date)).sort(order);
    if(!members.length&&!(format!=='completed'&&group.members.length===0))continue;
    append(group.parent,'','heading',null);
    for(const member of members)append(member.item,'  - ',member.status,member.day);
    lines.push('');
  }
  const standalone=workItems.filter(task=>!task.isMainTask&&!visibleGroupIds.has(task.taskGroupId)).map(item=>{
    const target=deferred[item.id]||item.subtaskMovedTo;
    const status=doneSet.has(String(item.id))?'done':item.backlogArchived?'archived':target?'deferred':'open';
    return {item,status,day:status==='done'?completionDate(item,date):target||date};
  }).filter(row=>included(row.status)&&(format!=='completed'||row.day===date)).sort(order);
  for(const {item,status,day} of standalone)append(item,'',status,day);
  if(!lines.length)return '';
  return (format==='detailed'&&includeDateHeading?['To-Do — '+date,'',...lines]:lines).join('\n').trim();
}


/** A compact date/time editor; saves only a schedule reference, not a task copy. */
function LinkedTaskScheduleEditor({item,sourceDate,date,onSave,onClose}){
  const [target,setTarget]=useState(date);
  const [start,setStart]=useState(ALL_TIME_SLOTS.find(s=>slotToMin(s)===480)||ALL_TIME_SLOTS[0]);
  const [end,setEnd]=useState(ALL_TIME_SLOTS[ALL_TIME_SLOTS.indexOf(start)+2]);
  const [draft,setDraft]=useState(false);
  const [error,setError]=useState('');
  const [category,setCategory]=useState(timerDraftDefaultDef()?.id||'');
  const style={fontFamily:MO,background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:6,colorScheme:'dark'};
  const valid=isPlannerDate(target)&&ALL_TIME_SLOTS.indexOf(end)>ALL_TIME_SLOTS.indexOf(start)&&(!draft||category);
  return ReactDOM.createPortal(React.createElement('div',{role:'dialog','aria-label':'Add task to date',style:{position:'fixed',inset:0,zIndex:900,background:'#0009',display:'grid',placeItems:'center'},onKeyDown:e=>{if(e.key==='Escape')onClose();}},
    React.createElement('form',{style:{background:C.su,color:C.tx,border:'1px solid '+C.bo,borderRadius:10,padding:20,width:'min(440px,90vw)',display:'grid',gap:10,fontFamily:MO},onSubmit:e=>{e.preventDefault();if(!valid)return;if(onSave(sourceDate,item.id,target,start,end,draft?{timerDraftEnabled:true,timerDraftEventId:String(nid()),timerDraftCategory:category}:{})===false){setError('The task already occupies part of this interval or is no longer available. Choose another time or use the Schedule tab to edit the existing block.');return;}onClose();}},
      React.createElement('strong',null,'Add to Date'),React.createElement('div',null,item.text),
      React.createElement('label',null,'Date ',React.createElement('input',{autoFocus:true,type:'date',required:true,value:target,onChange:e=>setTarget(e.target.value),style})),
      React.createElement('label',null,'Start ',React.createElement('select',{value:start,onChange:e=>{setStart(e.target.value);if(ALL_TIME_SLOTS.indexOf(end)<=ALL_TIME_SLOTS.indexOf(e.target.value))setEnd(ALL_TIME_SLOTS[ALL_TIME_SLOTS.indexOf(e.target.value)+1]);},style},ALL_TIME_SLOTS.slice(0,-1).map(s=>React.createElement('option',{key:s},s)))),
      React.createElement('label',null,'End ',React.createElement('select',{value:end,onChange:e=>setEnd(e.target.value),style},ALL_TIME_SLOTS.filter(s=>ALL_TIME_SLOTS.indexOf(s)>ALL_TIME_SLOTS.indexOf(start)).map(s=>React.createElement('option',{key:s},s)))),
      React.createElement('label',null,React.createElement('input',{type:'checkbox',checked:draft,onChange:e=>setDraft(e.target.checked)}),' Create timer draft'),
      draft&&React.createElement('select',{'aria-label':'Draft timer category',value:category,onChange:e=>setCategory(e.target.value),style},loadTimerDefs().filter(d=>!d.retiredDate).map(d=>React.createElement('option',{key:d.id,value:d.id},d.label))),
      React.createElement('div',{style:{fontSize:11,color:C.mu}},'Links to the original task. Existing schedule items are kept.'),
      error&&React.createElement('div',{role:'alert',style:{color:C.yl,fontSize:11}},error),
      React.createElement('div',{style:{display:'flex',justifyContent:'flex-end',gap:8}},React.createElement('button',{type:'button',style,onClick:onClose},'Cancel'),React.createElement('button',{type:'submit',style:{...style,color:C.te},disabled:!valid},'Add to schedule')))),document.body);
}
