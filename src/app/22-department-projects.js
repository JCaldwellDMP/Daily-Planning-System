// ── Section 29: Department: Projects ──
// Tracks shared department projects and milestones. Users can send project tasks to the planner.

/**
 * DeptBucketTab — single department project bucket tab (e.g. "In Progress").
 * Renders projects within one status bucket with full CRUD and milestone support.
 * @param {Object[]} projects - Projects in this bucket.
 * @param {Function} setProjects - Update projects in this bucket.
 * @param {Function} onAudit - Log an audit event for a change in this bucket.
 * @param {string} bucketLabel - Display label for this bucket.
 * @param {string} bucketId - Unique ID for this bucket.
 * @param {Function} setSd - DPS state setter (for day-level task injection).
 * @param {boolean} isCompact - Compact layout mode flag.
 */
function DeptBucketTab({ projects, setProjects, onAudit, bucketLabel, bucketId, setSd, isCompact }) {
  const [filter, setFilter] = useState('active');
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [addingType, setAddingType] = useState(null);
  const [addInp, setAddInp] = useState('');
  const [addDue, setAddDue] = useState('');
  const [sortBy, setSortBy] = useState('created');
  const save = (next) => setProjects(next);
  const updateItems = (pid, newItems) =>
    save(projects.map((p) => (p.id === pid ? { ...p, items: newItems } : p)));
  const moveItem = (pid, idx, dir) => {
    save(
      projects.map((p) => {
        if (p.id !== pid) return p;
        var items = p.items.slice();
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
        var items = p.items.map((i) => {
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
    const items = (selected.items || []).slice();
    if (addingType === 'milestone')
      items.push({
        id: nid(),
        type: 'milestone',
        dateCreated: localISO(),
        title: addInp.trim(),
        dueDate: addDue || null,
        status: 'not-started',
        steps: [],
      });
    else items.push({ id: nid(), type: 'task', text: addInp.trim(), done: false, dateCreated: localISO() });
    updateItems(selected.id, items);
    if (onAudit) onAudit('added ' + addingType, addInp.trim(), bucketId);
    setAddInp('');
    setAddDue('');
    setAddingType(null);
  };
  const sendItemToDate = (date, project, item, step, taskText) => {
    setSd(prev=>sendLinkedPlannerTask(prev,date,{projectBucketId:bucketId,projectId:project.id,projectItemId:(step||item).id},step||item,taskText,'project',item.priority||project.priority));
  };
  const selected = projects.find((p) => p.id === selectedId) || null;
  useEffect(() => {
    setEditingDesc(false);
    setEditDesc('');
    setAddingType(null);
    setAddInp('');
    setAddDue('');
    setEditingId(null);
    setEditTitle('');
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
    save([...projects, p]);
    setFilter('active');
    setSelectedId(p.id);
    setShowNew(false);
    setNewTitle('');
    setNewDesc('');
    if (onAudit) onAudit('created project', p.title, bucketId);
  };
  const deleteProject = (id) => {
    const proj = projects.find((p) => p.id === id);
    if (!confirmPlannerDeletion('project',proj?.title,'Includes all milestones and steps. Archive instead if you want to keep the history.')) return;
    save(projects.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
    if (onAudit && proj) onAudit('deleted project', proj.title, bucketId);
  };
  const updateProject = (id, changes) =>
    save(projects.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  const itemCount = (p) => {
    const ms = p.items.filter((i) => i.type === 'milestone').length;
    const ts = p.items.filter((i) => i.type === 'task').length;
    const parts = [];
    if (ms) parts.push(ms + ' milestone' + (ms !== 1 ? 's' : ''));
    if (ts) parts.push(ts + ' task' + (ts !== 1 ? 's' : ''));
    return parts.length ? parts.join(' · ') : 'No items yet';
  };
  const earliestDue = (p) => {
    const dates = (p.items || []).filter((i) => i.type === 'milestone' && i.dueDate).map((i) => i.dueDate);
    return dates.length ? dates.sort()[0] : null;
  };
  const filtered = [...projects.filter((p) => projectMatchesFilter(p, filter))].sort((a, b) => {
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
  const FILTER_PILLS = [
    ['all', 'All'],
    ['active', 'Active'],
    ['on-hold', 'On Hold'],
    ['complete', 'Complete'],
    ['archived', 'Archived'],
  ];
  const SORT_PILLS = [
    ['created', 'Created'],
    ['alpha', 'A-Z'],
    ['due', 'Due Date'],
  ];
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
          borderRight: '1px solid ' + C.bo,
          display: 'flex',
          flexDirection: 'column',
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
            borderBottom: '1px solid ' + C.bo,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.bl, letterSpacing: 2 } },
          bucketLabel.toUpperCase()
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
              border: '1px solid ' + C.bl + '66',
              background: showNew ? C.bl + '22' : C.ca,
              color: C.bl,
            },
          },
          '+ New'
        )
      ),
      showNew &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: '1px solid ' + C.bl + '66',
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
              borderBottom: '1px solid ' + C.bo,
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
              borderBottom: '1px solid ' + C.bo,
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
                  border: '1px solid ' + C.bl,
                  background: newTitle.trim() ? C.bl + '22' : C.ca,
                  color: newTitle.trim() ? C.bl : C.mu,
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
                  border: '1px solid ' + C.bo,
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
                border: '1px solid ' + (filter === k ? C.bl : C.bo),
                background: filter === k ? C.bl + '22' : C.ca,
                color: filter === k ? C.bl : C.mu,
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
            borderBottom: '1px solid ' + C.bo,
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
                border: '1px solid ' + (sortBy === k ? C.bl : C.bo),
                background: sortBy === k ? C.bl + '22' : C.ca,
                color: sortBy === k ? C.bl : C.mu,
              },
            },
            l
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 } },
        filtered.length === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 11, color: C.mu, textAlign: 'center', paddingTop: 24 } },
            'No ',
            filter === 'all' ? '' : filter === 'archived' ? 'archived ' : STATUS_LABEL[filter].toLowerCase() + ' ',
            'projects.'
          ),
        filtered.map((p) => {
          const active = selectedId === p.id;
          const total = p.items.length;
          const done = p.items.filter((i) =>
            i.type === 'milestone' ? i.status === 'done' || i.done : i.done
          ).length;
          const pct = total ? Math.round((done / total) * 100) : 0;
          const barCol = pct === 100 ? C.gr : pct >= 50 ? C.bl : C.mu;
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: p.id,
              onClick: () => setSelectedId(p.id),
              style: {
                padding: '8px 10px',
                borderRadius: 6,
                cursor: 'pointer',
                border: '1px solid ' + (active ? C.bl : C.bo),
                background: active ? C.bl + '11' : C.ca,
                borderLeft: '3px solid ' + projectStatusColor(p),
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
                  marginBottom: total ? 5 : 0,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontSize: 9,
                    color: projectStatusColor(p),
                    border: '1px solid ' + projectStatusColor(p) + '44',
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
            total > 0 &&
              (() => {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 5 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: { flex: 1, height: 4, background: C.bo, borderRadius: 2, overflow: 'hidden' },
                    },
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
              { style: { marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid ' + C.bo } },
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
                      borderBottom: '1px solid ' + C.bl,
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
                        borderBottom: '1px dashed ' + C.bo,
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
                      border: '1px solid ' + STATUS_COLOR[selected.status] + '44',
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
                    if (onAudit) onAudit(archived ? 'archived project' : 'restored project', selected.title, bucketId);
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
                        placeholder: 'Project description...',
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
                          borderBottom: '1px solid ' + C.bl,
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
                            borderBottom: '1px dashed ' + C.bo,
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
                const total = (selected.items || []).length;
                if (!total) return null;
                const done = (selected.items || []).filter((i) =>
                  i.type === 'milestone' ? i.status === 'done' || i.done : i.done
                ).length;
                const pct = Math.round((done / total) * 100);
                const barCol = pct === 100 ? C.gr : pct >= 50 ? C.bl : C.mu;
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
                    placeholder: addingType === 'milestone' ? 'Milestone title...' : 'Task text...',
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
                      border: '1px solid ' + C.bl,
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
                        border: '1px solid ' + C.bo,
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
                        background: addInp.trim() ? C.bl + '22' : C.ca,
                        border: '1px solid ' + (addInp.trim() ? C.bl : C.bo),
                        borderRadius: 4,
                        color: addInp.trim() ? C.bl : C.mu,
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
                        border: '1px solid ' + C.bo,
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
                  { style: { display: 'flex', gap: 6, marginBottom: 12 } },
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
                        border: '1px solid ' + C.bl + '66',
                        background: C.ca,
                        color: C.bl,
                      },
                    },
                    '+ Milestone'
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
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: C.mu,
                      },
                    },
                    '+ Task'
                  )
                ),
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
              (selected.items || []).map((item, itemIdx) => {
                const totalItems = (selected.items || []).length;
                if (item.type === 'milestone') {
                  const otherMs = (selected.items || []).filter(
                    (i) => i.type === 'milestone' && i.id !== item.id
                  );
                  return /*#__PURE__*/ React.createElement(MilestoneRow, {
                    key: item.id,
                    milestone: item,
                    projectTitle: selected.title,
                    onMoveUp: () => moveItem(selected.id, itemIdx, -1),
                    onMoveDown: () => moveItem(selected.id, itemIdx, 1),
                    isFirst: itemIdx === 0,
                    isLast: itemIdx === totalItems - 1,
                    otherMilestones: otherMs,
                    onMoveStep: (step, toMsId) => moveStepToMilestone(selected.id, item.id, step, toMsId),
                    onUpdate: (changes) =>
                      updateItems(
                        selected.id,
                        (selected.items || []).map((i) => (i.id === item.id ? { ...i, ...changes } : i))
                      ),
                    onDelete: () => {
                      if (!confirmPlannerDeletion('milestone',item.title,'Includes all steps. Existing copies sent to To-Do are retained.')) return;
                      updateItems(selected.id,(selected.items || []).filter(i=>i.id!==item.id));
                      if (onAudit) onAudit('deleted milestone', item.title, bucketId);
                    },
                    onSend: (date, step) => {
                      if (step) {
                        sendItemToDate(date, selected, item, step, selected.title + ': ' + item.title + ' - ' + step.text);
                      } else if (item.steps && item.steps.length > 0) {
                        item.steps.forEach((s) =>
                          sendItemToDate(date, selected, item, s, selected.title + ': ' + item.title + ' - ' + s.text)
                        );
                      } else {
                        sendItemToDate(date, selected, item, null, selected.title + ': ' + item.title);
                      }
                    },
                  });
                }
                if (item.type === 'task')
                  return /*#__PURE__*/ React.createElement(TaskRow, {
                    key: item.id,
                    task: item,
                    projectTitle: selected.title,
                    onMoveUp: () => moveItem(selected.id, itemIdx, -1),
                    onMoveDown: () => moveItem(selected.id, itemIdx, 1),
                    isFirst: itemIdx === 0,
                    isLast: itemIdx === totalItems - 1,
                    onToggle: () =>
                      updateItems(
                        selected.id,
                        (selected.items || []).map((i) => (i.id === item.id ? { ...i, done: !i.done } : i))
                      ),
                    onEditText: (text) =>
                      updateItems(
                        selected.id,
                        (selected.items || []).map((i) => (i.id === item.id ? { ...i, text } : i))
                      ),
                    onEditDateCreated: (dateCreated) => updateItems(selected.id, (selected.items || []).map((i) => i.id === item.id ? { ...i, dateCreated } : i)),
                    onEditDetails:changes=>updateItems(selected.id,(selected.items||[]).map(i=>i.id===item.id?{...i,...changes}:i)),
                    onEditNotes: (notes) =>
                      updateItems(
                        selected.id,
                        (selected.items || []).map((i) => (i.id === item.id ? { ...i, notes } : i))
                      ),
                    onSend: (date) => sendItemToDate(date, selected, item, null, selected.title + ': ' + item.text),
                    onDelete: () => {
                      if (confirmPlannerDeletion('project task',item.text || item.title,'Existing copies sent to To-Do are retained.')) updateItems(selected.id,(selected.items||[]).filter(i=>i.id!==item.id));
                    },
                  });
                return null;
              })
            )
          )
    )
  );
}
/**
 * DeptProjectsOverview — read-only summary view of all department project buckets.
 * Shows project counts and milestone progress across all status buckets at a glance.
 * @param {Object} allBuckets - Map of {bucketId: projects[]} for all buckets.
 */
