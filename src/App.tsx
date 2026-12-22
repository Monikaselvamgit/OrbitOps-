import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { supabase } from './utils/supabase'
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen,
  Bot, Boxes, Check, ChevronDown, CircleHelp, Clock3, Code2, Command, Cpu, Database,
  FileText, GitBranch, GitCommitHorizontal, Github, LayoutDashboard, LifeBuoy, Menu,
  MessageSquareText, MoreHorizontal, Plus, Search, Send, Server, Settings2, ShieldCheck, Users, UserPlus, Copy, Trash2,
  Sparkles, TerminalSquare, Workflow, X, Zap
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  BarChart, Bar
} from 'recharts'

function notify(message: string) {
  window.dispatchEvent(new CustomEvent('orbitops-notice', { detail: message }))
}

type Page = 'Command Center' | 'Pipeline Observatory' | 'Log Intelligence' | 'Incident Investigation' | 'Knowledge Vault' | 'AI Engineering Assistant' | 'System Observability' | 'Team Management'
const nav: { label: Page; icon: any; group: string }[] = [
  { label: 'Command Center', icon: LayoutDashboard, group: 'WORKSPACE' },
  { label: 'Pipeline Observatory', icon: Workflow, group: 'WORKSPACE' },
  { label: 'Log Intelligence', icon: TerminalSquare, group: 'INTELLIGENCE' },
  { label: 'Incident Investigation', icon: AlertTriangle, group: 'INTELLIGENCE' },
  { label: 'Knowledge Vault', icon: BookOpen, group: 'INTELLIGENCE' },
  { label: 'AI Engineering Assistant', icon: Bot, group: 'INTELLIGENCE' },
  { label: 'System Observability', icon: Activity, group: 'OPERATIONS' },
  { label: 'Team Management', icon: Users, group: 'OPERATIONS' },
]
const traffic = [
  { time:'09:00', requests:42, errors:3 }, { time:'10:00', requests:58, errors:5 },
  { time:'11:00', requests:49, errors:4 }, { time:'12:00', requests:73, errors:7 },
  { time:'13:00', requests:66, errors:5 }, { time:'14:00', requests:88, errors:9 },
  { time:'15:00', requests:78, errors:4 }, { time:'16:00', requests:96, errors:6 },
  { time:'17:00', requests:84, errors:3 }, { time:'18:00', requests:108, errors:5 },
]
const pipelines = [
  { name:'api-gateway / production', branch:'main', commit:'a81c9f2', time:'2 min ago', duration:'04m 32s', status:'Passed' },
  { name:'customer-web / staging', branch:'release/v2.4', commit:'c42e10b', time:'8 min ago', duration:'06m 18s', status:'Running' },
  { name:'auth-service / production', branch:'main', commit:'8b2d6a1', time:'19 min ago', duration:'03m 51s', status:'Failed' },
  { name:'billing-worker / production', branch:'hotfix/retry', commit:'e91a33c', time:'34 min ago', duration:'05m 07s', status:'Passed' },
]
const incidents = [
  { id:'INC-2048', title:'Elevated API latency in gateway cluster', service:'api-gateway', severity:'Critical', age:'12 min ago', owner:'Unassigned' },
  { id:'INC-2047', title:'Memory pressure on worker node pool', service:'billing-worker', severity:'Warning', age:'48 min ago', owner:'Platform team' },
  { id:'INC-2046', title:'Intermittent auth token validation errors', service:'auth-service', severity:'Resolved', age:'2 hours ago', owner:'Identity team' },
]
const logs = [
  { time:'16:42:08.921', level:'ERROR', service:'api-gateway', message:'Upstream request timeout: payments-service exceeded 3000ms', trace:'trc_8f2a91' },
  { time:'16:42:08.903', level:'WARN', service:'api-gateway', message:'Retry attempt 3/3 for upstream route /v1/checkout', trace:'trc_8f2a91' },
  { time:'16:41:57.114', level:'INFO', service:'auth-service', message:'JWT validation completed successfully', trace:'trc_8f2a87' },
  { time:'16:41:42.007', level:'ERROR', service:'billing-worker', message:'Connection pool exhausted; waiting for available connection', trace:'trc_8f29c4' },
  { time:'16:41:31.556', level:'DEBUG', service:'customer-web', message:'Cache hit for key user:profile:2981', trace:'trc_8f29b1' },
]
const docs = [
  { title:'Production Incident Response Playbook', type:'RUNBOOK', updated:'Updated 2 hours ago', tag:'Reliability' },
  { title:'Kubernetes Deployment & Rollback Guide', type:'GUIDE', updated:'Updated yesterday', tag:'Infrastructure' },
  { title:'API Gateway Architecture', type:'ARCHITECTURE', updated:'Updated Dec 14', tag:'Platform' },
  { title:'Database Connection Pool Troubleshooting', type:'RUNBOOK', updated:'Updated Dec 11', tag:'Database' },
]
const services = [
  { name:'API Gateway', detail:'gateway-prod-01', health:99.98, cpu:42, memory:68, state:'Healthy' },
  { name:'Auth Service', detail:'auth-prod-02', health:99.95, cpu:28, memory:51, state:'Healthy' },
  { name:'Billing Worker', detail:'worker-prod-04', health:98.71, cpu:84, memory:89, state:'Degraded' },
  { name:'PostgreSQL', detail:'db-primary-01', health:99.99, cpu:36, memory:62, state:'Healthy' },
]

