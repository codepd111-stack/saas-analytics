import { useState } from 'react'
import axios from 'axios'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'

const API = 'http://localhost:8000'

const pastel = {
  green: '#b7d7c0',
  lavender: '#c9c3e8',
  peach: '#f5c9b3',
  sky: '#b3d4f5',
  rose: '#f5b3c8',
  bg: '#f9f7f4',
  card: '#ffffff',
  text: '#2d2d2d',
  muted: '#9a9a9a'
}

const card = {
  background: pastel.card,
  borderRadius: '16px',
  padding: '24px',
  marginBottom: '16px',
  border: '1px solid #efefef'
}

const input = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: '10px',
  border: '1px solid #e8e8e8',
  background: pastel.bg,
  fontSize: '14px',
  outline: 'none',
  marginBottom: '12px'
}

const btn = (color) => ({
  padding: '10px 20px',
  borderRadius: '10px',
  border: 'none',
  background: color,
  fontSize: '14px',
  fontWeight: 500,
  cursor: 'pointer',
  color: pastel.text
})

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [authError, setAuthError] = useState('')

  const [datasets, setDatasets] = useState([])
  const [selected, setSelected] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)

  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [querying, setQuerying] = useState(false)

  const headers = { Authorization: `Bearer ${token}` }

  const auth = async () => {
    setAuthError('')
    try {
      const res = await axios.post(`${API}/${authMode}`, { email, password })
      const t = res.data.token
      setToken(t)
      localStorage.setItem('token', t)
      loadDatasets(t)
    } catch {
      setAuthError('wrong email or password')
    }
  }

  const loadDatasets = async (t) => {
    const res = await axios.get(`${API}/datasets`, { headers: { Authorization: `Bearer ${t || token}` } })
    setDatasets(res.data)
  }

  const upload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const form = new FormData()
    form.append('file', file)
    await axios.post(`${API}/upload`, form, { headers })
    loadDatasets()
  }

  const analyse = async (id) => {
    setSelected(id)
    setAnalysis(null)
    setAnswer('')
    setLoading(true)
    const res = await axios.get(`${API}/analyse/${id}`, { headers })
    setAnalysis(res.data)
    setLoading(false)
  }

  const askQuestion = async () => {
    if (!question.trim()) return
    setQuerying(true)
    const res = await axios.post(`${API}/query`, { dataset_id: selected, question }, { headers })
    setAnswer(res.data.answer)
    setQuerying(false)
  }

  const logout = () => {
    setToken('')
    localStorage.removeItem('token')
    setDatasets([])
    setAnalysis(null)
  }

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: pastel.bg }}>
        <div style={{ ...card, width: '360px', textAlign: 'center' }}>
          <div style={{ fontSize: '28px', marginBottom: '4px' }}>📊</div>
          <h1 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '4px' }}>Analytics</h1>
          <p style={{ color: pastel.muted, fontSize: '13px', marginBottom: '24px' }}>upload your data, get instant insights</p>

          <input style={input} placeholder="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input style={input} placeholder="password" type="password" value={password} onChange={e => setPassword(e.target.value)} />

          {authError && <p style={{ color: '#e07070', fontSize: '13px', marginBottom: '12px' }}>{authError}</p>}

          <button style={{ ...btn(pastel.green), width: '100%', marginBottom: '12px' }} onClick={auth}>
            {authMode === 'login' ? 'sign in' : 'create account'}
          </button>

          <p style={{ fontSize: '13px', color: pastel.muted }}>
            {authMode === 'login' ? "don't have an account? " : 'already have one? '}
            <span style={{ color: pastel.text, cursor: 'pointer', fontWeight: 500 }}
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              {authMode === 'login' ? 'sign up' : 'sign in'}
            </span>
          </p>
        </div>
      </div>
    )
  }

  const forecastData = analysis?.forecast?.map((v, i) => ({ day: `+${i + 1}`, value: v })) || []

  const historicalData = analysis ? (() => {
    const col = analysis.target_col
    return analysis.preview.map((row, i) => ({
      i,
      value: row[col],
      anomaly: analysis.anomalies.includes(i)
    }))
  })() : []

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 16px' }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 600 }}>📊 Analytics</h1>
          <p style={{ color: pastel.muted, fontSize: '13px' }}>your personal data insights</p>
        </div>
        <button style={btn('#f0eded')} onClick={logout}>sign out</button>
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <p style={{ fontWeight: 500 }}>your datasets</p>
          <label style={{ ...btn(pastel.lavender), cursor: 'pointer' }}>
            + upload csv
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }} onChange={upload} />
          </label>
        </div>

        {datasets.length === 0 ? (
          <p style={{ color: pastel.muted, fontSize: '14px' }}>no datasets yet — upload a csv to get started</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {datasets.map(d => (
              <button key={d.id} onClick={() => analyse(d.id)}
                style={{ ...btn(selected === d.id ? pastel.sky : '#f5f5f5'), fontSize: '13px' }}>
                {d.filename}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && (
        <div style={{ ...card, textAlign: 'center', color: pastel.muted }}>
          analysing your data...
        </div>
      )}

      {analysis && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            {Object.entries(analysis.eda).map(([col, stats]) => (
              <div key={col} style={{ ...card, marginBottom: 0, background: pastel.bg }}>
                <p style={{ fontSize: '12px', color: pastel.muted, marginBottom: '8px' }}>{col}</p>
                <p style={{ fontSize: '18px', fontWeight: 600 }}>{stats.mean}</p>
                <p style={{ fontSize: '12px', color: pastel.muted }}>avg · min {stats.min} · max {stats.max}</p>
              </div>
            ))}
          </div>

          {analysis.anomalies.length > 0 && (
            <div style={{ ...card, background: '#fff8f5', border: '1px solid #f5d5c5' }}>
              <p style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>⚠️ anomalies detected</p>
              <p style={{ fontSize: '13px', color: pastel.muted }}>unusual values found at rows {analysis.anomalies.join(', ')}</p>
            </div>
          )}

          {analysis.forecast && (
            <div style={card}>
              <p style={{ fontWeight: 500, marginBottom: '4px' }}>30-day forecast</p>
              <p style={{ fontSize: '12px', color: pastel.muted, marginBottom: '16px' }}>predicted values for {analysis.target_col}</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={forecastData}>
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={60} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #eee', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="value" stroke={pastel.lavender} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div style={card}>
            <p style={{ fontWeight: 500, marginBottom: '16px' }}>ask a question</p>
            <input
              style={input}
              placeholder="e.g. what is the total revenue? which month had the most sales?"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && askQuestion()}
            />
            <button style={btn(pastel.peach)} onClick={askQuestion} disabled={querying}>
              {querying ? 'thinking...' : 'ask'}
            </button>
            {answer && (
              <div style={{ marginTop: '16px', padding: '14px', background: pastel.bg, borderRadius: '10px' }}>
                <p style={{ fontSize: '13px', color: pastel.muted, marginBottom: '4px' }}>answer</p>
                <p style={{ fontSize: '15px', fontWeight: 500 }}>{answer}</p>
              </div>
            )}
          </div>

          <div style={card}>
            <p style={{ fontWeight: 500, marginBottom: '12px' }}>data preview</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr>
                    {analysis.columns.map(c => (
                      <th key={c} style={{ textAlign: 'left', padding: '8px 12px', color: pastel.muted, fontWeight: 500, borderBottom: '1px solid #f0f0f0' }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.preview.map((row, i) => (
                    <tr key={i} style={{ background: analysis.anomalies.includes(i) ? '#fff8f5' : 'white' }}>
                      {analysis.columns.map(c => (
                        <td key={c} style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8' }}>{row[c]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}