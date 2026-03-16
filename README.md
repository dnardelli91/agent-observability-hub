# 🤖 Agent Orchestration & Observability Hub

MVP per il monitoraggio di agenti AI multipli con logging centralizzato e cost tracking.

## Problema

Frammentazione nell'orchestrazione di agenti AI multipli (MCP, LangChain, AutoGen), mancanza di observability e cost tracking per team SMB.

## Features

- 📊 **Dashboard** per monitorare tutti gli agenti in tempo reale
- 📝 **Logging centralizzato** con filtri per agent e livello
- 💰 **Cost tracking** (API calls, tokens, costi stimati)
- 🔌 **Integrazioni**: MCP protocol webhook, LangChain callback
- 🎯 **Interfaccia semplice** pensata per team SMB

## Quick Start

### Backend

```bash
cd backend
npm install
npm start
```

Il server API sarà disponibile su `http://localhost:3001`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

L'app sarà disponibile su `http://localhost:5173`

## API Endpoints

| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/agents` | Lista agenti |
| POST | `/api/agents` | Registra nuovo agente |
| POST | `/api/agents/:id/heartbeat` | Heartbeat agente |
| GET | `/api/logs` | Log centralizzati |
| POST | `/api/logs` | Aggiungi log |
| GET | `/api/costs` | Riepilogo costi |
| POST | `/api/costs` | Registra costo |
| POST | `/api/callback/langchain` | Callback LangChain |

## Integrazione LangChain

```javascript
import { AgentObservabilityHandler } from './handlers/observability';

const handler = new AgentObservabilityHandler('http://localhost:3001', agentId);

// Usa come callback
const agent = new AgentExecutor({
  chain: chain,
  callbacks: [handler]
});
```

## Integrazione MCP

Configura il tuo MCP server per inviare webhook a:
```
POST http://localhost:3001/api/agents/{agentId}/heartbeat
```

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: React + Vite + Recharts
- **Logging**: Winston
- **Storage**: In-memory (MVP)

## Roadmap

- [ ] Database persistence (PostgreSQL/MongoDB)
- [ ] Autenticazione
- [ ] Alerting (Slack/Discord)
- [ ] Metriche avanzate
- [ ] Export dati

## License

MIT
