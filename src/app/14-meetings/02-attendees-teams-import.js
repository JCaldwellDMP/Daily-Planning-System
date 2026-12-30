/**
 * toLocalDT — format a Date/ISO string as a local-time 'YYYY-MM-DDTHH:mm'
 * string for datetime-local inputs. toISOString() returns UTC, which was
 * silently shifting displayed/saved meeting times by the local UTC offset
 * (5 hours for the operator’s Central timezone) — this is the fix for that bug.
 * @param {Date|string} d - Date object or ISO string.
 */
const toLocalDT = (d) => {
  var dt = d instanceof Date ? d : new Date(d);
  var pad = (n) => String(n).padStart(2, '0');
  return (
    dt.getFullYear() +
    '-' +
    pad(dt.getMonth() + 1) +
    '-' +
    pad(dt.getDate()) +
    'T' +
    pad(dt.getHours()) +
    ':' +
    pad(dt.getMinutes())
  );
};
/**
 * AttendeeTagInput — type a name and press Enter to add it as an individual
 * chip; click a chip's × to remove it. Backing value is a string array.
 * @param {string[]} names - Current attendee names.
 * @param {Function} onChange - Called with the updated names array.
 */
function AttendeeTagInput({ names, onChange, listId = 'dps-owner-options', showTags = true }) {
  const [inp, setInp] = useState('');
  const add = () => {
    var v = inp.trim();
    if (!v) return;
    if (!names.includes(v)) onChange([...names, v]);
    setInp('');
  };
  const remove = (i) => onChange(names.filter((_, idx) => idx !== i));
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    showTags && names.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 } },
        names.map((n, i) =>
          /*#__PURE__*/ React.createElement(
            'span',
            {
              key: i,
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.tx,
                background: C.su,
                border: '1px solid ' + C.bo,
                borderRadius: 10,
                padding: '2px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              },
            },
            n,
            /*#__PURE__*/ React.createElement(
              'span',
              {
                onClick: () => remove(i),
                style: { cursor: 'pointer', color: C.mu, fontSize: 11, lineHeight: 1 },
              },
              '\xD7'
            )
          )
        )
      ),
    /*#__PURE__*/ React.createElement('input', {
      value: inp,
      onChange: (e) => setInp(e.target.value),
      placeholder: 'Type a name, press Enter\u2026',
      list: listId,
      onKeyDown: (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          add();
        }
      },
      onBlur: add,
      style: {
        fontFamily: MO,
        fontSize: 11,
        color: C.tx,
        background: C.su,
        border: '1px solid ' + C.bo,
        borderRadius: 4,
        padding: '4px 7px',
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
      },
    })
  );
}
/** normAttendees — normalize a meeting's attendees field to an array, for backward compatibility with pre-fix records saved as a single comma string. */
const normAttendees =
  (a) =>
    Array.isArray(a)
      ? a
      : a
        ? String(a)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

const EMPTY_ATTENDEE_SELECTION = { teamIds: [], individuals: [], excluded: [] };
const attendeeNameKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const STANDUP_TYPE = 'Stand-up';

/** Resolves roster members and guests from the selected teams for a new or upcoming meeting. */
function resolveMeetingAttendees(selection, teams, roster) {
  const { teamIds = [], individuals = [], excluded = [] } = selection || {};
  const selectedTeams = teams.filter((team) => teamIds.includes(team.id));
  const memberIds = new Set(selectedTeams.flatMap((team) => team.memberIds.map(String)));
  const rosterNames = roster.filter((agent) => memberIds.has(String(agent.id))).map((agent) => agent.name);
  const guestNames = selectedTeams.flatMap((team) => team.guestNames || []);
  const excludedNames = new Set(excluded);
  const attendees = new Map();
  for (const name of [...rosterNames, ...guestNames, ...individuals]) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const key = attendeeNameKey(name);
    if (!excludedNames.has(key) && !attendees.has(key)) attendees.set(key, name.trim());
  }
  return [...attendees.values()];
}