function DeptProjectsOverview({ allBuckets }) {
  var [noteModal, setNoteModal] = useState(null);
  var hasAny = ADDITIONAL_ROLES.some(function (r) {
    return (allBuckets[r.id] || []).some((project) => project.archived !== true);
  });
  if (!hasAny)
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.mu, padding: '40px 0', textAlign: 'center' } },
      'No department projects yet.'
    );
  var noteBtn = function (noteText, label) {
    if (!noteText || !noteText.trim()) return null;
    return /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function (e) {
          e.stopPropagation();
          setNoteModal({ label: label, note: noteText.trim() });
        },
        title: noteText.trim(),
        style: {
          fontFamily: MO,
          fontSize: 9,
          padding: '1px 6px',
          borderRadius: 3,
          cursor: 'pointer',
          border: '1px solid ' + C.te + '88',
          background: C.te + '18',
          color: C.te,
          flexShrink: 0,
          lineHeight: 1.4,
          maxWidth: 160,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        },
      },
      noteText.trim().length > 28 ? noteText.trim().slice(0, 28) + '...' : noteText.trim()
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { fontFamily: MO } },
    noteModal &&
      /*#__PURE__*/ React.createElement(
        Modal,
        {
          onClose: function () {
            setNoteModal(null);
          },
          width: 480,
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              padding: '16px 20px',
              borderBottom: '1px solid ' + C.bo,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 11, color: C.te, letterSpacing: 2 } },
            'NOTE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 12, color: C.mu, flex: 1, marginLeft: 12, marginRight: 12 } },
            noteModal.label
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setNoteModal(null);
              },
              style: {
                background: 'none',
                border: 'none',
                color: C.mu,
                cursor: 'pointer',
                fontSize: 14,
                padding: '0 4px',
              },
            },
            'X'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: '18px 20px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { fontFamily: MO, fontSize: 12, color: C.tx, lineHeight: 1.7, whiteSpace: 'pre-wrap' },
            },
            noteModal.note
          )
        )
      ),
    ADDITIONAL_ROLES.map(function (r) {
      var ps = (allBuckets[r.id] || []).filter((project) => project.archived !== true);
      if (ps.length === 0) return null;
      return /*#__PURE__*/ React.createElement(
        'div',
        { key: r.id, style: { marginBottom: 22 } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              fontSize: 11,
              color: C.bl,
              letterSpacing: 2,
              marginBottom: 8,
              paddingBottom: 4,
              borderBottom: '1px solid ' + C.bo,
            },
          },
          r.label.toUpperCase()
        ),
        ps.map(function (p) {
          var items = p.items || [];
          var doneCount = items.filter(function (i) {
            return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
          }).length;
          var pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
          var barCol = pct === 100 ? C.gr : pct >= 50 ? C.bl : C.mu;
          var milestones = items.filter(function (i) {
            return i.type === 'milestone';
          });
          var standaloneTasks = items.filter(function (i) {
            return i.type === 'task';
          });
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: p.id,
              style: {
                marginBottom: 10,
                padding: '10px 12px',
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: items.length ? 6 : 0,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontSize: 12, color: C.tx, flex: 1, fontWeight: 'bold' } },
                p.title
              ),
              noteBtn(p.description, p.title),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontSize: 9,
                    color: projectStatusColor(p),
                    border: '1px solid ' + projectStatusColor(p) + '44',
                    padding: '1px 5px',
                    borderRadius: 3,
                  },
                },
                STATUS_LABEL[p.status]
              ),
              items.length > 0 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 10, color: barCol, flexShrink: 0 } },
                  pct,
                  '%'
                )
            ),
            items.length > 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    height: 3,
                    background: C.bo,
                    borderRadius: 2,
                    overflow: 'hidden',
                    marginBottom: 8,
                  },
                },
                /*#__PURE__*/ React.createElement('div', {
                  style: { height: '100%', width: pct + '%', background: barCol, borderRadius: 2 },
                })
              ),
            milestones.map(function (ms) {
              var isDone = ms.status === 'done' || ms.done;
              var steps = ms.steps || [];
              var stepDone = steps.filter(function (s) {
                return s.done;
              }).length;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: ms.id,
                  style: { marginBottom: 5, borderLeft: '2px solid ' + C.pu + '55', paddingLeft: 8 },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: steps.length ? 3 : 0,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.pu, flexShrink: 0, width: 58, letterSpacing: 0 } },
                    'milestone'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontSize: 11,
                        color: isDone ? C.mu : C.tx,
                        flex: 1,
                        textDecoration: isDone ? 'line-through' : 'none',
                      },
                    },
                    ms.title
                  ),
                  noteBtn(ms.notes, 'Milestone: ' + ms.title),
                  ms.dueDate &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.yl, flexShrink: 0 } },
                      'due ',
                      fmtShortDate(ms.dueDate)
                    ),
                  steps.length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.mu, flexShrink: 0 } },
                      stepDone,
                      '/',
                      steps.length
                    ),
                  isDone &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.gr, flexShrink: 0 } },
                      'done'
                    )
                ),
                steps.map(function (st) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: st.id,
                      style: { display: 'flex', alignItems: 'center', gap: 6, padding: '1px 0 1px 16px' },
                    },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 8, color: st.done ? C.gr : C.mu, flexShrink: 0 } },
                      st.done ? '[x]' : '[ ]'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontSize: 10,
                          color: st.done ? C.mu : C.tx,
                          flex: 1,
                          textDecoration: st.done ? 'line-through' : 'none',
                        },
                      },
                      st.text
                    ),
                    noteBtn(st.notes, 'Step: ' + st.text)
                  );
                })
              );
            }),
            standaloneTasks.map(function (task) {
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: task.id,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '2px 0',
                    borderLeft: '2px solid ' + C.mu + '44',
                    paddingLeft: 8,
                    marginBottom: 3,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 9, color: C.mu, flexShrink: 0, width: 58 } },
                  'task'
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontSize: 11,
                      color: task.done ? C.mu : C.tx,
                      flex: 1,
                      textDecoration: task.done ? 'line-through' : 'none',
                    },
                  },
                  task.text
                ),
                noteBtn(task.notes, 'Task: ' + task.text),
                task.done &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.gr, flexShrink: 0 } },
                    'done'
                  )
              );
            })
          );
        })
      );
    })
  );
}
/**
 * DeptAuditLog — scrollable audit log display for department project changes.
 * Shows timestamped entries for all project create/edit/delete/status events.
 * @param {Object[]} log - Array of audit log entry objects {ts, action, detail}.
 */
