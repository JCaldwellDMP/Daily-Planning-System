// ── Section 21: Training: Department Views ──
// Shows department-wide training progress, reports, and training setup used by the individual trainee
// views.

/** Shares the current Dept. Training roster rules with Call Reviews. */
function isDeptTrainingAgent(agent) {
  return (agent.status === 'active' || agent.status === 'trainee') && !agent.specializedRole;
}

/** Calendar-day review counts include both ends of the selected date range. */
function callReviewDateRange(preset, custom, today) {
  if (preset === 'custom') {
    return isPlannerDate(custom.start) && isPlannerDate(custom.end) && custom.start <= custom.end
      ? custom
      : null;
  }
  const start = new Date(today + 'T12:00:00');
  start.setDate(start.getDate() - (preset === '7' ? 6 : 29));
  return { start: localISO(start), end: today };
}

/** Shows the review queue. Manual priorities come first, then the oldest review date. */
function CallReviewsTab({ agents, onUpdateAgent }) {
  const { createElement } = React;
  const [selectedId, setSelectedId] = useState(null);
  const [rangePreset, setRangePreset] = useState('30');
  const today = localISO();
  const [customRange, setCustomRange] = useState(() => callReviewDateRange('30', null, today));
  const range = callReviewDateRange(rangePreset, customRange, today);
  const rows = agents.filter(isDeptTrainingAgent).map((agent) => {
    // Records added on the same date keep their newest-entry-first order.
    const reviews = (agent.callReviews || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    const count = range
      ? reviews.filter(({ date }) => date >= range.start && date <= range.end).length
      : null;
    return { agent, reviews, lastReview: reviews[0], count };
  });
  rows.sort(
    (a, b) =>
      Number(b.agent.callReviewPriority === true) - Number(a.agent.callReviewPriority === true) ||
      (a.lastReview?.date || '').localeCompare(b.lastReview?.date || '') ||
      a.agent.name.localeCompare(b.agent.name)
  );
  const selected = rows.find(({ agent }) => agent.id === selectedId);
  const cell = { padding: '10px 12px', borderBottom: '1px solid ' + C.bo, textAlign: 'left' };
  const headings = ['Priority', 'Agent', 'Last reviewed', 'Last score', 'Reviews in range'];
  const rangeControl = {
    padding: '5px 8px',
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    colorScheme: 'dark',
    font: 'inherit',
  };
  return createElement(
    'section',
    { 'aria-label': 'Call Reviews', style: { maxWidth: 760 } },
    createElement(
      'div',
      { style: { display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: 10, marginBottom: 12, fontSize: 12 } },
      createElement(
        'label',
        { style: { display: 'grid', gap: 5 } },
        'Count reviews',
        createElement(
          'select',
          { value: rangePreset, onChange: (event) => setRangePreset(event.target.value), style: rangeControl },
          createElement('option', { value: '7' }, 'Last 7 days'),
          createElement('option', { value: '30' }, 'Last 30 days'),
          createElement('option', { value: 'custom' }, 'Custom range')
        )
      ),
      rangePreset === 'custom' &&
        [['start', 'From date'], ['end', 'To date']].map(([field, label]) =>
          createElement(
            'label',
            { key: field, style: { display: 'grid', gap: 5 } },
            label,
            createElement('input', {
              type: 'date',
              value: customRange[field],
              onChange: (event) => {
                const value = event.target.value;
                setCustomRange((current) => ({ ...current, [field]: value }));
              },
              style: rangeControl,
            })
          )
        ),
      !range && createElement('span', { role: 'status', style: { color: C.rd } }, 'Choose a valid date range.')
    ),
    rows.length === 0
      ? createElement(
          'p',
          { style: { color: C.mu, fontSize: 12 } },
          'No agents are available for call reviews.'
        )
      : createElement(
          'div',
          { style: { overflowX: 'auto', border: '1px solid ' + C.bo, borderRadius: 8 } },
          createElement(
            'table',
            {
              'aria-label': 'Call review queue',
              style: { width: '100%', minWidth: 460, borderCollapse: 'collapse', fontSize: 12 },
            },
            createElement(
              'thead',
              { style: { color: C.mu, background: C.su } },
              createElement(
                'tr',
                null,
                headings.map((heading) =>
                  createElement('th', { key: heading, scope: 'col', style: cell }, heading)
                )
              )
            ),
            createElement(
              'tbody',
              null,
              rows.map(({ agent, lastReview, count }) =>
                createElement(
                  'tr',
                  { key: agent.id },
                  createElement(
                    'td',
                    { style: cell },
                    createElement('input', {
                      type: 'checkbox',
                      'aria-label': 'Priority for ' + agent.name,
                      checked: agent.callReviewPriority === true,
                      onChange: (event) =>
                        onUpdateAgent({ ...agent, callReviewPriority: event.target.checked }),
                      style: { accentColor: C.te, cursor: 'pointer' },
                    })
                  ),
                  createElement(
                    'td',
                    { style: cell },
                    createElement(
                      'button',
                      {
                        type: 'button',
                        onClick: () => setSelectedId(agent.id),
                        style: {
                          color: C.te,
                          background: 'none',
                          border: 0,
                          font: 'inherit',
                          padding: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        },
                      },
                      agent.name
                    )
                  ),
                  createElement(
                    'td',
                    { style: { ...cell, whiteSpace: 'nowrap' } },
                    lastReview ? fmtDate(lastReview.date) : 'Never'
                  ),
                  createElement('td', { style: cell }, lastReview ? lastReview.score + '%' : '—'),
                  createElement('td', { style: cell }, count ?? '—')
                )
              )
            )
          )
        ),
    selected &&
      createElement(CallReviewDialog, {
        key: selected.agent.id,
        agent: selected.agent,
        reviews: selected.reviews,
        onClose: () => setSelectedId(null),
        onSave: (review) => {
          const reviews = selected.agent.callReviews || [];
          const next = reviews.some((entry) => entry.id === review.id)
            ? reviews.map((entry) => (entry.id === review.id ? review : entry))
            : [review, ...reviews];
          onUpdateAgent({ ...selected.agent, callReviews: next });
          setSelectedId(null);
        },
        onDelete: (id) => {
          const reviews = (selected.agent.callReviews || []).filter((entry) => entry.id !== id);
          onUpdateAgent({ ...selected.agent, callReviews: reviews });
        },
      })
  );
}

/** Edits review details and opens saved Dialpad links from the agent's history. */
function CallReviewDialog({ agent, reviews, onSave, onDelete, onClose }) {
  const { createElement } = React;
  const today = localISO();
  const blankDraft = () => ({ id: null, date: today, score: '', hubspotTicket: '', dialpadUrl: '' });
  const [draft, setDraft] = useState(blankDraft);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const input = {
    display: 'block',
    marginTop: 6,
    padding: '8px 10px',
    width: '100%',
    boxSizing: 'border-box',
    background: C.bg,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    color: C.tx,
    font: 'inherit',
    colorScheme: 'dark',
  };
  const button = {
    padding: '6px 10px',
    font: 'inherit',
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    background: C.su,
    cursor: 'pointer',
  };
  const updateField = (field) => (event) => {
    const value = event.target.value;
    setDraft((current) => ({ ...current, [field]: value }));
    setError('');
  };
  const save = (event) => {
    event.preventDefault();
    const score = Number(draft.score);
    if (!isPlannerDate(draft.date) || draft.date > today) {
      setError('Choose today or an earlier date.');
      return;
    }
    if (!draft.score.trim() || !Number.isFinite(score) || score < 0 || score > 100) {
      setError('Enter a percentage between 0 and 100.');
      return;
    }
    const ticket = draft.hubspotTicket.trim().replace(/^#\s*/, '');
    if (draft.hubspotTicket.trim() && !isCallReviewTicket(ticket)) {
      setError('Enter the HubSpot ticket number using digits.');
      return;
    }
    const pastedUrl = draft.dialpadUrl.trim();
    const url = pastedUrl ? dialpadReviewUrl(pastedUrl) : null;
    if (pastedUrl && (!url || url.length > CALL_REVIEW_URL_LIMIT)) {
      setError('Paste an HTTPS link from Dialpad.');
      return;
    }
    const oldReference = reviews.find((review) => review.id === draft.id)?.reference;
    onSave({
      id: draft.id || nid(),
      date: draft.date,
      score,
      ...(ticket ? { hubspotTicket: ticket } : {}),
      ...(url ? { dialpadUrl: url } : {}),
      ...(oldReference !== undefined ? { reference: oldReference } : {}),
    });
  };
  const edit = (review) => {
    setError('');
    setDeletingId(null);
    setDraft({
      id: review.id,
      date: review.date,
      score: String(review.score),
      hubspotTicket: review.hubspotTicket || '',
      dialpadUrl: review.dialpadUrl || '',
    });
  };
  const confirmDelete = (id) => {
    onDelete(id);
    setDeletingId(null);
    if (draft.id === id) {
      setDraft(blankDraft());
      setError('');
    }
  };
  return createElement(
    Modal,
    { onClose, width: 490 },
    createElement(
      'div',
      {
        role: 'dialog',
        'aria-modal': true,
        'aria-label': 'Call reviews for ' + agent.name,
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
          }
        },
        style: { padding: 18, fontSize: 12 },
      },
      createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 } },
        createElement('h2', { style: { margin: 0, fontSize: 16 } }, agent.name),
        createElement('button', { type: 'button', onClick: onClose, style: button }, 'Close')
      ),
      createElement(
        'form',
        { onSubmit: save, style: { display: 'grid', gap: 12, marginTop: 16 } },
        createElement(
          'label',
          null,
          'Review date',
          createElement('input', {
            type: 'date',
            required: true,
            max: today,
            value: draft.date,
            onChange: updateField('date'),
            style: input,
          })
        ),
        createElement(
          'label',
          null,
          'Dialpad score (%)',
          createElement('input', {
            type: 'number',
            required: true,
            min: 0,
            max: 100,
            step: 'any',
            autoFocus: true,
            value: draft.score,
            onChange: updateField('score'),
            style: input,
          })
        ),
        createElement(
          'label',
          null,
          'HubSpot ticket number (optional)',
          createElement('input', {
            type: 'text',
            inputMode: 'numeric',
            maxLength: CALL_REVIEW_TICKET_LIMIT + 2,
            value: draft.hubspotTicket,
            onChange: updateField('hubspotTicket'),
            style: input,
          })
        ),
        createElement(
          'label',
          null,
          'Dialpad transcript and recording link (optional)',
          createElement('input', {
            type: 'url',
            maxLength: CALL_REVIEW_URL_LIMIT,
            value: draft.dialpadUrl,
            onChange: updateField('dialpadUrl'),
            placeholder: 'https://dialpad.com/…',
            style: input,
          })
        ),
        error && createElement('div', { role: 'alert', style: { color: C.rd } }, error),
        createElement(
          'button',
          { type: 'submit', style: { ...button, justifySelf: 'start', background: C.te, color: C.bg } },
          draft.id ? 'Save changes' : 'Save review'
        )
      ),
      reviews.length > 0 &&
        createElement(
          'div',
          { style: { marginTop: 20 } },
          createElement('h3', { style: { fontSize: 13, margin: '0 0 8px' } }, 'Review history'),
          createElement(
            'ul',
            { style: { listStyle: 'none', margin: 0, padding: 0 } },
            reviews.map((review) => {
              const url = dialpadReviewUrl(review.dialpadUrl);
              return createElement(
                'li',
                { key: review.id, style: { padding: '8px 0', borderTop: '1px solid ' + C.bo } },
                createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
                  createElement('span', null, fmtDate(review.date) + ' · ' + review.score + '%'),
                  deletingId !== review.id &&
                    createElement(
                      'div',
                      { style: { display: 'flex', gap: 6 } },
                      createElement('button', { type: 'button', onClick: () => edit(review), style: button }, 'Edit'),
                      createElement('button', {
                        type: 'button',
                        onClick: () => setDeletingId(review.id),
                        style: { ...button, color: C.rd },
                      }, 'Delete')
                    )
                ),
                review.hubspotTicket &&
                  createElement('div', { style: { marginTop: 4, color: C.mu } }, 'HubSpot #' + review.hubspotTicket),
                url &&
                  createElement('a', {
                    href: url,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    style: { display: 'inline-block', marginTop: 4, color: C.te },
                  }, 'Open Dialpad call'),
                review.reference &&
                  createElement(
                    'div',
                    { style: { marginTop: 4, color: C.mu, overflowWrap: 'anywhere' } },
                    'Previous Dialpad reference: ' + review.reference
                  ),
                deletingId === review.id &&
                  createElement(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' } },
                    createElement('span', { role: 'status' }, 'Delete this review?'),
                    createElement('button', {
                      type: 'button',
                      onClick: () => confirmDelete(review.id),
                      style: { ...button, color: C.rd },
                    }, 'Delete review'),
                    createElement('button', {
                      type: 'button', onClick: () => setDeletingId(null), style: button,
                    }, 'Cancel')
                  )
              );
            })
          )
        )
    )
  );
}

/**
 * DeptTrainingTab — department-level training management tab.
 * Contains the full training roster, AgentDetail view, CT overview,
 * timer log management, and campaign/template controls.
 * @param {Object[]} agents - Full agent roster array.
 * @param {Function} onUpdateAgent - Persist updates to a single agent.
 * @param {Function} onCreateTask - Inject a task into a day's Collect tab.
 * @param {Object} sd - Full DPS state object (for day context).
 * @param {Function} onUpsertTimerLog - Add or update a timer log entry.
 */