function MeetingAttendeePicker({ teams, roster, selection = EMPTY_ATTENDEE_SELECTION, onChange }) {
  const rosterListId = React.useId();
  const attendees = resolveMeetingAttendees(selection, teams, roster);
  const { teamIds = [], individuals = [], excluded = [] } = selection;
  return React.createElement(
    'fieldset', { style: { margin: '0 0 10px', border: '1px solid ' + C.bo, borderRadius: 6, padding: 8, minWidth: 0 } },
    React.createElement('legend', null, 'Attendees'),
    teams.length > 0 && React.createElement('div', { style: { display: 'flex', gap: '5px 12px', flexWrap: 'wrap', marginBottom: 8 } },
      teams.map((team) => React.createElement('label', { key: team.id },
        React.createElement('input', {
          type: 'checkbox', checked: teamIds.includes(team.id),
          onChange: (event) => onChange({ ...selection, teamIds: event.target.checked
            ? [...teamIds, team.id] : teamIds.filter((id) => id !== team.id) }),
        }), team.name))),
    React.createElement('datalist', { id: rosterListId },
      [...new Set(roster.map((agent) => agent.name))].map((name) => React.createElement('option', { key: name, value: name }))),
    React.createElement(AttendeeTagInput, {
      names: individuals, listId: rosterListId, showTags: false,
      onChange: (names) => {
        const added = new Set(names.filter((name) => !individuals.includes(name)).map(attendeeNameKey));
        onChange({ ...selection, individuals: names, excluded: excluded.filter((name) => !added.has(name)) });
      },
    }),
    attendees.length > 0 && React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 } },
      attendees.map((name) => React.createElement('button', {
        key: attendeeNameKey(name), type: 'button', style: snapshotButtonStyle,
        'aria-label': 'Remove ' + name + ' from attendees',
        onClick: () => onChange({ ...selection, excluded: [...excluded, attendeeNameKey(name)],
          individuals: individuals.filter((item) => attendeeNameKey(item) !== attendeeNameKey(name)) }),
      }, name + ' ×'))),
    excluded.length > 0 && React.createElement('button', {
      type: 'button', onClick: () => onChange({ ...selection, excluded: [] }), style: snapshotButtonStyle,
    }, 'Restore removed team attendees')
  );
}

function appendTeamGuest(names, input) {
  const name = input.trim();
  if (!name || names.some((existing) => attendeeNameKey(existing) === attendeeNameKey(name))) return names;
  return [...names, name];
}

