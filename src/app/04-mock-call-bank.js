// ── Section 05: Mock Call Bank ──
// Stores reusable scenarios and pathways. Import helpers turn pasted bank text into records used by the
// mock-call library and training tracker.

const PERSONA_LIBRARY = [
  { code: 'P1', name: 'Open Book' },
  { code: 'P2', name: 'Minimalist' },
  { code: 'P3', name: 'New to DMP' },
  { code: 'P4', name: 'Confident but Wrong' },
  { code: 'P5', name: 'Experienced & Methodical' },
  { code: 'P6', name: 'Shortcut Seeker' },
  { code: 'P7', name: 'Information Overload' },
  { code: 'P8', name: 'Limited Capability' },
  { code: 'P9', name: 'Parts/DOA Focused' },
  { code: 'P10', name: 'Previous-Advice Anchored' },
];
const DIFFICULTY_COLORS = {
  'Basic': '#22c55e',
  'Intermediate': '#eab308',
  'Advanced': '#f97316',
  'Write-Off': '#ef4444',
}; // Locked internal-pathway <-> seasoned-agent-route mapping, per the Phase 2 Mock Calls
// caller guide (Route A-I). Route letters are intentionally scrambled relative to
// difficulty level so a seasoned agent can't infer a trainee's level from the route
// letter alone -- this mapping is for the operator’s own tracking only, never shown to callers.
const PATHWAY_ROUTE_MAP = {
  'Developing-A': 'Route A',
  'Developing-B': 'Route D',
  'Developing-C': 'Route G',
  'Typical-A': 'Route E',
  'Typical-B': 'Route B',
  'Typical-C': 'Route H',
  'Strong-A': 'Route F',
  'Strong-B': 'Route I',
  'Strong-C': 'Route C',
};
const routeForPathway = (pw) => (pw && PATHWAY_ROUTE_MAP[pw.level + '-' + pw.variant]) || null; // New standard pathway set (Nov 20, 2026). Keyed by level+variant via PATHWAY_ROUTE_MAP
// (Developing A/B/C = Routes A/D/G, Typical A/B/C = Routes E/B/H, Strong A/B/C = Routes F/I/C).
// Every route ends 29 -> 30; #28 is optional and not included.
const STANDARD_PATHWAYS = [
  { level: 'Developing', variant: 'A', callIds: [3, 1, 5, 2, 9, 13, 15, 19, 6, 21, 23, 24, 29, 30] },
  { level: 'Developing', variant: 'B', callIds: [2, 10, 4, 3, 8, 16, 13, 18, 21, 23, 25, 26, 29, 30] },
  { level: 'Developing', variant: 'C', callIds: [1, 6, 3, 5, 7, 10, 13, 15, 17, 19, 21, 23, 22, 29, 30] },
  { level: 'Typical', variant: 'A', callIds: [3, 5, 1, 9, 19, 15, 13, 21, 24, 27, 29, 30] },
  { level: 'Typical', variant: 'B', callIds: [2, 10, 6, 3, 8, 16, 13, 21, 23, 25, 29, 30] },
  { level: 'Typical', variant: 'C', callIds: [1, 4, 3, 7, 11, 17, 13, 20, 21, 26, 29, 30] },
  { level: 'Strong', variant: 'A', callIds: [3, 7, 13, 20, 16, 21, 24, 23, 27, 29, 30] },
  { level: 'Strong', variant: 'B', callIds: [6, 3, 11, 13, 18, 4, 21, 25, 26, 29, 30] },
  { level: 'Strong', variant: 'C', callIds: [10, 3, 13, 19, 15, 22, 21, 24, 29, 30] },
]; // Merge the standard set into existing pathways: matching level+variant keeps its id (so hires
// linked to it stay linked) and gets the new callIds; missing ones are created; others untouched.
const mergeStandardPathways = function (existing) {
  var out = (existing || []).map(function (p) {
    return p;
  });
  STANDARD_PATHWAYS.forEach(function (sp) {
    var i = out.findIndex(function (p) {
      return p.level === sp.level && p.variant === sp.variant;
    });
    if (i >= 0) out[i] = Object.assign({}, out[i], { callIds: sp.callIds.slice() });
    else
      out.push({
        id: nid(),
        level: sp.level,
        variant: sp.variant,
        callIds: sp.callIds.slice(),
        active: true,
      });
  });
  return out;
};
const loadPathways = function () {
  try {
    var s = store.getItem('dps-mock-pathways');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return [];
};
const savePathways = function (p) {
  try {
    store.setItem('dps-mock-pathways', JSON.stringify(p));
  } catch (e) {}
};
const loadBankMeta = function () {
  try {
    var s = store.getItem('dps-mock-bank-meta');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return null;
};
const saveBankMeta = function (m) {
  try {
    store.setItem('dps-mock-bank-meta', JSON.stringify(m));
  } catch (e) {}
};

// ── Timer definitions (v33.6.0) ────────────────────────────────────────────────
// The timer bar is driven by this list. Built-ins keep their original storage keys
// (awayMs-<date>, trainMs-<date>, watchMs-<date>, pullMs-<date>) and log type strings, so
// every existing day, log and total keeps working. Retiring a timer only stamps retiredDate:
// nothing is ever deleted, and past days keep showing it. Custom timers use key = id.
const DEFAULT_TIMER_DEFS = [
  {
    id: 'away',
    key: 'away',
    label: 'Away',
    barLabel: 'Away',
    logType: 'Away',
    color: 'rd',
    addedDate: null,
    retiredDate: null,
  },
  {
    id: 'training',
    key: 'train',
    label: 'Training',
    barLabel: 'Training',
    logType: 'Training',
    color: 'pu',
    addedDate: null,
    retiredDate: null,
  },
  {
    id: 'watching',
    key: 'watch',
    label: 'Watching',
    barLabel: 'Watching',
    logType: 'Watching',
    color: 'bl',
    addedDate: null,
    retiredDate: null,
  },
  {
    id: 'pull',
    key: 'pull',
    label: 'Pull Calls',
    barLabel: 'Pull',
    logType: 'Pull Calls',
    color: 'yl',
    addedDate: null,
    retiredDate: null,
  },
];
const TIMER_COLOR_PRESETS = [
  ['Red', C.rd], ['Orange', C.or], ['Yellow', C.yl], ['Green', C.gr],
  ['Teal', C.te], ['Blue', C.bl], ['Purple', C.pu], ['Gray', C.mu],
  ['Rose', '#EC4899'], ['Lavender', '#C084FC'], ['Cyan', '#06B6D4'], ['Slate', '#94A3B8'],
];

// Stable role keys permit future labels to change without changing saved timer identity.
const TIMER_ROLES = [
 ['away','Away','Away','#EF4444','Breaks, lunch and personal time.'],
 ['newHire','New-Hire Training','New Hire','#A855F7','Active onboarding classroom and at-desk training, mock and buddy calls, and assessments.'],
 ['live','Live Training','Live Training','#C084FC','Active employee training across departments, excluding onboarding.','Queue Training'],
 ['development','Training Development','Training Dev','#3B82F6','Research, evaluation, design and improvement of training programs, materials and processes.'],
 ['coaching','Performance Evaluation & Coaching','Eval/Coaching','#F97316','Individual performance observations, audits, evaluations and coaching.','Call Audit/Coaching'],
 ['tsSupport','TS Support','TS Support','#22C55E','Operational Technical Support assistance.'],
 ['meetings','Meetings','Meetings','#EAB308','Work-related meetings and collaboration.'],
 ['professional','Professional Development','Prof. Dev','#06B6D4','Own learning, cross-training, shadowing and professional development.'],
 ['admin','Administration','Admin','#94A3B8','Routine coordination, planning, communications and records.'],
 ['special','Special Projects','Special Projects','#EC4899','Special assignments, tools, and initiatives outside other categories.']
];
// Explicit aliases from the approved personalized timer lineup. Punctuation/spacing is
// normalized only for these names; arbitrary custom timers are never fuzzy-matched.
function timerRoleName(name) {
 return typeof name==='string'?name.toLowerCase().replace(/[^a-z0-9]/g,''):'';
}
function applyTimerRoles(defs, date) {
 const next=defs.map(d=>({...d}));
 for(const [role,label,short,color,description,alias] of TIMER_ROLES) {
   const id='role-'+role;
   const aliases=[label,alias].filter(Boolean);
   if(role==='coaching')aliases.push('Perf. Eval & Coaching','Perf Eval Coaching','Performance Eval & Coaching','Eval/Coaching','Performance Evaluation and Coaching');
   if(role==='professional')aliases.push('Prof. Dev.','Prof Dev','Professional Dev','Prof. Development');
   const accepted=new Set(aliases.map(timerRoleName));
   const generated=next.find(d=>d.id===id&&d.role===role);
   const possible=next.filter(d=>d.id!==id&&(!d.role||d.role===role)&&(!d.retiredDate||d.retiredDate>date)&&
     [d.label,d.barLabel,d.logType].some(n=>accepted.has(timerRoleName(n))));
   // Only consolidate a reserved, generated duplicate into a uniquely identified pre-existing timer.
   const original=possible.length===1?possible[0]:null;
   if(original&&(role==='coaching'||role==='professional')){
     original.role=role;
     if(original.description==null)original.description=description;
     if(alias&&original.label===alias){original.label=label;original.barLabel=short;}
     const source=generated||{id,key:id,role,label,barLabel:short,logType:label,color,description,addedDate:date,retiredDate:null};
     if(!next.some(d=>d.id===id&&d!==generated)){
       const old=original.mergedSources||[];
       if(!old.some(d=>d.id===id))original.mergedSources=[...old,{...source}];
       if(generated){
         if(generated.defaultTraining&&!original.defaultTraining)original.defaultTraining=true;
         next.splice(next.indexOf(generated),1);
       }
     }
     continue;
   }
   if(next.some(d=>d.role===role))continue;
   const match=original||next.find(d=>!d.role&&[label,alias].filter(Boolean).some(n=>n===d.label));
   if(match){match.role=role;if(alias&&match.label===alias){match.label=label;match.barLabel=short;}if(match.description==null)match.description=description;continue;}
   if(next.some(d=>d.id===id||d.logType===label))continue;
   next.push({id,key:id,role,label,barLabel:short,logType:label,color,description,addedDate:date,retiredDate:null});
 }
 return next;
}
function timerAliasPairs(defs){
 return defs.flatMap(target=>(target.mergedSources||[]).filter(source=>source.id!==target.id&&source.key!==target.key).map(source=>({source,target})));
}
function reconcileTimerAliasRows(rows,defs){
 if(!Array.isArray(rows))return rows;
 const pairs=timerAliasPairs(defs);
 if(!pairs.length)return rows;
 let changed=false;
 const next=rows.map(row=>{
   const pair=pairs.find(({source,target})=>row.timerId===source.id||(!row.timerId&&row.type===source.logType&&source.logType!==target.logType&&!defs.some(d=>d.id!==target.id&&d.logType===source.logType)));
   if(!pair)return row;
   changed=true;
   return {...row,timerId:pair.target.id,type:pair.target.logType,mergedFromTimerId:row.mergedFromTimerId||pair.source.id,mergedFromLogType:row.mergedFromLogType||row.type};
 });
 return changed?next:rows;
}
function reconcileTimerAliasState(state,defs,now=Date.now()){
 let next=state;
 const write=(key,value)=>{if(next[key]===value)return;if(next===state)next={...state};next[key]=value;};
 const remove=key=>{if(!Object.hasOwn(next,key))return;if(next===state)next={...state};delete next[key];};
 for(const {source,target} of timerAliasPairs(defs)){
   const fields=['Run','Ms','Start','Anchor','Definition','Association'];
   const dates=new Set();
   for(const key of Object.keys(next))for(const field of fields){
     const prefix=source.key+field+'-';if(key.startsWith(prefix)&&/^\d{4}-\d{2}-\d{2}$/.test(key.slice(prefix.length)))dates.add(key.slice(prefix.length));
   }
   for(const date of dates){
     const old=field=>source.key+field+'-'+date, cur=field=>target.key+field+'-'+date;
     if(next[old('Run')]===true&&next[cur('Run')]===true){
       // In an unexpected old state with two active timers, record the duplicate independently
       // instead of silently discarding its elapsed time.
       if(plannerTimerIsRunning(next,date,source.key,now))next=togglePlannerTimer(next,date,source,now,'merged-'+source.id+'-'+date+'-'+now,[]).state;
       else continue;
     }
     const oldMs=Number(next[old('Ms')]),curMs=Number(next[cur('Ms')]);
     if(Number.isFinite(oldMs)&&oldMs>0)write(cur('Ms'),(Number.isFinite(curMs)?curMs:0)+oldMs);
     if(next[old('Run')]===true){
       for(const field of ['Run','Start','Anchor','Association'])if(Object.hasOwn(next,old(field)))write(cur(field),next[old(field)]);
       write(cur('Definition'),{id:target.id,logType:target.logType,label:target.label});
     }
     for(const field of fields)remove(old(field));
   }
 }
 for(const [key,rows] of Object.entries(next)){
   if(!key.startsWith('timerLogs-')||!Array.isArray(rows))continue;
   write(key,reconcileTimerAliasRows(rows,defs));
 }
 return next;
}
function reconcileTimerAliasSummaries(summaries,defs){
 const pairs=timerAliasPairs(defs);if(!pairs.length)return summaries;
 const builtin={away:'away',training:'training',watching:'watching',pull:'pulling'};
 let next=summaries;
 for(const [date,original] of Object.entries(summaries||{})){
   let sum=original;
   for(const {source,target} of pairs){
     const old=sum.timerTotals?.custom?.[source.id];
     if(old){
       const custom={...sum.timerTotals.custom},totals={...sum.timerTotals,custom};delete custom[source.id];
       const ms=Number(old.ms)||0;
       if(builtin[target.id])totals[builtin[target.id]]=(Number(totals[builtin[target.id]])||0)+ms;
       else custom[target.id]={...custom[target.id],label:target.label,color:target.color,ms:(Number(custom[target.id]?.ms)||0)+ms};
       sum={...sum,timerTotals:totals,mergedTimerTotals:{...sum.mergedTimerTotals,[source.id]:old}};
     }
     const snapshot=sum.snapshot;
     if(snapshot?.timerValues&&Object.hasOwn(snapshot.timerValues,source.key)){
       const values={...snapshot.timerValues};
       values[target.key]=(Number(values[target.key])||0)+(Number(values[source.key])||0);delete values[source.key];
       sum={...sum,snapshot:{...snapshot,timerValues:values}};
     }
   }
   if(Array.isArray(sum.snapshot?.timerLogs)){
     const logs=reconcileTimerAliasRows(sum.snapshot.timerLogs,defs);
     if(logs!==sum.snapshot.timerLogs)sum={...sum,snapshot:{...sum.snapshot,timerLogs:logs}};
   }
   if(sum!==original){if(next===summaries)next={...summaries};next[date]=sum;}
 }
 return next;
}
/** Checks both display names and saved log types so new names cannot collide with older logs. */
function timerNameError(defs, name, ownId, date=localISO()) {
  if (!name) return 'Enter a name.';
  const normalized = name.toLowerCase();
  const conflict=defs.find((def) => def.id !== ownId && [def.label, def.logType].some((label) =>
    typeof label === 'string' && label.toLowerCase() === normalized
  ));
  if(!conflict)return '';
  const retired=!!conflict.retiredDate&&conflict.retiredDate<=date;
  const conflictLabel=conflict.label||conflict.logType||'Unknown timer';
  const historical=conflictLabel.toLowerCase()!==normalized;
  return 'Name "'+name+'" is reserved by the '+(retired?'retired':'active')+' timer "'+conflictLabel+'"'+(historical?' (historical log name)':'')+'. Choose a different name to preserve existing records.';
}

/** Reads a current label for an existing timer or uses the saved label for older summaries. */
function timerDisplayLabel(defs, id, fallback) {
  return defs.find((def) => def.id === id)?.label || fallback;
}
const loadTimerDefs = function () {
  try {
    var s = store.getItem('dps-timer-defs');
    if (s) {
      var a = JSON.parse(s);
      if (Array.isArray(a) && a.length) {
        var ids = {};
        a.forEach(function (d) {
          ids[d.id] = true;
        }); // built-ins can be retired but never removed from the list, so their keys always keep ticking
        return applyTimerRoles(a.concat(
          DEFAULT_TIMER_DEFS.filter(function (d) {
            return !ids[d.id];
          }).map(function (d) {
            return { ...d };
          })
        ),localISO());
      }
    }
  } catch (e) {}
  return applyTimerRoles(DEFAULT_TIMER_DEFS.map(function (d) {
    return { ...d, ...(d.id==='away'?{}:{retiredDate:localISO()}) };
  }),localISO());
};
const saveTimerDefs = function (defs) {
  try {
    store.setItem('dps-timer-defs', JSON.stringify(defs));
  } catch (e) {}
};
const timerDefColor = function (d) {
  return d.color && d.color.charAt(0) === '#' ? d.color : C[d.color] || C.mu;
}; // A timer shows on a date if that date falls inside its life span, OR it has any time/log/run
// on that date (so a timer with data is never hidden).
const timerVisibleOn = function (d, ds, hasActivity) {
  if (hasActivity) return true;
  if (d.addedDate && ds < d.addedDate) return false;
  if (d.retiredDate && ds >= d.retiredDate) return false;
  return true;
};
const BUILTIN_TIMER_IDS = { away: true, training: true, watching: true, pull: true }; // Totals for non-built-in timers, stored additively on a saved daily summary as timerTotals.custom.
// Label and color are stored per day so history still reads correctly after a timer is retired.
const buildCustomTimerTotals = function (defs, msById, logs) {
  var out = {},
    any = false;
  (defs || []).forEach(function (d) {
    if (BUILTIN_TIMER_IDS[d.id]) return;
    var logMs =
      (logs || [])
        .filter(function (r) {
          return r.type === d.logType;
        })
        .reduce(function (s, r) {
          return s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0));
        }, 0) * 60000;
    var ms = ((msById || {})[d.id] || 0) + logMs;
    if (ms > 0) {
      out[d.id] = { label: d.label, color: timerDefColor(d), ms: ms };
      any = true;
    }
  });
  return any ? out : null;
};
const builtinTimerShown = function (defs, id, ds, hasActivity) {
  var d = (defs || []).find(function (x) {
    return x.id === id;
  });
  return d ? timerVisibleOn(d, ds, hasActivity) : true;
};
const MOCKBANK_FIELD_MAP = {
  'Opening Statement': 'openingStatement',
  'How the Seasoned Caller Should Play It': 'callerInstructions',
  'Volunteer Initially': 'volunteerInitially',
  'Only If Asked / Properly Discovered': 'onlyIfAsked',
  'Do Not Volunteer': 'doNotVolunteer',
  'Misleading / Incorrect Caller Information': 'misleadingInfo',
  'Tests Available': 'testsAvailable',
  'Required Hardware / Capabilities': 'hardwareCapabilities',
  'Fault Setup': 'faultSetup',
  'Expected Solution / Acceptable Outcome': 'expectedOutcome',
  'Evaluation Intent': 'evaluationIntent',
  'WinTouch Expectation': 'winTouchExpectation',
  'HubSpot Expectation': 'winTouchExpectation',
  'Hubspot Expectation': 'winTouchExpectation',
  'Reset / Reuse': 'resetReuse',
  'Technical Verification Status': 'verificationStatus',
};
const parsePersonaField = function (raw) {
  var parts = raw
    .split('+')
    .map(function (p) {
      return p.trim();
    })
    .filter(function (p) {
      return !!p;
    });
  var codes = [],
    names = [],
    unresolved = [];
  parts.forEach(function (p) {
    var code = null,
      name = null;
    var m = p.match(/^P(\d+)\s*-\s*(.+)$/);
    if (m) {
      code = 'P' + m[1];
      name = m[2].trim();
    } else {
      var m2 = p.match(/^P(\d+)$/);
      if (m2) {
        code = 'P' + m2[1];
      }
    }
    if (code) {
      var lib = PERSONA_LIBRARY.filter(function (x) {
        return x.code === code;
      })[0];
      if (lib) {
        codes.push(code);
        names.push(name || lib.name);
      } else {
        unresolved.push(p);
      }
    } else {
      unresolved.push(p);
    }
  });
  return { code: codes.join('+'), name: names.join(' + '), unresolved: unresolved };
};
const parseHardwareNormalized = function (raw) {
  var out = {
    requiresDealerAdmin: null,
    requiresRemoteLink: null,
    requiresNetwork: null,
    requiresCellular: null,
    requiresPriorWinTouch: null,
    requiresPictures: null,
    requiresLiveTesting: null,
  };
  if (!raw) return out;
  var grab = function (re) {
    var m = raw.match(re);
    return m ? m[1] : null;
  };
  out.requiresDealerAdmin = grab(/\bDA\s+(Required|Optional|Not Needed|Not Available)/i);
  out.requiresRemoteLink = grab(/\bRL\s+(Required|Optional|Not Needed|Not Available)/i);
  out.requiresNetwork = grab(/\bNetwork\s+(Required|Optional|Not Needed)/i);
  out.requiresCellular = grab(/\bCellular\s+(Required|Optional|Not Needed)/i);
  out.requiresPriorWinTouch = grab(/\bPrior (?:WinTouch|HubSpot)\s+(Required|Optional|Not Needed)/i);
  out.requiresPictures = grab(/\bPictures\s+(Required|Optional|Not Needed)/i);
  out.requiresLiveTesting = grab(/\blive[\s\w]{0,24}?testing\s+(Required|Optional|Not Needed)/i);
  return out;
};
const stripBlockquote = function (txt) {
  return txt
    .split('\n')
    .map(function (l) {
      return l.replace(/^>\s?/, '');
    })
    .join('\n')
    .trim();
};
/**
 * parseMockCallBankText — parse a pasted mock-call bank (full 30-call doc or a single
 * scenario block) per DMP_Mock_Call_Parser_Handoff_V1_0. Core safety rule: never guesses
 * at ambiguous/missing fields — leaves them unresolved and surfaces a warning/error
 * instead of inventing DMP product behavior.
 * @param {string} text - Raw pasted markdown.
 * @returns {Object} {scenarios, pathways, bankMeta, errors, warnings}
 */