function DeptTrainingTab({
  agents,
  allAgents = agents,
  departmentFiltered = false,
  onUpdateAgent,
  onCreateTask,
  onUpdateTask,
  onMoveTask,
  onViewTask,
  sd,
  onUpsertTimerLog,
  onRemoveTimerLog,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showCompletedFor, setShowCompletedFor] = useState({});
  const [editingCompleted, setEditingCompleted] = useState({});
  const [copiedDeptEmail, setCopiedDeptEmail] = useState({});
  const [editingRec, setEditingRec] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editType, setEditType] = useState('queue');
  const [editSubject, setEditSubject] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);
  const [mSubject, setMSubject] = useState('');
  const [mOtherText, setMOtherText] = useState('');
  const [mTemplate, setMTemplate] = useState('single-track');
  const [mStartDate, setMStartDate] = useState('');
  const [signOffRec, setSignOffRec] = useState(null);
  const [signOffAgent, setSignOffAgent] = useState(null);
  const [signOffDate, setSignOffDate] = useState('');
  const [signOffStamp, setSignOffStamp] = useState(''); // Template management
  const [templates, setTemplates] = useState(loadTemplates);
  const [showTmplMgr, setShowTmplMgr] = useState(false);
  const [tmplFilter, setTmplFilter] = useState('');
  const [tmplEdit, setTmplEdit] = useState(null);
  const [tmplLabelDraft, setTmplLabelDraft] = useState('');
  const [tmplStepDraft, setTmplStepDraft] = useState([]);
  const STEP_TYPES = [
    { id: 'session', label: 'Session' },
    { id: 'homework', label: 'Homework' },
    { id: 'practice', label: 'Practice' },
    { id: 'quiz', label: 'Quiz' },
  ];
  const updateTemplates = (t) => {
    setTemplates(t);
    saveTemplates(t);
  }; // Campaign state
  const [campaigns, setCampaigns] = useState(loadCampaigns);
  const agentIdsInView = new Set(agents.map((agent) => String(agent.id)));
  const campaignParticipants = (campaign) => (campaign.agentIds || []).filter((id) =>
    !departmentFiltered || agentIdsInView.has(String(id)));
  const visibleCampaigns = departmentFiltered
    ? campaigns.filter((campaign) => campaignParticipants(campaign).length > 0)
    : campaigns;
  const [showCampaigns, setShowCampaigns] = useState(false);
  const [showCT, setShowCT] = useState(false);
  const [sessionTarget, setSessionTarget] = useState(null);
  const [selCampaignId, setSelCampaignId] = useState(null);
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [cName, setCName] = useState('');
  const [cTemplate, setCTemplate] = useState('single-track');
  const [cLabel, setCLabel] = useState('');
  const [cType, setCType] = useState('other');
  const [cSubject, setCSubject] = useState('');
  const [cDueDate, setCDueDate] = useState('');
  const [cChecked, setCChecked] = useState({});
  const [showAddAgents, setShowAddAgents] = useState(false);
  const [addChecked, setAddChecked] = useState({});
  const TODAY = localISO();
  const [filterSup, setFilterSup] = useState('');
  const [filterQueue, setFilterQueue] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const activeTrainingFilterKey = 'dps-dept-training-active-only';
  const [filterActive, setFilterActive] = useState(() => store.getItem(activeTrainingFilterKey) === 'true');
  const changeActiveTrainingFilter = (event) => {
    const checked = event.target.checked;
    setFilterActive(checked);
    store.setItem(activeTrainingFilterKey, String(checked));
  };
  const supervisors = [
    ...new Set(
      agents
        .filter((a) => a.status === 'active' && !a.specializedRole && a.supervisor)
        .map((a) => a.supervisor)
    ),
  ].sort();
  const activeAgents = agents
    .filter(isDeptTrainingAgent)
    .filter((a) => !filterSup || a.supervisor === filterSup)
    .filter((a) => !filterQueue || (a.queues && a.queues[filterQueue] && a.queues[filterQueue].active))
    .filter((a) => !filterShift || a.shiftStart === filterShift)
    .filter((a) => !filterActive || (a.extTraining || []).some((r) => !r.signedOff))
    .sort((a, b) => a.name.localeCompare(b.name));
  const selectedAgent = activeAgents.find((a) => a.id === selectedId) || null;
  const trainingCount = (a) => (a.extTraining || []).filter((r) => !r.signedOff).length;
  const stepTypeColor = (type) =>
    ({ session: C.or, homework: C.yl, practice: C.bl, quiz: C.pu })[type] || C.mu;
  const updateStep = (recId, stepId, patch) => {
    const updated = {
      ...selectedAgent,
      extTraining: (selectedAgent.extTraining || []).map((r) =>
        r.id !== recId ? r : { ...r, steps: r.steps.map((s) => (s.id !== stepId ? s : { ...s, ...patch })) }
      ),
    };
    onUpdateAgent(updated);
  };
  const updateRec = (recId, patch) => {
    onUpdateAgent({
      ...selectedAgent,
      extTraining: (selectedAgent.extTraining || []).map((r) => (r.id !== recId ? r : { ...r, ...patch })),
    });
  };
  const trainingTaskTitle = (label) => `Dept. Training: ${label} — ${selectedAgent.name}`;
  const renderTrainingTaskControl = (rec) => {
    const linked = findDeptTrainingTask(sd, rec.deferredTaskId);
    if (linked?.conflict) return React.createElement('span', { style: { color: C.yl, fontSize: 10 } },
      'More than one task uses this link. Review it in To-Do.');
    const view = linked && React.createElement('button', {
      type: 'button', style: snapshotButtonStyle, 'aria-label': 'View To-Do Task for ' + rec.subjectLabel,
      onClick: () => onViewTask(rec.deferredTaskId),
    }, 'View To-Do Task');
    if (linked?.completed || linked?.task.isMainTask) return React.createElement('span', {
      style: { color: C.mu, fontSize: 10 },
    }, linked.completed ? 'To-Do completed ' + fmtShortDate(plannerCompletedDate(linked.task, linked.day))
      : 'Move the linked task group from To-Do.', ' ', view);

    const label = linked ? 'Move To-Do Task' : 'Create To-Do Task';
    return React.createElement(React.Fragment, null,
      linked && React.createElement('span', { style: { color: C.mu, fontSize: 10 } },
        'To-Do · ' + fmtShortDate(linked.date)),
      view,
      React.createElement(PlannerDateControl, {
        key: selectedAgent.id + ':' + rec.id, buttonText: label, fieldLabel: label, context: rec.subjectLabel,
        initialDate: linked?.date || (isPlannerDate(rec.plannedStartDate) ? rec.plannedStartDate : TODAY),
        onSave: (date) => {
          if (linked) {
            onMoveTask(rec.deferredTaskId, date);
            return;
          }
          const taskId = onCreateTask(trainingTaskTitle(rec.subjectLabel), date);
          if (isTaskId(taskId)) updateRec(rec.id, { deferredTaskId: taskId });
        },
      })
    );
  };
  const fmtMinutes = (mins) => {
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h > 0 && m > 0) return h + ' hr ' + m + ' min';
    if (h > 0) return h + ' hr';
    return m + ' min';
  };
  const totalSessionMins = (sessions) => {
    return (sessions || []).reduce(function (acc, s) {
      return acc + trainingSessionMinutes(s);
    }, 0);
  };
  const removeSessionLogs = (record, removedSessions) => {
    const removedIds = new Set(removedSessions.map(({ id }) => id));
    for (const session of removedSessions) {
      if (!isTaskId(session.timerLogId)) continue;
      const shared = session.groupId && allAgents.some((agent) => (agent.extTraining || []).some((rec) =>
        (rec.timeSessions || []).some((other) => other.groupId === session.groupId &&
          !(agent.id === selectedAgent.id && rec.id === record.id && removedIds.has(other.id)))));
      if (!shared) onRemoveTimerLog?.(session.timerLogId, session.date);
    }
  };
  const editTraining = (rec) => {
    if (!selectedAgent) return;
    const newLabel = editLabel.trim();
    if (!newLabel || (editDate && !isPlannerDate(editDate))) return;
    const newDate = editDate || null;
    const linked = findDeptTrainingTask(sd, rec.deferredTaskId);
    let taskId = rec.deferredTaskId;
    if (linked && !linked.conflict && !linked.completed && !linked.task.isMainTask) {
      const original = trainingTaskTitle(rec.subjectLabel);
      const oldTitle = `Dept. Training: ${rec.subjectLabel} - ${selectedAgent.name}`;
      if (newLabel !== rec.subjectLabel && [original, oldTitle].includes(linked.task.text)) {
        onUpdateTask(linked.task.id, linked.day, trainingTaskTitle(newLabel));
      }
      if (newDate && newDate !== rec.plannedStartDate) onMoveTask(taskId, newDate);
    } else if (!linked && newDate && newDate !== rec.plannedStartDate) {
      taskId = onCreateTask(trainingTaskTitle(newLabel), newDate);
    }
    updateRec(rec.id, {
      type: editType,
      subject: editSubject || rec.subject,
      subjectLabel: newLabel,
      plannedStartDate: newDate,
      deferredTaskId: taskId ?? null,
    });
    setEditingRec(null);
    setEditLabel('');
    setEditDate('');
    setEditType('queue');
    setEditSubject('');
  };
  const copyDeptTrainingEmail = function (rec) {
    var agent = selectedAgent;
    var supFirst = agent.supervisor ? agent.supervisor.split(' ')[0] : '[Supervisor]';
    var agFirst = agent.name ? agent.name.split(' ')[0] : agent.name;
    var subject = agent.name + ' - New Queue Training ' + (rec.subjectLabel || '') + ' - Complete';
    var signOffFmt = rec.signedOffDate
      ? new Date(rec.signedOffDate + 'T12:00:00').toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric',
        })
      : '[date]';
    var quizStep = (rec.steps || []).find(function (s) {
      return s.type === 'quiz' && s.completed && s.quizCorrect != null && s.quizTotal;
    });
    var bodyText = quizStep
      ? agFirst +
        ' passed their training and quiz with a passing score of ' +
        Math.round((parseFloat(quizStep.quizCorrect) / parseFloat(quizStep.quizTotal)) * 100) +
        '%. ' +
        agFirst +
        ' is ready to start taking calls in the ' +
        (rec.subjectLabel || '') +
        ' queue as of ' +
        signOffFmt +
        '. Please let me know if you have any questions or concerns.'
      : agFirst +
        ' has completed their ' +
        (rec.subjectLabel || '') +
        ' training and is ready to start taking calls in the ' +
        (rec.subjectLabel || '') +
        ' queue as of ' +
        signOffFmt +
        '. Please let me know if you have any questions or concerns.';
    var fmtD = function (iso) {
      if (!iso) return '';
      return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    };
    var fmtM = function (m) {
      var h = Math.floor(m / 60),
        r = m % 60;
      return h > 0 && r > 0 ? h + ' hr ' + r + ' min' : h > 0 ? h + ' hr' : r + ' min';
    };
    var sTypeLbl = function (t) {
      return { session: 'Session', homework: 'Homework', practice: 'Practice', quiz: 'Quiz' }[t] || t;
    };
    var sessions = rec.timeSessions || [];
    var totalMins = sessions.reduce(function (acc, s) {
      return acc + trainingSessionMinutes(s);
    }, 0);
    var activeQueues = Object.keys(agent.queues || {})
      .filter(function (k) {
        return agent.queues[k] && agent.queues[k].active;
      })
      .map(function (k) {
        var q = QUEUES.find(function (x) {
          return x.id === k;
        });
        return q ? q.label : k;
      });
    var cardHtml =
      '<div style="margin-bottom:12px;border:1px solid #cccccc;border-radius:6px;padding:10px;background:#f9fafb">';
    cardHtml +=
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">';
    cardHtml +=
      '<span style="font-weight:bold;font-size:14px;color:#333333">' + (rec.subjectLabel || '') + '</span>';
    cardHtml += '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">';
    if (rec.signedOffDate)
      cardHtml +=
        '<span style="font-size:12px;color:#15803d;border:1px solid #15803d;padding:1px 8px;border-radius:3px;font-weight:bold">&#10003; ' +
        fmtD(rec.signedOffDate) +
        '</span>';
    if (totalMins > 0)
      cardHtml +=
        '<span style="font-size:12px;color:#0f766e;font-weight:bold">&#9201; ' +
        fmtM(totalMins) +
        '</span>';
    cardHtml += '</div></div>';
    if (rec.queueActiveDate)
      cardHtml +=
        '<div style="font-size:12px;color:#1d4ed8;margin-bottom:8px">Queue active: ' +
        fmtD(rec.queueActiveDate) +
        '</div>';
    (rec.steps || []).forEach(function (step) {
      cardHtml +=
        '<div style="padding:4px 0;border-top:1px solid #eeeeee"><div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0">';
      cardHtml += '<span style="font-size:13px;color:#16a34a;flex-shrink:0;font-weight:bold">[x]</span>';
      cardHtml +=
        '<span style="font-size:13px;color:#555555;text-decoration:line-through">' + step.label + '</span>';
      if (step.type === 'quiz' && step.quizCorrect != null && step.quizTotal) {
        var pct = Math.round((parseFloat(step.quizCorrect) / parseFloat(step.quizTotal)) * 100);
        cardHtml +=
          '<span style="font-size:12px;color:#92400e;font-weight:bold;flex-shrink:0">Score: ' +
          step.quizCorrect +
          '/' +
          step.quizTotal +
          ' (' +
          pct +
          '%)</span>';
      }
      cardHtml +=
        '</div><span style="font-size:12px;color:#555555;flex-shrink:0;margin-left:8px">' +
        sTypeLbl(step.type) +
        '</span></div>';
      if (step.notes && step.notes.trim())
        cardHtml +=
          '<div style="font-size:12px;color:#555555;margin-top:2px;padding-left:22px;font-style:italic">' +
          step.notes.trim() +
          '</div>';
      cardHtml += '</div>';
    });
    if (sessions.length > 0 && totalMins > 0) {
      cardHtml += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid #eeeeee">';
      sessions.forEach(function (s) {
        var m = trainingSessionMinutes(s);
        cardHtml +=
          '<div style="font-size:12px;color:#555555;padding-left:10px">- ' +
          (s.date || '') +
          ' ' +
          (s.start || '') +
          ' to ' +
          (s.end || '') +
          (m > 0 ? ' (' + m + ' min)' : '') +
          '</div>';
      });
      cardHtml += '</div>';
    }
    cardHtml += '</div>';
    var html =
      '<div style="font-family:Courier New,monospace;font-size:12px;color:#111;font-weight:bold;margin-bottom:14px;padding:7px 12px;background:#f0fdf4;border-radius:5px;border:1px solid #86efac;">' +
      subject +
      '</div>' +
      '<div style="font-family:Calibri,Arial,sans-serif;font-size:14px;color:#111;max-width:700px;">' +
      '<p style="margin:0 0 12px;">' +
      supFirst +
      ',</p>' +
      '<p style="margin:0 0 16px;">' +
      bodyText +
      '</p>' +
      '<div style="font-size:20px;font-weight:bold;color:#111;margin-bottom:2px;">' +
      agent.name +
      '</div>' +
      '<div style="font-size:13px;color:#555;margin-bottom:2px;">Supervisor: ' +
      (agent.supervisor || '') +
      '</div>' +
      (activeQueues.length > 0
        ? '<div style="font-size:13px;color:#555;margin-bottom:16px;">Active Queues: ' +
          activeQueues.join(', ') +
          '</div>'
        : '') +
      '<div style="font-size:12px;font-weight:bold;color:#15803d;letter-spacing:2px;margin:12px 0 10px;">COMPLETED TRAINING</div>' +
      cardHtml +
      '</div>';
    copyClipboardReport(html)
      .then(function () {
        setCopiedDeptEmail(function (p) {
          return Object.assign({}, p, { [rec.id]: true });
        });
        setTimeout(function () {
          setCopiedDeptEmail(function (p) {
            return Object.assign({}, p, { [rec.id]: false });
          });
        }, 2500);
      })
      .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
  };
  const generateDeptReport = (agent) => {
    var records = agent.extTraining || [];
    var active = records.filter(function (r) {
      return !r.signedOff;
    });
    var completed = records.filter(function (r) {
      return r.signedOff;
    });
    var activeQueues = Object.keys(agent.queues || {})
      .filter(function (k) {
        return agent.queues[k] && agent.queues[k].active;
      })
      .map(function (k) {
        var q = QUEUES.find(function (x) {
          return x.id === k;
        });
        return q ? q.label : k;
      });
    var stepTypeLbl = function (type) {
      return { session: 'Session', homework: 'Homework', practice: 'Practice', quiz: 'Quiz' }[type] || type;
    };
    var fmtReportDate = function (iso) {
      if (!iso) return '';
      var d = new Date(iso + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    var fmtMins = function (mins) {
      var h = Math.floor(mins / 60);
      var m = mins % 60;
      if (h > 0 && m > 0) return h + ' hr ' + m + ' min';
      if (h > 0) return h + ' hr';
      return m + ' min';
    };
    var html =
      '<div style="font-family:Courier New,monospace;font-size:15px;color:#111111;background:#ffffff;padding:24px;border-radius:8px;max-width:720px">'; // Header
    html += '<div style="margin-bottom:18px;border-bottom:2px solid #cccccc;padding-bottom:14px">';
    html += '<div style="font-size:22px;font-weight:bold;color:#111111">' + agent.name + '</div>';
    if (agent.supervisor)
      html +=
        '<div style="font-size:13px;color:#555555;margin-top:4px">Supervisor: ' +
        agent.supervisor +
        '</div>';
    if (activeQueues.length > 0) {
      html +=
        '<div style="font-size:13px;color:#555555;margin-top:2px">Active Queues: ' +
        activeQueues.join(', ') +
        '</div>';
    }
    html += '</div>'; // Section 1 — Open Training
    html +=
      '<div style="font-size:12px;font-weight:bold;color:#c2410c;letter-spacing:2px;margin-bottom:10px">OPEN TRAINING</div>';
    if (active.length > 0) {
      active.forEach(function (rec) {
        var typeColor = rec.type === 'queue' ? '#1d4ed8' : '#7e22ce';
        var typeLabel = rec.type === 'queue' ? 'Queue' : 'Other';
        html += '<div style="margin-bottom:16px;border:1px solid #cccccc;border-radius:6px;padding:12px">';
        html +=
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">';
        html += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">';
        html +=
          '<span style="font-weight:bold;font-size:15px;color:#111111">' +
          (rec.subjectLabel || '') +
          '</span>';
        if (rec.plannedStartDate) {
          html +=
            '<span style="font-size:12px;color:#1d4ed8;padding-left:10px;border-left:1px solid #cccccc">' +
            fmtReportDate(rec.plannedStartDate) +
            '</span>';
        }
        html += '</div>';
        html +=
          '<span style="font-size:11px;padding:2px 8px;border-radius:3px;border:1px solid ' +
          typeColor +
          ';color:' +
          typeColor +
          ';white-space:nowrap;flex-shrink:0;font-weight:bold">' +
          typeLabel +
          '</span>';
        html += '</div>';
        rec.steps.forEach(function (step) {
          var done = step.completed;
          html += '<div style="padding:6px 0;border-top:1px solid #eeeeee">';
          html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">';
          html += '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;min-width:0">';
          html +=
            '<span style="font-size:14px;color:' +
            (done ? '#16a34a' : '#888888') +
            ';flex-shrink:0;font-weight:bold">' +
            (done ? '[x]' : '[ ]') +
            '</span>';
          html +=
            '<span style="font-size:14px;color:' +
            (done ? '#555555' : '#111111') +
            ';text-decoration:' +
            (done ? 'line-through' : 'none') +
            '">' +
            step.label +
            '</span>';
          if (done && step.completedDate)
            html +=
              '<span style="font-size:12px;color:#16a34a;flex-shrink:0">' +
              fmtReportDate(step.completedDate) +
              '</span>';
          if (step.type === 'quiz' && done && step.quizCorrect != null && step.quizTotal) {
            var pct = Math.round((step.quizCorrect / step.quizTotal) * 100);
            html +=
              '<span style="font-size:12px;color:#92400e;font-weight:bold;flex-shrink:0">Score: ' +
              step.quizCorrect +
              '/' +
              step.quizTotal +
              ' (' +
              pct +
              '%)</span>';
          }
          html += '</div>';
          html +=
            '<span style="font-size:12px;color:#555555;flex-shrink:0;margin-left:8px">' +
            stepTypeLbl(step.type) +
            '</span>';
          html += '</div>';
          if (step.notes && step.notes.trim()) {
            html +=
              '<div style="font-size:13px;color:#555555;margin-top:4px;padding-left:24px;font-style:italic">' +
              step.notes.trim() +
              '</div>';
          }
          html += '</div>';
        });
        var sessions = rec.timeSessions || [];
        var totalMins = sessions.reduce(function (acc, s) {
          return acc + trainingSessionMinutes(s);
        }, 0);
        if (sessions.length > 0 && totalMins > 0) {
          html += '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #eeeeee">';
          html +=
            '<div style="font-size:13px;color:#0f766e;font-weight:bold;margin-bottom:4px">Training Time: ' +
            fmtMins(totalMins) +
            ' across ' +
            sessions.length +
            ' session' +
            (sessions.length === 1 ? '' : 's') +
            '</div>';
          sessions.forEach(function (s) {
            var m = trainingSessionMinutes(s);
            html +=
              '<div style="font-size:12px;color:#555555;padding-left:10px">- ' +
              (s.date || '') +
              '  ' +
              (s.start || '') +
              ' to ' +
              (s.end || '') +
              (m > 0 ? ' (' + m + ' min)' : '') +
              '</div>';
          });
          html += '</div>';
        }
        html += '</div>';
      });
    } else {
      html +=
        '<div style="font-size:13px;color:#555555;font-style:italic;margin-bottom:14px">No open training records.</div>';
    } // Section 2 — Completed Training
    if (completed.length > 0) {
      html +=
        '<div style="font-size:12px;font-weight:bold;color:#15803d;letter-spacing:2px;margin-top:12px;margin-bottom:10px">COMPLETED TRAINING</div>';
      completed.forEach(function (rec) {
        html +=
          '<div style="margin-bottom:12px;border:1px solid #cccccc;border-radius:6px;padding:10px;background:#f9fafb">';
        var cSessions = rec.timeSessions || [];
        var cTotal = cSessions.reduce(function (acc, s) {
          return acc + trainingSessionMinutes(s);
        }, 0);
        html +=
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">';
        html +=
          '<span style="font-weight:bold;font-size:14px;color:#333333">' +
          (rec.subjectLabel || '') +
          '</span>';
        html += '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;flex-wrap:wrap">';
        if (rec.signedOffDate)
          html +=
            '<span style="font-size:12px;color:#15803d;border:1px solid #15803d;padding:1px 8px;border-radius:3px;font-weight:bold">&#10003; ' +
            fmtReportDate(rec.signedOffDate) +
            '</span>';
        if (cTotal > 0)
          html +=
            '<span style="font-size:12px;color:#0f766e;font-weight:bold">&#9201; ' +
            fmtMins(cTotal) +
            '</span>';
        html += '</div>';
        html += '</div>';
        if (rec.queueActiveDate)
          html +=
            '<div style="font-size:12px;color:#1d4ed8;margin-bottom:8px">Queue active: ' +
            fmtReportDate(rec.queueActiveDate) +
            '</div>';
        rec.steps.forEach(function (step) {
          html += '<div style="padding:4px 0;border-top:1px solid #eeeeee">';
          html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">';
          html += '<div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0">';
          html += '<span style="font-size:13px;color:#16a34a;flex-shrink:0;font-weight:bold">[x]</span>';
          html +=
            '<span style="font-size:13px;color:#555555;text-decoration:line-through">' +
            step.label +
            '</span>';
          if (step.type === 'quiz' && step.quizCorrect != null && step.quizTotal) {
            var pct2 = Math.round((step.quizCorrect / step.quizTotal) * 100);
            html +=
              '<span style="font-size:12px;color:#92400e;font-weight:bold;flex-shrink:0">Score: ' +
              step.quizCorrect +
              '/' +
              step.quizTotal +
              ' (' +
              pct2 +
              '%)</span>';
          }
          html += '</div>';
          html +=
            '<span style="font-size:12px;color:#555555;flex-shrink:0;margin-left:8px">' +
            stepTypeLbl(step.type) +
            '</span>';
          html += '</div>';
          if (step.notes && step.notes.trim()) {
            html +=
              '<div style="font-size:12px;color:#555555;margin-top:2px;padding-left:22px;font-style:italic">' +
              step.notes.trim() +
              '</div>';
          }
          html += '</div>';
        });
        if (cSessions.length > 0 && cTotal > 0) {
          html += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid #eeeeee">';
          cSessions.forEach(function (s) {
            var m = trainingSessionMinutes(s);
            html +=
              '<div style="font-size:12px;color:#555555;padding-left:10px">- ' +
              (s.date || '') +
              '  ' +
              (s.start || '') +
              ' to ' +
              (s.end || '') +
              (m > 0 ? ' (' + m + ' min)' : '') +
              '</div>';
          });
          html += '</div>';
        }
        html += '</div>';
      });
    }
    html += '</div>';
    return html;
  };
  const copyDeptReport = (agent) => {
    var html = generateDeptReport(agent);
    copyClipboardReport(html)
      .then(() => {
        setCopiedReport(true);
        setTimeout(() => setCopiedReport(false), 2500);
      })
      .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
  };
  const saveNewTraining = () => {
    if (!mSubject || (mSubject === 'other' && !mOtherText.trim())) return;
    const isOther = mSubject === 'other';
    const subject = isOther ? 'other' : mSubject;
    const subjectLabel = isOther
      ? mOtherText.trim()
      : (QUEUES.find((q) => q.id === mSubject) || {}).label || mSubject;
    const type = isOther ? 'product' : 'queue';
    const tmpl = templates.find((t) => t.id === mTemplate);
    if (!tmpl) return;
    let deferredTaskId = null;
    if (mStartDate && onCreateTask)
      deferredTaskId = onCreateTask(`Dept. Training: ${subjectLabel} — ${selectedAgent.name}`, mStartDate);
    const record = {
      id: nid(),
      type,
      subject,
      subjectLabel,
      templateId: mTemplate,
      steps: tmpl.steps.map((s) => ({
        id: nid(),
        label: s.label,
        type: s.type,
        completed: false,
        completedDate: null,
        notes: '',
        quizCorrect: null,
        quizTotal: null,
      })),
      plannedStartDate: mStartDate || null,
      deferredTaskId,
      signedOff: false,
      signedOffDate: null,
      queueActiveDate: null,
      createdDate: TODAY,
      timeLogEnabled: false,
      timeSessions: [],
    };
    onUpdateAgent({ ...selectedAgent, extTraining: [...(selectedAgent.extTraining || []), record] });
    setShowNewModal(false);
    setMSubject('');
    setMOtherText('');
    setMTemplate('single-track');
    setMStartDate('');
  };
  const confirmSignOff = () => {
    // A trainee's New Q is held: real sign-off date is kept, the queue posts at graduation.
    const held = signOffAgent.status === 'trainee' && signOffRec.type === 'queue';
    const stamp = signOffStamp || TODAY;
    const updatedRecords = (signOffAgent.extTraining || []).map((r) =>
      r.id !== signOffRec.id
        ? r
        : {
            ...r,
            signedOff: true,
            signedOffDate: stamp,
            queueActiveDate: !held && signOffRec.type === 'queue' ? signOffDate : null,
            queueHeld: held,
          }
    );
    let updatedQueues = { ...signOffAgent.queues };
    if (!held && signOffRec.type === 'queue' && signOffRec.subject !== 'other') {
      updatedQueues = {
        ...updatedQueues,
        [signOffRec.subject]: { ...updatedQueues[signOffRec.subject], active: true, date: signOffDate },
      };
    }
    onUpdateAgent({ ...signOffAgent, extTraining: updatedRecords, queues: updatedQueues });
    setSignOffRec(null);
    setSignOffAgent(null);
    setSignOffDate('');
    setSignOffStamp('');
  };
  const undoSignOff = (rec) => {
    if (
      !window.confirm(
        'Undo sign-off for "' + rec.subjectLabel + '"? This will move it back to active training.'
      )
    )
      return;
    const updatedRecords = (selectedAgent.extTraining || []).map((r) =>
      r.id !== rec.id
        ? r
        : {
            ...r,
            signedOff: false,
            signedOffDate: null,
            queueActiveDate: null,
            queueHeld: false,
            queueGradLinked: false,
          }
    );
    let updatedQueues = { ...selectedAgent.queues };
    if (rec.type === 'queue' && rec.subject !== 'other' && !rec.queueHeld) {
      updatedQueues = {
        ...updatedQueues,
        [rec.subject]: { ...updatedQueues[rec.subject], active: false, date: null },
      };
    }
    onUpdateAgent({ ...selectedAgent, extTraining: updatedRecords, queues: updatedQueues });
    setEditingCompleted((p) => {
      const n = { ...p };
      delete n[rec.id];
      return n;
    });
  };
  const allRosterAgents = agents
    .filter((a) => a.status === 'active' && !a.specializedRole)
    .sort((a, b) => a.name.localeCompare(b.name));
  const updateCampaigns = (c) => {
    setCampaigns(c);
    saveCampaigns(c);
  };
  const buildRecord = (tmpl, camp, campId, agentName, dueDate) => ({
    id: nid(),
    type: camp.type || 'other',
    subject: camp.subject || '',
    subjectLabel: camp.label || '',
    templateId: camp.templateId || 'single-track',
    campaignId: campId,
    steps: (tmpl.steps || []).map((s) => ({
      id: nid(),
      label: s.label,
      type: s.type,
      completed: false,
      completedDate: null,
      notes: '',
      quizCorrect: null,
      quizTotal: null,
    })),
    plannedStartDate: dueDate || null,
    deferredTaskId: null,
    signedOff: false,
    signedOffDate: null,
    queueActiveDate: null,
    createdDate: TODAY,
    timeLogEnabled: false,
    timeSessions: [],
  });
  const createCampaign = () => {
    if (!cName.trim()) return;
    var tmpl = templates.find((t) => t.id === cTemplate) || templates[0];
    if (!tmpl) return;
    var selectedIds = Object.keys(cChecked).filter((id) => cChecked[id]);
    if (selectedIds.length === 0) {
      alert('Select at least one agent.');
      return;
    }
    var campId = nid();
    var subLbl = cLabel.trim() || tmpl.label;
    var campObj = {
      id: campId,
      name: cName.trim(),
      templateId: cTemplate,
      label: subLbl,
      type: cType,
      subject: cSubject,
      dueDate: cDueDate || null,
      createdDate: TODAY,
      agentIds: selectedIds,
    };
    selectedIds.forEach(function (agentId) {
      var agent = agents.find(function (a) {
        return String(a.id) === String(agentId);
      });
      if (!agent) return;
      onUpdateAgent({
        ...agent,
        extTraining: [
          ...(agent.extTraining || []),
          buildRecord(tmpl, campObj, campId, agent.name, cDueDate),
        ],
      });
    });
    updateCampaigns([...campaigns, campObj]);
    setSelCampaignId(campId);
    setShowNewCampaign(false);
    setCName('');
    setCTemplate('single-track');
    setCLabel('');
    setCType('other');
    setCSubject('');
    setCDueDate('');
    setCChecked({});
  };
  const pushToCampaign = (camp) => {
    var newIds = Object.keys(addChecked).filter((id) => addChecked[id]);
    if (newIds.length === 0) return;
    var tmpl = templates.find((t) => t.id === camp.templateId) || templates[0];
    if (!tmpl) return;
    newIds.forEach(function (agentId) {
      var agent = agents.find(function (a) {
        return String(a.id) === String(agentId);
      });
      if (!agent) return;
      onUpdateAgent({
        ...agent,
        extTraining: [
          ...(agent.extTraining || []),
          buildRecord(tmpl, camp, camp.id, agent.name, camp.dueDate),
        ],
      });
    });
    var updated = { ...camp, agentIds: [...(camp.agentIds || []), ...newIds] };
    updateCampaigns(campaigns.map((c) => (c.id === camp.id ? updated : c)));
    setShowAddAgents(false);
    setAddChecked({});
  };
  const getCampStatus = (camp) => {
    return campaignParticipants(camp).map(function (agentId) {
      var a = agents.find(function (x) {
        return String(x.id) === String(agentId);
      });
      if (!a)
        return { agentId, name: 'Removed Agent', supervisor: '', done: 0, total: 0, signedOff: false };
      var rec = (a.extTraining || []).find((r) => r.campaignId === camp.id);
      if (!rec)
        return {
          agentId,
          name: a.name,
          supervisor: a.supervisor || '',
          done: 0,
          total: 0,
          signedOff: false,
          noRecord: true,
        };
      var done = (rec.steps || []).filter((s) => s.completed).length;
      return {
        agentId,
        name: a.name,
        supervisor: a.supervisor || '',
        done,
        total: (rec.steps || []).length,
        signedOff: rec.signedOff,
      };
    });
  };
  const inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '6px 8px',
    color: C.tx,
    outline: 'none',
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', gap: 0, alignItems: 'flex-start', minHeight: 400 } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          width: 180,
          flexShrink: 0,
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 8,
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 260px)',
          marginRight: 12,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            padding: '8px 10px',
            borderBottom: '1px solid ' + C.bo,
            background: C.ca,
            borderRadius: '8px 8px 0 0',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          },
        },
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: filterSup,
            onChange: (e) => {
              setFilterSup(e.target.value);
              setSelectedId(null);
            },
            style: {
              fontFamily: MO,
              fontSize: 9,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 4,
              padding: '2px 4px',
              color: filterSup ? C.tx : C.mu,
              outline: 'none',
              width: '100%',
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Supervisors'),
          supervisors.map((s) =>
            /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s.split(' ').slice(-1)[0])
          )
        ),
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: filterQueue,
            onChange: (e) => {
              setFilterQueue(e.target.value);
              setSelectedId(null);
            },
            style: {
              fontFamily: MO,
              fontSize: 9,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 4,
              padding: '2px 4px',
              color: filterQueue ? C.tx : C.mu,
              outline: 'none',
              width: '100%',
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Queues'),
          QUEUES.map((q) =>
            /*#__PURE__*/ React.createElement(
              'option',
              { key: q.id, value: q.id },
              q.label.split('/')[0].trim()
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: filterShift,
            onChange: (e) => {
              setFilterShift(e.target.value);
              setSelectedId(null);
            },
            style: {
              fontFamily: MO,
              fontSize: 9,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 4,
              padding: '2px 4px',
              color: filterShift ? C.tx : C.mu,
              outline: 'none',
              width: '100%',
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Schedules'),
          (() => {
            var seen = {};
            allRosterAgents.forEach(function (a) {
              if (a.shiftStart) seen[a.shiftStart] = true;
            });
            return Object.keys(seen)
              .sort()
              .map(function (s) {
                var parts = s.split(':');
                var h = parseInt(parts[0]);
                var m = parts[1];
                var ap = h >= 12 ? 'PM' : 'AM';
                var hd = h > 12 ? h - 12 : h === 0 ? 12 : h;
                return /*#__PURE__*/ React.createElement(
                  'option',
                  { key: s, value: s },
                  hd + ':' + m + ' ' + ap
                );
              });
          })()
        ),
        (filterSup || filterQueue || filterShift) &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => {
                setFilterSup('');
                setFilterQueue('');
                setFilterShift('');
              },
              style: {
                fontFamily: MO,
                fontSize: 8,
                padding: '2px 0',
                borderRadius: 3,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.mu,
                cursor: 'pointer',
                width: '100%',
              },
            },
            '\u2715 Clear filters'
          ),
        /*#__PURE__*/ React.createElement(
          'label',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
              fontFamily: MO,
              fontSize: 9,
              color: filterActive ? C.pu : C.mu,
              padding: '2px 0',
            },
          },
          /*#__PURE__*/ React.createElement('input', {
            type: 'checkbox',
            checked: filterActive,
            onChange: changeActiveTrainingFilter,
            style: { accentColor: C.pu },
          }),
          'Active Training Only'
        )
      ),
      activeAgents.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.mu,
                padding: '20px 12px',
                textAlign: 'center',
              },
            },
            'No active agents.'
          )
        : activeAgents.map((a) => {
            const count = trainingCount(a),
              isSel = selectedId === a.id;
            const teamColor = teamHex(a.team || 'none') || C.mu;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: a.id,
                onClick: () => setSelectedId(isSel ? null : a.id),
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '9px 12px',
                  cursor: 'pointer',
                  borderBottom: '1px solid ' + C.bo,
                  background: isSel ? C.pu + '22' : 'transparent',
                  borderLeft: `3px solid ${isSel ? C.pu : 'transparent'}`,
                  transition: 'all .1s',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                null,
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      fontWeight: isSel ? 'bold' : 'normal',
                      color: isSel ? C.tx : '#c8ccd8',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                    },
                  },
                  a.name,
                  a.status === 'trainee' &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 8,
                          padding: '1px 6px',
                          borderRadius: 3,
                          border: '1px solid ' + C.pu + '55',
                          color: C.pu,
                          background: C.pu + '11',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        },
                      },
                      '\uD83C\uDF93 New Hire'
                    )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: teamColor } },
                  a.supervisor ? a.supervisor.split(' ').slice(-1)[0] : '—'
                )
              ),
              count > 0 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      minWidth: 18,
                      height: 18,
                      borderRadius: 9,
                      background: C.pu,
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    },
                  },
                  count
                )
            );
          })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1, minWidth: 0 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            marginBottom: 10,
            flexWrap: 'wrap',
          },
        },
        loadFeatures().timers &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => {
                setSessionTarget({});
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '4px 12px',
                borderRadius: 5,
                border: '1px solid ' + C.te,
                background: C.te + '11',
                color: C.te,
                cursor: 'pointer',
              },
            },
            '\u23F1 Log Training Session'
          ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              setShowCT(function (p) {
                return !p;
              });
              setShowCampaigns(false);
              setSelCampaignId(null);
              setShowNewCampaign(false);
            },
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '4px 12px',
              borderRadius: 5,
              border: '1px solid ' + (showCT ? C.pu : C.bo),
              background: showCT ? C.pu + '22' : C.ca,
              color: showCT ? C.pu : C.mu,
              cursor: 'pointer',
            },
          },
          '\uD83E\uDDE0 Critical Thinking'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              setShowCampaigns(function (p) {
                return !p;
              });
              setSelCampaignId(null);
              setShowNewCampaign(false);
              setShowAddAgents(false);
              setShowCT(false);
            },
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '4px 12px',
              borderRadius: 5,
              border: '1px solid ' + (showCampaigns ? C.or : C.bo),
              background: showCampaigns ? C.or + '22' : C.ca,
              color: showCampaigns ? C.or : C.mu,
              cursor: 'pointer',
            },
          },
          '\uD83D\uDCE3 Campaigns',
          visibleCampaigns.length > 0 ? ' (' + visibleCampaigns.length + ')' : ''
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              if (selectedAgent) setShowTmplMgr(true);
            },
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '4px 12px',
              borderRadius: 5,
              border: '1px solid ' + (selectedAgent ? C.mu + '66' : C.bo),
              background: selectedAgent ? C.mu + '11' : 'transparent',
              color: selectedAgent ? C.mu : C.mu + '44',
              cursor: selectedAgent ? 'pointer' : 'not-allowed',
              opacity: selectedAgent ? 1 : 0.5,
            },
          },
          '\u2699 Templates'
        )
      ),
      sessionTarget &&
        /*#__PURE__*/ React.createElement(LogTrainingSessionModal, {
          agents: agents,
          allAgents,
          target: sessionTarget,
          onUpdateAgent: onUpdateAgent,
          onUpsertTimerLog: onUpsertTimerLog,
          onRemoveTimerLog: onRemoveTimerLog,
          onClose: function () {
            setSessionTarget(null);
          },
        }),
      showCT &&
        /*#__PURE__*/ React.createElement(CTOverview, { agents: agents, onUpdateAgent: onUpdateAgent }),
      showCampaigns &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 8,
                overflowX: 'auto',
                paddingBottom: 8,
                marginBottom: 14,
                alignItems: 'stretch',
              },
            },
            visibleCampaigns.map(function (camp) {
              var statuses = getCampStatus(camp);
              var doneCount = statuses.filter(function (s) {
                return s.signedOff;
              }).length;
              var isSel = selCampaignId === camp.id;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: camp.id,
                  onClick: () => {
                    setSelCampaignId(isSel ? null : camp.id);
                    setShowNewCampaign(false);
                    setShowAddAgents(false);
                  },
                  style: {
                    minWidth: 150,
                    background: isSel ? C.or + '18' : C.su,
                    border: '1px solid ' + (isSel ? C.or : C.bo),
                    borderRadius: 6,
                    padding: '10px 12px',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'all .15s',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      fontWeight: 'bold',
                      color: isSel ? C.or : C.tx,
                      marginBottom: 3,
                      wordBreak: 'break-word',
                    },
                  },
                  camp.name
                ),
                camp.dueDate &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 4 } },
                    'Due: ',
                    fmtShortDate(camp.dueDate)
                  ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: doneCount === statuses.length && statuses.length > 0 ? C.gr : C.mu,
                    },
                  },
                  doneCount,
                  '/',
                  statuses.length,
                  ' \u2713'
                )
              );
            }),
            !showNewCampaign &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  onClick: () => {
                    setShowNewCampaign(true);
                    setSelCampaignId(null);
                    setCName('');
                    setCLabel('');
                    setCType('other');
                    setCSubject('');
                    setCDueDate('');
                    setCChecked({});
                    setCTemplate('single-track');
                  },
                  style: {
                    minWidth: 120,
                    background: C.ca,
                    border: '1px dashed ' + C.bo,
                    borderRadius: 6,
                    padding: '10px 12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.or } },
                  '+ New Campaign'
                )
              )
          ),
          showNewCampaign &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.su,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  padding: 16,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 2, marginBottom: 12 } },
                'NEW CAMPAIGN'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '2 1 200px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'CAMPAIGN NAME'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: cName,
                    onChange: (e) => setCName(e.target.value),
                    placeholder: 'e.g. Critical Thinking Q2 2026',
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      background: C.ca,
                      border: '1px solid ' + C.or + '66',
                      borderRadius: 5,
                      padding: '6px 8px',
                      color: C.tx,
                      outline: 'none',
                      width: '100%',
                      boxSizing: 'border-box',
                    },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 140px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'DUE DATE'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    value: cDueDate,
                    onChange: (e) => setCDueDate(e.target.value),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 5,
                      padding: '6px 8px',
                      color: C.tx,
                      outline: 'none',
                      colorScheme: 'dark',
                      width: '100%',
                      boxSizing: 'border-box',
                    },
                  })
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 160px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'TEMPLATE'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      value: cTemplate,
                      onChange: function (e) {
                        var t = e.target.value;
                        setCTemplate(t);
                        var tmpl = templates.find(function (x) {
                          return x.id === t;
                        });
                        if (tmpl && !cLabel) setCLabel(tmpl.label);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        background: C.ca,
                        border: '1px solid ' + C.bo,
                        borderRadius: 5,
                        padding: '6px 8px',
                        color: C.tx,
                        outline: 'none',
                        width: '100%',
                        boxSizing: 'border-box',
                      },
                    },
                    templates.map((t) =>
                      /*#__PURE__*/ React.createElement('option', { key: t.id, value: t.id }, t.label)
                    )
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 160px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'TRAINING NAME'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: cLabel,
                    onChange: (e) => setCLabel(e.target.value),
                    placeholder: 'Training subject / name',
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 5,
                      padding: '6px 8px',
                      color: C.tx,
                      outline: 'none',
                      width: '100%',
                      boxSizing: 'border-box',
                    },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 120px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'TYPE'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6 } },
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          setCType('queue');
                          setCSubject(QUEUES[0].id);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '5px 10px',
                          borderRadius: 4,
                          border: '1px solid ' + (cType === 'queue' ? C.bl : C.bo),
                          background: cType === 'queue' ? C.bl + '22' : C.ca,
                          color: cType === 'queue' ? C.bl : C.mu,
                          cursor: 'pointer',
                          flex: 1,
                        },
                      },
                      'Queue'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          setCType('other');
                          setCSubject('');
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '5px 10px',
                          borderRadius: 4,
                          border: '1px solid ' + (cType === 'other' ? C.pu : C.bo),
                          background: cType === 'other' ? C.pu + '22' : C.ca,
                          color: cType === 'other' ? C.pu : C.mu,
                          cursor: 'pointer',
                          flex: 1,
                        },
                      },
                      'Other'
                    )
                  ),
                  cType === 'queue' &&
                    /*#__PURE__*/ React.createElement(
                      'select',
                      {
                        value: cSubject,
                        onChange: (e) => setCSubject(e.target.value),
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          background: C.ca,
                          border: '1px solid ' + C.bo,
                          borderRadius: 4,
                          padding: '4px 6px',
                          color: C.tx,
                          outline: 'none',
                          width: '100%',
                          marginTop: 4,
                        },
                      },
                      QUEUES.map((q) =>
                        /*#__PURE__*/ React.createElement('option', { key: q.id, value: q.id }, q.label)
                      )
                    )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
                'SELECT AGENTS'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, marginBottom: 6 } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => {
                      var c = {};
                      allRosterAgents.forEach(function (a) {
                        c[a.id] = true;
                      });
                      setCChecked(c);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 8px',
                      borderRadius: 3,
                      border: '1px solid ' + C.bo,
                      background: C.ca,
                      color: C.mu,
                      cursor: 'pointer',
                    },
                  },
                  'Select All'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => setCChecked({}),
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 8px',
                      borderRadius: 3,
                      border: '1px solid ' + C.bo,
                      background: C.ca,
                      color: C.mu,
                      cursor: 'pointer',
                    },
                  },
                  'Clear All'
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.te, lineHeight: '22px' } },
                  Object.values(cChecked).filter(Boolean).length,
                  ' selected'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    background: C.ca,
                    border: '1px solid ' + C.bo,
                    borderRadius: 6,
                    maxHeight: 220,
                    overflowY: 'auto',
                    padding: '4px 0',
                    marginBottom: 12,
                  },
                },
                allRosterAgents.map(function (a) {
                  var checked = !!cChecked[a.id];
                  return /*#__PURE__*/ React.createElement(
                    'label',
                    {
                      key: a.id,
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        borderBottom: '1px solid ' + C.bo + '44',
                        background: checked ? C.pu + '11' : 'transparent',
                      },
                    },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      checked: checked,
                      onChange: function (e) {
                        setCChecked(function (p) {
                          var n = { ...p };
                          n[a.id] = e.target.checked;
                          return n;
                        });
                      },
                      style: { accentColor: C.pu, flexShrink: 0 },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: { fontFamily: MO, fontSize: 12, color: checked ? C.tx : '#c8ccd8', flex: 1 },
                      },
                      a.name
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                      a.supervisor ? a.supervisor.split(' ').slice(-1)[0] : '—'
                    )
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: createCampaign, style: { fontSize: 11, padding: '6px 16px' } },
                  'Create & Push'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: () => setShowNewCampaign(false),
                    style: { fontSize: 11, padding: '6px 12px' },
                  },
                  'Cancel'
                )
              )
            ),
          selCampaignId &&
            !showNewCampaign &&
            (() => {
              var camp = visibleCampaigns.find(function (c) {
                return c.id === selCampaignId;
              });
              if (!camp) return null;
              var statuses = getCampStatus(camp);
              var doneCount = statuses.filter(function (s) {
                return s.signedOff;
              }).length;
              var notInCampaign = allRosterAgents.filter(function (a) {
                return !(camp.agentIds || []).some(function (id) {
                  return String(id) === String(a.id);
                });
              });
              return /*#__PURE__*/ React.createElement(
                'div',
                { style: { background: C.su, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 12,
                      flexWrap: 'wrap',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 15,
                          fontWeight: 'bold',
                          color: C.or,
                          marginBottom: 2,
                        },
                      },
                      camp.name
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                      'Template: ',
                      (
                        templates.find(function (t) {
                          return t.id === camp.templateId;
                        }) || { label: camp.templateId }
                      ).label,
                      ' \xA0\xB7\xA0 ',
                      camp.type === 'queue' ? 'Queue' : 'Other',
                      camp.dueDate ? ' · Due: ' + fmtShortDate(camp.dueDate) : ''
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' } },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          color: doneCount === statuses.length && statuses.length > 0 ? C.gr : C.mu,
                          border:
                            '1px solid ' +
                            (doneCount === statuses.length && statuses.length > 0 ? C.gr : C.bo),
                          padding: '2px 8px',
                          borderRadius: 4,
                        },
                      },
                      doneCount,
                      '/',
                      statuses.length,
                      ' signed off'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          setShowAddAgents(function (p) {
                            return !p;
                          });
                          setAddChecked({});
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '4px 10px',
                          borderRadius: 4,
                          border: '1px solid ' + C.te + '44',
                          background: C.te + '11',
                          color: C.te,
                          cursor: 'pointer',
                        },
                      },
                      '+ Add Agents'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          if (
                            window.confirm(
                              'Delete campaign "' + camp.name + '" for all departments? Agent training records are NOT removed.'
                            )
                          ) {
                            updateCampaigns(
                              campaigns.filter(function (c) {
                                return c.id !== camp.id;
                              })
                            );
                            setSelCampaignId(null);
                          }
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '4px 8px',
                          borderRadius: 4,
                          border: '1px solid ' + C.rd + '44',
                          background: 'transparent',
                          color: C.rd,
                          cursor: 'pointer',
                        },
                      },
                      '\uD83D\uDDD1'
                    )
                  )
                ),
                showAddAgents &&
                  notInCampaign.length > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        background: C.ca,
                        border: '1px solid ' + C.te + '44',
                        borderRadius: 6,
                        padding: 12,
                        marginBottom: 12,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.te,
                          letterSpacing: 2,
                          marginBottom: 8,
                        },
                      },
                      'ADD AGENTS TO CAMPAIGN'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 8, marginBottom: 6 } },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => {
                            var c = {};
                            notInCampaign.forEach(function (a) {
                              c[a.id] = true;
                            });
                            setAddChecked(c);
                          },
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '2px 8px',
                            borderRadius: 3,
                            border: '1px solid ' + C.bo,
                            background: C.ca,
                            color: C.mu,
                            cursor: 'pointer',
                          },
                        },
                        'Select All'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => setAddChecked({}),
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '2px 8px',
                            borderRadius: 3,
                            border: '1px solid ' + C.bo,
                            background: C.ca,
                            color: C.mu,
                            cursor: 'pointer',
                          },
                        },
                        'Clear'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: C.te, lineHeight: '22px' } },
                        Object.values(addChecked).filter(Boolean).length,
                        ' selected'
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { maxHeight: 160, overflowY: 'auto', marginBottom: 8 } },
                      notInCampaign.map(function (a) {
                        var chk = !!addChecked[a.id];
                        return /*#__PURE__*/ React.createElement(
                          'label',
                          {
                            key: a.id,
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '5px 8px',
                              cursor: 'pointer',
                              background: chk ? C.te + '11' : 'transparent',
                              borderRadius: 4,
                            },
                          },
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'checkbox',
                            checked: chk,
                            onChange: function (e) {
                              setAddChecked(function (p) {
                                var n = { ...p };
                                n[a.id] = e.target.checked;
                                return n;
                              });
                            },
                            style: { accentColor: C.te, flexShrink: 0 },
                          }),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 12,
                                color: chk ? C.tx : '#c8ccd8',
                                flex: 1,
                              },
                            },
                            a.name
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                            a.supervisor ? a.supervisor.split(' ').slice(-1)[0] : '—'
                          )
                        );
                      })
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 6 } },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => pushToCampaign(camp),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '4px 12px',
                            borderRadius: 4,
                            border: 'none',
                            background: C.te,
                            color: '#000',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                          },
                        },
                        'Push to Selected'
                      ),
                      /*#__PURE__*/ React.createElement(
                        Btn,
                        {
                          onClick: () => setShowAddAgents(false),
                          style: { fontSize: 10, padding: '4px 10px' },
                        },
                        'Cancel'
                      )
                    )
                  ),
                showAddAgents &&
                  notInCampaign.length === 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        color: C.mu,
                        fontStyle: 'italic',
                        marginBottom: 12,
                      },
                    },
                    'All active agents are already in this campaign.'
                  ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 },
                  },
                  'AGENT PROGRESS'
                ),
                statuses.map(function (st) {
                  var barPct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: st.agentId,
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 0',
                        borderBottom: '1px solid ' + C.bo + '55',
                        flexWrap: 'wrap',
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: '1 1 130px', minWidth: 0 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 12,
                            color: st.signedOff ? C.gr : C.tx,
                            fontWeight: st.signedOff ? 'bold' : 'normal',
                          },
                        },
                        st.name
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                        st.supervisor
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: '1 1 100px', minWidth: 80 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            height: 4,
                            background: C.bo,
                            borderRadius: 2,
                            overflow: 'hidden',
                            marginBottom: 3,
                          },
                        },
                        /*#__PURE__*/ React.createElement('div', {
                          style: {
                            height: '100%',
                            width: barPct + '%',
                            background: st.signedOff ? C.gr : C.pu,
                            borderRadius: 2,
                            transition: 'width .3s',
                          },
                        })
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                        st.done,
                        '/',
                        st.total,
                        ' steps'
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flexShrink: 0, fontFamily: MO, fontSize: 10 } },
                      st.signedOff
                        ? /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { color: C.gr } },
                            '\u2713 Signed Off'
                          )
                        : st.noRecord
                          ? /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { color: C.rd } },
                              'No record'
                            )
                          : /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { color: C.mu } },
                              'In Progress'
                            )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function () {
                          if (
                            window.confirm(
                              'Remove ' +
                                st.name +
                                ' from this campaign? Their training progress is kept but they will no longer appear here.'
                            )
                          ) {
                            var updatedCamp = {
                              ...camp,
                              agentIds: (camp.agentIds || []).filter(function (id) {
                                return String(id) !== String(st.agentId);
                              }),
                            };
                            updateCampaigns(
                              campaigns.map(function (c) {
                                return c.id === camp.id ? updatedCamp : c;
                              })
                            );
                          }
                        },
                        style: {
                          flexShrink: 0,
                          fontFamily: MO,
                          fontSize: 9,
                          padding: '2px 7px',
                          borderRadius: 3,
                          border: '1px solid ' + C.rd + '55',
                          background: 'transparent',
                          color: C.rd,
                          cursor: 'pointer',
                        },
                        title: 'Remove from campaign',
                      },
                      '\u2715'
                    )
                  );
                })
              );
            })(),
          !selCampaignId &&
            !showNewCampaign &&
            visibleCampaigns.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 8,
                  padding: '40px 20px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                },
              },
              'Select a campaign above to view progress.'
            ),
          !selCampaignId &&
            !showNewCampaign &&
            visibleCampaigns.length === 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 8,
                  padding: '40px 20px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                },
              },
              departmentFiltered ? 'No campaigns for this department. Click ' : 'No campaigns yet. Click ',
              /*#__PURE__*/ React.createElement('strong', { style: { color: C.or } }, '+ New Campaign'),
              ' to create one.'
            )
        ),
      !showCampaigns &&
        !showCT &&
        !selectedAgent &&
        (function () {
          var allTopics = [];
          activeAgents.forEach(function (a) {
            (a.extTraining || [])
              .filter(function (r) {
                return !r.signedOff;
              })
              .forEach(function (r) {
                if (r.subjectLabel && !allTopics.includes(r.subjectLabel)) allTopics.push(r.subjectLabel);
              });
          });
          allTopics.sort();
          var agentsWithOpen = activeAgents
            .filter(function (a) {
              var hasOpen = (a.extTraining || []).some(function (r) {
                return !r.signedOff;
              });
              if (!hasOpen) return false;
              if (!tmplFilter) return true;
              return (a.extTraining || []).some(function (r) {
                return !r.signedOff && r.subjectLabel === tmplFilter;
              });
            })
            .sort(function (a, b) {
              return a.name.localeCompare(b.name);
            });
          if (allTopics.length === 0)
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.su,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 8,
                  padding: '40px 20px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                },
              },
              'All department training is signed off. Select an agent to add new training.'
            );
          return /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 12,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2 } },
                'OPEN TRAININGS'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: tmplFilter,
                  onChange: function (e) {
                    setTmplFilter(e.target.value);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    background: C.ca,
                    color: tmplFilter ? C.te : C.mu,
                    border: '1px solid ' + (tmplFilter ? C.te : C.bo),
                    borderRadius: 4,
                    padding: '2px 8px',
                    outline: 'none',
                    cursor: 'pointer',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014 All Templates \u2014'),
                allTopics.map(function (t) {
                  return /*#__PURE__*/ React.createElement('option', { key: t, value: t }, t);
                })
              ),
              tmplFilter &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  agentsWithOpen.length,
                  ' agent',
                  agentsWithOpen.length !== 1 ? 's' : ''
                )
            ),
            agentsWithOpen.length === 0 &&
              tmplFilter &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    background: C.ca,
                    border: '1px dashed ' + C.bo,
                    borderRadius: 8,
                    padding: '24px 20px',
                    textAlign: 'center',
                    fontFamily: MO,
                    fontSize: 11,
                    color: C.mu,
                  },
                },
                'No agents have ',
                /*#__PURE__*/ React.createElement('span', { style: { color: C.te } }, '"', tmplFilter, '"'),
                ' open.'
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
              agentsWithOpen.map(function (a) {
                var open = (a.extTraining || []).filter(function (r) {
                  return !r.signedOff;
                });
                var teamCol = teamHex(a.team || 'none') || C.mu;
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: a.id,
                    onClick: function () {
                      setSelectedId(a.id);
                    },
                    style: {
                      background: C.su,
                      border: '1px solid ' + C.bo,
                      borderRadius: 7,
                      padding: '10px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      transition: 'border-color .15s',
                    },
                    onMouseEnter: function (e) {
                      e.currentTarget.style.borderColor = teamCol;
                    },
                    onMouseLeave: function (e) {
                      e.currentTarget.style.borderColor = C.bo;
                    },
                  },
                  /*#__PURE__*/ React.createElement('div', {
                    style: {
                      width: 3,
                      alignSelf: 'stretch',
                      borderRadius: 2,
                      background: teamCol,
                      flexShrink: 0,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: 1, minWidth: 0 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 12,
                          fontWeight: 'bold',
                          color: C.tx,
                          marginBottom: 4,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                        },
                      },
                      a.name,
                      a.status === 'trainee' &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 8,
                              padding: '1px 6px',
                              borderRadius: 3,
                              border: '1px solid ' + C.pu + '55',
                              color: C.pu,
                              background: C.pu + '11',
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                            },
                          },
                          '\uD83C\uDF93 New Hire'
                        )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
                      open.map(function (r) {
                        var overdue = r.plannedStartDate && r.plannedStartDate < localISO();
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          { key: r.id, style: { display: 'flex', alignItems: 'center', gap: 8 } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 10, color: overdue ? C.rd : C.mu } },
                            '• ' +
                              r.subjectLabel +
                              (r.plannedStartDate ? ' - ' + fmtShortDate(r.plannedStartDate) : '')
                          )
                        );
                      })
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: teamCol, flexShrink: 0, marginTop: 2 } },
                    open.length,
                    ' open'
                  )
                );
              })
            )
          );
        })(),
      !showCampaigns &&
        !showCT &&
        selectedAgent &&
        (() => {
          const records = selectedAgent.extTraining || [];
          const active = records.filter((r) => !r.signedOff);
          const completed = records.filter((r) => r.signedOff);
          return /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                  gap: 8,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 10 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    width: 4,
                    borderRadius: 2,
                    background: teamHex(selectedAgent.team || 'none') || C.mu,
                    flexShrink: 0,
                    alignSelf: 'stretch',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 16,
                        fontWeight: 'bold',
                        color: C.tx,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      },
                    },
                    selectedAgent.name,
                    selectedAgent.status === 'trainee' &&
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 8,
                            padding: '1px 6px',
                            borderRadius: 3,
                            border: '1px solid ' + C.pu + '55',
                            color: C.pu,
                            background: C.pu + '11',
                            flexShrink: 0,
                            whiteSpace: 'nowrap',
                          },
                        },
                        '\uD83C\uDF93 New Hire'
                      )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                    selectedAgent.supervisor || 'No supervisor'
                  ),
                  (function () {
                    var aqs = Object.keys(selectedAgent.queues || {}).filter(function (k) {
                      return selectedAgent.queues[k] && selectedAgent.queues[k].active;
                    });
                    if (!aqs.length) return null;
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 } },
                      aqs.map(function (k) {
                        var q = QUEUES.find(function (x) {
                          return x.id === k;
                        });
                        return /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            key: k,
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.te,
                              background: C.te + '18',
                              border: '1px solid ' + C.te + '44',
                              borderRadius: 3,
                              padding: '1px 6px',
                              whiteSpace: 'nowrap',
                            },
                          },
                          q ? q.label : k
                        );
                      })
                    );
                  })()
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6 } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => copyDeptReport(selectedAgent),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      padding: '5px 12px',
                      borderRadius: 6,
                      border: '1px solid ' + (copiedReport ? C.gr : C.pu + '44'),
                      background: copiedReport ? C.gr + '22' : C.pu + '11',
                      color: copiedReport ? C.gr : C.pu,
                      cursor: 'pointer',
                      transition: 'all .2s',
                    },
                  },
                  copiedReport ? 'Copied!' : 'Copy Report'
                ),
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  {
                    onClick: () => {
                      setMSubject(QUEUES[0].id);
                      setShowNewModal(true);
                    },
                    style: { fontSize: 11, padding: '5px 12px' },
                  },
                  '+ New Training'
                )
              )
            ),
            records.length === 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    background: C.ca,
                    border: '1px dashed ' + C.bo,
                    borderRadius: 8,
                    padding: '40px 20px',
                    textAlign: 'center',
                    fontFamily: MO,
                    fontSize: 12,
                    color: C.mu,
                  },
                },
                'No training records yet. Click ',
                /*#__PURE__*/ React.createElement('strong', { style: { color: C.or } }, '+ New Training'),
                ' to add one.'
              ),
            active.map((rec) => {
              const allDone = rec.steps.every((s) => s.completed);
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: rec.id,
                  style: {
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 8,
                    padding: 14,
                    marginBottom: 12,
                  },
                },
                editingRec === rec.id
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { marginBottom: 10 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.pu,
                            letterSpacing: 2,
                            marginBottom: 6,
                          },
                        },
                        'EDIT TRAINING'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.mu,
                            letterSpacing: 1,
                            marginBottom: 4,
                          },
                        },
                        'TYPE'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6, marginBottom: 8 } },
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => {
                              setEditType('queue');
                              setEditSubject(QUEUES[0].id);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '3px 10px',
                              borderRadius: 4,
                              border: '1px solid ' + (editType === 'queue' ? C.bl : C.bo),
                              background: editType === 'queue' ? C.bl + '22' : C.ca,
                              color: editType === 'queue' ? C.bl : C.mu,
                              cursor: 'pointer',
                            },
                          },
                          'Queue'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => {
                              setEditType('product');
                              setEditSubject('');
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '3px 10px',
                              borderRadius: 4,
                              border: '1px solid ' + (editType === 'product' ? C.pu : C.bo),
                              background: editType === 'product' ? C.pu + '22' : C.ca,
                              color: editType === 'product' ? C.pu : C.mu,
                              cursor: 'pointer',
                            },
                          },
                          'Other'
                        )
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.mu,
                            letterSpacing: 1,
                            marginBottom: 4,
                          },
                        },
                        'SUBJECT'
                      ),
                      editType === 'queue'
                        ? /*#__PURE__*/ React.createElement(
                            'select',
                            {
                              value: editSubject,
                              onChange: (e) => setEditSubject(e.target.value),
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                background: C.ca,
                                border: '1px solid ' + C.bo,
                                borderRadius: 5,
                                padding: '5px 7px',
                                color: C.tx,
                                outline: 'none',
                                width: '100%',
                                boxSizing: 'border-box',
                                marginBottom: 8,
                              },
                            },
                            QUEUES.map((q) =>
                              /*#__PURE__*/ React.createElement(
                                'option',
                                { key: q.id, value: q.id },
                                q.label
                              )
                            )
                          )
                        : /*#__PURE__*/ React.createElement('input', {
                            value: editLabel,
                            onChange: (e) => setEditLabel(e.target.value),
                            placeholder: 'Training name...',
                            style: {
                              fontFamily: MO,
                              fontSize: 12,
                              background: C.ca,
                              border: '1px solid ' + C.pu + '88',
                              borderRadius: 5,
                              padding: '6px 8px',
                              color: C.tx,
                              outline: 'none',
                              width: '100%',
                              boxSizing: 'border-box',
                              marginBottom: 8,
                            },
                          }),
                      editType === 'queue' &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginBottom: 8 } },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                marginBottom: 4,
                              },
                            },
                            'DISPLAY NAME'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            value: editLabel,
                            onChange: (e) => setEditLabel(e.target.value),
                            placeholder: 'Training name...',
                            style: {
                              fontFamily: MO,
                              fontSize: 12,
                              background: C.ca,
                              border: '1px solid ' + C.pu + '88',
                              borderRadius: 5,
                              padding: '6px 8px',
                              color: C.tx,
                              outline: 'none',
                              width: '100%',
                              boxSizing: 'border-box',
                            },
                          })
                        ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            gap: 6,
                            alignItems: 'center',
                            marginBottom: 8,
                            flexWrap: 'wrap',
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 10, color: C.mu, flexShrink: 0 } },
                          'Planned date:'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'date',
                          value: editDate,
                          onChange: (e) => setEditDate(e.target.value),
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            background: C.ca,
                            border: '1px solid ' + C.bo,
                            borderRadius: 4,
                            padding: '4px 6px',
                            color: C.tx,
                            outline: 'none',
                            colorScheme: 'dark',
                          },
                        }),
                        editDate &&
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => setEditDate(''),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '3px 7px',
                                borderRadius: 4,
                                border: '1px solid ' + C.bo,
                                background: C.ca,
                                color: C.mu,
                                cursor: 'pointer',
                              },
                            },
                            'x Clear'
                          )
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6 } },
                        /*#__PURE__*/ React.createElement(
                          OBtn,
                          {
                            onClick: () => editTraining(rec),
                            style: { fontSize: 11, padding: '4px 12px' },
                          },
                          'Save'
                        ),
                        /*#__PURE__*/ React.createElement(
                          Btn,
                          {
                            onClick: () => {
                              setEditingRec(null);
                              setEditLabel('');
                              setEditDate('');
                              setEditType('queue');
                              setEditSubject('');
                            },
                            style: { fontSize: 11, padding: '4px 10px' },
                          },
                          'Cancel'
                        )
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          marginBottom: 10,
                          gap: 8,
                          flexWrap: 'wrap',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                            flex: 1,
                            minWidth: 0,
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.tx } },
                          rec.subjectLabel
                        ),
                        rec.plannedStartDate &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                color: C.bl,
                                borderLeft: '1px solid ' + C.bo,
                                paddingLeft: 8,
                              },
                            },
                            (() => {
                              var d = new Date(rec.plannedStartDate + 'T12:00:00');
                              return d.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              });
                            })()
                          ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => updateRec(rec.id, { timeLogEnabled: !rec.timeLogEnabled }),
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '2px 7px',
                              borderRadius: 4,
                              border: '1px solid ' + (rec.timeLogEnabled ? C.te + '66' : C.bo),
                              background: rec.timeLogEnabled ? C.te + '18' : C.ca,
                              color: rec.timeLogEnabled ? C.te : C.mu,
                              cursor: 'pointer',
                              flexShrink: 0,
                            },
                          },
                          '\u23F1 ',
                          rec.timeLogEnabled ? 'Hide Time Log' : 'Show Time Log'
                        ),
                        renderTrainingTaskControl(rec)
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 } },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '2px 7px',
                              borderRadius: 3,
                              border: '1px solid ' + (rec.type === 'queue' ? C.bl + '44' : C.pu + '44'),
                              color: rec.type === 'queue' ? C.bl : C.pu,
                              background: rec.type === 'queue' ? C.bl + '11' : C.pu + '11',
                            },
                          },
                          rec.type === 'queue' ? 'Queue' : 'Other'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => {
                              setEditingRec(rec.id);
                              setEditLabel(rec.subjectLabel || '');
                              setEditDate(rec.plannedStartDate || '');
                              setEditType(rec.type === 'queue' ? 'queue' : 'product');
                              setEditSubject(
                                rec.type === 'queue' ? rec.subject || QUEUES[0].id : rec.subject || ''
                              );
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 6px',
                              borderRadius: 4,
                              border: '1px solid ' + C.pu + '44',
                              background: C.pu + '11',
                              color: C.pu,
                              cursor: 'pointer',
                            },
                          },
                          '\u270E'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => {
                              if (
                                window.confirm(
                                  'Delete "' +
                                    rec.subjectLabel +
                                    '" training record for ' +
                                    selectedAgent.name +
                                    '? This cannot be undone.'
                                )
                              ) {
                                removeSessionLogs(rec, rec.timeSessions || []);
                                onUpdateAgent({
                                  ...selectedAgent,
                                  extTraining: (selectedAgent.extTraining || []).filter(
                                    (r) => r.id !== rec.id
                                  ),
                                });
                              }
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 6px',
                              borderRadius: 4,
                              border: '1px solid ' + C.rd + '44',
                              background: '#1a0d0d',
                              color: C.rd,
                              cursor: 'pointer',
                            },
                          },
                          '\uD83D\uDDD1'
                        )
                      )
                    ),
                rec.steps.map((step, si) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: step.id,
                      style: {
                        display: 'flex',
                        gap: 8,
                        alignItems: 'flex-start',
                        padding: '7px 0',
                        borderBottom: si < rec.steps.length - 1 ? '1px solid ' + C.bo : 'none',
                      },
                    },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      checked: step.completed,
                      onChange: (e) =>
                        updateStep(rec.id, step.id, {
                          completed: e.target.checked,
                          completedDate: e.target.checked ? TODAY : null,
                        }),
                      style: { marginTop: 3, flexShrink: 0, accentColor: C.pu },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 12,
                              color: step.completed ? C.mu : C.tx,
                              textDecoration: step.completed ? 'line-through' : 'none',
                            },
                          },
                          step.label
                        ),
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 8,
                              padding: '1px 5px',
                              borderRadius: 3,
                              color: stepTypeColor(step.type),
                              border: `1px solid ${stepTypeColor(step.type)}44`,
                            },
                          },
                          step.type
                        ),
                        step.completed &&
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'date',
                            value: step.completedDate || '',
                            onChange: (e) => updateStep(rec.id, step.id, { completedDate: e.target.value }),
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.ca,
                              border: '1px solid ' + C.bo,
                              borderRadius: 4,
                              padding: '1px 5px',
                              color: C.mu,
                              outline: 'none',
                              colorScheme: 'dark',
                            },
                          })
                      ),
                      step.type === 'quiz' &&
                        step.completed &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                            'Score:'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'number',
                            min: 0,
                            step: '0.5',
                            value: step.quizCorrect != null ? step.quizCorrect : '',
                            onChange: (e) =>
                              updateStep(rec.id, step.id, {
                                quizCorrect: e.target.value === '' ? null : parseFloat(e.target.value),
                              }),
                            placeholder: 'correct',
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.ca,
                              border: '1px solid ' + C.bo,
                              borderRadius: 4,
                              padding: '2px 5px',
                              color: C.tx,
                              outline: 'none',
                              width: 60,
                            },
                          }),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                            '/'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'number',
                            min: 0,
                            step: '0.5',
                            value: step.quizTotal != null ? step.quizTotal : '',
                            onChange: (e) =>
                              updateStep(rec.id, step.id, {
                                quizTotal: e.target.value === '' ? null : parseFloat(e.target.value),
                              }),
                            placeholder: 'total',
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.ca,
                              border: '1px solid ' + C.bo,
                              borderRadius: 4,
                              padding: '2px 5px',
                              color: C.tx,
                              outline: 'none',
                              width: 60,
                            },
                          }),
                          step.quizCorrect != null &&
                            step.quizTotal != null &&
                            parseFloat(step.quizTotal) > 0 &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.te, flexShrink: 0 } },
                              Math.round((parseFloat(step.quizCorrect) / parseFloat(step.quizTotal)) * 100),
                              '%'
                            )
                        ),
                      /*#__PURE__*/ React.createElement('textarea', {
                        value: step.notes,
                        rows: 3,
                        onChange: (e) => updateStep(rec.id, step.id, { notes: e.target.value }),
                        placeholder: 'Notes\u2026',
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          background: C.ca,
                          border: '1px solid ' + C.bo + '88',
                          borderRadius: 4,
                          color: C.mu,
                          outline: 'none',
                          width: '100%',
                          resize: 'vertical',
                          marginTop: 4,
                          padding: '4px 6px',
                          boxSizing: 'border-box',
                        },
                      })
                    )
                  )
                ),
                rec.timeLogEnabled &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginTop: 12, borderTop: '1px solid ' + C.bo, paddingTop: 10 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: C.te, letterSpacing: 2 } },
                        '\u23F1 TIME LOG'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => setSessionTarget({
                            agentId: selectedAgent.id, recordId: rec.id, topic: rec.subjectLabel,
                          }),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '2px 8px',
                            borderRadius: 4,
                            border: '1px solid ' + C.te + '44',
                            background: C.te + '11',
                            color: C.te,
                            cursor: 'pointer',
                          },
                        },
                        '+ Log Training Session'
                      )
                    ),
                    (rec.timeSessions || []).map(function (sess) {
                      var mins = trainingSessionMinutes(sess);
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        { key: sess.id, style: { marginBottom: 8 } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
                          React.createElement(
                            'span',
                            { style: { color: C.mu, fontSize: 11 } },
                            [
                              isPlannerDate(sess.date) && fmtShortDate(sess.date),
                              sess.start && sess.end ? fmtTime(sess.start) + ' → ' + fmtTime(sess.end) : 'Time incomplete',
                              mins > 0 && fmtMinutes(mins),
                            ].filter(Boolean).join(' · ')
                          ),
                          React.createElement(
                            'button',
                            {
                              type: 'button',
                              onClick: () => setSessionTarget({
                                sessionKey: trainingSessionKey(selectedAgent.id, rec.id, sess), date: sess.date,
                              }),
                              style: {
                                fontFamily: MO, fontSize: 9, padding: '1px 6px', borderRadius: 3,
                                border: '1px solid ' + C.bo, color: C.tx, background: 'transparent', cursor: 'pointer',
                              },
                            },
                            'Edit session'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: function () {
                                removeSessionLogs(rec, [sess]);
                                var s = (rec.timeSessions || []).filter(function (x) {
                                  return x.id !== sess.id;
                                });
                                updateRec(rec.id, { timeSessions: s });
                              },
                              'aria-label': 'Remove attendee from this training session',
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '1px 6px',
                                borderRadius: 3,
                                border: '1px solid ' + C.rd + '44',
                                background: 'transparent',
                                color: C.rd,
                                cursor: 'pointer',
                                flexShrink: 0,
                              },
                            },
                            '\u2715'
                          )
                        )
                      );
                    }),
                    (() => {
                      var tot = totalSessionMins(rec.timeSessions || []);
                      var cnt = (rec.timeSessions || []).length;
                      return tot > 0
                        ? /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                color: C.te,
                                marginTop: 4,
                                paddingTop: 5,
                                borderTop: '1px solid ' + C.bo + '55',
                              },
                            },
                            'Total: ',
                            fmtMinutes(tot),
                            ' (across ',
                            cnt,
                            ' session',
                            cnt === 1 ? '' : 's',
                            ')'
                          )
                        : null;
                    })()
                  ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginTop: 10, display: 'flex', justifyContent: 'flex-end' } },
                  /*#__PURE__*/ React.createElement(
                    OBtn,
                    {
                      disabled: !allDone,
                      onClick: () => {
                        setSignOffRec(rec);
                        setSignOffAgent(selectedAgent);
                        setSignOffDate(TODAY);
                        setSignOffStamp(TODAY);
                      },
                      style: { fontSize: 11, padding: '4px 12px', background: allDone ? C.gr : undefined },
                    },
                    '\u2713 Sign Off'
                  )
                )
              );
            }),
            completed.length > 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginTop: 16 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    onClick: () =>
                      setShowCompletedFor((p) => ({ ...p, [selectedAgent.id]: !p[selectedAgent.id] })),
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      marginBottom: 8,
                      paddingTop: 8,
                      borderTop: '1px solid ' + C.bo,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2 } },
                    'COMPLETED TRAINING (',
                    completed.length,
                    ')'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                    showCompletedFor[selectedAgent.id] ? '▲' : '▼'
                  )
                ),
                showCompletedFor[selectedAgent.id] &&
                  completed.map((rec) => {
                    const isEditing = !!editingCompleted[rec.id];
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: rec.id,
                        style: {
                          background: isEditing ? C.su : 'transparent',
                          border: `1px solid ${isEditing ? C.bo : C.bo + '55'}`,
                          borderRadius: 8,
                          padding: 14,
                          marginBottom: 8,
                          opacity: isEditing ? 1 : 0.65,
                          transition: 'all .2s',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 12,
                                fontWeight: 'bold',
                                color: isEditing ? C.tx : C.mu,
                              },
                            },
                            rec.subjectLabel
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.gr,
                                border: '1px solid ' + C.gr + '44',
                                padding: '1px 6px',
                                borderRadius: 3,
                              },
                            },
                            '\u2713 Signed Off ',
                            rec.signedOffDate
                          ),
                          rec.queueHeld &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.pu,
                                  border: '1px solid ' + C.pu + '44',
                                  padding: '1px 6px',
                                  borderRadius: 3,
                                },
                              },
                              '⏳ Activates at graduation'
                            ),
                          rec.queueActiveDate &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 9, color: C.bl } },
                              'Queue active: ',
                              rec.queueActiveDate
                            ),
                          (() => {
                            var tot = totalSessionMins(rec.timeSessions || []);
                            return tot > 0
                              ? /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 9, color: C.te } },
                                  '\u23F1 ',
                                  fmtMinutes(tot)
                                )
                              : null;
                          })()
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                          /*#__PURE__*/ React.createElement(
                            Btn,
                            {
                              onClick: function () {
                                copyDeptTrainingEmail(rec);
                              },
                              style: {
                                fontSize: 10,
                                padding: '2px 8px',
                                color: copiedDeptEmail[rec.id] ? C.gr : C.bl,
                                borderColor: copiedDeptEmail[rec.id] ? C.gr : C.bl,
                                background: copiedDeptEmail[rec.id] ? C.gr + '11' : C.bl + '11',
                              },
                            },
                            copiedDeptEmail[rec.id] ? 'Copied' : 'Email'
                          ),
                          /*#__PURE__*/ React.createElement(
                            Btn,
                            {
                              onClick: () => setEditingCompleted((p) => ({ ...p, [rec.id]: !p[rec.id] })),
                              style: { fontSize: 10, padding: '2px 8px', flexShrink: 0 },
                            },
                            isEditing ? 'Collapse' : 'Edit'
                          )
                        )
                      ),
                      isEditing &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginTop: 12 } },
                          rec.steps.map((step, si) =>
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                key: step.id,
                                style: {
                                  display: 'flex',
                                  gap: 8,
                                  alignItems: 'flex-start',
                                  padding: '7px 0',
                                  borderBottom: si < rec.steps.length - 1 ? '1px solid ' + C.bo : 'none',
                                },
                              },
                              /*#__PURE__*/ React.createElement('input', {
                                type: 'checkbox',
                                checked: step.completed,
                                onChange: (e) =>
                                  updateStep(rec.id, step.id, {
                                    completed: e.target.checked,
                                    completedDate: e.target.checked ? TODAY : null,
                                  }),
                                style: { marginTop: 3, flexShrink: 0, accentColor: C.pu },
                              }),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { flex: 1, minWidth: 0 } },
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      display: 'flex',
                                      gap: 6,
                                      alignItems: 'center',
                                      flexWrap: 'wrap',
                                    },
                                  },
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 12,
                                        color: step.completed ? C.mu : C.tx,
                                        textDecoration: step.completed ? 'line-through' : 'none',
                                      },
                                    },
                                    step.label
                                  ),
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 8,
                                        padding: '1px 5px',
                                        borderRadius: 3,
                                        color: stepTypeColor(step.type),
                                        border: `1px solid ${stepTypeColor(step.type)}44`,
                                      },
                                    },
                                    step.type
                                  ),
                                  step.completed &&
                                    /*#__PURE__*/ React.createElement('input', {
                                      type: 'date',
                                      value: step.completedDate || '',
                                      onChange: (e) =>
                                        updateStep(rec.id, step.id, { completedDate: e.target.value }),
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 10,
                                        background: C.ca,
                                        border: '1px solid ' + C.bo,
                                        borderRadius: 4,
                                        padding: '1px 5px',
                                        color: C.mu,
                                        outline: 'none',
                                        colorScheme: 'dark',
                                      },
                                    })
                                ),
                                step.type === 'quiz' &&
                                  step.completed &&
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    {
                                      style: {
                                        display: 'flex',
                                        gap: 6,
                                        alignItems: 'center',
                                        marginTop: 4,
                                      },
                                    },
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                                      'Score:'
                                    ),
                                    /*#__PURE__*/ React.createElement('input', {
                                      type: 'number',
                                      min: 0,
                                      step: '0.5',
                                      value: step.quizCorrect != null ? step.quizCorrect : '',
                                      onChange: (e) =>
                                        updateStep(rec.id, step.id, {
                                          quizCorrect:
                                            e.target.value === '' ? null : parseFloat(e.target.value),
                                        }),
                                      placeholder: 'correct',
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 10,
                                        background: C.ca,
                                        border: '1px solid ' + C.bo,
                                        borderRadius: 4,
                                        padding: '2px 5px',
                                        color: C.tx,
                                        outline: 'none',
                                        width: 60,
                                      },
                                    }),
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                      '/'
                                    ),
                                    /*#__PURE__*/ React.createElement('input', {
                                      type: 'number',
                                      min: 0,
                                      step: '0.5',
                                      value: step.quizTotal != null ? step.quizTotal : '',
                                      onChange: (e) =>
                                        updateStep(rec.id, step.id, {
                                          quizTotal:
                                            e.target.value === '' ? null : parseFloat(e.target.value),
                                        }),
                                      placeholder: 'total',
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 10,
                                        background: C.ca,
                                        border: '1px solid ' + C.bo,
                                        borderRadius: 4,
                                        padding: '2px 5px',
                                        color: C.tx,
                                        outline: 'none',
                                        width: 60,
                                      },
                                    }),
                                    step.quizCorrect != null &&
                                      step.quizTotal != null &&
                                      parseFloat(step.quizTotal) > 0 &&
                                      /*#__PURE__*/ React.createElement(
                                        'span',
                                        {
                                          style: {
                                            fontFamily: MO,
                                            fontSize: 10,
                                            color: C.te,
                                            flexShrink: 0,
                                          },
                                        },
                                        Math.round(
                                          (parseFloat(step.quizCorrect) / parseFloat(step.quizTotal)) * 100
                                        ),
                                        '%'
                                      )
                                  ),
                                /*#__PURE__*/ React.createElement('textarea', {
                                  value: step.notes,
                                  rows: 3,
                                  onChange: (e) => updateStep(rec.id, step.id, { notes: e.target.value }),
                                  placeholder: 'Notes\u2026',
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    background: C.ca,
                                    border: '1px solid ' + C.bo + '88',
                                    borderRadius: 4,
                                    color: C.mu,
                                    outline: 'none',
                                    width: '100%',
                                    resize: 'vertical',
                                    marginTop: 4,
                                    padding: '4px 6px',
                                    boxSizing: 'border-box',
                                  },
                                })
                              )
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                marginTop: 10,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                                'SIGN-OFF DATE'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                type: 'date',
                                value: rec.signedOffDate || '',
                                onChange: (e) =>
                                  onUpdateAgent({
                                    ...selectedAgent,
                                    extTraining: (selectedAgent.extTraining || []).map((r) =>
                                      r.id !== rec.id ? r : { ...r, signedOffDate: e.target.value }
                                    ),
                                  }),
                                style: {
                                  fontFamily: MO,
                                  fontSize: 10,
                                  background: C.ca,
                                  border: '1px solid ' + C.bo,
                                  borderRadius: 4,
                                  padding: '2px 6px',
                                  color: C.tx,
                                  outline: 'none',
                                  colorScheme: 'dark',
                                },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              Btn,
                              {
                                onClick: () => undoSignOff(rec),
                                style: { fontSize: 10, padding: '3px 10px', color: C.rd },
                              },
                              '\u21A9 Undo Sign-Off'
                            )
                          )
                        )
                    );
                  })
              )
          );
        })()
    ),
    showNewModal &&
      /*#__PURE__*/ React.createElement(
        Modal,
        { onClose: () => setShowNewModal(false), width: 480 },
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
            { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
            '+ New Training'
          ),
          /*#__PURE__*/ React.createElement(
            Btn,
            { onClick: () => setShowNewModal(false), style: { padding: '4px 10px' } },
            '\u2715'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: 20 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
              'SUBJECT'
            ),
            /*#__PURE__*/ React.createElement(
              'select',
              {
                value: mSubject,
                onChange: (e) => setMSubject(e.target.value),
                style: { ...inpS, width: '100%' },
              },
              QUEUES.map((q) =>
                /*#__PURE__*/ React.createElement('option', { key: q.id, value: q.id }, q.label)
              ),
              /*#__PURE__*/ React.createElement('option', { value: 'other' }, 'Other (Product / Topic)')
            )
          ),
          mSubject === 'other' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 12 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
                'TOPIC NAME'
              ),
              /*#__PURE__*/ React.createElement('input', {
                value: mOtherText,
                onChange: (e) => setMOtherText(e.target.value),
                placeholder: 'e.g. 860 Module, After-Hours Protocol\u2026',
                style: { ...inpS, width: '100%', boxSizing: 'border-box' },
              })
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
              'TEMPLATE'
            ),
            /*#__PURE__*/ React.createElement(
              'select',
              {
                value: mTemplate,
                onChange: (e) => setMTemplate(e.target.value),
                style: { ...inpS, width: '100%' },
              },
              templates.map((t) =>
                /*#__PURE__*/ React.createElement('option', { key: t.id, value: t.id }, t.label)
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' } },
              ((templates.find((t) => t.id === mTemplate) || {}).steps || []).map((s, i) =>
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    key: i,
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 6px',
                      borderRadius: 3,
                      color: stepTypeColor(s.type),
                      border: `1px solid ${stepTypeColor(s.type)}44`,
                    },
                  },
                  s.label
                )
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 20 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
              'PLANNED START DATE ',
              /*#__PURE__*/ React.createElement('span', { style: { color: C.mu + '88' } }, '(OPTIONAL)')
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: mStartDate,
              onChange: (e) => setMStartDate(e.target.value),
              style: { ...inpS, colorScheme: 'dark' },
            }),
            mStartDate &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
                'Creates a task on the Schedule tab for ',
                mStartDate,
                '.'
              )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
            /*#__PURE__*/ React.createElement(Btn, { onClick: () => setShowNewModal(false) }, 'Cancel'),
            /*#__PURE__*/ React.createElement(
              OBtn,
              {
                onClick: saveNewTraining,
                disabled: !mSubject || (mSubject === 'other' && !mOtherText.trim()),
              },
              'Create'
            )
          )
        )
      ),
    signOffRec &&
      /*#__PURE__*/ React.createElement(
        Modal,
        {
          onClose: () => {
            setSignOffRec(null);
            setSignOffAgent(null);
          },
          width: 420,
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
            { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
            '\u2713 Sign Off'
          ),
          /*#__PURE__*/ React.createElement(
            Btn,
            {
              onClick: () => {
                setSignOffRec(null);
                setSignOffAgent(null);
              },
              style: { padding: '4px 10px' },
            },
            '\u2715'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: 20 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 13, color: C.tx, marginBottom: 16 } },
            'Sign off ',
            /*#__PURE__*/ React.createElement('strong', null, (signOffAgent || {}).name),
            ' on ',
            /*#__PURE__*/ React.createElement('strong', null, signOffRec.subjectLabel),
            '?'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 16 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
              'SIGN-OFF DATE'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: signOffStamp,
              onChange: (e) => {
                var v = e.target.value;
                if (signOffDate === signOffStamp) setSignOffDate(v);
                setSignOffStamp(v);
              },
              style: {
                fontFamily: MO,
                fontSize: 12,
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 5,
                padding: '6px 8px',
                color: C.tx,
                outline: 'none',
                colorScheme: 'dark',
              },
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
              'The date this was actually signed off. Change it if you are finishing this a day or two late.'
            )
          ),
          signOffRec.type === 'queue' &&
            (signOffAgent || {}).status === 'trainee' &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  marginBottom: 20,
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.pu,
                  background: C.pu + '11',
                  border: '1px solid ' + C.pu + '44',
                  borderRadius: 6,
                  padding: '8px 10px',
                },
              },
              '🎓 New Hire: this queue is held. It posts on the graduation date, the same day as Programming / Installation.'
            ),
          signOffRec.type === 'queue' &&
            (signOffAgent || {}).status !== 'trainee' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 20 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
                'QUEUE ACTIVE DATE'
              ),
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                value: signOffDate,
                onChange: (e) => setSignOffDate(e.target.value),
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  padding: '6px 8px',
                  color: C.tx,
                  outline: 'none',
                  colorScheme: 'dark',
                },
              }),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
                'The queue will be activated on this date on the agent record.'
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: () => {
                  setSignOffRec(null);
                  setSignOffAgent(null);
                },
              },
              'Cancel'
            ),
            /*#__PURE__*/ React.createElement(
              OBtn,
              { onClick: confirmSignOff, style: { background: C.gr } },
              '\u2713 Confirm Sign Off'
            )
          )
        )
      ),
    showTmplMgr &&
      /*#__PURE__*/ React.createElement(
        Modal,
        {
          onClose: () => {
            setShowTmplMgr(false);
            setTmplEdit(null);
          },
          width: 500,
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
            { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
            '\u2699 Manage Templates'
          ),
          /*#__PURE__*/ React.createElement(
            Btn,
            {
              onClick: () => {
                setShowTmplMgr(false);
                setTmplEdit(null);
              },
              style: { padding: '4px 10px' },
            },
            '\u2715'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: 20, maxHeight: '70vh', overflowY: 'auto' } },
          !tmplEdit &&
            /*#__PURE__*/ React.createElement(
              React.Fragment,
              null,
              templates.map((t, i) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: t.id,
                    style: {
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 6,
                      padding: '10px 12px',
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: 1, minWidth: 0 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 12,
                          fontWeight: 'bold',
                          color: C.tx,
                          marginBottom: 4,
                        },
                      },
                      t.label
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                      t.steps.map((s, j) =>
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            key: j,
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '1px 5px',
                              borderRadius: 3,
                              color: stepTypeColor(s.type),
                              border: `1px solid ${stepTypeColor(s.type)}44`,
                            },
                          },
                          s.label
                        )
                      )
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 4, flexShrink: 0 } },
                    /*#__PURE__*/ React.createElement(
                      Btn,
                      {
                        onClick: () => {
                          if (i > 0) {
                            const a = [...templates];
                            [a[i - 1], a[i]] = [a[i], a[i - 1]];
                            updateTemplates(a);
                          }
                        },
                        disabled: i === 0,
                        style: { fontSize: 10, padding: '2px 7px' },
                      },
                      '\u25B2'
                    ),
                    /*#__PURE__*/ React.createElement(
                      Btn,
                      {
                        onClick: () => {
                          if (i < templates.length - 1) {
                            const a = [...templates];
                            [a[i], a[i + 1]] = [a[i + 1], a[i]];
                            updateTemplates(a);
                          }
                        },
                        disabled: i === templates.length - 1,
                        style: { fontSize: 10, padding: '2px 7px' },
                      },
                      '\u25BC'
                    ),
                    /*#__PURE__*/ React.createElement(
                      Btn,
                      {
                        onClick: () => {
                          setTmplEdit(t);
                          setTmplLabelDraft(t.label);
                          setTmplStepDraft(t.steps.map((s) => ({ ...s })));
                        },
                        style: { fontSize: 10, padding: '2px 8px' },
                      },
                      'Edit'
                    ),
                    /*#__PURE__*/ React.createElement(
                      Btn,
                      {
                        onClick: () => {
                          if (window.confirm('Delete "' + t.label + '"?'))
                            updateTemplates(templates.filter((x) => x.id !== t.id));
                        },
                        style: { fontSize: 10, padding: '2px 8px', color: C.rd },
                      },
                      '\u2715'
                    )
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                OBtn,
                {
                  onClick: () => {
                    setTmplEdit({ id: nid(), label: '', steps: [] });
                    setTmplLabelDraft('');
                    setTmplStepDraft([]);
                  },
                  style: { fontSize: 11, marginTop: 4 },
                },
                '+ New Template'
              )
            ),
          tmplEdit &&
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 5 } },
                'TEMPLATE NAME'
              ),
              /*#__PURE__*/ React.createElement('input', {
                value: tmplLabelDraft,
                onChange: (e) => setTmplLabelDraft(e.target.value),
                placeholder: 'e.g. Two-Session Track',
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  padding: '6px 8px',
                  color: C.tx,
                  outline: 'none',
                  width: '100%',
                  boxSizing: 'border-box',
                  marginBottom: 14,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 } },
                'STEPS'
              ),
              tmplStepDraft.map((s, i) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  { key: i, style: { display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' } },
                  /*#__PURE__*/ React.createElement('input', {
                    value: s.label,
                    onChange: (e) => {
                      const a = [...tmplStepDraft];
                      a[i] = { ...a[i], label: e.target.value };
                      setTmplStepDraft(a);
                    },
                    placeholder: 'Step name',
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 5,
                      padding: '4px 6px',
                      color: C.tx,
                      outline: 'none',
                      flex: 1,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      value: s.type,
                      onChange: (e) => {
                        const a = [...tmplStepDraft];
                        a[i] = { ...a[i], type: e.target.value };
                        setTmplStepDraft(a);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        background: C.ca,
                        border: '1px solid ' + C.bo,
                        borderRadius: 5,
                        padding: '4px 6px',
                        color: C.tx,
                        outline: 'none',
                      },
                    },
                    STEP_TYPES.map((t) =>
                      /*#__PURE__*/ React.createElement('option', { key: t.id, value: t.id }, t.label)
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    Btn,
                    {
                      onClick: () => setTmplStepDraft(tmplStepDraft.filter((_, j) => j !== i)),
                      style: { fontSize: 10, padding: '2px 7px', color: C.rd },
                    },
                    '\u2715'
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                Btn,
                {
                  onClick: () => setTmplStepDraft([...tmplStepDraft, { label: '', type: 'session' }]),
                  style: { fontSize: 10, marginBottom: 16 },
                },
                '+ Add Step'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
                /*#__PURE__*/ React.createElement(Btn, { onClick: () => setTmplEdit(null) }, '\u2190 Back'),
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  {
                    disabled:
                      !tmplLabelDraft.trim() ||
                      tmplStepDraft.length === 0 ||
                      tmplStepDraft.some((s) => !s.label.trim()),
                    onClick: () => {
                      const saved = { ...tmplEdit, label: tmplLabelDraft.trim(), steps: tmplStepDraft };
                      const exists = templates.find((x) => x.id === saved.id);
                      updateTemplates(
                        exists
                          ? templates.map((x) => (x.id === saved.id ? saved : x))
                          : [...templates, saved]
                      );
                      setTmplEdit(null);
                    },
                  },
                  'Save Template'
                )
              )
            )
        )
      )
  );
}

