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

