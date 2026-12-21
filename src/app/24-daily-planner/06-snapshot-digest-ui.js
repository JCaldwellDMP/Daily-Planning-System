function DailyLayoutDisclosure({ label, className = '', closeOnAction = false, children }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  return React.createElement('div', {
    className: 'dps-layout-disclosure ' + className, 'data-open': open,
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    },
    onKeyDown: (event) => {
      if (event.key !== 'Escape' || !open) return;
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    },
  },
    React.createElement('button', {
      className: 'dps-layout-trigger', type: 'button', ref: trigger, style: snapshotButtonStyle,
      'aria-expanded': open, onClick: () => setOpen((current) => !current),
    }, label),
    React.createElement('div', {
      className: 'dps-layout-disclosure-panel',
      onClick: closeOnAction ? () => { if (open) trigger.current?.focus(); setOpen(false); } : undefined,
    }, children)
  );
}

/** Presents the four planning summaries, with each row opening its source view. */
function PlannerSnapshot({ data, nowMin, isMobile, onOpen, onDigest }) {
  const { today, through, schedule, pastDue, priorityTasks, upcoming, hires, openTraining } = data;
  const [unscheduledOpen, setUnscheduledOpen] = useState(() =>
    store.getItem('dps-snapshot-unscheduled-open') !== 'false');
  const listHeight = isMobile ? 208 : 'clamp(208px, 27vh, 260px)';
  const badgeStyle = { background: C.ca, borderRadius: 4, padding: '2px 4px', fontSize: 10, whiteSpace: 'nowrap' };
  const training = [
    ...hires.map(({ hire, phase, next, ready }) => ({
      text: hire.name, detail: [phase, next].filter(Boolean).join(' · '), tab: 'new-hire', date: today, ready,
    })),
    ...openTraining.filter(({ date, remaining, hasSteps }) => (date && date <= through) || (hasSteps && !remaining.length))
      .map(({ agent, title, date, remaining, hasSteps }) => ({
        text: title, detail: [agent.name, hasSteps && !remaining.length ? 'Ready for sign-off' :
          [date && 'Start ' + fmtShortDate(date), remaining[0]?.text].filter(Boolean).join(' · ')].filter(Boolean).join(' · '),
        tab: 'dept-training', date: today, ready: hasSteps && !remaining.length,
      })),
  ].sort((a, b) => Number(b.ready) - Number(a.ready));
  const scheduleRow = (event) => ({
    text: event.text, detail: snapshotTime(event.start) + '–' + snapshotTime(event.end),
    badge: event.start <= nowMin && event.end > nowMin ? 'Now' : null,
    elapsed: event.end <= nowMin, tab: 'schedule', date: today,
  });
  const todaySchedule = schedule.filter((event) => event.end > nowMin).map(scheduleRow);
  const earlier = schedule.filter((event) => event.end <= nowMin).map(scheduleRow);
  const unscheduled = openTraining.filter(({ date, hasSteps, remaining }) =>
    !date && (!hasSteps || remaining.length > 0)
  ).map(({ agent, title, remaining }) => ({
    text: title, detail: [agent.name, remaining[0]?.text].filter(Boolean).join(' · '), tab: 'dept-training', date: today,
  }));
  const renderRow = (color) => ({ text, detail, priority, badge, pinned, tab, date, elapsed, nested, groupHeading }, rowIndex) => React.createElement(
    'button',
    {
      key: rowIndex, type: 'button', onClick: () => onOpen(tab, date),
      title: [text,snapshotPriorityReason({pinned,priority,badge}),detail].filter(Boolean).join(' — '),
      'aria-label': [text,snapshotPriorityReason({pinned,priority,badge}),detail].filter(Boolean).join(' — '),
      style: {
        display: 'flex', gap: 8, width: '100%', minHeight: nested ? 35 : groupHeading ? 36 : 52, alignItems: 'center', justifyContent: 'space-between',
        color: C.tx, padding: nested ? '5px 3px 5px 18px' : '7px 3px', background: 'none', border: 0, borderTop: nested ? 0 : '1px solid ' + C.bo,
        textAlign: 'left', font: 'inherit', cursor: 'pointer',
      },
    },
    React.createElement(
      'span', { style: { minWidth: 0, display: 'grid', gap: 2 } },
      React.createElement('span', { style: { fontSize: nested ? 12 : 13, fontWeight: groupHeading ? 600 : undefined, textDecoration: elapsed ? 'line-through' : undefined, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, nested ? React.createElement(React.Fragment,null,'\u21B3 ',todoTaskTitle(text)) : tab==='todo' ? todoTaskTitle(text) : text),
      detail && React.createElement('span', { style: { color: C.mu, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, detail)
    ),
    (priority || badge || pinned) && React.createElement(
      'span', { style: { flexShrink: 0, maxWidth: '45%', display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 4 } },
      pinned && React.createElement('span', { style: { ...badgeStyle, color: C.yl } }, 'Pinned'),
      priority && React.createElement('span', { style: { ...badgeStyle, color: PD[priority] || C.mu } }, priority),
      badge && React.createElement('span', {
        style: { ...badgeStyle, color: badge === 'Past Due' ? C.rd : badge === 'Due today' ? C.yl : color },
      }, badge)
    )
  );
  const cards = [
    {
      title: 'Priorities', link: 'To-Do', tab: 'todo', color: C.or, empty: 'No active pinned tasks, High-priority tasks or deadlines due today.',
      rows: snapshotPriorityRows(priorityTasks),
    },
    {
      title: 'Today’s Schedule', link: 'Schedule', tab: 'schedule', color: C.bl, empty: 'No upcoming blocks today.',
      rows: todaySchedule, disclosure: { label: 'Earlier today', rows: earlier },
    },
    {
      title: 'Training', link: 'Training overview', tab: 'overview', color: C.pu, empty: 'No active new hires or upcoming training actions.',
      rows: training, disclosure: { label: 'Need to Schedule', rows: unscheduled,
        open: unscheduledOpen, onToggle: (event) => {
          const open = event.currentTarget.open;
          if (open === unscheduledOpen) return;
          setUnscheduledOpen(open);
          try { store.setItem('dps-snapshot-unscheduled-open', String(open)); } catch (error) {}
        },
      },
    },
    {
      title: 'Upcoming', link: 'View 14 days', tab: 'digest', color: C.te, empty: 'No upcoming items in the next 14 days.',
      rows: upcoming.map(({ text, date, kind, events, tab, agent, task }) => ({
        text, date: task && kind === 'Due' && task.scheduled !== date ? task.day : date, tab,
        detail: [fmtShortDate(date), events && snapshotTimeRanges(events),
          events && isPlannerDate(task?.item.dueDate) && task.item.dueDate !== date && 'Due ' + fmtShortDate(task.item.dueDate),
          agent?.name].filter(Boolean).join(' · '), badge: kind,
      })),
    },
  ];
  return React.createElement(
    'div', { style: { fontFamily: MO } },
    React.createElement(
      'div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 15 } },
      React.createElement(
        'div', null,
        React.createElement('h2', { style: { margin: '0 0 5px', fontSize: 20 } }, 'Snapshot'),
        React.createElement('div', { style: { color: C.mu, fontSize: 12 } },
          new Date(today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))
      ),
      React.createElement('button', {
        type: 'button', onClick: onDigest,
        style: { ...snapshotButtonStyle, color: C.or, borderColor: C.or + '75', background: C.or + '18', padding: '7px 11px' },
      }, 'Today’s Digest')
    ),
    React.createElement('div', {
      className: 'dps-snapshot-grid',
    }, cards.map(({ title, link, tab, color, rows, empty, disclosure }) => React.createElement(
      'section',
      {
        key: title, 'aria-label': title,
        style: { minWidth: 0, background: C.su, border: '1px solid ' + C.bo, borderRadius: 8, padding: '12px 14px' },
      },
      React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 } },
        React.createElement('h3', { style: { color, margin: 0, fontSize: 14, flex: 1 } }, title),
        (tab === 'todo' ? priorityTasks.length : rows.length) > 5 && React.createElement('span', { style: { color: C.mu, fontSize: 10 } }, (tab === 'todo' ? priorityTasks.length : rows.length) + ' items'),
        tab === 'todo' && pastDue.length > 0 && React.createElement('button', {
          type: 'button', onClick: () => onOpen('todo', today, true),
          style: { ...snapshotButtonStyle, color: C.rd, borderColor: C.rd + '55' },
        }, pastDue.length + ' Past Due'),
        React.createElement('button', {
          type: 'button', onClick: tab === 'digest' ? onDigest : () => onOpen(tab, today),
          style: snapshotButtonStyle, 'aria-label': link + ' from ' + title,
        }, link)
      ),
      React.createElement(
        'div',
        {
          ...((tab === 'todo' ? priorityTasks.length : rows.length) > 4 && { role: 'region', 'aria-label': title + ' items', tabIndex: 0 }),
          style: {
            maxHeight: listHeight, overflowY: 'auto', overscrollBehaviorY: 'contain', scrollbarGutter: 'stable',
            padding: '0 3px',
          },
        },
        rows.length === 0 && React.createElement('div', { style: { color: C.mu, padding: '12px 0', fontSize: 12 } }, empty),
        rows.map((row, index) => row.groupHeading
          ? React.createElement('div', { key: row.id, style: { borderLeft: '2px solid ' + C.bo, paddingLeft: 4 } },
            renderRow(color)(row, index), row.children.map(renderRow(color)))
          : renderRow(color)(row, index))
      ),
      disclosure?.rows.length > 0 && React.createElement('details', {
        open: disclosure.open, onToggle: disclosure.onToggle,
        style: { marginTop: 8, padding: '4px 3px', borderTop: '1px solid ' + C.bo },
      },
        React.createElement('summary', {
          style: { cursor: 'pointer', padding: '6px 0', fontSize: 12, color },
        }, disclosure.label + ' (' + disclosure.rows.length + ')'),
        React.createElement('div', {
          style: { maxHeight: listHeight, overflowY: 'auto', overscrollBehaviorY: 'contain' },
        }, disclosure.rows.map(renderRow(color)))
      )
    )))
  );
}

/** Keeps editable previews for both name settings and copies only the selected preview. */
function TodayDigestModal({ previews, onClose }) {
  const [useAliases, setUseAliases] = useState(false);
  const [drafts, setDrafts] = useState(previews);
  const [status, setStatus] = useState('');
  const mode = useAliases ? 'withAliases' : 'withShortNames';
  const draft = drafts[mode];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      onClose();
    } catch (error) {
      setStatus('Clipboard access is unavailable. Select and copy the text in the preview.');
    }
  };
  return React.createElement(
    Modal, { onClose, width: 760 },
    React.createElement(
      'section', {
        role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'dps-digest-title', style: { padding: 16 },
        onKeyDown: (event) => { if (event.key === 'Escape') onClose(); },
      },
      React.createElement(
        'div', { style: { display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' } },
        React.createElement('h2', { id: 'dps-digest-title', style: { margin: 0, fontSize: 18 } }, 'Today’s Digest'),
        React.createElement('button', { type: 'button', onClick: onClose, style: snapshotButtonStyle }, 'Close')
      ),
      React.createElement(
        'label', { style: { display: 'flex', alignItems: 'center', gap: 6, margin: '10px 0 4px', fontSize: 12 } },
        React.createElement('input', {
          type: 'checkbox', checked: useAliases, style: { accentColor: C.or },
          onChange: (event) => { setUseAliases(event.target.checked); setStatus(''); },
        }),
        'Use aliases'
      ),
      React.createElement('p', { style: { color: C.mu, fontSize: 11, margin: '4px 0 9px' } },
        useAliases ? 'Review notes before copying.'
          : 'DPS shortens names it recognizes to first name and last initial. Review notes before copying.'),
      React.createElement('textarea', {
        'aria-label': 'Digest preview', value: draft, autoFocus: true, spellCheck: false,
        onChange: (event) => {
          const value = event.target.value;
          setDrafts((current) => ({ ...current, [mode]: value }));
          setStatus('');
        },
        style: {
          width: '100%', height: 'min(48vh, 420px)', padding: 10, boxSizing: 'border-box', color: C.tx, font: 'inherit',
          fontSize: 12, lineHeight: 1.5, background: C.bg, border: '1px solid ' + C.bo, borderRadius: 6, resize: 'vertical',
        },
      }),
      React.createElement(
        'div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8 } },
        React.createElement('button', {
          type: 'button', disabled: !draft.trim(), onClick: copy,
          style: { ...snapshotButtonStyle, color: C.or, borderColor: C.or + '75' },
        }, 'Copy digest'),
        React.createElement('span', { role: 'status', style: { fontSize: 11, color: C.mu } }, status)
      )
    )
  );
}