const parseMockCallBankText = function (text) {
  var errors = [],
    warnings = [];
  var scenarios = [],
    pathways = [],
    bankMeta = null;
  if (!text || !text.trim()) {
    errors.push('Pasted text is empty.');
    return {
      scenarios: scenarios,
      pathways: pathways,
      bankMeta: bankMeta,
      errors: errors,
      warnings: warnings,
    };
  }
  var titleM = text.match(/^#\s+(.+?)\s*$/m);
  var verM = text.match(/\*\*Version:\*\*\s*(.+?)\s*$/m);
  var dateM = text.match(/\*\*Date:\*\*\s*(.+?)\s*$/m);
  var queueM = text.match(/\*\*Target Queue:\*\*\s*(.+?)\s*$/m);
  if (titleM && verM) {
    bankMeta = {
      bankName: titleM[1].trim(),
      bankVersion: verM[1].trim(),
      bankDate: dateM ? dateM[1].trim() : '',
      queue: queueM ? queueM[1].trim() : '',
      importedAt: new Date().toISOString(),
    };
  }
  var headingRe = /^##\s+Mock Call #(\d+)\s*-\s*(.+?)\s*$/gm;
  var matches = [];
  var m;
  while ((m = headingRe.exec(text)) !== null) {
    matches.push({ num: m[1], title: m[2], index: m.index, end: m.index + m[0].length });
  }
  if (matches.length === 0 && text.indexOf('# Approved Pathway Variants') < 0) {
    errors.push(
      'No "## Mock Call #N - Title" headings found. Check the pasted text matches the bank document format.'
    );
    return {
      scenarios: scenarios,
      pathways: pathways,
      bankMeta: bankMeta,
      errors: errors,
      warnings: warnings,
    };
  }
  var pathwayIdx = text.indexOf('# Approved Pathway Variants');
  var seenNums = {};
  matches.forEach(function (mm, i) {
    var blockEnd =
      i + 1 < matches.length ? matches[i + 1].index : pathwayIdx >= 0 ? pathwayIdx : text.length;
    var block = text.slice(mm.end, blockEnd);
    var numStr = mm.num;
    var rec = { id: nid(), num: parseInt(numStr, 10), callTitle: mm.title.trim(), isActive: true };
    if (!numStr) errors.push('Call missing a scenario number near "' + mm.title + '".');
    else if (seenNums[numStr])
      errors.push('Duplicate scenario number: Call #' + numStr + ' appears more than once in this paste.');
    seenNums[numStr] = true;
    if (isNaN(rec.num) || rec.num < 1 || rec.num > 30)
      errors.push('Call #' + numStr + ' — scenario number is outside the valid 1-30 range.');
    if (!rec.callTitle) errors.push('Call #' + numStr + ' is missing a title.');
    var firstHeadIdx = block.search(/^###\s/m);
    var topMatter = firstHeadIdx >= 0 ? block.slice(0, firstHeadIdx) : block;
    var boldRe = /^\*\*([^:*]+):\*\*\s*(.*)$/gm;
    var bm,
      top = {};
    while ((bm = boldRe.exec(topMatter)) !== null) {
      top[bm[1].trim()] = bm[2].trim();
    }
    rec.difficultyBand = top['Difficulty'] || '';
    if (!rec.difficultyBand) errors.push('Call #' + numStr + ' is missing Difficulty.');
    rec.trainingDays = top['Training Source Day(s)'] || '';
    rec.panel = top['Panel / Product'] || '';
    if (!rec.panel) errors.push('Call #' + numStr + ' is missing Panel / Product.');
    rec.continuityGroup = top['Continuity Group'] || null;
    var personaRaw = top['Caller Persona'] || '';
    if (!personaRaw) errors.push('Call #' + numStr + ' is missing Caller Persona.');
    else {
      var pp = parsePersonaField(personaRaw);
      rec.personaCode = pp.code;
      rec.personaName = pp.name;
      rec.personaRaw = personaRaw;
      if (pp.unresolved.length > 0)
        warnings.push(
          'Call #' +
            numStr +
            ' — persona segment(s) not found in the persona library: ' +
            pp.unresolved.join(', ') +
            '.'
        );
    }
    var sectionRe = /^###\s+(.+?)\s*$/gm;
    var sm,
      sections = [];
    while ((sm = sectionRe.exec(block)) !== null) {
      sections.push({ label: sm[1].trim(), index: sm.index, end: sm.index + sm[0].length });
    }
    sections.forEach(function (sec, si) {
      var secEnd = si + 1 < sections.length ? sections[si + 1].index : block.length;
      var body = block.slice(sec.end, secEnd).trim();
      var key = MOCKBANK_FIELD_MAP[sec.label];
      if (!key) {
        warnings.push('Call #' + numStr + ' — unrecognized field heading "' + sec.label + '" was ignored.');
        return;
      }
      if (key === 'openingStatement') body = stripBlockquote(body);
      rec[key] = body;
    });
    if (!rec.openingStatement) errors.push('Call #' + numStr + ' is missing Opening Statement.');
    if (!rec.expectedOutcome)
      errors.push('Call #' + numStr + ' is missing Expected Solution / Acceptable Outcome.');
    if (!rec.evaluationIntent) errors.push('Call #' + numStr + ' is missing Evaluation Intent.');
    if (!rec.faultSetup) errors.push('Call #' + numStr + ' is missing Fault Setup.');
    if (!rec.verificationStatus)
      errors.push('Call #' + numStr + ' is missing Technical Verification Status.');
    else if (/needs verification/i.test(rec.verificationStatus))
      warnings.push('Call #' + numStr + ' is marked Needs Verification.');
    if (rec.hardwareCapabilities) {
      var norm = parseHardwareNormalized(rec.hardwareCapabilities);
      Object.keys(norm).forEach(function (k) {
        rec[k] = norm[k];
      });
    }
    // Only #29 and #30 are the approved final write-offs. #28 remains optional practice.
    rec.isWriteOff = rec.num === 29 || rec.num === 30;
    if (!rec.isWriteOff && /^write[- ]?off$/i.test(rec.difficultyBand))
      warnings.push('Call #' + numStr + ' is labelled Write-Off; only #29 and #30 are final write-offs. Imported as practice.');
    // Backward-compat bridge for the pre-v32.25.0 scenario modal (superseded once
    // role-separated views ship in v32.25.0).
    rec.problemStatement = rec.openingStatement || '';
    rec.moreInfo = rec.callerInstructions || '';
    rec.answer = rec.expectedOutcome || '';
    if (bankMeta) rec.bankVersion = bankMeta.bankVersion;
    scenarios.push(rec);
  });
  var call13 = scenarios.filter(function (s) {
    return s.num === 13;
  })[0];
  var call3 = scenarios.filter(function (s) {
    return s.num === 3;
  })[0];
  if (call13 && !call13.continuityGroup)
    warnings.push('Call #13 has no Continuity Group set — expected a link back to Call #3.');
  if (
    call13 &&
    call3 &&
    call13.continuityGroup &&
    call3.continuityGroup &&
    call13.continuityGroup !== call3.continuityGroup
  )
    warnings.push('Call #13 and Call #3 have different Continuity Group values.');
  if (pathwayIdx >= 0) {
    var pwText = text.slice(pathwayIdx);
    var pwRe = /^-\s*\*\*(\w+)\s+([ABC]):\*\*\s*(.+)$/gm;
    var pm;
    while ((pm = pwRe.exec(pwText)) !== null) {
      var level = pm[1],
        variant = pm[2],
        seq = pm[3];
      var ids = seq
        .replace(/\*\*/g, '')
        .split(/\s*(?:->|\u2192|,)\s*/)
        .map(function (t) {
          return parseInt(t.trim(), 10);
        })
        .filter(function (n) {
          return !isNaN(n);
        });
      pathways.push({ id: nid(), level: level, variant: variant, callIds: ids, active: true });
    }
    if (pathways.length === 0)
      warnings.push('"# Approved Pathway Variants" heading found but no pathway lines could be parsed.');
  }
  pathways.forEach(function (pw) {
    var idx13 = pw.callIds.indexOf(13),
      idx3 = pw.callIds.indexOf(3);
    if (idx13 >= 0 && idx3 >= 0 && idx13 < idx3)
      warnings.push('Pathway ' + pw.level + ' ' + pw.variant + ' places Call #13 before Call #3.');
    var last2 = pw.callIds.slice(-2);
    if (JSON.stringify(last2) !== '[29,30]')
      warnings.push('Pathway ' + pw.level + ' ' + pw.variant + ' does not end in 29,30.');
    if (new Set(pw.callIds).size !== pw.callIds.length)
      warnings.push('Pathway ' + pw.level + ' ' + pw.variant + ' lists the same call more than once.');
    if (['Developing', 'Typical', 'Strong'].indexOf(pw.level) === -1)
      warnings.push('Pathway level "' + pw.level + '" is not Developing, Typical or Strong.');
    pw.callIds.forEach(function (cid) {
      if (cid < 1 || cid > 30)
        warnings.push(
          'Pathway ' + pw.level + ' ' + pw.variant + ' references call #' + cid + ', which is outside 1-30.'
        );
    });
  });
  if (pathways.length > 0 && pathways.length !== 9)
    warnings.push(
      'Expected 9 pathway variants (Developing, Typical, Strong x A, B, C) but found ' +
        pathways.length +
        '.'
    );
  return {
    scenarios: scenarios,
    pathways: pathways,
    bankMeta: bankMeta,
    errors: errors,
    warnings: warnings,
  };
};
/** Loads recurring task routines from the private folder or sample session. Returns [] if unset. */
const loadRoutines =
  function () {
    try {
      var s = store.getItem('dps-routines');
      if (s) return JSON.parse(s);
    } catch (e) {}
    return [];
  };
/** saveRoutines — persist recurring task routines to localStorage. */
const saveRoutines = function (r) {
  try {
    store.setItem('dps-routines', JSON.stringify(r));
  } catch (e) {}
};
/**
 * loadBlockDefaults — load schedule block default tasks from localStorage.
 * Returns a copy of DEFAULTS if no saved config exists.
 * @returns {string[]} Array of default task label strings.
 */
const loadBlockDefaults = function () {
  try {
    var r = store.getItem('dps-block-defaults');
    if (r) {
      var p = JSON.parse(r);
      if (Array.isArray(p) && p.length > 0) return p;
    }
  } catch (e) {}
  return DEFAULTS.slice();
};
/** saveBlockDefaults — persist schedule block default task labels to localStorage. */
const saveBlockDefaults =
  function (arr) {
    try {
      store.setItem('dps-block-defaults', JSON.stringify(arr));
    } catch (e) {}
  };
/**
 * dayIdForPosition — deterministic permanent ID for a legacy (pre-v33) outline day, by 0-based position.
 * Deterministic on purpose: every browser/device that migrates the same legacy outline produces the same IDs,
 * so hire records synced between devices still line up. New days created later get their own unique IDs.
 * @param {number} i - 0-based position.
 * @returns {string} e.g. "d_01".
 */
const dayIdForPosition = (i) => 'd_' + String(i + 1).padStart(2, '0');
/**
 * normalizeOutline — guarantee every outline day has a unique permanent `id`, a display number `day`
 * (= optional `dayNo` override, else previous row's number + 1 with the first row = 1; never a storage key) and a stepOrder. Idempotent: days that already have an id keep it.
 * @param {Object[]} arr - Raw outline array (legacy or current shape).
 * @returns {Object[]} Normalized outline array (new objects).
 */
const normalizeOutline = (arr) => {
  const seen = {};
  let prevDay = 0;
  return arr
    .filter((d) => d && typeof d === 'object')
    .map((d, i) => {
      let id = typeof d.id === 'string' && d.id ? d.id : dayIdForPosition(i);
      let bump = 0;
      while (seen[id]) {
        bump++;
        id = dayIdForPosition(i) + '_' + bump;
      }
      seen[id] = true; // Optional per-day number override (v33.1.2): integer >= 0. No override: previous row + 1, first row = 1.
      const hasOv = Number.isInteger(d.dayNo) && d.dayNo >= 0;
      const day = hasOv ? d.dayNo : i === 0 ? 1 : prevDay + 1;
      prevDay = day;
      const out = { ...d, id, day, stepOrder: d.stepOrder ? d.stepOrder : defaultStepOrder(d) };
      if (!hasOv) delete out.dayNo;
      return out;
    });
};
/**
 * loadOutline — load the training outline from localStorage (any number of days).
 * Legacy outlines (no day ids) are migrated in place once: ids assigned by position, result persisted.
 * Returns the default outline if nothing valid is saved.
 * @returns {Object[]} Array of training day config objects, each with a permanent `id`.
 */
const loadOutline = () => {
  try {
    const saved = JSON.parse(store.getItem('dps-training-outline') || 'null');
    if (saved && Array.isArray(saved) && saved.length > 0) {
      const out = normalizeOutline(saved);
      if (out.length > 0) {
        if (
          saved.some(function (d) {
            return !d || !d.id;
          })
        ) {
          try {
            store.setItem('dps-training-outline', JSON.stringify(out));
          } catch (e) {}
        }
        return out;
      }
    }
  } catch (e) {}
  return normalizeOutline(
    DEFAULT_OUTLINE.map((d) => ({ ...d, customSteps: [...d.customSteps], stepOrder: null }))
  );
};
/** saveOutline — persist the training outline to localStorage.
 * @param {Object[]} outline - Array of training day config objects.
 */
const saveOutline = (outline) => {
  try {
    store.setItem('dps-training-outline', JSON.stringify(outline));
  } catch (e) {}
};
/**
 * migrateDaysToIds — convert a hire's `days` record from legacy number keys ("1".."15") to permanent day-id keys.
 * Legacy key N maps to the id of the outline day at position N (same mapping the old number-keyed code used).
 * Already-id-keyed records win over a legacy record for the same day; records that map to no outline day are kept
 * under a legacy key rather than dropped. Idempotent.
 * @param {Object} days - hire.days (either shape, may be undefined).
 * @param {Object[]} outline - Normalized outline (from loadOutline).
 * @returns {Object} days keyed by day id (plus any preserved orphan keys).
 */
const migrateDaysToIds = (days, outline) => {
  const src = days && typeof days === 'object' ? days : {};
  const out = {};
  Object.keys(src).forEach((k) => {
    if (!/^\d+$/.test(k)) out[k] = src[k];
  });
  Object.keys(src).forEach((k) => {
    if (!/^\d+$/.test(k)) return;
    const od = outline[parseInt(k, 10) - 1];
    const nk = od ? od.id : 'd_legacy_' + k;
    if (out[nk] === undefined) out[nk] = src[k];
  });
  return out;
};
/**
 * countCompletedDays — how many of the outline's days this hire has completed (orphaned records for days no
 * longer in the outline are not counted).
 * @param {Object} hire - Agent object.
 * @param {Object[]} [outline] - Normalized outline (loaded if omitted).
 * @returns {number}
 */
function trainingOutlineFor(hire, fallback) {
  return Array.isArray(hire?.trainingOutlineSnapshot) && hire.trainingOutlineSnapshot.length ? hire.trainingOutlineSnapshot : (fallback || loadOutline());
}
/** Assign a deep, stable copy; never replace an existing snapshot implicitly. */
function pinTrainingOutline(hire, reason, outline, capturedDate) {
  if (Array.isArray(hire.trainingOutlineSnapshot) && hire.trainingOutlineSnapshot.length) return hire;
  return { ...hire, trainingOutlineSnapshot: JSON.parse(JSON.stringify(outline || loadOutline())),
    trainingOutlineCapturedAt: capturedDate || localISO(), trainingOutlineCaptureSource: reason };
}
/** Saved versions are immutable definition copies. Attachments remain linked by stable day ID. */
function loadOutlineVersions() {
  const raw = store.getItem('dps-training-outline-versions');
  if (raw == null) return [];
  validateStoredValue('dps-training-outline-versions', raw);
  return JSON.parse(raw);
}
function addOutlineVersion(versions, name, kind, outline, savedDate, id) {
  const label = name.trim();
  if (!label || label.length > 80) throw new Error('Enter a name of 1–80 characters.');
  if (!['version','template'].includes(kind)) throw new Error('Choose a version or template.');
  if (versions.some(v=>v.name.trim().toLowerCase()===label.toLowerCase())) throw new Error('That name already exists. Choose a unique name.');
  const record = { id, name: label, kind, savedDate, outline: JSON.parse(JSON.stringify(normalizeOutline(outline))) };
  const next = [...versions, record];
  validateStoredValue('dps-training-outline-versions', JSON.stringify(next));
  return next;
}
/** Create a new curriculum with no inherited days, quiz history identities, or steps. */
function planArchiveOutline(versions, name, outline, savedDate, versionId, dayId, agents) {
  const referenced = new Set([
    ...outline.map(d=>d.id),
    ...versions.flatMap(v=>v.outline.map(d=>d.id)),
    ...agents.flatMap(a=>[...(a.trainingOutlineSnapshot||[]).map(d=>d.id), ...Object.keys(a.days||{})])
  ]);
  if (!dayId || referenced.has(dayId)) throw new Error('Could not allocate a fresh day ID. Try again.');
  const next = addOutlineVersion(versions,name,'version',outline,savedDate,versionId);
  const blank = normalizeOutline([{
    id:dayId, day:1, title:'New Day', showHwToggle:false, showQuizToggle:false,
    hasReviewQuiz:false, isReviewDay:false, isFinalQuiz:false, customSteps:[]
  }]);
  return {versions:next, outline:blank};
}
/** Commit the archive first. A failed archive cannot replace the current definition. */
async function archiveAndStartOutline(storage, flush, outline, name, date, versionId, dayId, agents) {
  const versionKey='dps-training-outline-versions', outlineKey='dps-training-outline';
  const prior=storage.getItem(outlineKey), priorVersions=storage.getItem(versionKey);
  if(prior!==null) {
    validateStoredValue(outlineKey,prior);
    if(JSON.stringify(normalizeOutline(JSON.parse(prior)))!==JSON.stringify(normalizeOutline(outline))) {
      throw new Error('The current outline changed. Reopen the Outline tab before archiving.');
    }
  }
  if(priorVersions!==null) validateStoredValue(versionKey,priorVersions);
  const persistedAgents=JSON.parse(storage.getItem('dps-agents')||'[]');
  if(!Array.isArray(persistedAgents)) throw new Error('The trainee records could not be verified.');
  const needsSnapshot=a=>(a.trainingEval?.signedOff || !a.status || a.status==='trainee') && !a.trainingOutlineSnapshot?.length;
  if(agents.some(needsSnapshot)||persistedAgents.some(needsSnapshot)) {
    throw new Error('Existing trainee outlines are not pinned yet. Reopen DPS and verify the roster before archiving.');
  }
  const plan=planArchiveOutline(JSON.parse(priorVersions||'[]'),name,outline,date,versionId,dayId,[...agents,...persistedAgents]);
  const archived=JSON.stringify(plan.versions), fresh=JSON.stringify(plan.outline);
  storage.setItem(versionKey,archived);
  if(storage.getItem(versionKey)!==archived || !(await flush()) || storage.getItem(versionKey)!==archived) {
    throw new Error('Archive save could not be verified. The current outline was not replaced. Check folder status.');
  }
  if(storage.getItem(outlineKey)!==prior) throw new Error('Archive saved, but the current outline changed. Reopen the Outline tab before continuing.');
  storage.setItem(outlineKey,fresh);
  if(storage.getItem(outlineKey)!==fresh || !(await flush()) || storage.getItem(outlineKey)!==fresh) {
    // If no intervening edit occurred, queue the original current definition again. The durable
    // archive stays available even if the data folder is offline or a conflict pauses the rollback.
    if(storage.getItem(outlineKey)===fresh) {
      if(prior===null) storage.removeItem(outlineKey); else storage.setItem(outlineKey,prior);
    }
    throw new Error('Archive saved, but the new outline could not be verified. The original outline is retained in the archive. Resolve folder status and reopen the Outline tab before continuing.');
  }
  return plan;
}
function reuseOutlineDay(current, saved, dayId) {
  const day = saved.outline.find(d=>d.id===dayId);
  if (!day) throw new Error('Choose a saved day.');
  if (current.some(d=>d.id===dayId)) throw new Error('This day is already in the current outline. Edit or move the existing day.');
  // Append a copy, retaining the stable identity for quiz records/materials. Its display number is recalculated.
  const copy = JSON.parse(JSON.stringify(day));
  delete copy.dayNo;
  return normalizeOutline([...current, copy]);
}
const countCompletedDays = (hire, outline) => {
  const ol = trainingOutlineFor(hire, outline);
  const days = (hire && hire.days) || {};
  return ol.filter((od) => days[od.id] && days[od.id].completed).length;
};
/**
 * localISO — a date as YYYY-MM-DD in LOCAL time (toISOString() is UTC and shows tomorrow after ~6 PM Central).
 * @param {Date} [dt] - Date to format (default: now).
 * @returns {string} e.g. "2026-11-03".
 */
const localISO = (dt) => {
  const x = dt || new Date();
  return (
    x.getFullYear() +
    '-' +
    String(x.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(x.getDate()).padStart(2, '0')
  );
};
/**
 * snapToWeekday — if the date falls on a weekend, move it forward to Monday; weekdays are returned unchanged.
 * @param {string} iso - YYYY-MM-DD.
 * @returns {string} YYYY-MM-DD on Mon-Fri.
 */
const snapToWeekday = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return localISO(d);
};
/**
 * nextWeekday — the next Mon-Fri date strictly after the given date (Friday -> Monday). No holiday list.
 * @param {string} iso - YYYY-MM-DD.
 * @returns {string} YYYY-MM-DD.
 */
const nextWeekday = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  do {
    d.setDate(d.getDate() + 1);
  } while (d.getDay() === 0 || d.getDay() === 6);
  return localISO(d);
};
/**
 * computeTrainingSchedule — expected calendar date for every training day (v34.2.0).
 * Rules: needs hire.schedStart (else returns null). Day 1 = schedStart (a weekend moves to Monday); each later row =
 * next weekday after the row before it in outline order. Rows that share a day number with the row above share its date.
 * A completed day uses its completedDate and a day with a manual date uses manualDate; both act as anchors, so later
 * days flow forward from them. Days checked off out of order never move their neighbours (each row looks only at the
 * row above it). Nothing is stored: dates are recomputed on every render.
 * @param {Object} hire - Agent object.
 * @param {Object[]} outline - Normalized outline (from loadOutline), in display order.
 * @returns {{dates:Object, sources:Object, finish:(string|null)}|null} dates/sources keyed by outline day id;
 *   source is 'done' | 'manual' | 'expected'; finish = date of the last outline row.
 */
const computeTrainingSchedule = (hire, outline) => {
  if (
    !hire ||
    !hire.schedStart ||
    !/^\d{4}-\d{2}-\d{2}$/.test(hire.schedStart) ||
    !outline ||
    outline.length === 0
  )
    return null;
  const days = hire.days || {};
  const dates = {},
    sources = {};
  let prev = null;
  outline.forEach((od, i) => {
    const rec = days[od.id] || {};
    let date, src;
    if (rec.completed && rec.completedDate) {
      date = rec.completedDate;
      src = 'done';
    } else if (rec.manualDate) {
      date = rec.manualDate;
      src = 'manual';
    } else if (i === 0 || prev === null) {
      date = snapToWeekday(hire.schedStart);
      src = 'expected';
    } else if (od.day === outline[i - 1].day) {
      date = prev;
      src = 'expected';
    } else {
      date = nextWeekday(prev);
      src = 'expected';
    }
    dates[od.id] = date;
    sources[od.id] = src;
    prev = date;
  });
  return { dates: dates, sources: sources, finish: prev };
};

// ── Training Materials (IndexedDB blob store) ──────────────────────────────
// Stores imported training-day files (pdf/docx) locally in this browser only.
const TRAINDOCS_DB = 'dps-training-docs';
const TRAINDOCS_STORE = 'dayFiles'; // LEGACY store, keyed by day NUMBER. Frozen since v33.1.0: never modified or deleted (rollback safety).
const TRAINDOCS_STORE_V2 = 'dayFilesById'; // keyed by permanent day id (v33.1.0+)
const TRAINDOCS_MIGRATED_KEY = 'dps-traindocs-migrated-v2';
function openTrainDocsDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(TRAINDOCS_DB, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRAINDOCS_STORE)) {
        db.createObjectStore(TRAINDOCS_STORE, { keyPath: 'day' });
      }
      if (!db.objectStoreNames.contains(TRAINDOCS_STORE_V2)) {
        db.createObjectStore(TRAINDOCS_STORE_V2, { keyPath: 'dayId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
/** idbGetAll — read every record of one object store. */
function idbGetAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}
var _trainDocsMigration = null;
/**
 * ensureTrainDocsMigrated — one-time, idempotent, NON-destructive copy of the legacy number-keyed materials records
 * into the id-keyed store. Legacy day N maps to the id of the outline day at position N (the same mapping the UI used:
 * files followed a day's position); a legacy day beyond the current outline is kept under "d_legacy_N".
 * Never overwrites an id-keyed record that already exists, never touches the legacy store, and only reports ok:true
 * once every legacy record is verified present in the new store (files it wrote must match the legacy file count).
 * Runs once per page load (cached promise) and never rejects.
 * @returns {Promise<{ok:boolean, copied:number}>}
 */
function ensureTrainDocsMigrated() {
  if (_trainDocsMigration) return _trainDocsMigration;
  var flagged = false;
  try {
    flagged = !!store.getItem(TRAINDOCS_MIGRATED_KEY);
  } catch (e) {}
  if (flagged) {
    _trainDocsMigration = Promise.resolve({ ok: true, copied: 0 });
    return _trainDocsMigration;
  }
  _trainDocsMigration = openTrainDocsDB()
    .then(function (db) {
      return Promise.all([idbGetAll(db, TRAINDOCS_STORE), idbGetAll(db, TRAINDOCS_STORE_V2)]).then(
        function (res) {
          var legacy = res[0],
            have = {};
          var ol = loadOutline();
          res[1].forEach(function (r) {
            have[r.dayId] = true;
          });
          var plan = [];
          legacy.forEach(function (r) {
            var n = parseInt(r.day, 10);
            if (!(n >= 1)) return;
            var od = ol[n - 1];
            var id = od ? od.id : 'd_legacy_' + n;
            plan.push({ id: id, rec: r, n: n });
          });
          var toWrite = plan.filter(function (p) {
            return !have[p.id];
          });
          var writeDone =
            toWrite.length === 0
              ? Promise.resolve()
              : new Promise(function (resolve, reject) {
                  var tx = db.transaction(TRAINDOCS_STORE_V2, 'readwrite');
                  var os = tx.objectStore(TRAINDOCS_STORE_V2);
                  toWrite.forEach(function (p) {
                    os.put({
                      dayId: p.id,
                      files: p.rec.files || [],
                      updatedAt: p.rec.updatedAt || Date.now(),
                      migratedFromDay: p.n,
                    });
                  });
                  tx.oncomplete = function () {
                    resolve();
                  };
                  tx.onerror = function () {
                    reject(tx.error);
                  };
                  tx.onabort = function () {
                    reject(tx.error || new Error('materials migration aborted'));
                  };
                });
          return writeDone
            .then(function () {
              return idbGetAll(db, TRAINDOCS_STORE_V2);
            })
            .then(function (after) {
              var byId = {};
              after.forEach(function (r) {
                byId[r.dayId] = r;
              });
              var verified = plan.every(function (p) {
                var got = byId[p.id];
                if (!got) return false;
                var wrote = toWrite.some(function (w) {
                  return w.id === p.id;
                });
                return wrote ? (got.files || []).length === (p.rec.files || []).length : true;
              });
              if (verified) {
                try {
                  store.setItem(TRAINDOCS_MIGRATED_KEY, new Date().toISOString());
                } catch (e) {}
              }
              return { ok: verified, copied: toWrite.length };
            });
        }
      ).finally(() => db.close());
    })
    .catch(function () {
      return { ok: false, copied: 0 };
    });
  return _trainDocsMigration;
}
/**
 * getAllTrainDocs — returns { [dayId]: [{id,name,ext,path,size,blob}] } for all days.
 * Reads the id-keyed store only after the migration is verified. If it could not be verified, falls back to a read-only
 * view of the legacy store (number mapped to the id at that position), with any id-keyed records layered on top.
 */
function getAllTrainDocs() {
  if (sampleSession) return Promise.resolve({});
  return ensureTrainDocsMigrated().then(function (m) {
    return openTrainDocsDB().then(function (db) {
      return Promise.all([
        idbGetAll(db, TRAINDOCS_STORE_V2),
        m.ok ? Promise.resolve([]) : idbGetAll(db, TRAINDOCS_STORE),
      ]).then(function (res) {
        var map = {};
        var ol = loadOutline();
        res[1].forEach(function (r) {
          var od = ol[parseInt(r.day, 10) - 1];
          if (od) map[od.id] = r.files;
        });
        res[0].forEach(function (r) {
          map[r.dayId] = r.files;
        });
        return map;
      }).finally(() => db.close());
    });
  });
}
/** setTrainDocsForDay — replaces the full file list stored for one day id (not a merge). */
async function setTrainDocsForDay(dayId, files) {
  await ensureTrainDocsMigrated();
  return withTrainDocsLock(async function () {
    const db = await openTrainDocsDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(TRAINDOCS_STORE_V2, 'readwrite');
        tx.objectStore(TRAINDOCS_STORE_V2).put({ dayId, files, updatedAt: Date.now() });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Training materials write failed.'));
        tx.onabort = () => reject(tx.error || new Error('Training materials write aborted.'));
      });
    } finally { db.close(); }
  });
}
// All attachment imports and restores use the same browser lock when available.
function withTrainDocsLock(fn) {
  if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request)
    return navigator.locks.request('dps-training-docs-writer', { mode: 'exclusive' }, fn);
  return Promise.resolve().then(fn);
}
async function readTrainDocsForBackup() {
  const migration = await ensureTrainDocsMigrated();
  if (!migration.ok) throw new Error('Training documents could not be verified. The attachment package was not completed.');
  return withTrainDocsLock(async function () {
    const db = await openTrainDocsDB();
    try {
      const [current, legacy] = await Promise.all([idbGetAll(db, TRAINDOCS_STORE_V2), idbGetAll(db, TRAINDOCS_STORE)]);
      return [
        ...current.map(record => ({ dayId: record.dayId, files: record.files || [], legacy: false })),
        ...legacy.map(record => ({ dayId: 'd_legacy_' + record.day, files: record.files || [], legacy: true })),
      ];
    } finally { db.close(); }
  });
}
async function restoreMissingTrainDocs(files) {
  if (!files.length) return { added: 0, existing: 0 };
  const migration = await ensureTrainDocsMigrated();
  if (!migration.ok) throw new Error('Training materials migration has not been verified. Existing documents were retained.');
  return withTrainDocsLock(async function () {
    const db = await openTrainDocsDB();
    try {
      const records = await idbGetAll(db, TRAINDOCS_STORE_V2);
      const byDay = new Map(records.map(record => [String(record.dayId), { ...record, files: [...(record.files || [])] }]));
      const changed = new Set(), addedFiles = [];
      let existing = 0;
      for (const { entry, blob } of files) {
        const dayId = entry.dayId;
        if (!byDay.has(dayId)) byDay.set(dayId, { dayId, files: [] });
        const record = byDay.get(dayId);
        const id = String(entry.id);
        if (record.files.some(item => String(item.id) === id && item.name === entry.name && String(item.path || item.name) === entry.path)) {
          existing++;
          continue;
        }
        record.files.push({ id, name: entry.name, ext: entry.ext, path: entry.path, size: entry.size, blob });
        record.updatedAt = Date.now();
        changed.add(dayId);
        addedFiles.push(entry);
      }
      if (changed.size) await new Promise((resolve, reject) => {
        const tx = db.transaction(TRAINDOCS_STORE_V2, 'readwrite');
        const os = tx.objectStore(TRAINDOCS_STORE_V2);
        for (const dayId of changed) os.put(byDay.get(dayId));
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Training attachment write failed.'));
        tx.onabort = () => reject(tx.error || new Error('Training attachment restore aborted.'));
      });
      const saved = new Map((await idbGetAll(db, TRAINDOCS_STORE_V2)).map(record => [String(record.dayId), record]));
      for (const entry of addedFiles) {
        const item = saved.get(entry.dayId)?.files?.find(file => String(file.id) === entry.id && file.name === entry.name && String(file.path || file.name) === entry.path);
        if (!item || !item.blob || item.blob.size !== entry.size ||
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await item.blob.arrayBuffer())), b => b.toString(16).padStart(2, '0')).join('') !== entry.sha256)
          throw new Error('Training attachment restore read-back verification failed.');
      }
      return { added: addedFiles.length, existing };
    } finally { db.close(); }
  });
}

