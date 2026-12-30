// ── Section 19: Training: Log and Timer ──
// Records one instructor entry and one session on each attendee's training record.

/** Uses recorded minutes when available and derives them from clock times for older records. */
function trainingSessionMinutes({ start, end, duration }) {
  if (Number.isFinite(duration) && duration > 0) return duration;
  if (!start || !end) return 0;
  const minutes = (time) => {
    const [hours, mins] = time.split(':').map(Number);
    return hours * 60 + (mins || 0);
  };
  return Math.max(0, minutes(end) - minutes(start));
}

/** Gives legacy individual sessions a distinct identity until they are saved as a shared session. */
function trainingSessionKey(agentId, recordId, session) {
  return session.groupId
    ? JSON.stringify(['shared', session.groupId])
    : JSON.stringify(['individual', agentId, recordId, session.id]);
}

/** Indexes all attendee records by session so edits can follow the original across dates. */
function trainingTimeSessions(agents) {
  const sessions = new Map();
  for (const agent of agents) {
    for (const record of agent.extTraining || []) {
      for (const session of record.timeSessions || []) {
        const key = trainingSessionKey(agent.id, record.id, session);
        if (!sessions.has(key)) {
          sessions.set(key, {
            key, groupId: session.groupId, date: session.date, start: session.start, end: session.end,
            duration: session.duration,timerChoice:session.timerChoice,
            topic: record.subjectLabel, entries: [],
          });
        }
        sessions.get(key).entries.push({
          agentId: agent.id, agentName: agent.name, date: session.date, timerLogId: session.timerLogId,
        });
      }
    }
  }
  return sessions;
}

/** Updates existing session copies and adds one copy to each newly selected attendee's record. */
function changeTrainingSessionAttendees(agents, existing, destinations, visibleIds, sessionTime) {
  const previousIds = new Set(existing?.entries.map(({ agentId }) => agentId));
  return agents.flatMap((agent) => {
    if (!previousIds.has(agent.id) && !destinations.has(agent.id)) return [];
    const extTraining = (agent.extTraining || []).map((record) => {
      const sessions = record.timeSessions || [];
      if (!previousIds.has(agent.id) && destinations.get(agent.id) === record.id) {
        return { ...record, timeLogEnabled: true, timeSessions: [...sessions, { id: nid(), ...sessionTime }] };
      }
      if (!existing || !sessions.some((session) => trainingSessionKey(agent.id, record.id, session) === existing.key)) {
        return record;
      }
      // A filtered roster can edit the session without dropping attendees outside that filter.
      const retained = sessionTime && (destinations.has(agent.id) || !visibleIds.has(agent.id));
      return { ...record, ...(retained ? { timeLogEnabled: true } : {}), timeSessions: sessions.flatMap((session) => {
        if (trainingSessionKey(agent.id, record.id, session) !== existing.key) return [session];
        return retained ? [{ ...session, ...sessionTime }] : [];
      }) };
    });
    return [{ ...agent, extTraining }];
  });
}