function App() {
  const [user, setUser] = useState<any>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [page, setPage] = useState<Page>('Command Center')
  const [query, setQuery] = useState('')
  const [logFilter, setLogFilter] = useState('ALL')
  const [messages, setMessages] = useState<{role:'assistant'|'user';text:string}[]>([
    { role:'assistant', text:'Hello! I’m your engineering assistant. I can help investigate incidents, explain logs, search runbooks, and reason about your CI/CD environment. What are you looking into today?' }
  ])
  const [draft, setDraft] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState('')
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [dbIncidents, setDbIncidents] = useState<any[]>([])
  const [incidentsLoading, setIncidentsLoading] = useState(true)
  const [incidentsError, setIncidentsError] = useState('')
  const [dbLogs, setDbLogs] = useState<any[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [logsError, setLogsError] = useState('')
  const [teamMembers, setTeamMembers] = useState<any[]>([])
  const [teamInvites, setTeamInvites] = useState<any[]>([])
  const [teamLoading, setTeamLoading] = useState(false)
  const [teamError, setTeamError] = useState('')
  const [pendingJoinInvites, setPendingJoinInvites] = useState<any[]>([])
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<string>
      setNotice(customEvent.detail)
      window.setTimeout(() => setNotice(''), 4200)
    }
    window.addEventListener('orbitops-notice', handler)
    return () => window.removeEventListener('orbitops-notice', handler)
  }, [])
  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return
      if (error) console.error('Could not load Supabase session:', error.message)
      setUser(data.session?.user ?? null)
      setAuthLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })
    return () => {
      alive = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) notify(`Sign out failed: ${error.message}`)
  }

  useEffect(() => {
    if (!user?.id) return

    let cancelled = false

    async function loadWorkspaceAndIncidents() {
      setIncidentsLoading(true)
      setIncidentsError("")

      try {
        // Resolve the user's workspace without relying on the shape of a
        // PostgREST relationship result (which may be an object or an array).
        const membershipResult = await supabase
          .from("workspace_members")
          .select("workspace_id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle()

        if (membershipResult.error) {
          throw membershipResult.error
        }

        let workspace: { id: string; name: string; environment: string } | null = null

        if (membershipResult.data?.workspace_id) {
          const memberWorkspaceResult = await supabase
            .from("workspaces")
            .select("id, name, environment")
            .eq("id", membershipResult.data.workspace_id)
            .maybeSingle()

          if (memberWorkspaceResult.error) {
            throw memberWorkspaceResult.error
          }

          workspace = memberWorkspaceResult.data
        }

        if (!workspace) {
          const ownerWorkspaceResult = await supabase
            .from("workspaces")
            .select("id, name, environment")
            .eq("owner_id", user.id)
            .limit(1)
            .maybeSingle()

          if (ownerWorkspaceResult.error) {
            throw ownerWorkspaceResult.error
          }

          workspace = ownerWorkspaceResult.data
        }

        if (!workspace) {
          const pendingResult = await supabase.rpc('orbitops_get_my_pending_invitations')
          if (pendingResult.error) {
            throw pendingResult.error
          }

          if ((pendingResult.data ?? []).length > 0) {
            if (!cancelled) {
              setPendingJoinInvites(pendingResult.data)
              setWorkspaceId(null)
              setIncidentsLoading(false)
            }
            return
          }

          const createResult = await supabase
            .from("workspaces")
            .insert({
              name: "My OrbitOps Workspace",
              environment: "production",
              owner_id: user.id
            })
            .select("id, name, environment")
            .single()

          if (createResult.error) {
            throw createResult.error
          }

          workspace = createResult.data

          const memberResult = await supabase
            .from("workspace_members")
            .insert({
              workspace_id: workspace.id,
              user_id: user.id,
              role: "admin"
            })

          if (memberResult.error) {
            throw memberResult.error
          }
        }

        if (cancelled) return

        setWorkspaceId(workspace.id)

        const incidentResult = await supabase
          .from("incidents")
          .select(
            "id, incident_code, title, description, service_name, severity, status, root_cause, created_at"
          )
          .eq("workspace_id", workspace.id)
          .order("created_at", { ascending: false })

        if (incidentResult.error) {
          throw incidentResult.error
        }

        if (cancelled) return

        const rows = (incidentResult.data ?? []).map((row: any) => ({
          id: row.incident_code,
          dbId: row.id,
          title: row.title,
          service: row.service_name || "Unassigned service",
          severity:
            row.severity === "critical"
              ? "Critical"
              : row.severity === "resolved"
                ? "Resolved"
                : "Warning",
          status: row.status,
          age: new Date(row.created_at).toLocaleString(),
          owner: "Unassigned",
          description: row.description,
          rootCause: row.root_cause
        }))

        setDbIncidents(rows)
        setSelectedIncident((current) => current || rows[0]?.id || "")

        const logResult = await supabase
          .from("log_events")
          .select("id, log_level, level, service_name, message, trace_id, created_at")
          .eq("workspace_id", workspace.id)
          .order("created_at", { ascending: false })
          .limit(500)

        if (logResult.error) {
          throw logResult.error
        }

        if (cancelled) return

        setDbLogs((logResult.data ?? []).map((row: any) => ({
          dbId: row.id,
          time: new Date(row.created_at).toLocaleString(),
          level: String(row.log_level || row.level || "INFO").toUpperCase(),
          service: row.service_name || "unknown-service",
          message: row.message || "",
          trace: row.trace_id || "—"
        })))
      } catch (error: any) {
        console.error("OrbitOps database error:", error)

        if (!cancelled) {
          setIncidentsError(
            error?.message ||
              error?.details ||
              error?.hint ||
              "Unknown Supabase database error."
          )
        }
      } finally {
        if (!cancelled) {
          setIncidentsLoading(false)
        }
      }
    }

    void loadWorkspaceAndIncidents()

    return () => {
      cancelled = true
    }
  }, [user?.id])

  useEffect(() => {
    if (!workspaceId || !user?.id) return
    let cancelled = false

    const loadTeam = async () => {
      setTeamLoading(true)
      setTeamError('')
      try {
        const [membersResult, invitesResult] = await Promise.all([
          supabase
            .from('workspace_members')
            .select('id, user_id, role, created_at')
            .eq('workspace_id', workspaceId)
            .order('created_at', { ascending: true }),
          supabase
            .from('workspace_invitations')
            .select('id, email, role, invite_code, status, expires_at, created_at')
            .eq('workspace_id', workspaceId)
            .order('created_at', { ascending: false })
        ])

        if (membersResult.error) throw membersResult.error
        if (invitesResult.error) throw invitesResult.error
        if (cancelled) return

        setTeamMembers(membersResult.data ?? [])
        setTeamInvites(invitesResult.data ?? [])
      } catch (error: any) {
        if (!cancelled) setTeamError(error?.message || 'Could not load workspace team.')
      } finally {
        if (!cancelled) setTeamLoading(false)
      }
    }

    void loadTeam()
    return () => { cancelled = true }
  }, [workspaceId, user?.id])

  const refreshTeam = async () => {
    if (!workspaceId) return
    const [membersResult, invitesResult] = await Promise.all([
      supabase.from('workspace_members').select('id, user_id, role, created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: true }),
      supabase.from('workspace_invitations').select('id, email, role, invite_code, status, expires_at, created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false })
    ])
    if (membersResult.error) throw membersResult.error
    if (invitesResult.error) throw invitesResult.error
    setTeamMembers(membersResult.data ?? [])
    setTeamInvites(invitesResult.data ?? [])
  }

  const createTeamInvite = async (email: string, role: string) => {
    if (!workspaceId) {
      notify('Workspace is not ready. Refresh and try again.')
      return false
    }
    const code = `ORB-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`
    const { error } = await supabase.from('workspace_invitations').insert({
      workspace_id: workspaceId,
      email: email.trim().toLowerCase(),
      role,
      invite_code: code,
      invited_by: user.id,
      status: 'pending'
    })
    if (error) {
      notify(`Could not create invitation: ${error.message}`)
      return false
    }
    await refreshTeam()
    await navigator.clipboard?.writeText(code).catch(() => undefined)
    notify('Invitation created. Invite code copied when clipboard access is available; share it securely with the teammate.')
    return true
  }

  const updateTeamRole = async (memberId: string, role: string) => {
    const { error } = await supabase.from('workspace_members').update({ role }).eq('id', memberId).eq('workspace_id', workspaceId)
    if (error) {
      notify(`Could not update role: ${error.message}`)
      return
    }
    await refreshTeam()
    notify('Workspace role updated.')
  }

  const removeTeamMember = async (member: any) => {
    if (member.user_id === user.id) {
      notify('You cannot remove your own account from this workspace.')
      return
    }
    if (!window.confirm('Remove this member from the workspace?')) return
    const { error } = await supabase.from('workspace_members').delete().eq('id', member.id).eq('workspace_id', workspaceId)
    if (error) {
      notify(`Could not remove member: ${error.message}`)
      return
    }
    await refreshTeam()
    notify('Member removed from this workspace.')
  }

  const acceptWorkspaceInvite = async (inviteCode: string) => {
    const { data, error } = await supabase.rpc('orbitops_accept_workspace_invitation', {
      invite_code_input: inviteCode.trim()
    })
    if (error) {
      notify(`Could not accept invitation: ${error.message}`)
      return false
    }
    notify(`Invitation accepted. Your workspace role is ${data?.role || 'assigned'}.`)
    window.location.reload()
    return true
  }

  const revokeWorkspaceInvite = async (inviteId: string) => {
    const { error } = await supabase
      .from('workspace_invitations')
      .update({ status: 'revoked' })
      .eq('id', inviteId)
      .eq('workspace_id', workspaceId)
      .eq('status', 'pending')
    if (error) {
      notify(`Could not revoke invitation: ${error.message}`)
      return
    }
    await refreshTeam()
    notify('Invitation revoked.')
  }

  const createIncident = async (values: {
    title: string
    service_name: string
    severity: string
    description: string
    root_cause: string
  }) => {
    if (!workspaceId) {
      notify('Workspace is not ready yet. Please wait and try again.')
      return false
    }

    const incidentCode = `INC-${Date.now().toString().slice(-6)}`
    const { data, error } = await supabase
      .from('incidents')
      .insert({
        workspace_id: workspaceId,
        created_by: user.id,
        incident_code: incidentCode,
        title: values.title.trim(),
        service_name: values.service_name.trim(),
        severity: values.severity,
        status: 'open',
        description: values.description.trim() || null,
        root_cause: values.root_cause.trim() || null
      })
      .select('id, incident_code, title, description, service_name, severity, status, root_cause, created_at')
      .single()

    if (error) {
      notify(`Could not create incident: ${error.message}`)
      return false
    }

    const newIncident = {
      id: data.incident_code,
      dbId: data.id,
      title: data.title,
      service: data.service_name || 'Unassigned service',
      severity: data.severity === 'critical' ? 'Critical' : data.severity === 'resolved' ? 'Resolved' : 'Warning',
      status: data.status,
      age: new Date(data.created_at).toLocaleString(),
      owner: 'Unassigned',
      description: data.description,
      rootCause: data.root_cause
    }

    setDbIncidents(items => [newIncident, ...items])
    setSelectedIncident(newIncident.id)
    notify(`${newIncident.id} created and saved to Supabase.`)
    return true
  }

  const markIncidentReviewed = async (incident: any) => {
    if (!incident?.dbId) return
    const nextStatus = incident.status === 'reviewed' ? 'investigating' : 'reviewed'
    const { error } = await supabase
      .from('incidents')
      .update({ status: nextStatus })
      .eq('id', incident.dbId)
      .eq('workspace_id', workspaceId)

    if (error) {
      notify(`Could not update incident: ${error.message}`)
      return
    }
    setDbIncidents(items => items.map(item =>
      item.dbId === incident.dbId ? { ...item, status: nextStatus } : item
    ))
    notify(nextStatus === 'reviewed' ? 'Incident marked as reviewed and saved to Supabase.' : 'Incident review status reset.')
  }

  const updateIncident = async (incident: any, values: { title: string; service_name: string; severity: string; status: string; description: string; root_cause: string }) => {
    if (!workspaceId || !incident?.dbId) {
      notify('Incident or workspace reference is missing. Refresh and try again.')
      return false
    }

    const { data, error } = await supabase
      .from('incidents')
      .update({
        title: values.title.trim(),
        service_name: values.service_name.trim(),
        severity: values.severity,
        status: values.status,
        description: values.description.trim() || null,
        root_cause: values.root_cause.trim() || null
      })
      .eq('id', incident.dbId)
      .eq('workspace_id', workspaceId)
      .select('id, incident_code, title, description, service_name, severity, status, root_cause, created_at')
      .single()

    if (error) {
      notify(`Could not update incident: ${error.message}`)
      return false
    }

    setDbIncidents(items => items.map(item => item.dbId === data.id ? {
      ...item,
      id: data.incident_code,
      title: data.title,
      service: data.service_name || 'Unassigned service',
      severity: data.severity === 'critical' ? 'Critical' : data.severity === 'resolved' ? 'Resolved' : 'Warning',
      status: data.status,
      description: data.description,
      rootCause: data.root_cause
    } : item))
    notify(`${data.incident_code} updated and saved to Supabase.`)
    return true
  }

  const deleteIncident = async (incident: any) => {
    if (!workspaceId || !incident?.dbId) return false
    const confirmed = window.confirm(`Delete ${incident.id}? This action cannot be undone.`)
    if (!confirmed) return false

    const { error } = await supabase
      .from('incidents')
      .delete()
      .eq('id', incident.dbId)
      .eq('workspace_id', workspaceId)

    if (error) {
      notify(`Could not delete incident: ${error.message}`)
      return false
    }

    setDbIncidents(items => items.filter(item => item.dbId !== incident.dbId))
    setSelectedIncident(current => current === incident.id ? '' : current)
    notify(`${incident.id} deleted from Supabase.`)
    return true
  }

  const createLogEvent = async (values: { level: string; service_name: string; message: string; trace_id: string }) => {
    if (!workspaceId || !user?.id) {
      notify('Workspace or user session is not ready. Please refresh and try again.')
      return false
    }

    const { data, error } = await supabase
      .from('log_events')
      .insert({
        workspace_id: workspaceId,
        created_by: user.id,
        log_level: values.level.toLowerCase(),
        level: values.level.toLowerCase(),
        service_name: values.service_name.trim(),
        message: values.message.trim(),
        trace_id: values.trace_id.trim() || null
      })
      .select('id, log_level, level, service_name, message, trace_id, created_at')
      .single()

    if (error) {
      notify(`Could not save log event: ${error.message}`)
      return false
    }

    const newLog = {
      dbId: data.id,
      time: new Date(data.created_at).toLocaleString(),
      level: String(data.log_level || data.level || 'INFO').toUpperCase(),
      service: data.service_name || 'unknown-service',
      message: data.message || '',
      trace: data.trace_id || '—'
    }
    setDbLogs(items => [newLog, ...items])
    notify('Log event saved to Supabase.')
    return true
  }

  const grouped = useMemo(() => ['WORKSPACE','INTELLIGENCE','OPERATIONS'].map(g => ({ group:g, items:nav.filter(n=>n.group===g) })), [])
  const sendMessage = () => {
    if (!draft.trim()) return
    setMessages(m => [...m, {role:'user',text:draft.trim()}, {role:'assistant',text:'I can help with that. Once the platform is connected to your live telemetry, repositories, and knowledge base, I’ll ground this investigation in your actual environment. For now, this is a UI preview with illustrative data.'}])
    setDraft('')
  }
  const filteredLogs = dbLogs.filter(l => (logFilter==='ALL' || l.level===logFilter) && (l.message.toLowerCase().includes(query.toLowerCase()) || l.service.toLowerCase().includes(query.toLowerCase()) || (l.trace || '').toLowerCase().includes(query.toLowerCase())))
  const title = page === 'Command Center' ? 'Command Center' : page
  const profileEmail = user?.email || 'Signed-in user'
  const profileName = user?.user_metadata?.full_name || user?.user_metadata?.name || profileEmail.split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (letter: string) => letter.toUpperCase())
  const currentWorkspaceRole = teamMembers.find((member: any) => member.user_id === user?.id)?.role
  const roleLabels: Record<string, string> = {
    admin: 'Workspace Admin',
    devops_engineer: 'DevOps Engineer',
    developer: 'Developer',
    incident_responder: 'Incident Responder',
    viewer: 'Viewer'
  }
  const profileRole = currentWorkspaceRole ? (roleLabels[currentWorkspaceRole] || currentWorkspaceRole) : 'Workspace member'
  const profileInitials = profileName.split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase() || 'U'
  if (authLoading) {
    return <div className="min-h-screen bg-[#080e16] grid place-items-center text-[#55dcbc]"><div className="text-center"><div className="brand-mark mx-auto mb-4"><Command size={20}/></div><p className="mono text-[10px] tracking-[.2em]">LOADING ORBITOPS SESSION...</p></div></div>
  }

  if (!user) return <AuthScreen />

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav?'fixed inset-y-0 left-0 z-50':''}`}>
        <div className="flex items-center gap-3 px-2 mb-9">
          <div className="brand-mark"><Command size={19} strokeWidth={2.7}/></div>
          <div className="brand-copy"><div className="text-[15px] font-extrabold tracking-tight text-white">orbit<span className="text-[#3edcba]">ops</span></div><div className="text-[9px] mono tracking-[.17em] text-slate-500">DEVOPS INTELLIGENCE</div></div>
          {mobileNav && <button className="ml-auto text-slate-400" onClick={()=>setMobileNav(false)}><X size={18}/></button>}
        </div>
        <div className="px-2 mb-5">
          <button onClick={()=>notify('Workspace: Acme Engineering · Production (sample workspace). Workspace management will be added with authentication.')} className="w-full flex items-center gap-2 rounded-lg border border-[#263648] bg-[#111c29] px-3 py-2.5 text-left">
            <div className="h-6 w-6 rounded-md bg-[#173d39] grid place-items-center text-[#49dfbd]"><Boxes size={13}/></div>
            <div className="workspace-name flex-1 min-w-0"><div className="text-[11px] font-bold text-slate-200">Acme Engineering</div><div className="text-[9px] text-slate-500">Production workspace</div></div>
            <ChevronDown size={13} className="text-slate-500"/>
          </button>
        </div>
        {grouped.map(g=><div key={g.group}><div className="section-label">{g.group}</div><div className="space-y-1">{g.items.map(item=>{const Icon=item.icon;return <button key={item.label} onClick={()=>{setPage(item.label);setMobileNav(false)}} className={`nav-item ${page===item.label?'active':''}`}><Icon size={16}/><span className="nav-copy">{item.label}</span>{item.label==='Incident Investigation'&&<span className="nav-copy ml-auto rounded-full bg-[#512b28] px-1.5 py-0.5 text-[9px] text-[#ff9b87]">2</span>}</button>})}</div></div>)}
        <div className="mt-auto sidebar-footer">
          <div className="mx-2 mb-4 rounded-xl border border-[#263648] bg-[#101b28] p-3">
            <div className="flex items-center gap-2 text-[#55dcbc]"><ShieldCheck size={14}/><span className="text-[10px] font-bold">Platform status</span></div>
            <div className="mt-2 flex items-center gap-2"><span className="status-dot"/><span className="text-[10px] text-slate-400">All systems operational</span></div>
          </div>
          <button onClick={()=>notify('Settings will be available after authentication and workspace configuration are connected.')} className="nav-item"><Settings2 size={16}/><span className="nav-copy">Settings</span></button>
          <button onClick={()=>notify('OrbitOps preview: use the module navigation to explore the current interface.')} className="nav-item"><LifeBuoy size={16}/><span className="nav-copy">Help & support</span></button>
          <div className="mt-4 border-t border-[#202c3a] pt-4 px-2 flex items-center gap-2" title={profileEmail}>
            <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-[#3bd7b5] to-[#237d86] grid place-items-center text-[#071511] text-[11px] font-extrabold">{profileInitials}</div>
            <div className="nav-copy flex-1 min-w-0"><div className="text-[10px] font-bold text-slate-200 truncate">{profileName}</div><div className="text-[9px] text-slate-500 truncate">{profileRole}</div></div>
            <button type="button" onClick={handleSignOut} title={`Sign out ${profileEmail}`} className="nav-copy text-slate-500 hover:text-white"><MoreHorizontal size={16}/></button>
          </div>
        </div>
      </aside>
      {mobileNav && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={()=>setMobileNav(false)}/>}
      {notice && <div role="status" className="fixed bottom-5 right-5 z-[100] max-w-[min(420px,calc(100vw-2rem))] rounded-xl border border-[#327d70] bg-[#10241f] px-4 py-3 text-[11px] leading-5 text-[#d8fff3] shadow-2xl"><div className="mb-1 flex items-center gap-2 font-bold text-[#58dfbd]"><Check size={14}/> OrbitOps preview</div>{notice}</div>}
      <main className="main-area">
        <header className="topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button className="text-slate-400 md:hidden" onClick={()=>setMobileNav(true)}><Menu size={19}/></button>
            <div className="hidden sm:flex items-center gap-2 text-[10px] mono text-slate-500"><span>WORKSPACE</span><span className="text-slate-700">/</span><span className="text-slate-300">{page.toUpperCase()}</span></div>
            <div className="sm:hidden text-[12px] font-bold">{page}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 rounded-lg border border-[#253346] bg-[#101925] px-3 py-2 w-[230px]"><Search size={13} className="text-slate-500"/><input className="bg-transparent outline-none text-[10px] w-full text-slate-300 placeholder:text-slate-600" placeholder="Search anything..."/><kbd className="text-[9px] mono text-slate-600">⌘ K</kbd></div>
            <button onClick={()=>notify('Notifications preview: 1 critical API latency incident and 1 worker memory warning.')} className="relative text-slate-400 hover:text-white"><Bell size={17}/><span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#ef856c] ring-2 ring-[#090e16]"/></button>
            <div className="hidden sm:block h-6 w-px bg-[#273444]"/>
            <div className="flex items-center gap-2"><div className="h-7 w-7 rounded-full bg-[#1b3d3c] grid place-items-center text-[#57ddbd] text-[10px] font-bold">{(user.email?.[0] || "U").toUpperCase()}</div><span className="hidden sm:block max-w-[150px] truncate text-[10px] font-bold text-slate-300">{user.email}</span><button onClick={handleSignOut} className="small-button !px-2 !py-1" title="Sign out">Sign out</button></div>
          </div>
        </header>
        <div className="content">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
            <div><div className="eyebrow mb-2">FRIDAY, DECEMBER 18, 2026 <span className="mx-2 text-slate-700">/</span> PRODUCTION ENVIRONMENT</div><h1 className="page-title">{title}</h1><p className="text-[11px] text-slate-500 mt-1">{page==='Command Center'?'Your engineering ecosystem at a glance.':'Explore your environment, investigate signals, and take action.'}</p></div>
            <div className="flex items-center gap-2"><button className="small-button" onClick={()=>notify('Time range: Last 24 hours (preview data). A selectable range will be connected to telemetry later.')}><Clock3 size={13}/> Last 24 hours <ChevronDown size={12}/></button><button className="primary-button" onClick={()=>notify('Production environment preview. Live environment switching will be enabled after integrations are configured.')}><Zap size={13}/> Live environment</button></div>
          </div>
          {page==='Command Center' && <CommandCenter setPage={setPage}/>}
          {page==='Pipeline Observatory' && <PipelinePage/>}
          {page==='Log Intelligence' && <LogsPage query={query} setQuery={setQuery} filter={logFilter} setFilter={setLogFilter} filteredLogs={filteredLogs} loading={logsLoading} error={logsError} onCreate={createLogEvent}/ >}
          {page==='Incident Investigation' && <IncidentPage selected={selectedIncident} setSelected={setSelectedIncident} incidents={dbIncidents} loading={incidentsLoading} error={incidentsError} onReview={markIncidentReviewed} onCreate={createIncident} onUpdate={updateIncident} onDelete={deleteIncident}/>}
          {page==='Knowledge Vault' && <KnowledgePage/>}
          {page==='AI Engineering Assistant' && <AssistantPage messages={messages} draft={draft} setDraft={setDraft} send={sendMessage}/>}
          {page==='System Observability' && <ObservabilityPage/>}
          {page==='Team Management' && <TeamManagementPage user={user} workspaceId={workspaceId} members={teamMembers} invites={teamInvites} loading={teamLoading} error={teamError} onInvite={createTeamInvite} onRoleChange={updateTeamRole} onRemove={removeTeamMember} onRevoke={revokeWorkspaceInvite} onAccept={acceptWorkspaceInvite} pendingJoinInvites={pendingJoinInvites}/>}
          <footer className="mt-10 pt-5 border-t border-[#1d2937] flex flex-wrap justify-between gap-2 text-[9px] mono text-slate-600"><span>ORBITOPS PLATFORM <span className="text-slate-700">·</span> UI PREVIEW v1.0.0</span><span className="flex items-center gap-2"><span className="status-dot"/> DEMO DATA — NOT CONNECTED TO LIVE SYSTEMS</span></footer>
        </div>
      </main>
    </div>
  )
}

function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin }
        })
        if (authError) throw authError
        if (data.session) {
          setMessage('Your OrbitOps account has been created. Opening your workspace...')
        } else {
          setMessage('Account created. Check your inbox and confirm your email, then return here to sign in.')
          setMode('signin')
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })
        if (authError) throw authError
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#080e16] text-slate-200 flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="absolute -top-40 -left-32 h-[430px] w-[430px] rounded-full bg-[#1bc7a0]/[.07] blur-3xl pointer-events-none"/>
      <div className="absolute -bottom-48 -right-20 h-[430px] w-[430px] rounded-full bg-[#237d86]/[.10] blur-3xl pointer-events-none"/>
      <div className="relative w-full max-w-[430px]">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="brand-mark"><Command size={20} strokeWidth={2.7}/></div>
          <div><div className="text-[20px] font-extrabold tracking-tight text-white">orbit<span className="text-[#3edcba]">ops</span></div><div className="text-[9px] mono tracking-[.2em] text-slate-500">DEVOPS INTELLIGENCE</div></div>
        </div>
        <div className="rounded-2xl border border-[#263648] bg-[#0e1824]/95 p-7 shadow-2xl shadow-black/30">
          <div className="mb-6">
            <div className="eyebrow mb-2">SECURE WORKSPACE ACCESS</div>
            <h1 className="text-[23px] font-extrabold tracking-tight text-white">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="text-[11px] text-slate-500 mt-2">{mode === 'signin' ? 'Sign in to continue to your engineering command center.' : 'Create an account to access your OrbitOps workspace.'}</p>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#09121c] border border-[#263648] p-1 mb-6">
            <button type="button" onClick={() => {setMode('signin');setError('');setMessage('')}} className={`rounded-md py-2 text-[11px] font-bold ${mode==='signin'?'bg-[#173b36] text-[#62e2c1]':'text-slate-500'}`}>Sign in</button>
            <button type="button" onClick={() => {setMode('signup');setError('');setMessage('')}} className={`rounded-md py-2 text-[11px] font-bold ${mode==='signup'?'bg-[#173b36] text-[#62e2c1]':'text-slate-500'}`}>Create account</button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block"><span className="eyebrow block mb-2">EMAIL ADDRESS</span><input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" className="input-dark"/></label>
            <label className="block"><span className="eyebrow block mb-2">PASSWORD</span><input required minLength={6} type="password" autoComplete={mode==='signin'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" className="input-dark"/></label>
            {error && <div role="alert" className="rounded-lg border border-[#713b3a] bg-[#321e22] px-3 py-2 text-[10px] leading-5 text-[#ffaaa0]">{error}</div>}
            {message && <div role="status" className="rounded-lg border border-[#327d70] bg-[#10241f] px-3 py-2 text-[10px] leading-5 text-[#a9f3dc]">{message}</div>}
            <button disabled={busy} type="submit" className="primary-button w-full justify-center !py-3 disabled:opacity-50">{busy?'Please wait...':mode==='signin'?'Sign in to OrbitOps':'Create OrbitOps account'} <ArrowRight size={14}/></button>
          </form>
          <div className="mt-6 pt-5 border-t border-[#223041] flex items-start gap-2 text-[9px] leading-5 text-slate-500"><ShieldCheck size={14} className="shrink-0 text-[#55dcbc] mt-0.5"/> Your account is secured by Supabase Authentication. Your password is never stored in the OrbitOps frontend.</div>
        </div>
        <p className="text-center text-[9px] mono text-slate-600 mt-5">ORBITOPS PLATFORM · AUTHENTICATION</p>
      </div>
    </div>
  )
}

function SectionHeading({title,sub,action,onAction}:{title:string;sub?:string;action?:string;onAction?:()=>void}) { return <div className="flex items-center justify-between gap-3 mb-4"><div><h2 className="text-[13px] font-extrabold text-slate-100">{title}</h2>{sub&&<p className="text-[10px] text-slate-500 mt-1">{sub}</p>}</div>{action&&<button className="small-button" onClick={onAction}>{action}<ArrowRight size={12}/></button>}</div> }
function Kpi({label,value,change,icon:Icon,positive=true}:{label:string;value:string;change:string;icon:any;positive?:boolean}) {return <div className="panel kpi-card"><div className="flex justify-between items-start"><span className="eyebrow">{label}</span><div className="h-7 w-7 rounded-lg bg-[#18302f] text-[#51d9b8] grid place-items-center"><Icon size={14}/></div></div><div className="flex items-end justify-between mt-3"><span className="kpi-value">{value}</span><span className={`text-[10px] mono flex items-center gap-1 ${positive?'text-[#49d8b3]':'text-[#ed947d]'}`}>{positive?<ArrowUpRight size={12}/>:<ArrowDownRight size={12}/>} {change}</span></div></div>}
function CommandCenter({setPage}:{setPage:(p:Page)=>void}) {
 return <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.3}}>
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5"><Kpi label="Pipeline success rate" value="96.8%" change="+2.4%" icon={GitBranch}/><Kpi label="Active deployments" value="08" change="+2 today" icon={Workflow}/><Kpi label="Open incidents" value="02" change="1 critical" icon={AlertTriangle} positive={false}/><Kpi label="Service availability" value="99.97%" change="+0.03%" icon={Activity}/></div>
  <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-4 mb-4">
   <div className="panel p-5"><SectionHeading title="Traffic & error overview" sub="Request volume and error trend · requests per minute" action="View observability" onAction={()=>setPage('System Observability')}/><div className="flex gap-5 mb-2"><span className="flex items-center gap-2 text-[10px] text-slate-400"><i className="w-2 h-2 rounded-full bg-[#38d6b3]"/> Requests</span><span className="flex items-center gap-2 text-[10px] text-slate-400"><i className="w-2 h-2 rounded-full bg-[#ed876f]"/> Errors</span></div><div className="h-[230px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={traffic}><defs><linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#35d7b3" stopOpacity={.24}/><stop offset="100%" stopColor="#35d7b3" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#253344" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="time" tick={{fill:'#718096',fontSize:9}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#718096',fontSize:9}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#111c29',border:'1px solid #304054',borderRadius:8,fontSize:11}}/><Area type="monotone" dataKey="requests" stroke="#39d8b5" strokeWidth={2} fill="url(#reqFill)"/><Area type="monotone" dataKey="errors" stroke="#e88972" strokeWidth={1.5} fill="transparent"/></AreaChart></ResponsiveContainer></div></div>
   <div className="panel p-5"><SectionHeading title="Environment health" sub="Current production status"/><div className="flex items-center gap-4 py-3"><div className="relative h-[92px] w-[92px] rounded-full grid place-items-center" style={{background:'conic-gradient(#35d7b3 0 92%,#243343 92% 100%)'}}><div className="h-[72px] w-[72px] rounded-full bg-[#121d2a] grid place-items-center"><div className="text-center"><div className="text-[20px] font-extrabold mono">92%</div><div className="text-[8px] text-slate-500">HEALTH</div></div></div></div><div><div className="text-[12px] font-bold text-slate-200">Systems nominal</div><p className="text-[10px] text-slate-500 mt-1">7 of 8 services healthy</p><div className="mt-2 flex items-center gap-2"><span className="status-dot"/><span className="text-[9px] text-[#53d9b9]">No widespread outage detected</span></div></div></div><div className="space-y-3 mt-3">{[['API Gateway','Operational','100%'],['Auth Service','Operational','100%'],['Billing Worker','Degraded','78%'],['PostgreSQL','Operational','100%']].map(([n,s,v])=><div key={n}><div className="flex justify-between text-[9px] mb-1.5"><span className="text-slate-400">{n}</span><span className={s==='Degraded'?'text-[#e9a16f]':'text-[#4dd7b5]'}>{s}</span></div><div className="h-1 rounded-full bg-[#263445] overflow-hidden"><div className={`h-full rounded-full ${s==='Degraded'?'bg-[#e9a16f]':'bg-[#35d7b3]'}`} style={{width:v}}/></div></div>)}</div></div>
  </div>
  <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-4">
   <div className="panel p-5"><SectionHeading title="Recent pipeline runs" sub="Latest CI/CD activity" action="All pipelines" onAction={()=>setPage('Pipeline Observatory')}/><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead><tr className="eyebrow"><th className="pb-3 font-medium">PIPELINE</th><th className="pb-3 font-medium">COMMIT</th><th className="pb-3 font-medium">DURATION</th><th className="pb-3 font-medium">STATUS</th></tr></thead><tbody>{pipelines.slice(0,4).map(p=><tr key={p.name} className="table-row text-[10px]"><td className="py-3"><div className="font-bold text-slate-300">{p.name}</div><div className="text-[9px] text-slate-600 mt-1">{p.time}</div></td><td className="py-3 mono text-slate-500">{p.commit}</td><td className="py-3 mono text-slate-400">{p.duration}</td><td className="py-3"><Status status={p.status}/></td></tr>)}</tbody></table></div></div>
   <div className="panel p-5"><SectionHeading title="Active incidents" sub="Needs engineering attention" action="View all" onAction={()=>setPage('Incident Investigation')}/>{incidents.slice(0,2).map(i=><div key={i.id} className="py-3 border-t border-[#223041]"><div className="flex justify-between gap-2"><span className="mono text-[9px] text-slate-500">{i.id}</span><Status status={i.severity}/></div><div className="text-[11px] font-bold text-slate-200 mt-2">{i.title}</div><div className="text-[9px] text-slate-500 mt-1">{i.service} · {i.age}</div></div>)}<button className="small-button w-full justify-center mt-2" onClick={()=>setPage('Incident Investigation')}>Investigate incidents <ArrowRight size={12}/></button></div>
  </div>
 </motion.div>
}
function Status({status}:{status:string}) {const styles:Record<string,string>={Passed:'bg-[#15372f] text-[#54d9b5]',Running:'bg-[#332f1e] text-[#e9c16c]',Failed:'bg-[#3d2427] text-[#f08b83]',Critical:'bg-[#422326] text-[#ff8d83]',Warning:'bg-[#3b3020] text-[#e8bd70]',Resolved:'bg-[#17342f] text-[#59d7b4]',Healthy:'bg-[#15372f] text-[#54d9b5]',Degraded:'bg-[#3b3020] text-[#e8bd70]'};return <span className={`status-pill ${styles[status]||'bg-[#253244] text-slate-400'}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{status}</span>}
function PipelinePage(){return <div className="panel p-5"><SectionHeading title="Pipeline execution history" sub="CI/CD workflows across connected repositories" action="Trigger pipeline" onAction={()=>notify('Pipeline trigger is in preview mode. Connect GitHub and Jenkins in the integrations step before starting a real pipeline.')} /><div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">{[['TOTAL RUNS','1,284'],['SUCCESS RATE','96.8%'],['AVG. DURATION','4m 52s'],['QUEUED','03']].map(([a,b])=><div className="panel-soft p-3" key={a}><div className="eyebrow">{a}</div><div className="text-[21px] font-bold mono mt-2">{b}</div></div>)}</div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="eyebrow"><th className="pb-3">WORKFLOW</th><th className="pb-3">BRANCH</th><th className="pb-3">COMMIT</th><th className="pb-3">STARTED</th><th className="pb-3">DURATION</th><th className="pb-3">STATUS</th></tr></thead><tbody>{pipelines.map(p=><tr className="table-row text-[10px]" key={p.name}><td className="py-4 font-bold text-slate-300">{p.name}</td><td className="py-4 mono text-slate-500">{p.branch}</td><td className="py-4 mono text-slate-500">{p.commit}</td><td className="py-4 text-slate-500">{p.time}</td><td className="py-4 mono text-slate-400">{p.duration}</td><td className="py-4"><Status status={p.status}/></td></tr>)}</tbody></table></div><div className="mt-5 rounded-lg border border-dashed border-[#34465a] p-4 text-center text-[10px] text-slate-500">Pipeline records are illustrative until GitHub and CI/CD integrations are configured.</div></div>}
function LogsPage({query,setQuery,filter,setFilter,filteredLogs,loading,error,onCreate}:any){
  const [showForm,setShowForm]=useState(false)
  const [level,setLevel]=useState('INFO')
  const [service,setService]=useState('')
  const [message,setMessage]=useState('')
  const [trace,setTrace]=useState('')
  const [saving,setSaving]=useState(false)

  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!service.trim()||!message.trim()) return
    setSaving(true)
    const ok=await onCreate({level,service_name:service,message,trace_id:trace})
    setSaving(false)
    if(ok){setLevel('INFO');setService('');setMessage('');setTrace('');setShowForm(false)}
  }

  return <div className="space-y-4">
    <div className="panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <SectionHeading title="Log explorer" sub="Search, filter, and inspect application events"/>
        <button className="primary-button" onClick={()=>setShowForm(v=>!v)}>{showForm?<X size={13}/>:<Plus size={13}/>} {showForm?'Close form':'Add log event'}</button>
      </div>
      {showForm&&<form onSubmit={submit} className="panel-soft p-4 mb-5">
        <div className="eyebrow mb-3">INGEST A LOG EVENT</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block"><span className="eyebrow block mb-2">LOG LEVEL</span><select className="input-dark" value={level} onChange={e=>setLevel(e.target.value)}><option>INFO</option><option>WARN</option><option>ERROR</option><option>DEBUG</option></select></label>
          <label className="block"><span className="eyebrow block mb-2">SERVICE *</span><input required className="input-dark" value={service} onChange={e=>setService(e.target.value)} placeholder="api-gateway"/></label>
          <label className="block md:col-span-2"><span className="eyebrow block mb-2">MESSAGE *</span><textarea required className="input-dark min-h-[85px]" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe the application event..."/></label>
          <label className="block md:col-span-2"><span className="eyebrow block mb-2">TRACE ID (OPTIONAL)</span><input className="input-dark" value={trace} onChange={e=>setTrace(e.target.value)} placeholder="trc_..."/></label>
        </div>
        <div className="flex justify-end mt-3"><button disabled={saving} type="submit" className="primary-button disabled:opacity-50">{saving?'Saving...':'Save log event'} <Check size={13}/></button></div>
      </form>}
      {error&&<div role="alert" className="rounded-lg border border-[#713b3a] bg-[#321e22] p-3 mb-4 text-[10px] text-[#ffaaa0]">Could not load log events: {error}</div>}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex-1 min-w-[190px] relative"><Search size={14} className="absolute left-3 top-3 text-slate-500"/><input className="input-dark pl-9" placeholder="Search messages, services or traces..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
        {['ALL','ERROR','WARN','INFO','DEBUG'].map(f=><button key={f} onClick={()=>setFilter(f)} className={`small-button ${filter===f?'!border-[#2f9e89] !text-[#58dfbd]':''}`}>{f}</button>)}
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead><tr className="eyebrow"><th className="pb-3">TIMESTAMP</th><th className="pb-3">LEVEL</th><th className="pb-3">SERVICE</th><th className="pb-3">MESSAGE</th><th className="pb-3">TRACE</th></tr></thead><tbody>
        {filteredLogs.map((l:any)=><tr className="table-row text-[10px]" key={l.dbId||l.time}><td className="py-3 mono text-slate-500">{l.time}</td><td className="py-3"><span className={`mono font-bold ${l.level==='ERROR'?'text-[#f18c82]':l.level==='WARN'?'text-[#e9bd70]':'text-slate-400'}`}>{l.level}</span></td><td className="py-3 text-slate-300">{l.service}</td><td className="py-3 text-slate-400 max-w-[420px]">{l.message}</td><td className="py-3 mono text-[#48c9aa]">{l.trace}</td></tr>)}
      </tbody></table>
      {loading?<div className="py-10 text-center text-[11px] text-slate-500">Loading log events from Supabase...</div>:filteredLogs.length===0&&!error?<div className="py-12 text-center"><Database size={24} className="mx-auto mb-3 text-[#45cdb0]"/><div className="text-[13px] font-bold text-slate-200">No log events recorded yet</div><p className="text-[10px] text-slate-500 mt-2">Add a log event to start building your workspace log history.</p></div>:null}
      </div>
      <div className="mt-5 flex items-center gap-2 text-[9px] text-slate-500"><Sparkles size={13} className="text-[#4ddabb]"/> AI log analysis will be enabled when telemetry and the analysis service are connected.</div>
    </div>
  </div>
}
function IncidentPage({
  selected, setSelected, incidents: incidentRows, loading, error, onReview, onCreate, onUpdate, onDelete
}: {
  selected: string
  setSelected: (s: string) => void
  incidents: any[]
  loading: boolean
  error: string
  onReview: (incident: any) => void
  onCreate: (values: { title: string; service_name: string; severity: string; description: string; root_cause: string }) => Promise<boolean>
  onUpdate: (incident: any, values: { title: string; service_name: string; severity: string; status: string; description: string; root_cause: string }) => Promise<boolean>
  onDelete: (incident: any) => Promise<boolean>
}) {
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [service, setService] = useState('')
  const [severity, setSeverity] = useState('warning')
  const [description, setDescription] = useState('')
  const [rootCause, setRootCause] = useState('')
  const [status, setStatus] = useState('open')

  const incident = incidentRows.find(i => i.id === selected) || incidentRows[0]

  const resetForm = () => {
    setTitle('')
    setService('')
    setSeverity('warning')
    setDescription('')
    setRootCause('')
    setStatus('open')
  }

  const beginEdit = () => {
    if (!incident) return
    setTitle(incident.title || '')
    setService(incident.service || '')
    setSeverity(String(incident.severity || 'Warning').toLowerCase())
    setDescription(incident.description || '')
    setRootCause(incident.rootCause || '')
    setStatus(incident.status || 'open')
    setEditing(true)
    setShowCreate(false)
  }

  const submitIncident = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || !service.trim()) return
    setSaving(true)
    try {
      const created = await onCreate({ title, service_name: service, severity, description, root_cause: rootCause })
      if (created) {
        resetForm()
        setShowCreate(false)
      }
    } finally {
      setSaving(false)
    }
  }

  const submitEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!incident || !title.trim() || !service.trim()) return
    setSaving(true)
    try {
      const updated = await onUpdate(incident, { title, service_name: service, severity, status, description, root_cause: rootCause })
      if (updated) setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const formFields = (mode: 'create' | 'edit') => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <label className="block"><span className="eyebrow block mb-2">INCIDENT TITLE *</span><input required maxLength={160} className="input-dark" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Elevated API response latency"/></label>
      <label className="block"><span className="eyebrow block mb-2">AFFECTED SERVICE *</span><input required maxLength={100} className="input-dark" value={service} onChange={e=>setService(e.target.value)} placeholder="e.g. api-gateway"/></label>
      <label className="block"><span className="eyebrow block mb-2">SEVERITY</span><select className="input-dark" value={severity} onChange={e=>setSeverity(e.target.value)}><option value="critical">Critical</option><option value="warning">Warning</option><option value="resolved">Resolved</option></select></label>
      {mode === 'edit' && <label className="block"><span className="eyebrow block mb-2">INCIDENT STATUS</span><select className="input-dark" value={status} onChange={e=>setStatus(e.target.value)}><option value="open">Open</option><option value="investigating">Investigating</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option></select></label>}
      <label className="block md:col-span-2"><span className="eyebrow block mb-2">DESCRIPTION</span><textarea rows={3} maxLength={3000} className="input-dark resize-y" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe the symptoms, impact, and what was observed..."/></label>
      <label className="block md:col-span-2"><span className="eyebrow block mb-2">ROOT-CAUSE NOTES</span><textarea rows={2} maxLength={3000} className="input-dark resize-y" value={rootCause} onChange={e=>setRootCause(e.target.value)} placeholder="Add a suspected or confirmed cause, if known..."/></label>
    </div>
  )

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><div className="eyebrow">INCIDENT MANAGEMENT</div><h2 className="text-[15px] font-extrabold text-slate-100 mt-1">Incident records</h2><p className="text-[10px] text-slate-500 mt-1">Create, edit, and manage incidents stored in your Supabase workspace.</p></div>
      <button className="primary-button" onClick={() => { setShowCreate(value => !value); setEditing(false); resetForm() }}>
        {showCreate ? <X size={13}/> : <AlertTriangle size={13}/>}{showCreate ? 'Close form' : 'Create incident'}
      </button>
    </div>

    {showCreate && <form onSubmit={submitIncident} className="panel p-5">
      <div className="flex items-center justify-between gap-3 mb-4"><div><h3 className="text-[13px] font-extrabold">New incident</h3><p className="text-[10px] text-slate-500 mt-1">This record will be saved directly to Supabase.</p></div><span className="status-pill bg-[#17342f] text-[#54d9b5]">DATABASE RECORD</span></div>
      {formFields('create')}
      <div className="flex justify-end gap-2 mt-4"><button type="button" className="small-button" disabled={saving} onClick={()=>{setShowCreate(false);resetForm()}}>Cancel</button><button type="submit" disabled={saving || !title.trim() || !service.trim()} className="primary-button disabled:opacity-50"><Check size={13}/>{saving ? 'Saving incident...' : 'Save incident'}</button></div>
    </form>}

    {loading ? <div className="panel p-8 text-center"><div className="mono text-[10px] tracking-widest text-[#55dcbc]">LOADING INCIDENTS FROM SUPABASE...</div></div>
    : error ? <div className="panel p-6"><div className="flex items-center gap-2 text-[#ff9b87] font-bold text-[12px]"><AlertTriangle size={16}/> Could not load incidents</div><p className="text-[10px] text-slate-400 mt-2">{error}</p><p className="text-[10px] text-slate-500 mt-3">Check your Supabase connection and incident table policies, then refresh.</p></div>
    : !incidentRows.length ? <div className="panel p-8 text-center"><div className="mx-auto h-10 w-10 rounded-xl bg-[#173d39] grid place-items-center text-[#55dcbc]"><Database size={18}/></div><h2 className="text-[14px] font-extrabold mt-4">No incidents recorded yet</h2><p className="text-[10px] text-slate-500 mt-2">Your workspace is connected to Supabase. Create your first incident to begin tracking operational issues.</p><div className="mt-4 inline-flex items-center gap-2 text-[9px] mono text-[#55dcbc]"><span className="status-dot"/> LIVE DATABASE CONNECTION</div><div className="mt-5"><button className="primary-button" onClick={()=>setShowCreate(true)}><AlertTriangle size={13}/> Create your first incident</button></div></div>
    : <div className="grid grid-cols-1 xl:grid-cols-[.9fr_1.5fr] gap-4">
      <div className="panel p-4"><SectionHeading title="Incident queue" sub={`${incidentRows.length} records · loaded from Supabase`}/>
        {incidentRows.map(i=><button key={i.dbId} onClick={()=>{setSelected(i.id);setEditing(false)}} className={`w-full text-left p-3 rounded-lg border mb-2 ${selected===i.id?'border-[#398d7d] bg-[#142a2b]':'border-[#263648] bg-[#101925]'}`}>
          <div className="flex justify-between gap-2"><span className="mono text-[9px] text-slate-500">{i.id}</span><Status status={i.severity}/></div><div className="text-[11px] font-bold mt-2 text-slate-200">{i.title}</div><div className="text-[9px] text-slate-500 mt-1">{i.service} · {i.age}</div><div className="mt-2 text-[9px] text-slate-500">Status: {i.status || 'open'}</div>
        </button>)}
      </div>
      {incident && <div className="panel p-5">
        <div className="flex flex-wrap justify-between gap-3"><div><div className="eyebrow">{incident.id} · {incident.service}</div><h2 className="text-[17px] font-extrabold mt-2">{incident.title}</h2></div><Status status={incident.severity}/></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-5">{[['DETECTED',incident.age],['AFFECTED SERVICE',incident.service],['STATUS',incident.status || 'open']].map(([a,b])=><div className="panel-soft p-3" key={a}><div className="eyebrow">{a}</div><div className="text-[10px] text-slate-300 mt-2 break-words">{b}</div></div>)}</div>
        <div className="mt-6"><div className="flex items-center gap-2 text-[11px] font-extrabold"><Sparkles size={14} className="text-[#4bd9b8"/> Incident context</div><div className="mt-3 rounded-lg border border-[#3a4b56] bg-[#14212b] p-4"><p className="text-[11px] leading-6 text-slate-300">{incident.description || 'No incident description has been added yet.'}</p>{incident.rootCause && <p className="text-[10px] leading-5 text-slate-400 mt-3"><strong className="text-[#e8bc72]">Recorded root cause:</strong> {incident.rootCause}</p>}</div></div>
        {editing ? <form onSubmit={submitEdit} className="mt-5 rounded-xl border border-[#2d776b] bg-[#101c27] p-4"><div className="text-[12px] font-extrabold mb-4">Edit incident details</div>{formFields('edit')}<div className="flex justify-end gap-2 mt-4"><button type="button" className="small-button" disabled={saving} onClick={()=>setEditing(false)}>Cancel</button><button type="submit" disabled={saving || !title.trim() || !service.trim()} className="primary-button disabled:opacity-50"><Check size={13}/>{saving ? 'Saving changes...' : 'Save changes'}</button></div></form>
        : <div className="flex flex-wrap gap-2 mt-5"><button className="primary-button" onClick={beginEdit}><FileText size={13}/> Edit incident</button><button className="small-button" onClick={()=>onReview(incident)}><Check size={13}/>{incident.status==='reviewed'?'Reset review':'Mark reviewed'}</button><button className="small-button !border-[#713b3a] !text-[#ff9b87]" onClick={()=>void onDelete(incident)}><X size={13}/> Delete incident</button></div>}
        {incident.status==='reviewed'&&<p className="text-[9px] text-[#55d9b8] mt-2">Review status saved in Supabase.</p>}
      </div>}
    </div>}
  </div>
}

