'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, ChartNoAxesCombined, LogOut, RefreshCw, Search } from 'lucide-react'
import type { Breakdown, ReportDays, SearchReport } from '@/shared/google'
import type { ReportResult } from '@/shared/google-status'
import { BrandMark } from '../components/BrandMark'
import { request } from './api'
import s from './reports.module.css'

const count = (value: number) => value.toLocaleString('en-US')
const percent = (value: number) => (value * 100).toFixed(2) + '%'
function Metrics({ values }: { values: [string, string][] }) {
  return <dl className={s.metrics}>{values.map(([name, value]) =>
    <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
}

function Trend({ name, data }: { name: string; data: { date: string; value: number }[] }) {
  const [date, setDate] = useState('')
  const selected = data.find(row => row.date === date)
  const highest = Math.max(...data.map(item => item.value))
  if (!data.length || !highest) return <p>No {name.toLowerCase()} reported during this period.</p>
  return <div className={s.trend}>
    <div><h3>Daily {name.toLowerCase()}</h3><output>{selected ? selected.date + ' · ' + count(selected.value) : 'Peak · ' + count(highest)}</output></div>
    <div className={s.strip} onMouseLeave={() => setDate('')} aria-hidden="true">
      {data.map(row => <div key={row.date} onPointerEnter={() => setDate(row.date)} onPointerDown={() => setDate(row.date)}>
        <i style={{ height: Math.max(row.value / highest * 100, 1) + '%' }}/>
      </div>)}
    </div>
    <div><small>{data[0].date}</small><small>{data.at(-1)?.date}</small></div>
    <details><summary>Daily values</summary>
      <table><thead><tr><th>Date</th><th>{name}</th></tr></thead>
        <tbody>{data.map(row => <tr key={row.date}><td>{row.date}</td><td>{count(row.value)}</td></tr>)}</tbody>
      </table></details>
  </div>
}

function Distribution({ name, rows }: { name: string; rows: Breakdown[] }) {
  const peak = Math.max(1, ...rows.map(row => row.visitors))
  return <section className={s.list}>
    <h3>{name}</h3><p>Visitors</p>
    {!rows.length && <p>No data reported.</p>}
    {rows.map((row, index) => <div key={index}>
      <span>{row.name}</span><b>{count(row.visitors)}</b>
      <i style={{ width: row.visitors / peak * 100 + '%' }}/>
    </div>)}
  </section>
}

function Keywords({ rows }: { rows: SearchReport['keywords'] }) {
  if (!rows.length) return <p>No search queries reported for this period.</p>
  return <div className={s.table} tabIndex={0} role="region" aria-label="Search performance by query">
    <table><thead><tr><th>Search keywords</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Avg. position</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.query}>
        <td>{row.query}</td><td>{count(row.clicks)}</td><td>{count(row.impressions)}</td>
        <td>{percent(row.ctr)}</td><td>{row.position.toFixed(1)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export default function Reports({ configure }: { configure?: () => void }) {
  const [days, setDays] = useState<ReportDays>(28)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState<ReportResult>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setResult(undefined)
    setError('')
    request<ReportResult>('google-reports', { days }).then(data => {
      if (active) setResult(data)
    }).catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [days, refresh])
  const analytics = result?.reports?.analytics
  const search = result?.reports?.search
  const loading = !result && !error
  const setup = configure && <button type="button" className="a-btn primary" onClick={configure}>Google tools <ArrowUpRight size={16}/></button>
  return <div className={s.reports}>
    <header>
      <div><span className="a-kicker">Marketing</span><h1 className="a-heading">Analytics</h1></div>
      <div className={s.actions}>
        {result?.reports && <select aria-label="Reporting period" value={days} onChange={e => setDays(Number(e.target.value) as ReportDays)}>
          {[7,28,90].map(n => <option value={n} key={n}>Last {n} days</option>)}
        </select>}
        <button type="button" className="a-btn" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={16}/>Refresh</button>
      </div>
    </header>
    {loading ? <p role="status">Checking Google reports…</p> : error || result?.error ?
      <p role="alert" className="a-error">{error || result?.error}</p> :
      !result?.reports ? <section className={'a-card ' + s.empty}>
        <i><ChartNoAxesCombined size={30}/></i>
        <h2>{result?.connected ? 'Select reporting properties' : 'Not Connected'}</h2>
        <p>{configure ? 'Choose a GA4 property and a Search Console property in Google tools to see traffic, search queries and rankings.' :
          'Reports will appear here once the Super Admin connects Google and selects reporting properties.'}</p>
        {setup}
      </section> : <>
        <section className={'a-card ' + s.block}>
          <h2><ChartNoAxesCombined/>Google Analytics 4</h2>
          {!analytics ? <p>{result.reports.analyticsError || 'Not Connected'}</p> : <>
            <p>Web traffic for the selected property through yesterday. Visitors are counted once across the full period.</p>
            <Metrics values={[[ 'Visitors',count(analytics.visitors)],['Page views',count(analytics.views)],['Sessions',count(analytics.sessions)]]}/>
            <Trend name="Visitors" data={analytics.daily.map(row => ({ date: row.date, value: row.visitors }))}/>
            <div className={s.columns}>
              <Distribution name="Traffic sources" rows={analytics.sources}/>
              <Distribution name="Devices" rows={analytics.devices}/>
              <Distribution name="Countries" rows={analytics.countries}/>
            </div>
          </>}
        </section>
        <section className={'a-card ' + s.block}>
          <h2><Search/>Google Search Console</h2>
          {!search ? <p>{result.reports.searchError || 'Not Connected'}</p> : <>
            <p>Finalized web search results through yesterday, Pacific time. Recent dates and anonymized search queries may be missing.</p>
            <Metrics values={[[ 'Clicks',count(search.clicks)],['Impressions',count(search.impressions)],
              ['Click-through rate',search.impressions ? percent(search.ctr) : '—'],['Average position',search.impressions ? search.position.toFixed(1) : '—']]}/>
            <Trend name="Clicks" data={search.daily.map(row => ({ date: row.date, value: row.clicks }))}/>
            <Keywords rows={search.keywords}/>
          </>}
        </section>
        {setup}
      </>}
  </div>
}

export function ViewerHome() {
  const [error, setError] = useState('')
  useEffect(() => {
    const expire = () => location.replace('/admin/login')
    const reload = (event: PageTransitionEvent) => { if (event.persisted) location.reload() }
    window.addEventListener('callco-session-expired', expire)
    window.addEventListener('pageshow', reload)
    return () => {
      window.removeEventListener('callco-session-expired', expire)
      window.removeEventListener('pageshow', reload)
    }
  }, [])
  async function logout() {
    try { await request('logout'); location.replace('/admin/login') }
    catch (e) { setError((e as Error).message) }
  }
  return <main className={s.viewer}>
    <header><BrandMark compact/><span>Report viewer</span>
      <button type="button" className="a-btn" onClick={logout}><LogOut size={16}/>Sign out</button></header>
    {error && <p role="alert" className="a-error">{error}</p>}
    <Reports/>
  </main>
}