/** Resolve contextual defaults by stable role, never a custom timer's historical default flag. */
function trainingContextTimer(defs,context) {
  const role=context==='newHire'?'newHire':'live';
  return defs.find(d=>d.role===role&&!d.retiredDate)?.id||'none';
}
/** A reliable match must have the same date, category, start, end and duration. */
function matchingTrainingTimerRows(state,date,def,start,end,duration) {
  if(!def)return [];
  return (state['timerLogs-'+date]||[]).filter(r=>!r.source&&!r.needsReview&&r.type===def.logType&&r.startTime===start&&r.endTime===end&&Number(r.duration)===duration);
}
/** Opens from Department Training or a person's time log and manages both individual and shared sessions. */
function LogTrainingSessionModal({ agents, allAgents, target, onUpdateAgent, onUpsertTimerLog, onRemoveTimerLog, onLinkTimer, onClose, plannerState = {}, trainingContext='department' }) {
  const { timerEntry } = target;
  const sessions = trainingTimeSessions(allAgents);
  const initial = sessions.get(target.sessionKey);
  const [topic, setTopic] = useState(initial?.topic || target.topic || '');
  const [selectedIds, setSelectedIds] = useState(() =>
    new Set(initial ? initial.entries.map(({ agentId }) => agentId) : target.agentId != null ? [target.agentId] : []));
  const [date, setDate] = useState(target.date || initial?.date || localISO());
  const [start, setStart] = useState(timerEntry?.startTime || initial?.start || '');
  const [end, setEnd] = useState(timerEntry?.endTime || initial?.end || '');
  const [editingKey, setEditingKey] = useState(initial?.key || null);
  const [guidedTraining,setGuidedTraining]=useState(null),[trainingError,setTrainingError]=useState('');
  const editing = sessions.get(editingKey);
  const defs=loadTimerDefs();
  const priorTimer = session => {
    const id=session?.entries.find(e=>isTaskId(e.timerLogId))?.timerLogId;
    const row=(plannerState['timerLogs-'+session?.date]||[]).find(r=>r.id===id);
    const pending=plannerState.timerDrafts?.[id];
    if(pending?.source==='dept')return 'draft:'+pending.timerId;
    return row?defs.find(d=>d.logType===row.type)?.id||'preserve':plannerState.timerDraftOutcomes?.['training:'+String(id)]==='discarded'?'none':null;
  };
  const defaultTimer=trainingContextTimer(defs,trainingContext);
  const [timerChoice,setTimerChoice]=useState(()=>timerEntry?'preserve':initial?priorTimer(initial)||initial.timerChoice||'none':defaultTimer);
  const draftMode=timerChoice.startsWith('draft:');
  const selectedDef=defs.find(d=>d.id===(draftMode?timerChoice.slice(6):timerChoice));
  const editingIds = new Set(editing?.entries.map(({ agentId }) => agentId));
  const activeAgents = agents.filter((agent) => agent.status !== 'inactive' && agent.status !== 'prehire');
  const activeAgentIds = new Set(activeAgents.map(({ id }) => id));
  const history = timerEntry ? [] : [...sessions.values()].filter((session) =>
    session.entries.some((entry) => entry.date === date && activeAgentIds.has(entry.agentId))
  ).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
  const topics = [...new Set(activeAgents.flatMap((agent) => (agent.extTraining || [])
    .filter((record) => !record.signedOff && record.subjectLabel).map((record) => record.subjectLabel)))].sort();
  const eligibleAgents = topic ? activeAgents.flatMap((agent) => {
    const openRecords = (agent.extTraining || []).filter((record) => !record.signedOff && record.subjectLabel === topic);
    const record = (agent.id === target.agentId && openRecords.find(({ id }) => id === target.recordId)) || openRecords[0];
    return record || editingIds.has(agent.id) ? [{ agent, recordId: record?.id }] : [];
  }) : [];
  const destinations = new Map(eligibleAgents.filter(({ agent }) => selectedIds.has(agent.id))
    .map(({ agent, recordId }) => [agent.id, recordId]));
  const hiddenAttendees = [...editingIds].filter((id) => !activeAgentIds.has(id)).length;
  const attendeeCount = destinations.size + hiddenAttendees;
  const originalDuration = editing && editing.start === start && editing.end === end ? editing.duration : undefined;
  const duration = trainingSessionMinutes({ start, end, duration: timerEntry?.duration ?? originalDuration });
  const valid = Boolean(topic && attendeeCount && isPlannerDate(date) && duration > 0);
  const fmtDur = (value) => {
    const hours = Math.floor(value / 60), mins = value % 60;
    return [hours > 0 && hours + 'h', mins > 0 && mins + 'm'].filter(Boolean).join(' ');
  };
  const toggleAgent = (id) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const beginEdit = (session) => {
    setEditingKey(session.key);
    setTimerChoice(priorTimer(session)||session.timerChoice||'none');
    setTopic(session.topic || '');
    setDate(session.date || date);
    setStart(session.start || '');
    setEnd(session.end || '');
    setSelectedIds(new Set(session.entries.map(({ agentId }) => agentId)));
  };
  const clearEditor = () => {
    if (initial) {
      onClose();
      return;
    }
    setEditingKey(null);
    setTimerChoice(defaultTimer);
    setTopic('');
    setStart('');
    setEnd('');
    setSelectedIds(new Set());
  };
  const removeSessionLogs = (session, keepId) => {
    const links = new Map(session.entries.map(({ timerLogId, date }) => [timerLogId, date]));
    for (const [id, savedDate] of links) {
      if (isTaskId(id) && id !== keepId) onRemoveTimerLog?.(id, savedDate);
    }
  };
  const handleDelete = (session) => {
    changeTrainingSessionAttendees(allAgents, session, new Map(), activeAgentIds, null)
      .forEach((agent) => onUpdateAgent(agent));
    removeSessionLogs(session);
  };
  const handleSubmit = (approval={}) => {
    setTrainingError('');
    if (!valid || (editingKey && !editing)) return;
    const previousId=editing?.entries.find(({timerLogId})=>isTaskId(timerLogId))?.timerLogId;
    const priorRow=previousId?(plannerState['timerLogs-'+editing.date]||[]).find(r=>r.id===previousId):null;
    if(draftMode&&priorRow){setGuidedTraining({kind:'prior',prior:priorTimer(editing)});return;}
    if(draftMode&&(!selectedDef||timerDraftClock(end)-timerDraftClock(start)!==duration)){setTrainingError('A draft needs a valid same-day start and end. Correct the time fields and save again.');return;}
    if(timerChoice==='none'&&priorRow&&!approval.removePrior){setGuidedTraining({kind:'remove',signature:timerConflictSignature([priorRow])});return;}
    if(timerChoice==='none'&&priorRow&&approval.removePrior!==timerConflictSignature([priorRow])){setTrainingError('The recorded timer changed. Review again.');return;}
    const priorUnchanged=priorRow&&editing.date===date&&priorRow.startTime===start&&priorRow.endTime===end&&Number(priorRow.duration)===duration&&(!selectedDef||priorRow.type===selectedDef.logType);
    let matching = !timerEntry && selectedDef && !(priorRow?.trainingLinkOnly&&priorUnchanged) ? matchingTrainingTimerRows(plannerState,date,selectedDef,start,end,duration) : [];
    const linked=!timerEntry&&selectedDef?(plannerState['timerLogs-'+date]||[]).find(r=>r.source==='dept'&&r.id!==previousId&&r.type===selectedDef.logType&&r.startTime===start&&r.endTime===end&&Number(r.duration)===duration):null;
    if(linked){const existing=[...sessions.values()].find(s=>s.entries.some(e=>e.timerLogId===linked.id&&e.date===date));setGuidedTraining({kind:'linked',existing});return;}
    if((draftMode&&matching.length===1)||matching.length>1){
      if(!approval.matchId){setGuidedTraining({kind:'match',rows:matching,signature:timerConflictSignature(matching)});return;}
      if(approval.signature!==timerConflictSignature(matching)||!matching.some(r=>r.id===approval.matchId)){setTrainingError('Matching timer records changed. Review again.');return;}
      matching=matching.filter(r=>r.id===approval.matchId);
    }
    if(!timerEntry&&selectedDef&&!matching.length&&!priorUnchanged){
      const overlaps=(plannerState['timerLogs-'+date]||[]).filter(r=>r.id!==previousId&&r.type===selectedDef.logType&&timerDraftClock(r.startTime)<timerDraftClock(end)&&timerDraftClock(r.startTime)+Number(r.duration)>timerDraftClock(start));
      const drafts=timerPendingDrafts(plannerState,date).filter(r=>r.id!==previousId&&r.type===selectedDef.logType&&timerDraftClock(r.startTime)<timerDraftClock(end)&&timerDraftClock(r.endTime)>timerDraftClock(start));
      const signature=JSON.stringify([timerConflictSignature(overlaps),timerConflictSignature(drafts)]);
      if((overlaps.length||drafts.length)&&approval.overlap!==signature){setGuidedTraining({kind:'overlap',rows:overlaps,drafts,signature});return;}
    }
    const discarded=plannerState.timerDraftOutcomes?.['training:'+String(previousId)]==='discarded';
    const timerLogId = timerEntry?.id || matching[0]?.id || (discarded&&timerChoice!=='none'||priorRow?.trainingLinkOnly&&!priorUnchanged?nid():previousId) || nid();
    const groupId = editing?.groupId || nid();
    const changes = changeTrainingSessionAttendees(allAgents, editing, destinations, activeAgentIds, {
      date, start, end, duration, timerLogId, groupId,timerChoice,
    });
    if (!changes.length) return;
    if (timerEntry && !onLinkTimer?.(date, timerLogId)) {setTrainingError('The measured timer is no longer available. Reopen this session before saving.');return;}
    changes.forEach((agent) => onUpdateAgent(agent));
    if (editing) removeSessionLogs(editing, timerLogId);
    if (!timerEntry) {
      if(timerChoice==='none')onRemoveTimerLog?.(timerLogId,date);
      else if(!(priorRow?.trainingLinkOnly&&priorUnchanged&&!matching.length)) onUpsertTimerLog?.(timerLogId, start, end, duration, date, selectedDef, matching[0],draftMode&&!matching.length,topic,groupId);
    }
    if (editing) clearEditor();
    else onClose();
  };
  return React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.7)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
    },
    React.createElement(
      'div',
      {
        role: 'dialog',
        'aria-modal': true,
        'aria-labelledby': 'dps-training-session-title',
        onKeyDown: (event) => { if (event.key === 'Escape') onClose(); },
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 10,
          padding: 22,
          width: 'min(520px,95vw)',
          maxHeight: '90vh',
          overflowY: 'auto',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          },
        },
        React.createElement(
          'div',
          { id: 'dps-training-session-title', style: { fontFamily: MO, fontSize: 13, color: C.te, fontWeight: 'bold' } },
          timerEntry ? 'Attach Training Time' : editingKey ? 'Edit Training Session' : 'Log Training Session'
        ),
        React.createElement(
          'button',
          {
            onClick: onClose,
            'aria-label': 'Close training session form',
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '3px 9px',
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              background: 'transparent',
              color: C.mu,
              cursor: 'pointer',
            },
          },
          '✕'
        )
      ),
      React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 4 } },
          'Training Topic'
        ),
        timerEntry && React.createElement(
          'p',
          { style: { color: C.mu, fontSize: 11, margin: '0 0 8px' } },
          fmtDur(duration) + ' is already on your Timer Log. Choose the topic and attendees to attach it.'
        ),
        React.createElement(
          'select',
          {
            value: topic,
            disabled: Boolean(editingKey),
            'aria-label': 'Training topic',
            onChange: function (e) {
              setTopic(e.target.value);
              setSelectedIds(new Set());
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.bg,
              color: C.tx,
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              padding: '5px 8px',
              width: '100%',
            },
          },
          React.createElement('option', { value: '' }, '— Select a topic —'),
          topic && !topics.includes(topic) && React.createElement('option', { value: topic }, topic),
          topics.map(function (t) {
            return React.createElement('option', { key: t, value: t }, t);
          })
        )
      ),
      !timerEntry && React.createElement('label',{style:{display:'block',marginBottom:12,color:C.mu,fontSize:11}},'Add time to timer',
        React.createElement('select',{'aria-label':'Add time to timer',value:timerChoice,onChange:e=>setTimerChoice(e.target.value),style:{display:'block',width:'100%',background:C.bg,color:C.tx,padding:6}},
          editing&&React.createElement('option',{value:'preserve'},'Keep existing category'),
          defs.filter(d=>!d.retiredDate||d.id===timerChoice).map(d=>React.createElement('option',{key:d.id,value:d.id},d.label)),
          defs.filter(d=>!d.retiredDate).map(d=>React.createElement('option',{key:'draft:'+d.id,value:'draft:'+d.id},'Draft - '+d.label)),
          React.createElement('option',{value:'none'},'Do not add to timer'))),
      !topic && !topics.length && React.createElement(
        'p',
        { style: { color: C.mu, fontSize: 11 } },
        'Create a department training record to log time for that topic.'
      ),
      topic &&
        React.createElement(
          'div',
          { style: { marginBottom: 12 } },
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 6 } },
            'Attendees'
          ),
          eligibleAgents.length === 0
            ? React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.rd } },
                'No agents have "' + topic + '" open.'
              )
            : React.createElement(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                eligibleAgents.map(function ({ agent }) {
                  var on = selectedIds.has(agent.id);
                  return React.createElement(
                    'button',
                    {
                      key: agent.id,
                      type: 'button',
                      'aria-pressed': on,
                      onClick: function () {
                        toggleAgent(agent.id);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : 'transparent',
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                      },
                    },
                    agent.name
                  );
                })
              )
        ),
      React.createElement(
        'div',
        { style: { display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' } },
        React.createElement(
          'div',
          { style: { flex: '1 1 120px' } },
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 4 } },
            'Date'
          ),
          React.createElement('input', {
            type: 'date',
            'aria-label': 'Training session date',
            value: date,
            readOnly: Boolean(timerEntry),
            onChange: function (e) {
              setDate(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.bg,
              color: C.tx,
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              padding: '5px 8px',
              width: '100%',
              boxSizing: 'border-box',
              colorScheme: 'dark',
            },
          })
        ),
        React.createElement(
          'div',
          { style: { flex: '1 1 90px' } },
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 4 } },
            'Start'
          ),
          React.createElement('input', {
            type: 'time',
            'aria-label': 'Training session start',
            value: start,
            readOnly: Boolean(timerEntry),
            onChange: function (e) {
              setStart(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.bg,
              color: C.tx,
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              padding: '5px 8px',
              width: '100%',
              boxSizing: 'border-box',
              colorScheme: 'dark',
            },
          })
        ),
        React.createElement(
          'div',
          { style: { flex: '1 1 90px' } },
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 4 } },
            'End'
          ),
          React.createElement('input', {
            type: 'time',
            'aria-label': 'Training session end',
            value: end,
            readOnly: Boolean(timerEntry),
            onChange: function (e) {
              setEnd(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.bg,
              color: C.tx,
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              padding: '5px 8px',
              width: '100%',
              boxSizing: 'border-box',
              colorScheme: 'dark',
            },
          })
        )
      ),
      trainingError&&React.createElement('p',{role:'alert',style:{color:C.yl,marginBottom:8}},trainingError),
      guidedTraining&&React.createElement(GuidedResolution,{title:({prior:'Keep the recorded training timer',remove:'Remove the training timer link?',linked:'Training session already exists',match:'Choose existing measured time',overlap:'Review overlapping training time'})[guidedTraining.kind],detail:({prior:'This training already has recorded time. Keep the recorded category or explicitly choose no timer; recorded time cannot silently become a draft.',remove:'Removing a training-owned timer can remove that recorded interval. A measured timer linked to training is preserved as an independent record.',linked:'This interval already belongs to a training session. Edit that session to add attendees, or return to the form and choose no additional timer for a separate trainee record.',match:'Choose which exact measured interval belongs to this training. No additional timer will be created.',overlap:'The following recorded or pending intervals overlap the proposed training. Keep a separate session only if it represents a distinct activity.'})[guidedTraining.kind],onClose:()=>setGuidedTraining(null)},
        guidedTraining.kind==='prior'&&React.createElement(Btn,{onClick:()=>{setTimerChoice(guidedTraining.prior||'none');setGuidedTraining(null);}},'Keep recorded timer'),
        guidedTraining.kind==='prior'&&React.createElement(Btn,{onClick:()=>{setTimerChoice('none');setGuidedTraining(null);}},'Choose no timer'),
        guidedTraining.kind==='remove'&&React.createElement(OBtn,{onClick:()=>{const signature=guidedTraining.signature;setGuidedTraining(null);handleSubmit({removePrior:signature});}},'Confirm removal & save'),
        guidedTraining.kind==='linked'&&guidedTraining.existing&&React.createElement(Btn,{onClick:()=>{const existing=guidedTraining.existing;setGuidedTraining(null);beginEdit(existing);}},'Open existing session (replace unsaved form)'),
        guidedTraining.kind==='linked'&&React.createElement(Btn,{onClick:()=>{setTimerChoice('none');setGuidedTraining(null);}},'Choose no additional timer'),
        ...((guidedTraining.rows||[]).map(r=>React.createElement('div',{key:r.id,style:{width:'100%',padding:8,background:C.ca}},r.type+' '+r.startTime+'–'+r.endTime+' ('+r.duration+' min) '+(r.notes||''),guidedTraining.kind==='match'&&React.createElement(Btn,{onClick:()=>{const signature=guidedTraining.signature;setGuidedTraining(null);handleSubmit({matchId:r.id,signature});}},'Link this measured session')))),
        ...((guidedTraining.drafts||[]).map(r=>React.createElement('div',{key:r.id,style:{width:'100%',color:C.yl,padding:8}},'Pending: '+r.type+' '+r.startTime+'–'+r.endTime+' '+(r.notes||'')))),
        guidedTraining.kind==='overlap'&&React.createElement(OBtn,{onClick:()=>{const overlap=guidedTraining.signature;setGuidedTraining(null);handleSubmit({overlap});}},'Keep distinct training session'),
        React.createElement(Btn,{onClick:()=>setGuidedTraining(null)},'Keep editing')),
      valid &&
        React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.te, marginBottom: 12 } },
          fmtDur(duration) + ' on your Timer Log · ' + fmtDur(duration) + ' per attendee (' + attendeeCount + ')'
        ),
      React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: history.length > 0 ? 18 : 0 } },
        React.createElement(
          'button',
          {
            onClick: () => handleSubmit(),
            disabled: !valid,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '7px 20px',
              border: '1px solid ' + C.te,
              borderRadius: 6,
              background: C.te + '22',
              color: C.te,
              cursor: valid ? 'pointer' : 'not-allowed',
              opacity: valid ? 1 : 0.4,
            },
          },
          timerEntry ? 'Attach to session' : 'Save session'
        ),
        editingKey
          ? React.createElement(
              'button',
              {
                onClick: clearEditor,
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 14px',
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  background: 'transparent',
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              'Cancel Edit'
            )
          : React.createElement(
              'button',
              {
                onClick: onClose,
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 14px',
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  background: 'transparent',
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              timerEntry ? 'Keep timer entry only' : 'Cancel'
            )
      ),
      history.length > 0 &&
        React.createElement(
          'div',
          { style: { borderTop: '1px solid ' + C.bo, paddingTop: 14 } },
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8, letterSpacing: 1 } },
            'SESSIONS — ' + date
          ),
          history.map(function (session) {
            var isEditing = editingKey === session.key;
            return React.createElement(
              'div',
              {
                key: session.key,
                style: {
                  background: isEditing ? C.te + '11' : C.ca,
                  border: '1px solid ' + (isEditing ? C.te : C.bo),
                  borderRadius: 6,
                  padding: '8px 10px',
                  marginBottom: 6,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                },
              },
              React.createElement(
                'div',
                { style: { flex: 1, minWidth: 0 } },
                React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.te,
                      fontWeight: 'bold',
                      marginBottom: 2,
                    },
                  },
                  session.topic
                ),
                React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.tx } },
                  session.start && session.end
                    ? fmtTime(session.start) + ' → ' + fmtTime(session.end) + ' (' +
                      fmtDur(trainingSessionMinutes(session)) + ')'
                    : 'Time incomplete'
                ),
                React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
                  session.entries.filter(({ agentId }) => activeAgentIds.has(agentId))
                    .map(({ agentName }) => agentName).join(', '),
                  session.entries.some(({ agentId }) => !activeAgentIds.has(agentId)) &&
                    ' · ' + new Set(session.entries.filter(({ agentId }) => !activeAgentIds.has(agentId)).map(({ agentId }) => agentId)).size +
                    ' other attendees'
                )
              ),
              React.createElement(
                'button',
                {
                  onClick: function () {
                    beginEdit(session);
                  },
                  disabled: !!editingKey && !isEditing,
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 8px',
                    border: '1px solid ' + C.yl + '66',
                    borderRadius: 4,
                    background: C.yl + '11',
                    color: C.yl,
                    cursor: 'pointer',
                    flexShrink: 0,
                    opacity: !!editingKey && !isEditing ? 0.4 : 1,
                  },
                },
                '✎ Edit'
              ),
              React.createElement(
                'button',
                {
                  onClick: function () {
                    handleDelete(session);
                  },
                  disabled: !!editingKey,
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 8px',
                    border: '1px solid ' + C.rd + '66',
                    borderRadius: 4,
                    background: C.rd + '11',
                    color: C.rd,
                    cursor: 'pointer',
                    flexShrink: 0,
                    opacity: editingKey ? 0.4 : 1,
                  },
                },
                '✕ Delete'
              )
            );
          })
        )
    )
  );
}

// ── DeptTrainingTab ───────────────────────────────────────────────────────────