function KnowledgePage(){const [q,setQ]=useState('');const [uploadName,setUploadName]=useState('');const filtered=docs.filter(d=>d.title.toLowerCase().includes(q.toLowerCase())||d.tag.toLowerCase().includes(q.toLowerCase()));return <div className="panel p-5"><div className="flex flex-wrap justify-between gap-3"><SectionHeading title="Knowledge vault" sub="Runbooks, architecture docs, and operational knowledge"/><label className="primary-button h-fit cursor-pointer"><FileText size={13}/> Add document<input type="file" className="hidden" accept=".pdf,.txt,.md,.doc,.docx" onChange={e=>{const f=e.target.files?.[0];if(f){setUploadName(f.name);notify(`${f.name} selected. File storage and indexing will be enabled when Supabase Storage is connected.`)}}}/></label></div><div className="relative max-w-lg mb-5"><Search size={14} className="absolute left-3 top-3 text-slate-500"/><input className="input-dark pl-9" placeholder="Search your knowledge base..." value={q} onChange={e=>setQ(e.target.value)}/></div><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{filtered.map(d=><div key={d.title} className="panel-soft p-4 hover:border-[#3b8278] transition-colors"><div className="flex justify-between"><div className="h-8 w-8 rounded-lg bg-[#193431] text-[#53d9b8] grid place-items-center"><FileText size={15}/></div><span className="eyebrow">{d.type}</span></div><div className="text-[12px] font-bold text-slate-200 mt-4">{d.title}</div><div className="flex justify-between mt-3 text-[9px] text-slate-500"><span>{d.tag}</span><span>{d.updated}</span></div></div>)}</div>{filtered.length===0&&<p className="text-center text-[11px] text-slate-500 py-10">No documents found.</p>}<div className="mt-5 rounded-lg border border-dashed border-[#34465a] p-4 text-[10px] text-slate-500 text-center">{uploadName?`Selected file: ${uploadName}. It has not been uploaded yet.`:'Document ingestion and semantic retrieval will be enabled after Supabase Storage and vector search are connected.'}</div></div>}
function AssistantPage({messages,draft,setDraft,send}:any){return <div className="panel overflow-hidden flex flex-col min-h-[590px]"><div className="p-4 border-b border-[#263546] flex items-center gap-3"><div className="brand-mark"><Bot size={17}/></div><div><div className="text-[12px] font-extrabold">Orbit AI Engineering Assistant</div><div className="text-[9px] text-slate-500 flex items-center gap-2 mt-1"><span className="status-dot"/> Ready · Demo mode</div></div><span className="ml-auto status-pill bg-[#17342f] text-[#54d9b5]">RAG ASSISTANT PREVIEW</span></div><div className="flex-1 p-5 space-y-4 overflow-y-auto">{messages.map((m:any,i:number)=><div key={i} className={`flex gap-3 ${m.role==='user'?'justify-end':''}`}>{m.role==='assistant'&&<div className="h-7 w-7 shrink-0 rounded-lg bg-[#183a35] text-[#55ddba] grid place-items-center"><Bot size={14}/></div>}<div className={`max-w-[80%] rounded-xl px-4 py-3 text-[11px] leading-6 ${m.role==='user'?'bg-[#17463e] text-[#d8fff3]':'bg-[#111d2a] border border-[#28394a] text-slate-300'}`}>{m.text}</div>{m.role==='user'&&<div className="h-7 w-7 shrink-0 rounded-full bg-[#243447] grid place-items-center text-[9px] font-bold">JD</div>}</div>)}</div><div className="px-5 pb-3 flex flex-wrap gap-2">{['Explain recent errors','Investigate API latency','Find deployment runbook'].map(s=><button key={s} onClick={()=>setDraft(s)} className="small-button !text-[9px]">{s}</button>)}</div><div className="p-4 border-t border-[#263546]"><div className="flex items-end gap-2"><textarea className="input-dark resize-none min-h-[42px] max-h-28" rows={1} placeholder="Ask about incidents, logs, deployments, or runbooks..." value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}}/><button onClick={send} className="primary-button h-[40px]"><Send size={14}/></button></div><div className="text-[9px] text-slate-600 mt-2">AI responses are simulated in this UI preview. Live RAG responses require backend and knowledge-base integration.</div></div></div>}
function ObservabilityPage(){return <><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-4"><Kpi label="CPU UTILIZATION" value="42.6%" change="-3.2%" icon={Cpu}/><Kpi label="MEMORY USAGE" value="68.2%" change="+1.8%" icon={Database} positive={false}/><Kpi label="REQUEST LATENCY" value="124ms" change="-12ms" icon={Activity}/><Kpi label="ACTIVE NODES" value="12 / 12" change="All online" icon={Server}/></div><div className="panel p-5 mb-4"><SectionHeading title="Service resource utilization" sub="Current resource profile across production services"/><div className="overflow-x-auto"><table className="w-full min-w-[550px] text-left"><thead><tr className="eyebrow"><th className="pb-3">SERVICE</th><th className="pb-3">HEALTH</th><th className="pb-3">CPU</th><th className="pb-3">MEMORY</th><th className="pb-3">STATUS</th></tr></thead><tbody>{services.map(s=><tr className="table-row text-[10px]" key={s.name}><td className="py-4"><div className="font-bold text-slate-300">{s.name}</div><div className="text-[9px] text-slate-600 mt-1 mono">{s.detail}</div></td><td className="py-4 mono text-slate-300">{s.health}%</td><td className="py-4 w-[18%]"><Meter value={s.cpu}/><span className="text-[9px] mono text-slate-500">{s.cpu}%</span></td><td className="py-4 w-[18%]"><Meter value={s.memory}/><span className="text-[9px] mono text-slate-500">{s.memory}%</span></td><td className="py-4"><Status status={s.state}/></td></tr>)}</tbody></table></div></div><div className="panel p-5"><SectionHeading title="Deployment footprint" sub="Running workloads by environment"/><div className="h-[180px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{env:'Production',pods:42},{env:'Staging',pods:18},{env:'Development',pods:27},{env:'QA',pods:12}]}><CartesianGrid stroke="#253344" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="env" tick={{fill:'#8290a3',fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#718096',fontSize:9}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#111c29',border:'1px solid #304054',borderRadius:8,fontSize:11}}/><Bar dataKey="pods" fill="#38d6b3" radius={[5,5,0,0]} maxBarSize={48}/></BarChart></ResponsiveContainer></div></div></>}
function TeamManagementPage({user,workspaceId,members,invites,loading,error,onInvite,onRoleChange,onRemove,onRevoke,onAccept,pendingJoinInvites}:any){
  const [email,setEmail]=useState('')
  const [role,setRole]=useState('developer')
  const [busy,setBusy]=useState(false)
  const [tab,setTab]=useState<'members'|'invitations'>('members')
  const [acceptCode,setAcceptCode]=useState('')
  const [actionBusy,setActionBusy]=useState('')

  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!email.trim()) return
    setBusy(true)
    try{
      const ok=await onInvite(email,role)
      if(ok) setEmail('')
    }finally{setBusy(false)}
  }

  const accept=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!acceptCode.trim()) return
    setActionBusy('accept')
    try{await onAccept(acceptCode)}finally{setActionBusy('')}
  }

  const copyCode=async(code:string)=>{
    try{
      await navigator.clipboard.writeText(code)
      notify('Invitation code copied.')
    }catch{
      notify(`Copy this invitation code manually: ${code}`)
    }
  }

  if(!workspaceId && pendingJoinInvites?.length){
    return <div className="panel p-5 max-w-3xl mx-auto">
      <div className="eyebrow">WORKSPACE INVITATION</div>
      <h2 className="text-[18px] font-extrabold mt-2">You've been invited to OrbitOps</h2>
      <p className="text-[11px] text-slate-400 mt-2">Signed in as {user?.email}. Accept an invitation addressed to this email to join the workspace and receive its assigned role.</p>
      <div className="space-y-3 mt-5">
        {pendingJoinInvites.map((invite:any)=><div key={invite.id} className="panel-soft p-4 flex flex-wrap items-center justify-between gap-3">
          <div><div className="text-[12px] font-bold text-slate-100">{invite.workspace_name || 'OrbitOps workspace'}</div><div className="text-[10px] text-slate-400 mt-1">Role: {String(invite.role).replaceAll('_',' ')} · Expires: {new Date(invite.expires_at).toLocaleDateString()}</div></div>
          <button className="primary-button" disabled={actionBusy==='accept'} onClick={()=>onAccept(invite.invite_code)}>{actionBusy==='accept'?'Accepting...':'Accept invitation'} <Check size={13}/></button>
        </div>)}
      </div>
      <form onSubmit={accept} className="mt-5 border-t border-[#263444] pt-4">
        <label className="eyebrow block mb-2">OR ENTER AN INVITATION CODE</label>
        <div className="flex flex-wrap gap-2"><input className="input-dark flex-1 min-w-[200px]" value={acceptCode} onChange={e=>setAcceptCode(e.target.value)} placeholder="ORB-XXXXXXXXXXXX"/><button className="primary-button" disabled={actionBusy==='accept'} type="submit">Redeem code</button></div>
      </form>
    </div>
  }

  return <div className="space-y-4">
    <div className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="eyebrow">WORKSPACE ACCESS CONTROL</div><h2 className="text-[16px] font-extrabold mt-1">Team Management</h2><p className="text-[10px] text-slate-500 mt-1">Manage workspace membership and role assignments.</p></div>
        <div className="status-pill bg-[#17342f] text-[#54d9b5]">SUPABASE WORKSPACE</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
        <div className="panel-soft p-3"><div className="eyebrow">MEMBERS</div><div className="text-[22px] font-extrabold mt-2">{members.length}</div></div>
        <div className="panel-soft p-3"><div className="eyebrow">PENDING INVITES</div><div className="text-[22px] font-extrabold mt-2">{invites.filter((i:any)=>i.status==='pending').length}</div></div>
        <div className="panel-soft p-3"><div className="eyebrow">YOUR ACCOUNT</div><div className="text-[11px] font-bold mt-3 text-[#55dcbc]">{user?.email}</div></div>
        <div className="panel-soft p-3"><div className="eyebrow">WORKSPACE ID</div><div className="text-[9px] mono mt-3 text-slate-400 break-all">{workspaceId || 'Loading...'}</div></div>
      </div>
    </div>

    <div className="panel p-5">
      <SectionHeading title="Invite a teammate" sub="Create a workspace invitation for a teammate's email address."/>
      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr_auto] gap-3 items-end">
        <label className="block"><span className="eyebrow block mb-2">TEAMMATE EMAIL</span><input className="input-dark" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="teammate@company.com"/></label>
        <label className="block"><span className="eyebrow block mb-2">WORKSPACE ROLE</span><select className="input-dark" value={role} onChange={e=>setRole(e.target.value)}><option value="admin">Workspace Admin</option><option value="devops_engineer">DevOps Engineer</option><option value="developer">Developer</option><option value="incident_responder">Incident Responder</option><option value="viewer">Viewer</option></select></label>
        <button disabled={busy} className="primary-button disabled:opacity-50" type="submit"><UserPlus size={14}/>{busy?'Creating...':'Create invitation'}</button>
      </form>
      <p className="text-[9px] leading-5 text-slate-500 mt-3">Creates a seven-day invitation. The teammate must sign in using the invited email address and accept the invitation. Email delivery is not configured yet.</p>
    </div>

    <div className="panel p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <SectionHeading title="Workspace access" sub="Review current members and outstanding invitations."/>
        <div className="flex gap-2">
          <button type="button" className={`small-button ${tab==='members'?'!border-[#2f9e89] !text-[#58dfbd]':''}`} onClick={()=>setTab('members')}>Members ({members.length})</button>
          <button type="button" className={`small-button ${tab==='invitations'?'!border-[#2f9e89] !text-[#58dfbd]':''}`} onClick={()=>setTab('invitations')}>Invitations ({invites.length})</button>
        </div>
      </div>
      {error&&<div className="rounded-lg border border-[#713b3a] bg-[#321e22] p-3 text-[10px] text-[#ffaaa0]">{error}. Check workspace membership policies.</div>}
      {loading?<div className="py-8 text-center text-[10px] text-slate-500">Loading workspace access...</div>:
      tab==='members'?<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="eyebrow"><th className="pb-3">USER ID</th><th className="pb-3">ROLE</th><th className="pb-3">JOINED</th><th className="pb-3">ACTIONS</th></tr></thead><tbody>{members.map((m:any)=><tr className="table-row text-[10px]" key={m.id}><td className="py-3 mono text-slate-400">{m.user_id===user?.id?'You · current account':m.user_id}</td><td className="py-3"><select className="input-dark max-w-[190px]" value={m.role} disabled={m.user_id===user?.id} onChange={e=>onRoleChange(m.id,e.target.value)}><option value="admin">Workspace Admin</option><option value="devops_engineer">DevOps Engineer</option><option value="developer">Developer</option><option value="incident_responder">Incident Responder</option><option value="viewer">Viewer</option></select>{m.user_id===user?.id&&<span className="block text-[9px] text-slate-600 mt-1">Your own role is protected here.</span>}</td><td className="py-3 text-slate-500">{new Date(m.created_at).toLocaleDateString()}</td><td className="py-3"><button type="button" disabled={m.user_id===user?.id} className="small-button !border-[#713b3a] !text-[#ff9b87] disabled:opacity-40" onClick={()=>onRemove(m)}><Trash2 size={12}/> Remove</button></td></tr>)}</tbody></table>{members.length===0&&<p className="py-8 text-center text-[10px] text-slate-500">No workspace members found.</p>}</div>
      :<div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="eyebrow"><th className="pb-3">EMAIL</th><th className="pb-3">ROLE</th><th className="pb-3">INVITE CODE</th><th className="pb-3">STATUS</th><th className="pb-3">EXPIRES</th><th className="pb-3">ACTIONS</th></tr></thead><tbody>{invites.map((i:any)=><tr className="table-row text-[10px]" key={i.id}><td className="py-3 text-slate-300">{i.email}</td><td className="py-3 text-slate-400">{i.role.replaceAll('_',' ')}</td><td className="py-3 mono text-[#55dcbc]">{i.invite_code}</td><td className="py-3">{i.status}</td><td className="py-3 text-slate-500">{i.expires_at?new Date(i.expires_at).toLocaleDateString():'—'}</td><td className="py-3"><div className="flex gap-2"><button type="button" className="small-button" onClick={()=>copyCode(i.invite_code)}><Copy size={12}/> Copy</button>{i.status==='pending'&&<button type="button" className="small-button !border-[#713b3a] !text-[#ff9b87]" onClick={()=>onRevoke(i.id)}><X size={12}/> Revoke</button>}</div></td></tr>)}</tbody></table>{invites.length===0&&<p className="py-8 text-center text-[10px] text-slate-500">No invitations created yet.</p>}</div>}
    </div>
  </div>
}

function Meter({value}:{value:number}){return <div className="h-1.5 w-20 rounded-full bg-[#29394a] mb-1.5 overflow-hidden"><div className={`h-full rounded-full ${value>80?'bg-[#e7a06c]':'bg-[#3bd5b2]'}`} style={{width:`${value}%`}}/></div>}
export default App
