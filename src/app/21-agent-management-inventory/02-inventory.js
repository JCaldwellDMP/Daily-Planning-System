// ── Section 28: Department: Inventory ──
// Tracks equipment, locations, and identifiers for the department inventory view.

var INV_KEY = 'dps-inventory';
var INV_LOC_KEY = 'dps-inventory-locations';
var INV_ID_KEY = 'dps-inventory-identifiers';
var DEFAULT_LOCATIONS = ['Public Board', 'Test Cell', 'Storage'];
var DEFAULT_IDENTIFIERS = [
  { key: 'serial', label: 'Serial Number' },
  { key: 'sim', label: 'SIM Number' },
  { key: 'mac', label: 'MAC Address' },
  { key: 'model', label: 'Model Number' },
];
/**
 * blankInvItem — generate a blank inventory item object with default fields.
 * @returns {Object} New inventory item with id, name, location, identifier, quantity, notes.
 */
function blankInvItem() {
  return {
    id: nid(),
    name: '',
    dept: 'Tech Support',
    location: '',
    subLocation: '',
    status: 'Active',
    loanedDate: '',
    loanedTo: '',
    serial: { on: false, val: '' },
    sim: { on: false, val: '' },
    mac: { on: false, val: '' },
    model: { on: false, val: '' },
    notes: '',
  };
}
/**
 * InventoryTab — department equipment inventory management tab.
 * Full CRUD for inventory items with location and identifier tracking.
 * Data persists to localStorage under INV_KEY, INV_LOC_KEY, INV_ID_KEY.
 */