// ── NewHireTraining ───────────────────────────────────────────────────────────
/**
 * TrainDocsReviewModal — shown after Connect Folder scans a directory. Lists every
 * matched file per day (checked by default) plus any top-level folders that didn't
 * match a "Day N" pattern, so nothing is imported without a chance to review it first.
 * @param {Object} scan - {matched, unmatched} from scanTrainingFolder.
 * @param {Function} onConfirm - (selectedMatched) => void — files the user kept checked.
 * @param {Function} onCancel
 */
function TrainDocsReviewModal({ scan, onConfirm, onCancel }) {
  const savedCheckState = loadTrainDocsCheckState();
  const initialChecked = {};
  Object.keys(scan.matched).forEach((day) => {
    scan.matched[day].forEach((f, i) => {
      const key = day + '|' + i;
      initialChecked[key] = Object.prototype.hasOwnProperty.call(savedCheckState, f.path) ? !!savedCheckState[f.path] : true;
    });
  });
  const [checked, setChecked] = useState(initialChecked);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const toggle = (key) => setChecked((c) => ({ ...c, [key]: !c[key] }));
  const days = Object.keys(scan.matched)
    .map(Number)
    .sort((a, b) => a - b);
  const confirm = async () => {
    if (importing) return;
    setImporting(true); setImportError('');
    const selected = {};
    const newCheckState = { ...savedCheckState };
    days.forEach((day) => {
      scan.matched[day].forEach((f, i) => {
        newCheckState[f.path] = !!checked[day + '|' + i];
      });
      const files = scan.matched[day].filter((f, i) => checked[day + '|' + i]);
      if (files.length) selected[day] = files;
    });
    try {
      await onConfirm(selected);
      saveTrainDocsCheckState(newCheckState);
    } catch (e) { setImportError(e?.message || 'Import failed'); }
    finally { setImporting(false); }
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        inset: 0,
        background: '#000000aa',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 10,
          maxWidth: 640,
          width: '100%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { padding: '14px 18px', borderBottom: '1px solid ' + C.bo } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, color: C.pu, fontWeight: 'bold' } },
          'Review Training Materials'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
          'Found ',
          days.length,
          " matching day folder(s). Selected files will be merged; unchecked or missing files already saved will be retained. Checkbox state is remembered per full folder path."
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { overflowY: 'auto', padding: '10px 18px', flex: 1 } },
        days.map((day) =>
          /*#__PURE__*/ React.createElement(
            'div',
            { key: day, style: { marginBottom: 14 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.tx, fontWeight: 'bold', marginBottom: 5 } },
              'DAY ',
              day
            ),
            scan.matched[day].map((f, i) => {
              const key = day + '|' + i;
              return /*#__PURE__*/ React.createElement(
                'label',
                {
                  key: key,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 0',
                    cursor: 'pointer',
                  },
                },
                /*#__PURE__*/ React.createElement('input', {
                  type: 'checkbox',
                  checked: !!checked[key],
                  disabled: importing,
                  onChange: () => toggle(key),
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: f.ext === 'pdf' ? C.gr : C.bl,
                      flexShrink: 0,
                    },
                  },
                  f.ext.toUpperCase()
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.mu,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    },
                  },
                  f.path
                )
              );
            })
          )
        ),
        scan.unmatched.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + C.bo } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.yl, marginBottom: 4 } },
              '\u26A0 Not imported (unmatched or ambiguous day):'
            ),
            scan.unmatched.map((n) =>
              /*#__PURE__*/ React.createElement(
                'div',
                { key: n, style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                n
              )
            )
          ),
        importError && React.createElement('div', {role:'alert',style:{color:C.rd,fontSize:11}},importError),
        days.length === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
            'No "Day N" folders with pdf/docx files found in that folder.'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            padding: '12px 18px',
            borderTop: '1px solid ' + C.bo,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
          },
        },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onCancel,
            disabled: importing,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '7px 16px',
              borderRadius: 5,
              border: '1px solid ' + C.bo,
              background: 'transparent',
              color: C.mu,
              cursor: 'pointer',
            },
          },
          'Cancel'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: confirm,
            disabled: importing || days.length === 0,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '7px 16px',
              borderRadius: 5,
              border: '1px solid ' + C.gr + '66',
              background: days.length ? C.gr + '18' : C.ca,
              color: days.length ? C.gr : C.mu,
              cursor: days.length ? 'pointer' : 'default',
            },
          },
          importing ? 'Importing…' : 'Import Selected'
        )
      )
    )
  );
}
/**
 * STEP_PRESETS — the Add Step presets in the Training Outline editor. Every preset creates an ordinary custom step
 * (no hire-record shape change): Quiz and Review Quiz switch the Q flag on, Homework switches the D (date) flag on.
 */