function MeetingTeamsEditor({ teams, roster, onChange, onClose }) {
  const [draft, setDraft] = useState(null);
  const [guestInput, setGuestInput] = useState('');
  const name = draft?.name.trim() || '';
  const guestNames = draft?.guestNames || [];
  const duplicateName = teams.some((team) => team.id !== draft?.id && attendeeNameKey(team.name) === attendeeNameKey(name));
  const editTeam = (team) => {
    setDraft(team);
    setGuestInput('');
  };
  const addGuest = () => {
    setDraft({ ...draft, guestNames: appendTeamGuest(guestNames, guestInput) });
    setGuestInput('');
  };
  return React.createElement(
    Modal, { onClose, width: 550 },
    React.createElement('section', { role: 'dialog', 'aria-label': 'Manage meeting teams', style: { padding: 16 } },
      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' } },
        React.createElement('h2', { style: { margin: '0 0 8px', fontSize: 17 } }, 'Manage Teams'),
        React.createElement('button', { type: 'button', onClick: onClose, style: snapshotButtonStyle }, 'Close')),
      React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' } },
        teams.map((team) => React.createElement('button', {
          key: team.id, type: 'button', style: snapshotButtonStyle, onClick: () => editTeam(team),
        }, team.name)),
        React.createElement('button', { type: 'button', style: snapshotButtonStyle,
          onClick: () => editTeam({ id: nid(), name: '', memberIds: [] }) }, 'New Team')),
      draft && React.createElement('form', { onSubmit: (event) => {
        event.preventDefault();
        if (!name || duplicateName) return;
        const team = { ...draft, name, guestNames: appendTeamGuest(guestNames, guestInput) };
        onChange((current) => current.some((item) => item.id === team.id)
          ? current.map((item) => item.id === team.id ? team : item) : [...current, team]);
        editTeam(null);
      } },
        React.createElement('input', { 'aria-label': 'Team name', placeholder: 'Team name', value: draft.name,
          onChange: (event) => setDraft({ ...draft, name: event.target.value }),
          style: { ...snapshotButtonStyle, width: '100%', boxSizing: 'border-box', cursor: 'text' } }),
        duplicateName && React.createElement('p', { role: 'status', style: { color: C.yl } }, 'A team already has that name.'),
        React.createElement('div', { style: { display: 'grid', gap: 4, maxHeight: '35vh', overflowY: 'auto', margin: '10px 0' } },
          roster.map((agent) => {
            const id = String(agent.id);
            const selected = draft.memberIds.map(String).includes(id);
            return React.createElement('label', { key: id },
              React.createElement('input', { type: 'checkbox', checked: selected,
                onChange: () => setDraft({ ...draft, memberIds: selected
                  ? draft.memberIds.filter((item) => String(item) !== id) : [...draft.memberIds, id] }) }),
              agent.name);
          })),
        React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 } },
          guestNames.map((guest) => React.createElement('button', {
            key: attendeeNameKey(guest), type: 'button', style: snapshotButtonStyle,
            'aria-label': 'Remove ' + guest + ' from team',
            onClick: () => setDraft({ ...draft, guestNames: guestNames.filter((item) => item !== guest) }),
          }, guest + ' ×'))),
        React.createElement('div', { style: { display: 'flex', gap: 6, marginBottom: 10 } },
          React.createElement('input', {
            'aria-label': 'Name outside the roster', placeholder: 'Name outside the roster',
            value: guestInput, onChange: (event) => setGuestInput(event.target.value),
            onKeyDown: (event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              addGuest();
            },
            style: { ...snapshotButtonStyle, flex: 1, minWidth: 0, cursor: 'text' },
          }),
          React.createElement('button', { type: 'button', style: snapshotButtonStyle,
            onClick: addGuest, disabled: !guestInput.trim() }, 'Add Guest')),
        React.createElement('div', { style: { display: 'flex', gap: 6 } },
          React.createElement('button', { type: 'submit', style: snapshotButtonStyle, disabled: !name || duplicateName }, 'Save Team'),
          teams.some((team) => team.id === draft.id) && React.createElement('button', {
            type: 'button', style: snapshotButtonStyle, onClick: () => {
              if (window.confirm('Delete team "' + draft.name + '"?')) {
                onChange((current) => current.filter((team) => team.id !== draft.id));
                editTeam(null);
              }
            },
          }, 'Delete Team'))))
  );
}

/** Gives legacy, manually created and recurring stand-ups the same label. */
function isStandupType(type) {
  return typeof type === 'string' && /^stand[ -]?up$/i.test(type.trim());
}

function StandupBadge() {
  return React.createElement('span', {
    style: { color: C.te, background: C.te + '15', border: '1px solid ' + C.te + '55',
      borderRadius: 4, padding: '2px 6px', fontSize: 10, whiteSpace: 'nowrap' },
  }, STANDUP_TYPE);
}
/**
 * MeetingsTab — Standup & Meetings log. Master-detail layout: meetings list
 * (sorted newest-first) on the left, selected meeting's topics/action items
 * on the right using the same accordion pattern as Personal Projects.
 * @param {Object[]} meetings - Array of meeting objects.
 * @param {Function} setMeetings - State setter for meetings array.
 * @param {string[]} meetingTypes - Editable predefined meeting type list.
 * @param {Function} setMeetingTypes - State setter for meeting types list.
 * @param {Object[]} agents - Agent roster (for owner autocomplete).
 * @param {Function} setSd - DPS state setter (used for day-level task injection).
 */