function InventoryTab() {
  var [items, setItems] = useState(function () {
    try {
      var v = store.getItem(INV_KEY);
      return v ? JSON.parse(v) : [];
    } catch (e) {
      return [];
    }
  });
  var [locations, setLocations] = useState(function () {
    try {
      var v = store.getItem(INV_LOC_KEY);
      return v ? JSON.parse(v) : DEFAULT_LOCATIONS.slice();
    } catch (e) {
      return DEFAULT_LOCATIONS.slice();
    }
  });
  var [identifiers, setIdentifiers] = useState(function () {
    try {
      var v = store.getItem(INV_ID_KEY);
      return v ? JSON.parse(v) : DEFAULT_IDENTIFIERS.slice();
    } catch (e) {
      return DEFAULT_IDENTIFIERS.slice();
    }
  });
  var [search, setSearch] = useState('');
  var [filterDept, setFilterDept] = useState('all');
  var [filterStatus, setFilterStatus] = useState('all');
  var [sortBy, setSortBy] = useState('name');
  var [showAdd, setShowAdd] = useState(false);
  var [editId, setEditId] = useState(null);
  var [draft, setDraft] = useState(blankInvItem());
  const [formError,setFormError]=useState(''),draftBase=useRef(''),nameRef=useRef(null);
  const allowClose=useDraftGuard(showAdd&&draftBase.current!==JSON.stringify(draft),'inventory device');
  var [showLocEdit, setShowLocEdit] = useState(false);
  var [newLoc, setNewLoc] = useState('');
  var [newIdLabel, setNewIdLabel] = useState('');
  function saveItems(next) {
    setItems(next);
    try {
      store.setItem(INV_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function saveLocs(next) {
    setLocations(next);
    try {
      store.setItem(INV_LOC_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function saveIds(next) {
    setIdentifiers(next);
    try {
      store.setItem(INV_ID_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function hydrateIds(base, ids) {
    var d = Object.assign({}, base);
    ids.forEach(function (id) {
      if (!d[id.key]) d[id.key] = { on: false, val: '' };
    });
    return d;
  }
  function openAdd() {
    const next=hydrateIds(blankInvItem(),identifiers);draftBase.current=JSON.stringify(next);setDraft(next);setFormError('');
    setEditId(null);
    setShowAdd(true);
  }
  function openEdit(item) {
    const next=hydrateIds(JSON.parse(JSON.stringify(item)),identifiers);draftBase.current=JSON.stringify(next);setDraft(next);setFormError('');
    setEditId(item.id);
    setShowAdd(true);
  }
  function handleSave() {
    if (!draft.name.trim()) {
      setFormError('Enter a product name.');nameRef.current?.focus();
      return;
    }
    if (editId) {
      saveItems(
        items.map(function (i) {
          return String(i.id) === String(editId) ? draft : i;
        })
      );
    } else {
      saveItems(items.concat([draft]));
    }
    setShowAdd(false);
  }
  function handleDelete(id) {
    if (!window.confirm('Delete this device from inventory?')) return;
    saveItems(
      items.filter(function (i) {
        return String(i.id) !== String(id);
      })
    );
  }
  function setField(k, v) {
    setDraft(function (d) {
      var n = Object.assign({}, d);
      n[k] = v;
      return n;
    });
  }
  function setInventoryStatus(status) {
    const today = localISO();
    setDraft((item) => ({
      ...item, status,
      ...(status === 'Loaner' && item.status !== 'Loaner' && !item.loanedDate && { loanedDate: today }),
    }));
  }
  function setIdField(type, k, v) {
    setDraft(function (d) {
      var n = Object.assign({}, d);
      n[type] = Object.assign({}, d[type]);
      n[type][k] = v;
      return n;
    });
  }
  var sq = search.toLowerCase();
  var filtered = items.filter(function (i) {
    if (filterDept !== 'all' && i.dept !== filterDept) return false;
    if (filterStatus !== 'all' && i.status !== filterStatus) return false;
    if (sq) {
      var idStr = identifiers
        .map(function (id) {
          var f = i[id.key];
          return f && f.on ? f.val : '';
        })
        .join(' ');
      var hay = (i.name + ' ' + idStr).toLowerCase();
      if (hay.indexOf(sq) < 0) return false;
    }
    return true;
  });
  filtered = filtered.slice().sort(function (a, b) {
    if (sortBy === 'dept') return (a.dept || '').localeCompare(b.dept || '');
    if (sortBy === 'location') return (a.location || '').localeCompare(b.location || '');
    if (sortBy === 'status') return (a.status || '').localeCompare(b.status || '');
    return (a.name || '').localeCompare(b.name || '');
  });
  var MO2 = MO;
  var statColor = function (s) {
    return s === 'Active' ? C.gr : s === 'Loaner' ? C.yl : C.mu;
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { padding: '10px 0' } },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 } },
      /*#__PURE__*/ React.createElement('input', {
        value: search,
        onChange: function (e) {
          setSearch(e.target.value);
        },
        placeholder: 'Search name or identifier...',
        style: {
          fontFamily: MO2,
          fontSize: 11,
          padding: '5px 10px',
          borderRadius: 6,
          border: '1px solid ' + C.bo,
          background: C.su,
          color: C.tx,
          flex: 1,
          minWidth: 140,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'select',
        {
          value: filterDept,
          onChange: function (e) {
            setFilterDept(e.target.value);
          },
          style: {
            fontFamily: MO2,
            fontSize: 11,
            padding: '5px 8px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.su,
            color: C.tx,
          },
        },
        /*#__PURE__*/ React.createElement('option', { value: 'all' }, 'All Depts'),
        /*#__PURE__*/ React.createElement('option', { value: 'Tech Support' }, 'Tech Support'),
        /*#__PURE__*/ React.createElement('option', { value: 'Training' }, 'Training')
      ),
      /*#__PURE__*/ React.createElement(
        'select',
        {
          value: filterStatus,
          onChange: function (e) {
            setFilterStatus(e.target.value);
          },
          style: {
            fontFamily: MO2,
            fontSize: 11,
            padding: '5px 8px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.su,
            color: C.tx,
          },
        },
        /*#__PURE__*/ React.createElement('option', { value: 'all' }, 'All Status'),
        /*#__PURE__*/ React.createElement('option', { value: 'Active' }, 'Active'),
        /*#__PURE__*/ React.createElement('option', { value: 'Loaner' }, 'Loaner'),
        /*#__PURE__*/ React.createElement('option', { value: 'Retired' }, 'Retired')
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            setShowLocEdit(true);
          },
          style: {
            fontFamily: MO2,
            fontSize: 12,
            padding: '5px 9px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.ca,
            color: C.mu,
            cursor: 'pointer',
          },
          title: 'Edit location list',
        },
        '\u2699'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: openAdd,
          style: {
            fontFamily: MO2,
            fontSize: 11,
            fontWeight: 'bold',
            padding: '5px 14px',
            borderRadius: 6,
            border: 'none',
            background: C.bl,
            color: '#fff',
            cursor: 'pointer',
          },
        },
        '+ Add Device'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 8 } },
      filtered.length,
      ' of ',
      items.length,
      ' devices'
    ),
    filtered.length === 0
      ? /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: '1px dashed ' + C.bo,
              borderRadius: 10,
              padding: '40px 20px',
              textAlign: 'center',
              fontFamily: MO2,
              fontSize: 12,
              color: C.mu,
            },
          },
          'No devices found. Add one with the button above.'
        )
      : /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          filtered.map(function (item) {
            var ids = [];
            identifiers.forEach(function (id) {
              var f = item[id.key];
              if (f && f.on && f.val) ids.push(id.label.split(' ')[0] + ': ' + f.val);
            });
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: item.id,
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO2, fontSize: 13, fontWeight: 'bold', color: C.tx } },
                    item.name
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '1px 7px',
                        borderRadius: 10,
                        background: item.dept === 'Training' ? C.pu + '22' : C.bl + '22',
                        color: item.dept === 'Training' ? C.pu : C.bl,
                      },
                    },
                    item.dept
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '1px 7px',
                        borderRadius: 10,
                        background: statColor(item.status) + '22',
                        color: statColor(item.status),
                      },
                    },
                    item.status
                  ),
                  item.location &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO2, fontSize: 10, color: C.mu } },
                      item.location
                    ),
                  item.subLocation &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO2, fontSize: 10, color: C.mu } },
                      item.subLocation
                    )
                ),
                ids.length > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginTop: 3 } },
                    ids.join(' · ')
                  ),
                item.status === 'Loaner' &&
                  (item.loanedTo || item.loanedDate) &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 10, color: C.yl, marginTop: 3 } },
                    'Loaned to: ' +
                      (item.loanedTo || '—') +
                      (item.loanedDate
                        ? ' on ' + fmtShortDate(item.loanedDate + 'T12:00:00'.slice(item.loanedDate.length))
                        : '')
                  ),
                item.notes &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        color: C.mu,
                        marginTop: 3,
                        fontStyle: 'italic',
                      },
                    },
                    item.notes
                  )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      openEdit(item);
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '3px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.pu + '44',
                      background: C.pu + '11',
                      color: C.pu,
                      cursor: 'pointer',
                    },
                  },
                  'Edit'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      handleDelete(item.id);
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '3px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.rd + '44',
                      background: C.rd + '11',
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  'Del'
                )
              )
            );
          })
        ),
    showAdd &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.su,
              border: '1px solid ' + C.bo,
              borderRadius: 12,
              padding: 20,
              width: '100%',
              maxWidth: 480,
              maxHeight: '85vh',
              overflowY: 'auto',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 14, fontWeight: 'bold', color: C.tx, marginBottom: 14 } },
            editId ? 'Edit Device' : 'Add Device'
          ),
          formError&&React.createElement('p',{role:'alert',style:{color:C.yl}},formError),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Product Name *'
          ),
          /*#__PURE__*/ React.createElement('input', {
            ref:nameRef,'aria-label':'Product name','aria-invalid':!!formError&&!draft.name.trim(),value: draft.name,
            onChange: function (e) {
              setFormError('');setField('name', e.target.value);
            },
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              marginBottom: 10,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 10, marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'Department'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: draft.dept,
                  onChange: function (e) {
                    setField('dept', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: 'Tech Support' }, 'Tech Support'),
                /*#__PURE__*/ React.createElement('option', { value: 'Training' }, 'Training')
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'Location'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: draft.location,
                  onChange: function (e) {
                    setField('location', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: '' }, '-- Select --'),
                locations.map(function (l) {
                  return /*#__PURE__*/ React.createElement('option', { key: l, value: l }, l);
                })
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Sub-Location ',
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { color: C.bo } },
              '(cabinet, desk, agent, etc.)'
            )
          ),
          /*#__PURE__*/ React.createElement('input', {
            value: draft.subLocation || '',
            onChange: function (e) {
              setField('subLocation', e.target.value);
            },
            placeholder: 'e.g. Cabinet B, shared workbench...',
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              marginBottom: 10,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Status'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 10 } },
            ['Active', 'Loaner', 'Retired'].map(function (s) {
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: s,
                  onClick: function () {
                    setInventoryStatus(s);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '4px 12px',
                    borderRadius: 6,
                    border: '1px solid ' + (draft.status === s ? statColor(s) : C.bo),
                    background: draft.status === s ? statColor(s) + '22' : C.ca,
                    color: draft.status === s ? statColor(s) : C.mu,
                    cursor: 'pointer',
                  },
                },
                s
              );
            })
          ),
          draft.status === 'Loaner' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 10, marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                  'Date Loaned Out'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'date',
                  value: draft.loanedDate,
                  onChange: function (e) {
                    setField('loanedDate', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                  'Loaned To'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: draft.loanedTo,
                  onChange: function (e) {
                    setField('loanedTo', e.target.value);
                  },
                  placeholder: 'Person or team...',
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                })
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 6 } },
            'Identifiers'
          ),
          identifiers.map(function (idDef) {
            var type = idDef.key;
            var label = idDef.label;
            var obj = draft[type] || { on: false, val: '' };
            return /*#__PURE__*/ React.createElement(
              'div',
              { key: type, style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'checkbox',
                checked: obj.on,
                onChange: function (e) {
                  setIdField(type, 'on', e.target.checked);
                },
                style: { cursor: 'pointer' },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO2, fontSize: 11, color: obj.on ? C.tx : C.mu, width: 100 } },
                label
              ),
              obj.on &&
                /*#__PURE__*/ React.createElement('input', {
                  value: obj.val,
                  onChange: function (e) {
                    setIdField(type, 'val', e.target.value);
                  },
                  placeholder: label + '...',
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '4px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    flex: 1,
                  },
                })
            );
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4, marginTop: 6 } },
            'Notes'
          ),
          /*#__PURE__*/ React.createElement('textarea', {
            value: draft.notes,
            onChange: function (e) {
              setField('notes', e.target.value);
            },
            rows: 2,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              resize: 'vertical',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  if(allowClose())setShowAdd(false);
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  padding: '6px 14px',
                  borderRadius: 6,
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
                onClick: handleSave,
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 20px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.bl,
                  color: '#fff',
                  cursor: 'pointer',
                },
              },
              'Save'
            )
          )
        )
      ),
    showLocEdit &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.su,
              border: '1px solid ' + C.bo,
              borderRadius: 12,
              padding: 20,
              width: '100%',
              maxWidth: 380,
              maxHeight: '85vh',
              overflowY: 'auto',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 13, fontWeight: 'bold', color: C.tx, marginBottom: 16 } },
            'Manage Settings'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            'LOCATIONS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 } },
            locations.map(function (l) {
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: l,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: C.ca,
                    borderRadius: 6,
                    padding: '6px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO2, fontSize: 11, color: C.tx } },
                  l
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      if (window.confirm('Remove location "' + l + '"?'))
                        saveLocs(
                          locations.filter(function (x) {
                            return x !== l;
                          })
                        );
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '2px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.rd + '44',
                      background: C.rd + '11',
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  'Remove'
                )
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 20 } },
            /*#__PURE__*/ React.createElement('input', {
              value: newLoc,
              onChange: function (e) {
                setNewLoc(e.target.value);
              },
              placeholder: 'New location...',
              style: {
                fontFamily: MO2,
                fontSize: 11,
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.tx,
                flex: 1,
              },
            }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  var l = newLoc.trim();
                  if (!l || locations.indexOf(l) >= 0) return;
                  saveLocs(locations.concat([l]));
                  setNewLoc('');
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.gr,
                  color: '#000',
                  cursor: 'pointer',
                },
              },
              'Add'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            'IDENTIFIERS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 } },
            identifiers.map(function (id, idx) {
              var isDefault = DEFAULT_IDENTIFIERS.some(function (d) {
                return d.key === id.key;
              });
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: id.key,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: C.ca,
                    borderRadius: 6,
                    padding: '6px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0 } },
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (idx === 0) return;
                        var a = identifiers.slice();
                        var t = a[idx - 1];
                        a[idx - 1] = a[idx];
                        a[idx] = t;
                        saveIds(a);
                      },
                      disabled: idx === 0,
                      style: {
                        fontFamily: MO2,
                        fontSize: 9,
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid ' + C.bo,
                        background: 'transparent',
                        color: idx === 0 ? C.bo : C.mu,
                        cursor: idx === 0 ? 'default' : 'pointer',
                        lineHeight: 1.4,
                      },
                    },
                    'up'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (idx === identifiers.length - 1) return;
                        var a = identifiers.slice();
                        var t = a[idx + 1];
                        a[idx + 1] = a[idx];
                        a[idx] = t;
                        saveIds(a);
                      },
                      disabled: idx === identifiers.length - 1,
                      style: {
                        fontFamily: MO2,
                        fontSize: 9,
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid ' + C.bo,
                        background: 'transparent',
                        color: idx === identifiers.length - 1 ? C.bo : C.mu,
                        cursor: idx === identifiers.length - 1 ? 'default' : 'pointer',
                        lineHeight: 1.4,
                      },
                    },
                    'dn'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO2, fontSize: 11, color: C.tx, flex: 1 } },
                  id.label
                ),
                !isDefault &&
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (window.confirm('Remove identifier?'))
                          saveIds(
                            identifiers.filter(function (x) {
                              return x.key !== id.key;
                            })
                          );
                      },
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 5,
                        border: '1px solid ' + C.rd + '44',
                        background: C.rd + '11',
                        color: C.rd,
                        cursor: 'pointer',
                      },
                    },
                    'Remove'
                  )
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 14 } },
            /*#__PURE__*/ React.createElement('input', {
              value: newIdLabel,
              onChange: function (e) {
                setNewIdLabel(e.target.value);
              },
              placeholder: 'New identifier name...',
              style: {
                fontFamily: MO2,
                fontSize: 11,
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.tx,
                flex: 1,
              },
            }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  var lbl = newIdLabel.trim();
                  if (!lbl) return;
                  var key = lbl.toLowerCase().replace(/[^a-z0-9]/g, '_');
                  if (
                    identifiers.some(function (x) {
                      return x.key === key;
                    })
                  )
                    return;
                  saveIds(identifiers.concat([{ key: key, label: lbl }]));
                  setNewIdLabel('');
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.gr,
                  color: '#000',
                  cursor: 'pointer',
                },
              },
              'Add'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setShowLocEdit(false);
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  padding: '6px 14px',
                  borderRadius: 6,
                  border: '1px solid ' + C.bo,
                  background: 'transparent',
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              'Done'
            )
          )
        )
      )
  );
}