const STEP_PRESETS = [
  {
    k: 'checkbox',
    l: 'Checkbox',
    defLabel: '',
    make: function () {
      return {};
    },
  },
  {
    k: 'quiz',
    l: 'Quiz (scored)',
    defLabel: 'Quiz',
    make: function () {
      return { isQuiz: true };
    },
  },
  {
    k: 'homework',
    l: 'Homework (dated)',
    defLabel: 'Homework',
    make: function () {
      return { plannedDate: '' };
    },
  },
  {
    k: 'review',
    l: 'Review Quiz (scored)',
    defLabel: 'Review Quiz',
    make: function () {
      return { isQuiz: true };
    },
  },
];
/**
 * TrainingOutline — editable training curriculum outline editor (any number of days).
 * Allows supervisors to add/remove/reorder days, customize titles, quiz/hw toggles, and steps
 * for the training outline used when initializing new agents. Days are identified by permanent id.
 * @param {Object[]} trainees - Current trainee agent array (for preview context).
 * @param {Object[]} [agents=[]] - Full agent roster (for header display).
 * @param {Function} onUpdateAgent - Persist agent updates triggered from within.
 * @param {Function} [onOutlineChanged] - Called after a day is added so the app can give every hire a blank record for it.
 */
function TrainingOutline({ trainees, agents = [], onUpdateAgent, onOutlineChanged }) {
  const allActive = agents
    .filter((a) => (a.status === 'active' || a.status === 'trainee') && !a.specializedRole)
    .sort((a, b) => a.name.localeCompare(b.name));
  const [outline, setOutline] = useState(loadOutline);
  const [undoStack, setUndoStack] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [newStep, setNewStep] = useState({});
  const [newStepType, setNewStepType] = useState({});
  const [newDayNo, setNewDayNo] = useState('');
  const [dayNoDraft, setDayNoDraft] = useState({});
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [targetAgentId, setTargetAgentId] = useState('');
  const [pushMsg, setPushMsg] = useState({});
  const inpS = {
    fontFamily: MO,
    fontSize: 11,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '5px 8px',
    color: C.tx,
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  }; // Training materials (Connect Folder / print / download)
  const [trainDocs, setTrainDocs] = useState({});
  const [pendingScan, setPendingScan] = useState(null);
  const [syncStatus, setSyncStatus] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(function () {
    try {
      return store.getItem('dps-traindocs-lastsync') || '';
    } catch (e) {
      return '';
    }
  });
  useEffect(function () {
    getAllTrainDocs()
      .then(setTrainDocs)
      .catch(function () {});
  }, []);
  const connectFolder = async function () {
    if (sampleSession) return;
    if (!window.showDirectoryPicker) {
      setSyncStatus('Not supported in this browser — use Chrome or Edge on desktop.');
      return;
    }
    try {
      setSyncStatus('Scanning…');
      const dirHandle = await window.showDirectoryPicker();
      const scan = await scanTrainingFolder(dirHandle);
      setSyncStatus('');
      setPendingScan(scan);
    } catch (e) {
      if (e && e.name === 'AbortError') {
        setSyncStatus('');
        return;
      }
      setSyncStatus('Scan failed: ' + (e && e.message ? e.message : 'unknown error'));
    }
  };
  const confirmImport = async function (selected) {
    setSyncStatus('Importing…');
    try {
      const ol = loadOutline();
      const batch = [];
      for (const dayStr of Object.keys(selected)) {
        const matches = ol.filter(o => o.day === Number(dayStr));
        if (matches.length !== 1) throw new Error('Day ' + dayStr + ' has no unique outline match. Rescan after correcting the outline.');
        const od = matches[0];
        const files = [];
        for (const entry of selected[dayStr]) {
          const file = await entry.handle.getFile();
          files.push({ id: nid(), name: entry.name, ext: entry.ext, path: entry.path, size: file.size, blob: file });
        }
        batch.push({ dayId: od.id, files });
      }
      await mergeTrainingMaterialBatch(batch);
      setTrainDocs(await getAllTrainDocs());
      setPendingScan(null);
      const now = new Date().toLocaleString();
      setLastSyncAt(now);
      try { store.setItem('dps-traindocs-lastsync', now); } catch (e) {}
      setSyncStatus('Merged ' + batch.length + ' day(s); existing unselected files retained.');
    } catch (e) {
      setSyncStatus('Import failed: ' + (e?.message || 'unknown error'));
      throw e;
    }
  };
  const removeDoc = async function (dayId, fileId) {
    const next = await removeTrainDoc(dayId, fileId, trainDocs[dayId] || []);
    setTrainDocs((prev) => ({ ...prev, [dayId]: next }));
  };
  const applyChange = (newOutline) => {
    setUndoStack((prev) => [...prev.slice(-19), outline]);
    setOutline(newOutline);
    saveOutline(newOutline);
  };
  const undo = () => {
    if (!undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setOutline(prev);
    saveOutline(prev);
  };
  const updateDay = (id, patch) => {
    applyChange(outline.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }; // renumber — recompute display numbers (override, else previous row + 1) after any move/add/remove.
  const renumber = (arr) => normalizeOutline(arr); // Add Step (any preset) — always a custom step, appended to the end of the day's step order.
  const addStep = (id) => {
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    const preset = STEP_PRESETS.find((p) => p.k === (newStepType[id] || 'checkbox')) || STEP_PRESETS[0];
    const label = (newStep[id] || '').trim() || preset.defLabel;
    if (!label) return;
    const taken = {};
    (d.customSteps || []).forEach((s) => {
      taken[s.id] = true;
    });
    BUILTIN_STEP_IDS.forEach((b) => {
      taken[b] = true;
    });
    let stepId = String(Date.now());
    while (taken[stepId]) stepId = String(Number(stepId) + 1);
    const step = { ...preset.make(), id: stepId, label };
    const curOrder = d.stepOrder || defaultStepOrder(d);
    updateDay(id, { customSteps: [...(d.customSteps || []), step], stepOrder: [...curOrder, step.id] });
    setNewStep((p) => ({ ...p, [id]: '' }));
  };
  const removeStep = (id, stepId) => {
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    var curOrder = (d.stepOrder || defaultStepOrder(d)).filter(function (sid) {
      return sid !== stepId;
    });
    updateDay(id, {
      customSteps: (d.customSteps || []).filter((s) => s.id !== stepId),
      stepOrder: curOrder,
    });
  };
  const moveSlot = (id, slotId, dir) => {
    var d = outline.find((o) => o.id === id);
    if (!d) return;
    var order = (d.stepOrder || defaultStepOrder(d)).slice();
    var idx = order.indexOf(slotId);
    var to = idx + dir;
    if (idx < 0 || to < 0 || to >= order.length) return;
    var tmp = order[idx];
    order[idx] = order[to];
    order[to] = tmp;
    updateDay(id, { stepOrder: order });
  }; // nextDayNo — the number a new day gets by default (last row's number + 1, or 1 for an empty outline).
  const nextDayNo = outline.length ? outline[outline.length - 1].day + 1 : 1; // Add Day — the Day # box sets the new day's number; the day is inserted after the last row whose number is at or
  // below it (0 goes to the top). A number the position would not produce by itself is stored as the day's override.
  const addDay = () => {
    const taken = {};
    outline.forEach((o) => {
      taken[o.id] = true;
    });
    let stamp = Date.now();
    while (taken['d_' + stamp]) stamp++;
    const id = 'd_' + stamp;
    let n = parseInt(String(newDayNo).trim(), 10);
    if (isNaN(n) || n < 0) n = nextDayNo;
    n = Math.min(n, 999);
    let at = 0;
    outline.forEach((o, i) => {
      if (o.day <= n) at = i + 1;
    });
    const nd = {
      id,
      day: n,
      title: 'New Day',
      showHwToggle: false,
      showQuizToggle: true,
      hasReviewQuiz: false,
      isReviewDay: false,
      isFinalQuiz: false,
      customSteps: [],
      stepOrder: defaultStepOrder({ customSteps: [] }),
    };
    const next = outline.slice();
    next.splice(at, 0, nd);
    let out = renumber(next);
    const made = out.find((o) => o.id === id);
    if (made && made.day !== n) out = renumber(out.map((o) => (o.id === id ? { ...o, dayNo: n } : o)));
    applyChange(out);
    setNewDayNo('');
    setExpanded(id);
    if (onOutlineChanged) onOutlineChanged();
  }; // commitDayNo — set this day's number override from the typed value (integer >= 0). Blank/invalid = no change.
  // The day does not move; use the up/down buttons or drag for that. Template only.
  const commitDayNo = (id, raw) => {
    setDayNoDraft((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    let n = parseInt(String(raw).trim(), 10);
    if (isNaN(n) || n < 0) return;
    n = Math.min(n, 999);
    if (d.dayNo === n) return;
    applyChange(renumber(outline.map((o) => (o.id === id ? { ...o, dayNo: n } : o))));
  }; // clearDayNo — remove the override so the day numbers itself by position again.
  const clearDayNo = (id) => {
    setDayNoDraft((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    applyChange(renumber(outline.map((o) => (o.id === id ? { ...o, dayNo: null } : o))));
  }; // moveDayBy — swap a day with its neighbour (dir -1 = up, +1 = down). Numbers recompute from position/overrides.
  const moveDayBy = (id, dir) => {
    const from = outline.findIndex((o) => o.id === id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= outline.length) return;
    const next = outline.slice();
    const tmp = next[from];
    next[from] = next[to];
    next[to] = tmp;
    applyChange(renumber(next));
  }; // Remove Day — template only. Never edits a hire record: their saved data for the day stays as an orphan.
  const removeDay = (id) => {
    if (outline.length <= 1) return;
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    const fqNote = d.isFinalQuiz
      ? '\n\nThis day is flagged Final Quiz. Final Quiz wording in reports follows the day with that flag, so flag another day if you still want it.'
      : '';
    if (
      !window.confirm(
        'Remove Day ' +
          d.day +
          ' ("' +
          d.title +
          '") from the outline?\n\nOnly the outline changes. No trainee record is edited: anything already saved for this day stays in their record, but the day no longer shows or counts toward progress. Attached training materials stay in storage. Undo is available until you leave this screen.' +
          fqNote
      )
    )
      return;
    applyChange(renumber(outline.filter((o) => o.id !== id)));
    if (expanded === id) setExpanded(null);
  }; // Drag-to-reorder days
  const handleDragStart = (idx) => setDragIdx(idx);
  const handleDragOver = (e, idx) => {
    e.preventDefault();
    setDragOver(idx);
  };
  const handleDrop = (e, toIdx) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === toIdx) {
      setDragIdx(null);
      setDragOver(null);
      return;
    }
    const next = [...outline];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(toIdx, 0, moved); // Renumber days by position
    applyChange(renumber(next));
    setDragIdx(null);
    setDragOver(null);
  };
  const executePushTo = (daysToProcess, msgKey) => {
    var agent = allActive.find(function (a) {
      return String(a.id) === String(targetAgentId);
    });
    if (!agent) return;
    if (
      msgKey === 'all' &&
      !window.confirm(
        'Push full outline to ' +
          agent.name +
          '? Adds missing steps, and updates labels/Q-D-P flags on steps that already exist. Entered data — checkmarks, dates, quiz scores, and who they sat with — is never touched.'
      )
    )
      return;
    var freshOutline = loadOutline();
    var updatedDays = {};
    Object.keys(agent.days || {}).forEach(function (k) {
      updatedDays[k] = { ...(agent.days[k] || {}) };
    });
    var addedCount = 0;
    var updatedCount = 0;
    daysToProcess.forEach(function (dayId) {
      var od = freshOutline.find(function (o) {
        return o.id === dayId;
      });
      if (!od) return;
      var dayKey = od.id;
      var dayRec = updatedDays[dayKey] || {};
      var existing = dayRec.customSteps || [];
      var freshById = {};
      (od.customSteps || []).forEach(function (s) {
        freshById[s.id] = s;
      }); // Definition fields (label, Q/D/P flags) sync from the outline even for steps the hire already has.
      // Entered data (complete, completeDate, quizCorrect/Total, pairedWith) is never touched here.
      var hasDateFlag = function (s) {
        return s.plannedDate !== null && s.plannedDate !== undefined;
      };
      var syncedExisting = existing.map(function (s) {
        var f = freshById[s.id];
        if (!f) return s; // step removed from outline — leave hire's copy as-is
        var changed =
          s.label !== f.label ||
          !!s.isQuiz !== !!f.isQuiz ||
          !!s.isPersonPick !== !!f.isPersonPick ||
          hasDateFlag(s) !== hasDateFlag(f);
        if (changed) updatedCount++;
        return {
          ...s,
          label: f.label,
          isQuiz: f.isQuiz,
          isPersonPick: f.isPersonPick,
          plannedDate: f.plannedDate,
        };
      });
      var existSet = {};
      existing.forEach(function (s) {
        existSet[s.id] = true;
      });
      var fresh = (od.customSteps || []).filter(function (s) {
        return !existSet[s.id];
      });
      addedCount += fresh.length;
      updatedDays[dayKey] = {
        ...dayRec,
        showHwToggle: od.showHwToggle,
        showQuizToggle: od.showQuizToggle,
        hasReviewQuiz: od.hasReviewQuiz,
        stepOrder: od.stepOrder || defaultStepOrder(od),
        customSteps: syncedExisting.concat(
          fresh.map(function (s) {
            return {
              ...s,
              complete: false,
              completeDate: null,
              quizCorrect: null,
              quizTotal: null,
              pairedWith: null,
            };
          })
        ),
      };
    });
    onUpdateAgent({ ...agent, days: updatedDays });
    var parts = [];
    if (addedCount > 0) parts.push(addedCount + ' new step' + (addedCount !== 1 ? 's' : '') + ' added');
    if (updatedCount > 0) parts.push(updatedCount + ' step' + (updatedCount !== 1 ? 's' : '') + ' updated');
    var resultMsg = parts.length
      ? '✓ Pushed to ' + agent.name + ' — ' + parts.join(', ')
      : '✓ Pushed to ' + agent.name + ' — flags updated';
    setPushMsg(function (p) {
      var n = {};
      Object.keys(p).forEach(function (k) {
        n[k] = p[k];
      });
      n[String(msgKey)] = resultMsg;
      return n;
    });
    setTimeout(function () {
      setPushMsg(function (p) {
        var n = {};
        Object.keys(p).forEach(function (k) {
          n[k] = p[k];
        });
        n[String(msgKey)] = null;
        return n;
      });
    }, 4000);
  };
  const resetToDefault = () => {
    if (!window.confirm('Reset outline to default? Existing agent records are not changed.')) return;
    applyChange(DEFAULT_OUTLINE.map((d) => ({ ...d, customSteps: [] })));
  };
  const toggleField = (id, field) => updateDay(id, { [field]: !outline.find((d) => d.id === id)[field] });
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 14,
          flexWrap: 'wrap',
          gap: 8,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.pu, letterSpacing: 2, marginBottom: 2 } },
          'TRAINING OUTLINE'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 12, color: C.mu } },
          "Drag or use \u25B2 \u25BC to reorder days. A day's number is automatic unless you override it (Day 0, shared numbers). Changes auto-save. Future new hires use this outline."
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
        undoStack.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: undo,
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '5px 12px',
                borderRadius: 5,
                border: '1px solid ' + C.yl + '55',
                background: C.yl + '11',
                color: C.yl,
                cursor: 'pointer',
              },
            },
            '\u21A9 Undo (',
            undoStack.length,
            ')'
          ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: resetToDefault,
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '5px 12px',
              borderRadius: 5,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.mu,
              cursor: 'pointer',
            },
          },
          '\u21BA Reset to Default'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: connectFolder,
            disabled: !!sampleSession,
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '5px 12px',
              borderRadius: 5,
              border: '1px solid ' + C.pu + '55',
              background: C.pu + '11',
              color: C.pu,
              cursor: 'pointer',
            },
          },
          sampleSession
            ? 'Training files require a data folder'
            : '\uD83D\uDD17 Connect / Re-sync Training Folder'
        )
      )
    ),
    (syncStatus || lastSyncAt) &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 10 } },
        syncStatus && /*#__PURE__*/ React.createElement('span', null, syncStatus, ' '),
        lastSyncAt && /*#__PURE__*/ React.createElement('span', null, 'Last synced: ', lastSyncAt)
      ),
    pendingScan &&
      /*#__PURE__*/ React.createElement(TrainDocsReviewModal, {
        scan: pendingScan,
        onConfirm: confirmImport,
        onCancel: () => setPendingScan(null),
      }),
    allActive.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            flexWrap: 'wrap',
            marginBottom: 14,
            padding: '10px 12px',
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 7,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, flexShrink: 0 } },
          'PUSH TO AGENT'
        ),
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: targetAgentId,
            onChange: (e) => setTargetAgentId(e.target.value),
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.su,
              border: '1px solid ' + (targetAgentId ? C.pu : C.bo),
              borderRadius: 5,
              padding: '4px 8px',
              color: targetAgentId ? C.tx : C.mu,
              outline: 'none',
              flex: 1,
              minWidth: 140,
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014 Select agent \u2014'),
          allActive.map((a) =>
            /*#__PURE__*/ React.createElement(
              'option',
              { key: a.id, value: a.id },
              a.name,
              ' (',
              a.status,
              ')'
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () =>
              executePushTo(
                outline.map(function (d) {
                  return d.id;
                }),
                'all'
              ),
            disabled: !targetAgentId,
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '5px 14px',
              borderRadius: 5,
              border: '1px solid ' + (targetAgentId ? C.pu + '55' : C.bo),
              background: targetAgentId ? C.pu + '18' : C.ca,
              color: targetAgentId ? C.pu : C.mu,
              cursor: targetAgentId ? 'pointer' : 'default',
              flexShrink: 0,
              fontWeight: 'bold',
            },
          },
          '\u2B06 Push All'
        ),
        pushMsg['all'] &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.gr } },
            pushMsg['all']
          )
      ),
    outline.map((d, idx) => {
      const isExp = expanded === d.id;
      const isDragging = dragIdx === idx;
      const isOver = dragOver === idx;
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          key: d.id,
          draggable: true,
          onDragStart: () => handleDragStart(idx),
          onDragOver: (e) => handleDragOver(e, idx),
          onDrop: (e) => handleDrop(e, idx),
          onDragEnd: () => {
            setDragIdx(null);
            setDragOver(null);
          },
          style: {
            marginBottom: 6,
            border: '1px solid ' + (isOver ? C.pu : isExp ? C.pu + '55' : C.bo),
            borderRadius: 7,
            overflow: 'hidden',
            opacity: isDragging ? 0.4 : 1,
            transition: 'opacity .15s,border-color .15s',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: C.ca,
              cursor: 'grab',
              userSelect: 'none',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
            '\u28FF'
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { display: 'flex', gap: 2, flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  moveDayBy(d.id, -1);
                },
                disabled: idx === 0,
                title: 'Move this day up',
                style: {
                  fontFamily: MO,
                  fontSize: 8,
                  padding: '2px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: idx === 0 ? C.mu + '44' : C.mu,
                  cursor: idx === 0 ? 'default' : 'pointer',
                },
              },
              '\u25B2'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  moveDayBy(d.id, 1);
                },
                disabled: idx === outline.length - 1,
                title: 'Move this day down',
                style: {
                  fontFamily: MO,
                  fontSize: 8,
                  padding: '2px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: idx === outline.length - 1 ? C.mu + '44' : C.mu,
                  cursor: idx === outline.length - 1 ? 'default' : 'pointer',
                },
              },
              '\u25BC'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.pu,
                fontWeight: 'bold',
                minWidth: 40,
                flexShrink: 0,
              },
            },
            'DAY ',
            d.day
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: () => setExpanded(isExp ? null : d.id),
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              },
            },
            d.title
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4, flexShrink: 0 } },
            [
              { k: 'showHwToggle', l: 'HW', c: C.gr },
              { k: 'showQuizToggle', l: 'QZ', c: C.bl },
              { k: 'hasReviewQuiz', l: 'RQ', c: C.pu },
              { k: 'isReviewDay', l: 'REV', c: C.yl },
              { k: 'isFinalQuiz', l: 'FQ', c: C.or },
            ].map(({ k, l, c }) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: k,
                  onClick: (e) => {
                    e.stopPropagation();
                    toggleField(d.id, k);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 8,
                    padding: '2px 5px',
                    borderRadius: 3,
                    cursor: 'pointer',
                    border: `1px solid ${d[k] ? c + '66' : C.bo}`,
                    background: d[k] ? c + '18' : C.ca,
                    color: d[k] ? c : C.mu + '66',
                    transition: 'all .15s',
                  },
                },
                l
              )
            ),
            (d.customSteps || []).length > 0 &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.pu,
                    border: '1px solid ' + C.pu + '44',
                    borderRadius: 4,
                    padding: '1px 6px',
                  },
                },
                d.customSteps.length
              ),
            (trainDocs[d.id] || []).length > 0 &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  title: 'Training materials attached',
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.gr,
                    border: '1px solid ' + C.gr + '44',
                    borderRadius: 4,
                    padding: '1px 6px',
                  },
                },
                '\uD83D\uDCCE',
                trainDocs[d.id].length
              )
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: () => setExpanded(isExp ? null : d.id),
              style: { fontFamily: MO, fontSize: 11, color: C.mu, cursor: 'pointer', flexShrink: 0 },
            },
            isExp ? '▲' : '▼'
          )
        ),
        isExp &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '10px 14px', background: C.su } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  marginBottom: 10,
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flexShrink: 0 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 },
                  },
                  'DAY NUMBER'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'number',
                    min: 0,
                    max: 999,
                    step: 1,
                    placeholder: 'Auto (' + d.day + ')',
                    title:
                      "Type a number (0 or higher) to override this day's number, then press Enter. Leave it on Auto to number by position. Use the up/down buttons or drag to move the day.",
                    value:
                      dayNoDraft[d.id] !== undefined
                        ? dayNoDraft[d.id]
                        : d.dayNo != null
                          ? String(d.dayNo)
                          : '',
                    onChange: (e) => {
                      var v = e.target.value;
                      setDayNoDraft((p) => ({ ...p, [d.id]: v }));
                    },
                    onBlur: (e) => commitDayNo(d.id, e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitDayNo(d.id, e.target.value);
                      } else if (e.key === 'Escape') {
                        setDayNoDraft((p) => {
                          var n = { ...p };
                          delete n[d.id];
                          return n;
                        });
                      }
                    },
                    style: { ...inpS, width: 96 },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => clearDayNo(d.id),
                      disabled: d.dayNo == null,
                      title: 'Clear the override and number this day by position',
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '6px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: d.dayNo == null ? C.mu + '55' : C.tx,
                        cursor: d.dayNo == null ? 'default' : 'pointer',
                      },
                    },
                    'Auto'
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1, minWidth: 180 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 },
                  },
                  'DAY TITLE'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: d.title,
                  onChange: (e) => updateDay(d.id, { title: e.target.value }),
                  style: inpS,
                })
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => toggleField(d.id, 'isReviewDay'),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 10px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    border: '1px solid ' + (d.isReviewDay ? C.yl + '66' : C.bo),
                    background: d.isReviewDay ? C.yl + '18' : C.ca,
                    color: d.isReviewDay ? C.yl : C.mu,
                    transition: 'all .15s',
                  },
                },
                d.isReviewDay ? '✓ ' : '',
                ' Review Day Badge'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                'cosmetic only'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
              'STEP ORDER \u2014 use \u25B2\u25BC to reorder'
            ),
            (function () {
              var order = d.stepOrder || defaultStepOrder(d);
              var BUILTIN = {
                hw: { label: '📎 Homework', flag: 'showHwToggle', color: C.gr },
                quizSent: { label: '📤 Quiz Sent', flag: 'showQuizToggle', color: C.bl },
                quiz: {
                  label: d.isFinalQuiz ? '🏁 Final Quiz' : '📝 Quiz Score',
                  flag: 'showQuizToggle',
                  color: d.isFinalQuiz ? C.or : C.bl,
                },
                reviewQuiz: { label: '📝 Review Quiz - In Class', flag: 'hasReviewQuiz', color: C.pu },
              };
              var arrowBtn = function (dis) {
                return {
                  fontFamily: MO,
                  fontSize: 8,
                  width: 18,
                  height: 14,
                  borderRadius: 2,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: dis ? C.bo : C.mu,
                  cursor: dis ? 'default' : 'pointer',
                  padding: 0,
                  lineHeight: 1,
                  flexShrink: 0,
                };
              };
              return order.map(function (slotId, si) {
                var isFirst = si === 0,
                  isLast = si === order.length - 1;
                var bDef = BUILTIN[slotId];
                if (bDef) {
                  var flagOn = !!d[bDef.flag];
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: slotId,
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 5,
                        padding: '5px 8px',
                        background: C.ca,
                        borderRadius: 5,
                        border: '1px solid ' + (flagOn ? bDef.color + '33' : C.bo + '55'),
                        opacity: flagOn ? 1 : 0.5,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 1 } },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => moveSlot(d.id, slotId, -1),
                          disabled: isFirst,
                          style: arrowBtn(isFirst),
                        },
                        '\u25B2'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => moveSlot(d.id, slotId, 1),
                          disabled: isLast,
                          style: arrowBtn(isLast),
                        },
                        '\u25BC'
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: { fontFamily: MO, fontSize: 11, color: flagOn ? bDef.color : C.mu, flex: 1 },
                      },
                      bDef.label
                    ),
                    slotId === 'quiz' &&
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => toggleField(d.id, 'isFinalQuiz'),
                          style: {
                            fontFamily: MO,
                            fontSize: 8,
                            padding: '2px 6px',
                            borderRadius: 3,
                            cursor: 'pointer',
                            border: '1px solid ' + (d.isFinalQuiz ? C.or + '66' : C.bo),
                            background: d.isFinalQuiz ? C.or + '18' : C.ca,
                            color: d.isFinalQuiz ? C.or : C.mu + '66',
                            flexShrink: 0,
                            transition: 'all .15s',
                          },
                        },
                        'Final Quiz'
                      ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => toggleField(d.id, bDef.flag),
                        style: {
                          fontFamily: MO,
                          fontSize: 8,
                          padding: '2px 8px',
                          borderRadius: 3,
                          cursor: 'pointer',
                          border: '1px solid ' + (flagOn ? bDef.color + '66' : C.bo),
                          background: flagOn ? bDef.color + '18' : C.ca,
                          color: flagOn ? bDef.color : C.mu + '66',
                          flexShrink: 0,
                          transition: 'all .15s',
                        },
                      },
                      flagOn ? '✓ ON' : 'OFF'
                    )
                  );
                }
                var cs = (d.customSteps || []).find(function (s) {
                  return s.id === slotId;
                });
                if (!cs) return null;
                var csIdx = (d.customSteps || []).indexOf(cs);
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: slotId,
                    style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 1 } },
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => moveSlot(d.id, slotId, -1),
                        disabled: isFirst,
                        style: arrowBtn(isFirst),
                      },
                      '\u25B2'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => moveSlot(d.id, slotId, 1),
                        disabled: isLast,
                        style: arrowBtn(isLast),
                      },
                      '\u25BC'
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, isQuiz: !cs.isQuiz };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title: cs.isQuiz ? 'Remove quiz scoring' : 'Add quiz scoring',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.isQuiz ? C.bl + '66' : C.bo),
                        background: cs.isQuiz ? C.bl + '18' : C.ca,
                        color: cs.isQuiz ? C.bl : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'Q'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = cs.plannedDate
                          ? { ...cs, plannedDate: null }
                          : { ...cs, plannedDate: '' };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title:
                        cs.plannedDate !== undefined && cs.plannedDate !== null ? 'Clear date' : 'Add date',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.plannedDate ? C.or + '66' : C.bo),
                        background: cs.plannedDate ? C.or + '18' : C.ca,
                        color: cs.plannedDate ? C.or : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'D'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, isPersonPick: !cs.isPersonPick };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title: cs.isPersonPick
                        ? 'Remove person picker'
                        : 'Add person picker (who they sat with)',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.isPersonPick ? C.pu + '66' : C.bo),
                        background: cs.isPersonPick ? C.pu + '18' : C.ca,
                        color: cs.isPersonPick ? C.pu : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'P'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: cs.label,
                    onChange: (e) => {
                      var steps = [...(d.customSteps || [])];
                      steps[csIdx] = { ...cs, label: e.target.value };
                      updateDay(d.id, { customSteps: steps });
                    },
                    style: { ...inpS, flex: 1 },
                  }),
                  cs.plannedDate !== undefined &&
                    cs.plannedDate !== null &&
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: cs.plannedDate || '',
                      onChange: (e) => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, plannedDate: e.target.value };
                        updateDay(d.id, { customSteps: steps });
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        background: C.ca,
                        border: '1px solid ' + C.or + '66',
                        borderRadius: 4,
                        padding: '3px 6px',
                        color: C.tx,
                        outline: 'none',
                        colorScheme: 'dark',
                        flexShrink: 0,
                      },
                    }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => removeStep(d.id, cs.id),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        width: 24,
                        height: 24,
                        borderRadius: 4,
                        border: '1px solid ' + C.rd + '44',
                        background: '#1a0d0d',
                        color: C.rd,
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                );
              });
            })(),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, marginTop: 6, marginBottom: 12, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: newStepType[d.id] || 'checkbox',
                  onChange: (e) => {
                    var v = e.target.value;
                    setNewStepType((p) => ({ ...p, [d.id]: v }));
                  },
                  title: 'Type of step to add',
                  style: { ...inpS, width: 'auto', flexShrink: 0 },
                },
                STEP_PRESETS.map((p) =>
                  /*#__PURE__*/ React.createElement('option', { key: p.k, value: p.k }, p.l)
                )
              ),
              /*#__PURE__*/ React.createElement('input', {
                value: newStep[d.id] || '',
                onChange: (e) => {
                  var v = e.target.value;
                  setNewStep((p) => ({ ...p, [d.id]: v }));
                },
                onKeyDown: (e) => e.key === 'Enter' && addStep(d.id),
                placeholder: (function () {
                  var pr = STEP_PRESETS.find(function (x) {
                    return x.k === (newStepType[d.id] || 'checkbox');
                  });
                  return pr && pr.defLabel
                    ? 'Step label (blank = "' + pr.defLabel + '")…'
                    : 'New checkbox label…';
                })(),
                style: { ...inpS, flex: 1, minWidth: 140 },
              }),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => addStep(d.id),
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + C.gr + '55',
                    background: C.gr + '18',
                    color: C.gr,
                    cursor: 'pointer',
                    flexShrink: 0,
                  },
                },
                '+ Add Step'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginTop: 12, paddingTop: 10, borderTop: '1px solid ' + C.bo } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
                'TRAINING MATERIALS'
              ),
              (trainDocs[d.id] || []).length === 0 &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  'No materials imported \u2014 use Connect / Re-sync Training Folder above.'
                ),
              (trainDocs[d.id] || []).map(function (f) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: f.id,
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 8px',
                      marginBottom: 4,
                      background: C.ca,
                      borderRadius: 5,
                      border: '1px solid ' + C.bo,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: f.ext === 'pdf' ? C.gr : C.bl,
                        flexShrink: 0,
                      },
                    },
                    f.ext.toUpperCase()
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        color: C.tx,
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      },
                    },
                    f.name
                  ),
                  f.ext === 'pdf'
                    ? /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => printBlob(f.blob),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 10px',
                            borderRadius: 4,
                            border: '1px solid ' + C.gr + '55',
                            background: C.gr + '18',
                            color: C.gr,
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                        },
                        '\uD83D\uDDA8 Print'
                      )
                    : /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => downloadBlob(f.blob, f.name),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 10px',
                            borderRadius: 4,
                            border: '1px solid ' + C.bl + '55',
                            background: C.bl + '18',
                            color: C.bl,
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                        },
                        '\u2B07 Download'
                      ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => removeDoc(d.id, f.id),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        border: '1px solid ' + C.rd + '44',
                        background: '#1a0d0d',
                        color: C.rd,
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                );
              })
            ),
            allActive.length > 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    paddingTop: 8,
                    borderTop: '1px solid ' + C.bo,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => executePushTo([d.id], d.id),
                    disabled: !targetAgentId,
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '4px 12px',
                      borderRadius: 5,
                      border: '1px solid ' + (targetAgentId ? C.pu + '55' : C.bo),
                      background: targetAgentId ? C.pu + '18' : C.ca,
                      color: targetAgentId ? C.pu : C.mu,
                      cursor: targetAgentId ? 'pointer' : 'default',
                    },
                  },
                  '\u2B06 Push Day ',
                  d.day
                ),
                !targetAgentId &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'Select agent above first'
                  ),
                pushMsg[String(d.id)] &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.gr } },
                    pushMsg[String(d.id)]
                  )
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: '1px solid ' + C.bo,
                },
              },
              outline.length <= 1 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  'The outline must keep at least one day'
                ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => removeDay(d.id),
                  disabled: outline.length <= 1,
                  title:
                    outline.length <= 1
                      ? 'The outline must keep at least one day'
                      : 'Remove this day from the outline (trainee records are not changed)',
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '4px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + C.rd + '44',
                    background: '#1a0d0d',
                    color: C.rd,
                    cursor: outline.length <= 1 ? 'not-allowed' : 'pointer',
                    opacity: outline.length <= 1 ? 0.4 : 1,
                  },
                },
                '\uD83D\uDDD1 Remove Day ',
                d.day
              )
            )
          )
      );
    }),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1 } },
        'DAY #'
      ),
      /*#__PURE__*/ React.createElement('input', {
        type: 'number',
        min: 0,
        max: 999,
        step: 1,
        title:
          'Which day number should the new day be? It is inserted after the last day numbered at or below this. 0 goes to the top.',
        value: newDayNo !== '' ? newDayNo : String(nextDayNo),
        onChange: (e) => setNewDayNo(e.target.value),
        onKeyDown: (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addDay();
          }
        },
        style: { ...inpS, width: 76 },
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: addDay,
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '7px 16px',
            borderRadius: 6,
            border: '1px solid ' + C.gr + '55',
            background: C.gr + '18',
            color: C.gr,
            cursor: 'pointer',
            fontWeight: 'bold',
          },
        },
        '+ Add Day'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        outline.length,
        ' day',
        outline.length !== 1 ? 's' : '',
        ' in the outline. The new day goes after the last day numbered at or below the number you type (0 = top).'
      )
    )
  );
}

// ── Training Mode ─────────────────────────────────────────────────────────────