/** Read-only dated options, with durable group and linked task identities. */
function meetingTodoImportOptions(state,date,today) {
  if (!isPlannerDate(date)) return [];
  const tasks=plannerTasksForDate(state,date);
  const groups=plannerTaskGroupsForDate(state,date,today);
  const grouped=new Set(groups.map(g=>g.id));
  const done=new Set((state['done-'+date]||[]).map(String));
  const queue=state['deferred-'+date]||{};
  const active=new Map(tasks.filter(t=>t.subtaskId&&!t.backlogArchived&&!t.subtaskMovedTo&&!Object.hasOwn(queue,t.id)&&!done.has(String(t.id))).map(t=>[t.subtaskId,t]));
  const links=plannerTaskLinkIndex(Object.entries(state).filter(([k,v])=>k.startsWith('tasks-')&&Array.isArray(v)));
  const options=[];
  for(const group of groups) {
    const groupKey='group:'+group.id;
    const children=group.members.map(m=>{
      const view=todoGroupMemberView(m,active);
      return {key:'subtask:'+m.item.subtaskId,item:view==='completed'?(m.completion?.item||m.item):view==='active'?active.get(m.item.subtaskId):m.item,done:m.completed,status:view};
    });
    options.push({key:groupKey,topicKey:groupKey,parent:group.parent,children,label:'Master: '+group.parent.text+' ('+children.length+')'});
    for(const child of children) options.push({key:child.key,topicKey:groupKey,parent:group.parent,children:[child],label:'  ↳ '+group.parent.text+' / '+child.item.text+(child.status==='active'?'':' · '+child.status)});
  }
  for(const item of [...tasks].sort((a,b)=>Number(!!a.subtaskMovedTo)-Number(!!b.subtaskMovedTo))) {
    if(item.isMainTask||grouped.has(item.taskGroupId)||item.backlogArchived)continue;
    const key='task:'+([...plannerIdentityKeys(links,date,item)].sort()[0]);
    if(options.some(o=>o.key===key))continue;
    options.push({key,topicKey:key,parent:item,children:null,done:done.has(String(item.id)),label:item.text+(done.has(String(item.id))?' · completed':item.subtaskMovedTo||Object.hasOwn(queue,item.id)?' · deferred':'')});
  }
  return options;
}

/** Copy agenda data without altering original To-Do records or overwriting edited meeting notes. */
function importPlannerTaskToMeeting(meeting,option) {
  if (!option || !option.parent || !option.topicKey) return meeting;
  const topics=meeting.topics||[];
  const existing=topics.find(t=>t.plannerSourceKey===option.topicKey);
  if(existing?.plannerSyncGroup)return meeting;
  const details=item=>({
    ...(typeof item.notes==='string'&&{notes:item.notes}),
    ...(isPlannerDate(item.dueDate)&&{dueDate:item.dueDate}),
    ...(Object.hasOwn(priOrder,item.priority)&&{priority:item.priority}),
    ...(plannerTaskWebUrl(item.webUrl)&&{webUrl:plannerTaskWebUrl(item.webUrl)}),
  });
  const imported=new Set(topics.flatMap(t=>(t.actionItems||[]).map(a=>a.plannerSourceKey)));
  const additions=(option.children||[]).filter(c=>!imported.has(c.key)).map(c=>({
    id:nid(),text:c.item.text,owner:'',done:!!c.done,...details(c.item),plannerSourceKey:c.key,
  }));
  if(existing) {
    if(!additions.length)return meeting;
    return {...meeting,topics:topics.map(t=>t===existing?{...t,actionItems:[...(t.actionItems||[]),...additions],resolved:!!t.resolved&&additions.every(a=>a.done)}:t)};
  }
  const topic={id:nid(),title:option.parent.text,notes:'',...details(option.parent),resolved:option.children===null?!!option.done:!!(additions.length&&additions.every(a=>a.done)),plannerSourceKey:option.topicKey,actionItems:additions};
  return {...meeting,topics:[...topics,topic]};
}


