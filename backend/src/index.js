const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');

const app = express();
const PORT = process.env.PORT || 3001;

// Winston logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/agent-hub.log' })
  ]
});

app.use(cors());
app.use(express.json());

// In-memory stores (use DB in production)
const agents = new Map();
const logs = [];
const costs = [];

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// === AGENTS ===

// Get all agents
app.get('/api/agents', (req, res) => {
  const agentList = Array.from(agents.values());
  res.json(agentList);
});

// Register new agent
app.post('/api/agents', (req, res) => {
  const { name, type, endpoint, config } = req.body;
  const agent = {
    id: uuidv4(),
    name,
    type: type || 'custom', // mcp, langchain, autogen, custom
    endpoint,
    config: config || {},
    status: 'active',
    createdAt: new Date().toISOString(),
    lastHeartbeat: new Date().toISOString(),
    metrics: {
      totalCalls: 0,
      totalTokens: 0,
      totalCost: 0
    }
  };
  agents.set(agent.id, agent);
  
  logger.info('Agent registered', { agentId: agent.id, name, type });
  res.status(201).json(agent);
});

// Agent heartbeat
app.post('/api/agents/:id/heartbeat', (req, res) => {
  const { id } = req.params;
  const agent = agents.get(id);
  
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  
  agent.lastHeartbeat = new Date().toISOString();
  agent.status = req.body.status || agent.status;
  agents.set(id, agent);
  
  res.json({ success: true, heartbeat: agent.lastHeartbeat });
});

// === LOGS ===

// Get logs with filtering
app.get('/api/logs', (req, res) => {
  const { agentId, level, limit = 100 } = req.query;
  let filtered = [...logs];
  
  if (agentId) {
    filtered = filtered.filter(l => l.agentId === agentId);
  }
  if (level) {
    filtered = filtered.filter(l => l.level === level);
  }
  
  filtered = filtered.slice(-parseInt(limit));
  res.json(filtered);
});

// Add log entry (also auto-captured by middleware)
app.post('/api/logs', (req, res) => {
  const { agentId, level, message, metadata } = req.body;
  const entry = {
    id: uuidv4(),
    agentId,
    level: level || 'info',
    message,
    metadata: metadata || {},
    timestamp: new Date().toISOString()
  };
  
  logs.push(entry);
  
  // Also log to winston
  logger.info(message, { agentId, ...metadata });
  res.status(201).json(entry);
});

// === COST TRACKING ===

// Get cost summary
app.get('/api/costs', (req, res) => {
  const { agentId, period = 'day' } = req.query;
  let filtered = [...costs];
  
  if (agentId) {
    filtered = filtered.filter(c => c.agentId === agentId);
  }
  
  // Calculate totals
  const summary = {
    totalCalls: filtered.reduce((sum, c) => sum + (c.calls || 1), 0),
    totalTokens: filtered.reduce((sum, c) => sum + (c.tokens || 0), 0),
    totalCost: filtered.reduce((sum, c) => sum + (c.cost || 0), 0),
    byAgent: {}
  };
  
  filtered.forEach(c => {
    if (!summary.byAgent[c.agentId]) {
      summary.byAgent[c.agentId] = { calls: 0, tokens: 0, cost: 0 };
    }
    summary.byAgent[c.agentId].calls += c.calls || 1;
    summary.byAgent[c.agentId].tokens += c.tokens || 0;
    summary.byAgent[c.agentId].cost += c.cost || 0;
  });
  
  res.json({ costs: filtered, summary });
});

// Record cost (called by agents or middleware)
app.post('/api/costs', (req, res) => {
  const { agentId, tokens, model, calls = 1 } = req.body;
  
  // Cost estimation (simplified - use actual pricing in production)
  const pricing = {
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-3.5-turbo': { input: 0.001, output: 0.002 },
    'claude-3': { input: 0.015, output: 0.075 },
    'default': { input: 0.001, output: 0.002 }
  };
  
  const modelPricing = pricing[model] || pricing.default;
  const estimatedCost = (tokens * modelPricing.input) / 1000;
  
  const entry = {
    id: uuidv4(),
    agentId,
    model,
    tokens: tokens || 0,
    calls,
    cost: estimatedCost,
    timestamp: new Date().toISOString()
  };
  
  costs.push(entry);
  
  // Update agent metrics
  const agent = agents.get(agentId);
  if (agent) {
    agent.metrics.totalCalls += calls;
    agent.metrics.totalTokens += tokens;
    agent.metrics.totalCost += estimatedCost;
    agents.set(agentId, agent);
  }
  
  logger.info('Cost recorded', { agentId, tokens, cost: estimatedCost });
  res.status(201).json(entry);
});

// === LANGCHAIN CALLBACK (webhook) ===

// LangChain callback URL
app.post('/api/callback/langchain', (req, res) => {
  const { agentId, event, data } = req.body;
  
  logs.push({
    id: uuidv4(),
    agentId,
    level: 'info',
    message: `LangChain: ${event}`,
    metadata: data,
    timestamp: new Date().toISOString()
  });
  
  // If tokens in response, record cost
  if (data?.usage) {
    const entry = {
      id: uuidv4(),
      agentId,
      model: data.model || 'unknown',
      tokens: data.usage.total_tokens || 0,
      calls: 1,
      cost: 0,
      timestamp: new Date().toISOString()
    };
    costs.push(entry);
  }
  
  res.json({ received: true });
});

app.listen(PORT, () => {
  logger.info(`Agent Hub API running on port ${PORT}`);
  console.log(`🚀 Agent Hub API: http://localhost:${PORT}`);
});