/** Merge selected paths without removing unrelated attachments. A matching full path updates that file. */
function mergeTrainingMaterialFiles(existing, incoming) {
  const files = [...(existing || [])];
  for (const file of incoming) {
    const i = files.findIndex(old => old.path === file.path);
    if (i < 0) files.push(file);
    else files[i] = { ...file, id: files[i].id };
  }
  return files;
}
async function mergeTrainingMaterialBatch(batch) {
  if (!batch.length) return;
  const migration = await ensureTrainDocsMigrated();
  if (!migration.ok) throw new Error('Training materials migration is incomplete; nothing imported.');
  return withTrainDocsLock(async function () {
    const db = await openTrainDocsDB();
    try {
      const records = new Map((await idbGetAll(db, TRAINDOCS_STORE_V2)).map(r => [r.dayId, r.files]));
      await new Promise((resolve,reject) => {
        const tx = db.transaction(TRAINDOCS_STORE_V2,'readwrite');
        const os = tx.objectStore(TRAINDOCS_STORE_V2);
        for (const row of batch) os.put({ dayId: row.dayId, files: mergeTrainingMaterialFiles(records.get(row.dayId),row.files),updatedAt: Date.now() });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Training material import failed.'));
        tx.onabort = () => reject(tx.error || new Error('Training material import aborted; no files were changed.'));
      });
    } finally { db.close(); }
  });
}

