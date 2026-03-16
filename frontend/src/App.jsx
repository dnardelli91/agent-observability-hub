import { useState, useEffect } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

function App() {
  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [costs, setCosts] = useState({ summary: {} });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [newAgent, setNewAgent] = useState({ name: '', type: 'custom', endpoint: '' });

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [agentsRes, logsRes, costsRes] = await Promise.all([
        fetch(`${API_URL}/agents`),
        fetch(`${API_URL}/logs?limit=50`),
        fetch(`${API_URL}/costs`)
      ]);
      setAgents(await agentsRes.json());
      setLogs(await logsRes.json());
      setCosts(await costsRes.json());
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const registerAgent = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAgent)
    });
    const agent = await res.json();
    setAgents([...agents, agent]);
    setNewAgent({ name: '', type: 'custom', endpoint: '' });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#22c55e';
      case 'idle': return '#eab308';
      case 'error': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🤖 Agent Observability Hub</h1>
        <nav>
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
          <button className={activeTab === 'agents' ? 'active' : ''} onClick={() => setActiveTab('agents')}>Agents</button>
          <button className={activeTab === 'logs' ? 'active' : ''} onClick={() => setActiveTab('logs')}>Logs</button>
          <button className={activeTab === 'costs' ? 'active' : ''} onClick={() => setActiveTab('costs')}>Costs</button>
        </nav>
      </header>

      <main className="main">
        {activeTab === 'dashboard' && (
          <div className="dashboard">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Agents</h3>
                <p className="stat-value">{agents.length}</p>
              </div>
              <div className="stat-card">
                <h3>Active Agents</h3>
                <p className="stat-value">{agents.filter(a => a.status === 'active').length}</p>
              </div>
              <div className="stat-card">
                <h3>Total API Calls</h3>
                <p className="stat-value">{costs.summary.totalCalls || 0}</p>
              </div>
              <div className="stat-card">
                <h3>Total Cost</h3>
                <p className="stat-value">${(costs.summary.totalCost || 0).toFixed(4)}</p>
              </div>
            </div>

            <div className="agents-overview">
              <h2>Agents Overview</h2>
              <div className="agents-list">
                {agents.map(agent => (
                  <div key={agent.id} className="agent-card">
                    <div className="agent-header">
                      <span className="agent-name">{agent.name}</span>
                      <span className="agent-status" style={{ backgroundColor: getStatusColor(agent.status) }}>{agent.status}</span>
                    </div>
                    <div className="agent-meta">
                      <span>Type: {agent.type}</span>
                      <span>Calls: {agent.metrics?.totalCalls || 0}</span>
                      <span>Tokens: {agent.metrics?.totalTokens || 0}</span>
                    </div>
                  </div>
                ))}
                {agents.length === 0 && <p className="empty">No agents registered yet.</p>}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="agents-page">
            <div className="register-agent">
              <h2>Register New Agent</h2>
              <form onSubmit={registerAgent}>
                <input type="text" placeholder="Agent Name" value={newAgent.name} onChange={e => setNewAgent({...newAgent, name: e.target.value})} required />
                <select value={newAgent.type} onChange={e => setNewAgent({...newAgent, type: e.target.value})}>
                  <option value="custom">Custom</option>
                  <option value="mcp">MCP Server</option>
                  <option value="langchain">LangChain</option>
                  <option value="autogen">AutoGen</option>
                </select>
                <input type="text" placeholder="Endpoint (optional)" value={newAgent.endpoint} onChange={e => setNewAgent({...newAgent, endpoint: e.target.value})} />
                <button type="submit">Register Agent</button>
              </form>
            </div>

            <div className="agents-table">
              <h2>Registered Agents</h2>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Last Heartbeat</th>
                    <th>Calls</th>
                    <th>Tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map(agent => (
                    <tr key={agent.id}>
                      <td>{agent.name}</td>
                      <td>{agent.type}</td>
                      <td><span className="status-badge" style={{ backgroundColor: getStatusColor(agent.status) }}>{agent.status}</span></td>
                      <td>{new Date(agent.lastHeartbeat).toLocaleString()}</td>
                      <td>{agent.metrics?.totalCalls || 0}</td>
                      <td>{agent.metrics?.totalTokens || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="logs-page">
            <h2>Centralized Logs</h2>
            <div className="logs-list">
              {logs.slice().reverse().map(log => (
                <div key={log.id} className={`log-entry log-${log.level}`}>
                  <span className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="log-level">{log.level}</span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
              {logs.length === 0 && <p className="empty">No logs yet.</p>}
            </div>
          </div>
        )}

        {activeTab === 'costs' && (
          <div className="costs-page">
            <h2>Cost Tracking</h2>
            <div className="cost-summary">
              <div className="cost-card">
                <h3>Total Calls</h3>
                <p>{costs.summary.totalCalls || 0}</p>
              </div>
              <div className="cost-card">
                <h3>Total Tokens</h3>
                <p>{costs.summary.totalTokens?.toLocaleString() || 0}</p>
              </div>
              <div className="cost-card highlight">
                <h3>Total Cost</h3>
                <p>${(costs.summary.totalCost || 0).toFixed(4)}</p>
              </div>
            </div>

            <div className="cost-by-agent">
              <h3>Cost by Agent</h3>
              {Object.entries(costs.summary.byAgent || {}).map(([agentId, data]) => (
                <div key={agentId} className="agent-cost">
                  <span>{agents.find(a => a.id === agentId)?.name || agentId}</span>
                  <span>{data.calls} calls</span>
                  <span>{data.tokens.toLocaleString()} tokens</span>
                  <span className="cost">${data.cost.toFixed(4)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