/** A linked topic stores the durable group reference, not another authoritative task list. */
function linkPlannerMasterToMeeting(meeting,option){
 if(!option?.key?.startsWith('group:')||!option.parent?.taskGroupId)return meeting;
 const group=option.parent.taskGroupId,topics=meeting.topics||[];
 if(topics.some(t=>t.plannerSyncGroup===group))return meeting;
 // Preserve an existing imported topic and its locally edited notes/action snapshots.
 const existing=topics.find(t=>t.plannerSourceKey===option.key);
 if(existing)return {...meeting,topics:topics.map(t=>t===existing?{...t,plannerSyncGroup:group}:t)};
 return {...meeting,topics:[...topics,{id:nid(),title:option.parent.text,notes:'',actionItems:[],plannerSourceKey:option.key,plannerSyncGroup:group}]};
}
function linkedMeetingMaster(state,topic,today){
 if(!topic.plannerSyncGroup)return null;
 const header=plannerMasterHeaders(state).get(topic.plannerSyncGroup);
 return header?plannerTaskGroupsForDate(state,header.day,today).find(g=>g.id===topic.plannerSyncGroup)||null:null;
}
function projectLinkedMeetingTopic(state,topic,today){
 const group=linkedMeetingMaster(state,topic,today);
 if(!group)return topic;
 const actionItems=group.members.filter(m=>m.completed||!m.item.backlogArchived).map(m=>{
   const row=m.completion||m, item=row.item;
   return {...item,id:item.subtaskId,done:m.completed,plannerLinked:true,
     plannerSourceKey:'subtask:'+item.subtaskId,plannerTaskDate:row.day,plannerTaskId:item.id};
 });
 const {text,priority,dueDate,webUrl}=group.parent;
 return {...topic,title:text,priority,dueDate,webUrl,actionItems,resolved:actionItems.length>0&&actionItems.every(a=>a.done),plannerLinked:true};
}
/** Only changes made in the linked view are written; unrelated dated rows are untouched. */
function updateLinkedMeetingMaster(state,topic,changes,date,today){
 const group=linkedMeetingMaster(state,topic,today);if(!group)return state;
 let next=state;
 const previous=projectLinkedMeetingTopic(state,topic,today);
 const write=(day,id,field,value)=>{
   if(field==='text')next=renamePlannerTask(next,day,id,value);
   else if(field==='dueDate')next=setPlannerTaskDueDate(next,day,id,value||'');
   else if(field==='webUrl')next=setPlannerTaskWebUrl(next,day,id,value||'');
   else next=setLinkedPlannerTaskField(next,day,id,field,value??null);
 };
 if(typeof changes.title==='string'&&changes.title.trim()&&changes.title!==previous.title)write(group.parentDay,group.parent.id,'text',changes.title.trim());
 for(const field of ['priority','dueDate','webUrl'])if(Object.hasOwn(changes,field)&&changes[field]!==previous[field])write(group.parentDay,group.parent.id,field,changes[field]);
 if(!Array.isArray(changes.actionItems))return next;
 const existing=new Map(previous.actionItems.map(a=>[a.id,a]));
 for(const action of changes.actionItems){
   const old=existing.get(action.id);
   if(!old){
     // Only the explicit Add action generates an unlinked ID. Never recreate a removed source.
     if(action.plannerLinked||!action.text?.trim())continue;
     const target=isPlannerDate(date)&&date>=today?date:today;
     next=assignPlannerSubtasks(next,target,group.parentDay,group.parent.id,[{newChild:{id:action.id,text:action.text.trim(),priority:null,source:'dump'},subtaskId:action.id}],group.id);
     continue;
   }
   const day=old.plannerTaskDate,id=old.plannerTaskId;
   for(const field of ['text','notes','priority','dueDate','webUrl','owner'])if(Object.hasOwn(action,field)&&action[field]!==old[field])write(day,id,field,action[field]);
   if(Boolean(action.done)!==old.done){
     const key='done-'+day,done=(next[key]||[]).map(String);
     next={...next,[key]:action.done?[...new Set([...done,String(id)])]:done.filter(x=>x!==String(id))};
     if(!action.done){
       const taskKey='tasks-'+day;
       next={...next,[taskKey]:(next[taskKey]||[]).map(t=>{if(String(t.id)!==String(id))return t;const {completedOn,...open}=t;return open;})};
     }else next=removeCompletedCarryovers(next);
   }
 }
 return next;
}