function DeptAuditLog({ log }) {
  const [search, setSearch] = useState('');
  const entries = log.filter(function (e) {
    return search
      ? (e.who + e.action + e.what + e.bucket).toLowerCase().includes(search.toLowerCase())
      : true;
  });
  if (log.length === 0)
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.mu, padding: '40px 0', textAlign: 'center' } },
      'No audit entries yet. Changes made in leads.html will appear here.'
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { fontFamily: MO } },
    /*#__PURE__*/ React.createElement('input', {
      value: search,
      onChange: (e) => setSearch(e.target.value),
      placeholder: 'Search log...',
      style: {
        fontFamily: MO,
        fontSize: 12,
        background: C.ca,
        border: '1px solid ' + C.bo,
        borderRadius: 6,
        padding: '6px 10px',
        color: C.tx,
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
        marginBottom: 12,
      },
    }),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontSize: 10, color: C.mu, marginBottom: 8 } },
      entries.length,
      ' ',
      entries.length === 1 ? 'entry' : 'entries'
    ),
    entries.map(function (e) {
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          key: e.id,
          style: {
            display: 'flex',
            gap: 8,
            alignItems: 'flex-start',
            padding: '6px 10px',
            borderRadius: 4,
            background: C.ca,
            border: '1px solid ' + C.bo,
            marginBottom: 4,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 10, color: C.mu, flexShrink: 0, minWidth: 130 } },
          e.ts
            ? new Date(e.ts).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }) +
                ' ' +
                new Date(e.ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            : ''
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.bl, flexShrink: 0, minWidth: 90, fontWeight: 'bold' } },
          e.who
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.or, flexShrink: 0, minWidth: 80 } },
          e.action
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.tx, flex: 1 } },
          e.what
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 10, color: C.mu, flexShrink: 0 } },
          e.bucket
        )
      );
    })
  );
}
/**
 * DeptProjectsIndexTab — top-level department projects tab with bucket routing.
 * Renders the Overview, per-bucket tabs, and Audit Log as sub-tabs.
 * Stores department projects and audit entries locally.
 * @param {Object} allBuckets - Map of all project buckets.
 * @param {Function} setAllBuckets - Update the full bucket map.
 * @param {Object[]} deptLog - Department audit log entries.
 */
