import { useEffect, useState } from 'react'
import { api, login, logout } from './api'
import './App.css'

export default function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [patients, setPatients] = useState([])
  const [practitioners, setPractitioners] = useState([])
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [activeTab, setActiveTab] = useState('vitals')

  // Modals & Forms
  const [showAddPatient, setShowAddPatient] = useState(false)
  const [editingPatient, setEditingPatient] = useState(null) // State for edit mode
  const [showAddObs, setShowAddObs] = useState(false)
  const [showAddCond, setShowAddCond] = useState(false)
  const [showAddEnc, setShowAddEnc] = useState(false)

  const [newPatient, setNewPatient] = useState({ family_name: '', given_name: '', gender: 'unknown', birth_date: '' })
  const [newObs, setNewObs] = useState({ type: 'blood-pressure', value: '', unit: 'mmHg' })
  const [newCond, setNewCond] = useState({ code: '', status: 'active' })
  const [newEnc, setNewEnc] = useState({ practitioner: '', start_date: new Date().toISOString().split('T')[0] })

  // Data states
  const [observations, setObservations] = useState([])
  const [conditions, setConditions] = useState([])
  const [encounters, setEncounters] = useState([])

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [isAuth, setIsAuth] = useState(!!localStorage.getItem('access'))

  // API Handlers
  async function handleLogin(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(username, password); setIsAuth(true); }
    catch (err) { setError('Login failed. Check credentials.'); }
    finally { setLoading(false); }
  }

  async function loadPatients() {
    setLoading(true);
    try {
      const data = await api.get('/api/patients/').json()
      setPatients(Array.isArray(data) ? data : (data.results || []))
    } catch (err) { setError('Failed to load patients.'); }
    finally { setLoading(false); }
  }

  async function loadPractitioners() {
    try {
      const data = await api.get('/api/practitioners/').json()
      const list = Array.isArray(data) ? data : (data.results || [])
      setPractitioners(list)
    } catch (err) {
      console.error('Failed to load practitioners:', err)
    }
  }

  async function loadPatientDetails(patientId) {
    setDetailLoading(true)
    try {
      const [obs, cond, enc] = await Promise.all([
        api.get(`/api/patients/${patientId}/observations/`).json(),
        api.get(`/api/patients/${patientId}/conditions/`).json(),
        api.get(`/api/patients/${patientId}/encounters/`).json()
      ])
      setObservations(obs); setConditions(cond); setEncounters(enc);
    } catch (err) { console.error(err); }
    finally { setDetailLoading(false); }
  }

  // CREATE / UPDATE Handlers
  async function handleSavePatient(e) {
    e.preventDefault(); setLoading(true);
    try {
      const fhir = {
        resourceType: 'Patient',
        name: [{ family: newPatient.family_name, given: [newPatient.given_name] }],
        gender: newPatient.gender,
        birthDate: newPatient.birth_date
      }

      if (editingPatient) {
        await api.put(`/api/patients/${editingPatient.id}/`, { json: fhir }).json()
      } else {
        await api.post('/api/patients/', { json: fhir }).json()
      }

      setShowAddPatient(false);
      setEditingPatient(null);
      setNewPatient({ family_name: '', given_name: '', gender: 'unknown', birth_date: '' });
      loadPatients();
    } catch (err) { setError('Failed to save patient.'); }
    finally { setLoading(false); }
  }

  async function handleDeletePatient(e, patientId) {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this patient record? This cannot be undone.')) return;

    setLoading(true);
    try {
      await api.delete(`/api/patients/${patientId}/`)
      if (selectedPatient?.id === patientId) setSelectedPatient(null)
      loadPatients();
    } catch (err) { setError('Failed to delete patient.'); }
    finally { setLoading(false); }
  }

  function handleEditClick(e, patient) {
    e.stopPropagation();
    setEditingPatient(patient);
    setNewPatient({
      family_name: patient.name?.[0]?.family || '',
      given_name: patient.name?.[0]?.given?.[0] || '',
      gender: patient.gender || 'unknown',
      birth_date: patient.birthDate || ''
    });
    setShowAddPatient(true);
  }

  // Other resource handlers (Obs, Cond, Enc)
  async function handleCreateObs(e) {
    e.preventDefault(); setDetailLoading(true);
    try {
      const units = { 'blood-pressure': 'mmHg', 'heart-rate': 'bpm', 'temperature': 'C', 'weight': 'kg', 'height': 'cm' }
      const fhir = {
        resourceType: 'Observation',
        patient: selectedPatient.id,
        observation_type: newObs.type,
        value: parseFloat(newObs.value),
        unit: units[newObs.type] || 'unit',
        effective_date: new Date().toISOString()
      }
      await api.post('/api/observations/', { json: fhir }).json()
      setShowAddObs(false); loadPatientDetails(selectedPatient.id);
    } catch (err) { setError('Failed to add vital sign.'); }
    finally { setDetailLoading(false); }
  }

  async function handleCreateCond(e) {
    e.preventDefault(); setDetailLoading(true);
    try {
      const fhir = { patient: selectedPatient.id, code: newCond.code, clinical_status: newCond.status, onset_date: new Date().toISOString().split('T')[0] }
      await api.post('/api/conditions/', { json: fhir }).json()
      setShowAddCond(false); loadPatientDetails(selectedPatient.id);
    } catch (err) { setError('Failed to add condition.'); }
    finally { setDetailLoading(false); }
  }

  async function handleCreateEnc(e) {
    e.preventDefault(); setDetailLoading(true);
    try {
      const fhir = { patient: selectedPatient.id, practitioner: newEnc.practitioner, start_date: new Date(newEnc.start_date).toISOString(), status: 'finished' }
      await api.post('/api/encounters/', { json: fhir }).json()
      setShowAddEnc(false); loadPatientDetails(selectedPatient.id);
    } catch (err) { setError('Failed to add visit.'); }
    finally { setDetailLoading(false); }
  }

  function handlePatientClick(patient) {
    if (selectedPatient?.id === patient.id) {
      setSelectedPatient(null)
    } else {
      setSelectedPatient(patient); setActiveTab('vitals'); loadPatientDetails(patient.id);
    }
  }

  useEffect(() => { if (isAuth) { loadPatients(); loadPractitioners(); } }, [isAuth])

  if (!isAuth) return (
    <div className="login-page">
      <div className="card login-card">
        <h1>FHIR Portal</h1>
        <form onSubmit={handleLogin}>
          <div className="form-group"><label>Username</label><input value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
          <div className="form-group"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button className="btn-primary" style={{ width: '100%' }} type="submit">Sign In</button>
        </form>
        {error && <div className="error-msg">{error}</div>}
      </div>
    </div>
  )

  return (
    <main className="app-container">
      {loading && <div className="loading-overlay"><div className="spinner">Processing...</div></div>}

      <header className="header">
        <div><h1>Patient Dashboard</h1><p>{patients.length} records</p></div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-primary" onClick={() => { setEditingPatient(null); setNewPatient({ family_name: '', given_name: '', gender: 'unknown', birth_date: '' }); setShowAddPatient(true); }}>+ New Patient</button>
          <button className="btn-secondary" onClick={loadPatients}>Refresh</button>
          <button className="btn-primary" onClick={() => { logout(); setIsAuth(false); }} style={{ background: 'var(--secondary)' }}>Logout</button>
        </div>
      </header>

      {showAddPatient && (
        <div className="modal-overlay">
          <div className="card modal-content">
            <h2>{editingPatient ? 'Edit Patient' : 'New Patient'}</h2>
            <form onSubmit={handleSavePatient}>
              <div className="form-grid">
                <div className="form-group"><label>First Name</label><input value={newPatient.given_name} onChange={(e) => setNewPatient({ ...newPatient, given_name: e.target.value })} required /></div>
                <div className="form-group"><label>Last Name</label><input value={newPatient.family_name} onChange={(e) => setNewPatient({ ...newPatient, family_name: e.target.value })} required /></div>
                <div className="form-group"><label>Gender</label><select value={newPatient.gender} onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
                <div className="form-group"><label>Birth Date</label><input type="date" value={newPatient.birth_date} onChange={(e) => setNewPatient({ ...newPatient, birth_date: e.target.value })} required /></div>
              </div>
              <div className="modal-actions"><button type="submit" className="btn-primary">Save Changes</button><button type="button" onClick={() => setShowAddPatient(false)} className="btn-secondary">Cancel</button></div>
            </form>
          </div>
        </div>
      )}

      <div className="patient-grid">
        {patients.map(p => (
          <div key={p.id} className={`card patient-card ${selectedPatient?.id === p.id ? 'active' : ''}`} onClick={() => handlePatientClick(p)}>
            <div className="patient-info">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{p.name?.[0]?.family}, {p.name?.[0]?.given?.[0]}</h3>
                <div className="patient-actions">
                  <button className="icon-btn" onClick={(e) => handleEditClick(e, p)}>✏️</button>
                  <button className="icon-btn delete" onClick={(e) => handleDeletePatient(e, p.id)}>🗑️</button>
                </div>
              </div>
              <div className="patient-meta"><span className="badge badge-gray">{p.gender}</span><span>{p.birthDate}</span></div>
            </div>

            {selectedPatient?.id === p.id && (
              <div className="patient-details-expanded" onClick={e => e.stopPropagation()}>
                <div className="tab-header">
                  <button className={`tab-btn ${activeTab === 'vitals' ? 'active' : ''}`} onClick={() => setActiveTab('vitals')}>Vitals</button>
                  <button className={`tab-btn ${activeTab === 'conditions' ? 'active' : ''}`} onClick={() => setActiveTab('conditions')}>Conditions</button>
                  <button className={`tab-btn ${activeTab === 'visits' ? 'active' : ''}`} onClick={() => setActiveTab('visits')}>Visits</button>
                </div>

                <div className="tab-content">
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                    <button className="btn-secondary btn-sm" onClick={() => {
                      if (activeTab === 'vitals') setShowAddObs(true)
                      if (activeTab === 'conditions') setShowAddCond(true)
                      if (activeTab === 'visits') setShowAddEnc(true)
                    }}>+ Add {activeTab === 'vitals' ? 'Vital' : activeTab === 'conditions' ? 'Diagnosis' : 'Visit'}</button>
                  </div>

                  {showAddObs && activeTab === 'vitals' && (
                    <form onSubmit={handleCreateObs} className="inline-form">
                      <select value={newObs.type} onChange={e => setNewObs({ ...newObs, type: e.target.value })}><option value="blood-pressure">Blood Pressure</option><option value="heart-rate">Heart Rate</option><option value="temperature">Temperature</option></select>
                      <input type="number" step="0.1" placeholder="Value" value={newObs.value} onChange={e => setNewObs({ ...newObs, value: e.target.value })} required />
                      <button type="submit" className="btn-primary btn-sm">Save</button><button type="button" className="btn-secondary btn-sm" onClick={() => setShowAddObs(false)}>X</button>
                    </form>
                  )}

                  {showAddCond && activeTab === 'conditions' && (
                    <form onSubmit={handleCreateCond} className="inline-form">
                      <input placeholder="Diagnosis name" value={newCond.code} onChange={e => setNewCond({ ...newCond, code: e.target.value })} required />
                      <button type="submit" className="btn-primary btn-sm">Save</button><button type="button" className="btn-secondary btn-sm" onClick={() => setShowAddCond(false)}>X</button>
                    </form>
                  )}

                  {showAddEnc && activeTab === 'visits' && (
                    <form onSubmit={handleCreateEnc} className="inline-form">
                      <select value={newEnc.practitioner} onChange={e => setNewEnc({ ...newEnc, practitioner: e.target.value })} required>
                        <option value="">Select Doctor</option>
                        {practitioners.map(dr => <option key={dr.id} value={dr.id}>Dr. {dr.name?.[0]?.family || 'Unknown'}</option>)}
                      </select>
                      <button type="submit" className="btn-primary btn-sm">Save</button><button type="button" className="btn-secondary btn-sm" onClick={() => setShowAddEnc(false)}>X</button>
                    </form>
                  )}

                  {detailLoading ? <p className="loading-text">Loading...</p> : (
                    <div className="resource-list">
                      {activeTab === 'vitals' && observations.map(o => (
                        <div key={o.id} className="observation-item">
                          <span>{o.code?.text || 'Vital'}</span>
                          <span className="obs-value">{o.valueQuantity?.value} {o.valueQuantity?.unit}</span>
                        </div>
                      ))}
                      {activeTab === 'conditions' && conditions.map(c => (
                        <div key={c.id} className="clinical-item">
                          <span className="item-main">{c.code?.text}</span>
                          <span className="badge badge-gray">Active</span>
                        </div>
                      ))}
                      {activeTab === 'visits' && encounters.map(e => (
                        <div key={e.id} className="clinical-item">
                          <span className="item-main">Visit on {new Date(e.period?.start).toLocaleDateString()}</span>
                          <span className="obs-date">{e.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  )
}