/** removeTrainDoc — removes a single file (by id) from one day's stored list. */
function removeTrainDoc(
  dayId,
  fileId,
  currentFiles
) {
  const next = currentFiles.filter((f) => f.id !== fileId);
  return setTrainDocsForDay(dayId, next).then(function () {
    return next;
  });
}
/**
 * scanTrainingFolder — recursively walks a user-picked directory handle looking for
 * top-level "Day N" subfolders (N = a number currently shown by an outline day, Day 0 included), then collects every .pdf/.docx nested inside
 * (at any depth), skipping "Old Materials" subfolders entirely and ignoring OS/Office
 * junk (Thumbs.db, ~$ lock files) and non pdf/docx files (e.g. pptx, by design).
 * @param {FileSystemDirectoryHandle} rootHandle
 * @returns {Promise<{matched:Object.<number,Array>, unmatched:string[]}>}
 */
async function scanTrainingFolder(rootHandle) {
  const liveNums = {};
  loadOutline().forEach(function (d) {
    liveNums[d.day] = (liveNums[d.day] || 0) + 1;
  });
  const matched = {};
  const unmatched = [];
  const dayRe = /^day\s*([0-9]{1,3})\b/i;
  async function walk(handle, day, pathPrefix) {
    for await (const [name, entry] of handle.entries()) {
      if (entry.kind === 'directory') {
        if (/^old materials$/i.test(name.trim())) continue;
        await walk(entry, day, pathPrefix + name + '/');
      } else {
        if (/^thumbs\.db$/i.test(name) || name.indexOf('~$') === 0) continue;
        const ext = (name.split('.').pop() || '').toLowerCase();
        if (ext !== 'pdf' && ext !== 'docx') continue;
        if (!matched[day]) matched[day] = [];
        matched[day].push({ name, path: pathPrefix + name, handle: entry, ext });
      }
    }
  }
  for await (const [name, entry] of rootHandle.entries()) {
    if (entry.kind !== 'directory') continue;
    const m = name.trim().match(dayRe);
    const day = m ? parseInt(m[1], 10) : null;
    if (day === null || !liveNums[day]) {
      unmatched.push(name);
      continue;
    }
    if (liveNums[day] !== 1) { unmatched.push(name + ' (ambiguous day number — rename outline days before importing)'); continue; }
    await walk(entry, day, name + '/');
  }
  return { matched, unmatched };
}
/**
 * loadTrainDocsCheckState / saveTrainDocsCheckState — remembers the last checkbox
 * state (checked/unchecked) per file path across Training Materials re-scans, so
 * the operator doesn't have to re-uncheck the same known duplicates every sync. Keyed by
 * the file's path string (same value captured by scanTrainingFolder), not by
 * day/index (which shift as folder contents change). Files never seen before
 * default to checked (no entry in the map). Separate localStorage key from the
 * dps-training-docs IndexedDB store — this is just a small path->boolean map.
 */
