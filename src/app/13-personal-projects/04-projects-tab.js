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
function ProjectsTab({ projects, setProjects, state, setSd, isCompact, initialProjectId, onNavigateProject }) {
  const [filter, setFilter] = useState(() =>
    projects.some((project) => project.id === initialProjectId && project.archived === true) ? 'archived' :
    projects.some((project) => project.id === initialProjectId && project.status !== 'active') ? 'all' : 'active');
  const [selectedId, setSelectedIdRaw] = useState(initialProjectId ?? null);
  const setSelectedId=id=>{setSelectedIdRaw(id);onNavigateProject?.(id);};
  useEffect(()=>{if(initialProjectId!==undefined)setSelectedIdRaw(initialProjectId);},[initialProjectId]);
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
  const addTitleRef=useRef(null);
  const closeRapidEntry=()=>{setAddingType(null);setAddInp('');setAddDue('');};
  const addFormRef=useRapidEntryDismiss(!!addingType,closeRapidEntry);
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
        objectiveId: null,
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
    addTitleRef.current?.focus();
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
      objectives: [],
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
            React.createElement(ProjectObjectivesControl, {key: String(selected.id), project: selected, onChange: changes => updateProject(selected.id, changes)}),
            addingType
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    ref:addFormRef,
                    onBlur:e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))closeRapidEntry();},
                    onKeyDown:e=>{if(e.key==='Escape'){e.stopPropagation();closeRapidEntry();}},
                    style: {
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                      marginBottom: 12,
                      flexWrap: 'wrap',
                    },
                  },
                  /*#__PURE__*/ React.createElement('input', {
                    ref:addTitleRef,
                    autoFocus: true,
                    placeholder: addingType === 'milestone' ? 'Milestone title…' : 'Task text…',
                    value: addInp,
                    onChange: (e) => setAddInp(e.target.value),
                    onKeyDown: (e) => {
                      submitRapidEntry(e,addItem);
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
                return renderProjectHierarchy(selected, groupItems => {
                var activeItems = groupItems.filter(function (i) {
                  return i.type === 'milestone' ? !(i.status === 'done' || i.done) : !i.done;
                });
                var doneItems = groupItems.filter(function (i) {
                  return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
                });
                var renderItem = function (item, itemIdx, listLength, siblings) {
                  var globalIdx = allItems.indexOf(item);
                  var totalItems = allItems.length;
                  if (item.type === 'milestone') {
                    var otherMs = allItems.filter((i) => i.type === 'milestone' && i.id !== item.id);
                    return /*#__PURE__*/ React.createElement(MilestoneRow, {
                      key: item.id,
                      milestone: item,
                      objectives: validProjectObjectives(selected) ? (selected.objectives || []) : [],
                      onAssignObjective: objectiveId => {
                        const next = assignMilestoneObjective(selected, item.id, objectiveId);
                        if (next !== selected) updateItems(selected.id, next.items);
                      },
                      projectTitle: selected.title,
                      onMoveUp: () => updateItems(selected.id, moveProjectHierarchyItem(selected, item, siblings[itemIdx-1], allItems)),
                      onMoveDown: () => updateItems(selected.id, moveProjectHierarchyItem(selected, item, siblings[itemIdx+1], allItems)),
                      isFirst: itemIdx === 0,
                      isLast: itemIdx === listLength - 1,
                      otherMilestones: otherMs,
                      onMoveStep: (step, toMsId) => moveStepToMilestone(selected.id, item.id, step, toMsId),
                      onUpdate: (changes) =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? projectCompletionUpdate(i,changes) : i))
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
                      onMoveUp: () => updateItems(selected.id, moveProjectHierarchyItem(selected, item, siblings[itemIdx-1], allItems)),
                      onMoveDown: () => updateItems(selected.id, moveProjectHierarchyItem(selected, item, siblings[itemIdx+1], allItems)),
                      isFirst: itemIdx === 0,
                      isLast: itemIdx === listLength - 1,
                      onToggle: () =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? projectCompletionUpdate(i,{done:!i.done}) : i))
                        ),
                      onEditText: (text) =>
                        updateItems(
                          selected.id,
                          allItems.map((i) => (i.id === item.id ? { ...i, text } : i))
                        ),
                      onEditDateCreated: (dateCreated) => updateItems(selected.id, allItems.map((i) => i.id === item.id ? { ...i, dateCreated } : i)),
                      onEditDetails:changes=>updateItems(selected.id,allItems.map(i=>i.id===item.id?projectCompletionUpdate(i,changes):i)),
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
                  activeItems.map((item, idx) => renderItem(item, idx, activeItems.length, activeItems)),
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
                        doneItems.map((item, idx) => renderItem(item, idx, doneItems.length, doneItems))
                      )
                    )
                );
                });
              })()
            )
          )
    )
  );
}

// ── Dept Projects components ──────────────────────────────────────────────────