function DeptProjectsIndexTab({ allBuckets, setAllBuckets, deptLog, setDeptLog, setSd, isCompact }) {
  const [activeView, setActiveView] = useState('overview');
  const setBucket = (bucketId, next) => {
    setAllBuckets((prev) => {
      const updated = { ...prev };
      updated[bucketId] = typeof next === 'function' ? next(prev[bucketId] || []) : next;
      var meta = updated._meta ? { ...updated._meta } : {};
      meta[bucketId] = new Date().toISOString();
      updated._meta = meta;
      return updated;
    });
  };
  const addAudit = (action, what, bucketId) => {
    var bucketLabel = '';
    for (var i = 0; i < ADDITIONAL_ROLES.length; i++) {
      if (ADDITIONAL_ROLES[i].id === bucketId) {
        bucketLabel = ADDITIONAL_ROLES[i].label;
        break;
      }
    }
    const entry = {
      id: nid(),
      who: 'Local user',
      action: action,
      what: what,
      bucket: bucketLabel || bucketId || '',
      ts: new Date().toISOString(),
    };
    const next = [entry, ...deptLog].slice(0, 500);
    setDeptLog(next);
    try {
      store.setItem('dps-dept-log', JSON.stringify(next));
    } catch (e) {}
  };
  const views = [
    ['overview', 'Overview'],
    ['log', 'Audit Log'],
    ...ADDITIONAL_ROLES.map((r) => [r.id, r.label]),
  ];
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 0,
          borderBottom: '1px solid ' + C.bo,
          marginBottom: 0,
          overflowX: 'auto',
          flexShrink: 0,
          alignItems: 'center',
        },
      },
      views.map(function (kl) {
        var k = kl[0];
        var l = kl[1];
        const isActive = activeView === k;
        const col = k === 'overview' ? C.te : k === 'log' ? C.yl : C.bl;
        return /*#__PURE__*/ React.createElement(
          'button',
          {
            key: k,
            onClick: () => setActiveView(k),
            style: {
              fontFamily: MO,
              fontSize: 11,
              fontWeight: 'bold',
              padding: '8px 14px',
              border: 'none',
              borderBottom: '2px solid ' + (isActive ? col : 'transparent'),
              background: isActive ? col + '11' : C.ca,
              color: isActive ? col : C.mu,
              cursor: 'pointer',
              transition: 'all .15s',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            },
          },
          l
        );
      }),
      /*#__PURE__*/ React.createElement('div', { style: { flex: 1 } })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '16px 0 0' } },
      activeView === 'overview' &&
        /*#__PURE__*/ React.createElement(DeptProjectsOverview, { allBuckets: allBuckets }),
      activeView === 'log' && /*#__PURE__*/ React.createElement(DeptAuditLog, { log: deptLog }),
      ADDITIONAL_ROLES.map((r) => {
        if (activeView !== r.id) return null;
        return /*#__PURE__*/ React.createElement(DeptBucketTab, {
          key: r.id,
          projects: allBuckets[r.id] || [],
          setProjects: (next) => setBucket(r.id, next),
          onAudit: addAudit,
          bucketLabel: r.label,
          bucketId: r.id,
          setSd: setSd,
          isCompact: isCompact,
        });
      })
    )
  );
}

// ── BlockDefaultsEditorModal ───────────────────────────────────────────────────
