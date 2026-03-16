/**
 * LangChain Callback Handler for Agent Hub
 * 
 * Integra LangChain con Agent Observability Hub per tracciare
 * automaticamente token usage e costi.
 */

class AgentHubCallbackHandler {
  constructor(baseUrl, agentId, verbose = false) {
    this.baseUrl = baseUrl;
    this.agentId = agentId;
    this.verbose = verbose;
  }

  async handleLLMStart(llm, prompts, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] LLM Start: ${llm.name}`);
    
    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'info',
        message: `LLM Start: ${llm.name}`,
        metadata: { runId, prompts }
      })
    });
  }

  async handleLLMEnd(output, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] LLM End`);
    
    const usage = output?.llmOutput?.usage;
    
    if (usage) {
      await fetch(`${this.baseUrl}/api/costs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: this.agentId,
          model: output.llmOutput?.model || 'unknown',
          tokens: usage.total_tokens,
          calls: 1
        })
      });
    }

    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'info',
        message: 'LLM End',
        metadata: { runId, usage }
      })
    });
  }

  async handleLLMError(error, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] LLM Error: ${error.message}`);
    
    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'error',
        message: `LLM Error: ${error.message}`,
        metadata: { runId, error: error.stack }
      })
    });
  }

  async handleChainStart(chain, inputs, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] Chain Start: ${chain.name}`);
    
    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'info',
        message: `Chain Start: ${chain.name}`,
        metadata: { runId, inputs }
      })
    });
  }

  async handleChainEnd(outputs, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] Chain End`);
    
    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'info',
        message: 'Chain End',
        metadata: { runId, outputs }
      })
    });
  }

  async handleChainError(error, runId, parentRunId) {
    if (this.verbose) console.log(`[AgentHub] Chain Error: ${error.message}`);
    
    await fetch(`${this.baseUrl}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: this.agentId,
        level: 'error',
        message: `Chain Error: ${error.message}`,
        metadata: { runId, error: error.stack }
      })
    });
  }
}

module.exports = { AgentHubCallbackHandler };