const loadTrainDocsCheckState = () => {
  try {
    const s = store.getItem('dps-traindocs-checkstate');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return {};
};
const saveTrainDocsCheckState = (state) => {
  try {
    store.setItem('dps-traindocs-checkstate', JSON.stringify(state));
  } catch (e) {}
};
/** printBlob — opens a PDF blob in a hidden iframe and triggers the browser print dialog. */
function printBlob(
  blob
) {
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {}
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 60000);
  };
}
/** downloadBlob — saves a blob to the user's Downloads folder under the given filename. */
function downloadBlob(
  blob,
  filename
) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/**
 * loadProjects — load personal milestone projects from localStorage.
 * @returns {Object[]} Array of project objects.
 */
const loadProjects = () => {
  try {
    const s = store.getItem('dps-projects');
    if (s) return migrateProjectObjectives(JSON.parse(s));
  } catch (e) {}
  return [];
};
/** saveProjects — persist personal milestone projects to localStorage. */
const saveProjects = (
  projects
) => {
  try {
    store.setItem('dps-projects', JSON.stringify(migrateProjectObjectives(projects)));
  } catch (e) {}
};
/**
 * loadMeetings — load Standup & Meetings log entries from localStorage.
 * @returns {Object[]} Array of meeting objects.
 */
const loadMeetings = () => {
  try {
    const s = store.getItem('dps-meetings');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return [];
};
/** saveMeetings — persist the Standup & Meetings log to localStorage. */
const saveMeetings = (
  meetings
) => {
  try {
    store.setItem('dps-meetings', JSON.stringify(meetings));
  } catch (e) {}
};
/**
 * loadMeetingTypes — load the editable predefined meeting type list from localStorage.
 * @returns {string[]} Array of meeting type labels.
 */
const loadMeetingTypes = () => {
  try {
    const s = store.getItem('dps-meeting-types');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return ['Standup', '1:1', 'Team Meeting', 'Training', 'Other'];
};
/** saveMeetingTypes — persist the editable meeting type list to localStorage. */
const saveMeetingTypes = (
  types
) => {
  try {
    store.setItem('dps-meeting-types', JSON.stringify(types));
  } catch (e) {}
};
/**
 * loadDeptProjects — load department project buckets from localStorage.
 * @returns {Object} Map of bucket IDs to project arrays.
 */
const loadDeptProjects = function () {
  try {
    var s = store.getItem('dps-dept-projects');
    if (s) return migrateDepartmentProjectObjectives(JSON.parse(s));
  } catch (e) {}
  return {
    emailManagement: [],
    publicBoards: [],
    videoBoard: [],
    repairScrap: [],
    inventory: [],
    wikiEditor: [],
  };
};
/** saveDeptProjects — persist department project buckets to localStorage. */
const saveDeptProjects =
  function (dp) {
    try {
      store.setItem('dps-dept-projects', JSON.stringify(migrateDepartmentProjectObjectives(dp)));
    } catch (e) {}
  };
/**
 * loadDeptLog — load department audit log entries from localStorage.
 * @returns {Object[]} Array of audit log entry objects.
 */
const loadDeptLog = function () {
  try {
    var s = store.getItem('dps-dept-log');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return [];
};

