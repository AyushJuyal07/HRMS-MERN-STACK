const providerConfig = () => ({
  apiKey: process.env.OPENAI_API_KEY?.trim(),
  baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  model: process.env.OPENAI_MODEL || 'gpt-6-luna',
  embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  enabled: process.env.AI_ENABLED !== 'false'
});

export const getAiAvailability = () => {
  const config = providerConfig();
  return {
    configured: Boolean(config.apiKey),
    enabled: config.enabled,
    model: config.model,
    embeddingModel: config.embeddingModel
  };
};

const providerRequest = async (endpoint, payload) => {
  const config = providerConfig();
  if (!config.apiKey) {
    const error = new Error('AI is not configured. Add OPENAI_API_KEY to server/.env and restart the server.');
    error.code = 'AI_NOT_CONFIGURED';
    throw error;
  }
  if (!config.enabled) {
    const error = new Error('AI features are disabled. Set AI_ENABLED=true in server/.env.');
    error.code = 'AI_DISABLED';
    throw error;
  }

  let response;
  try {
    response = await fetch(`${config.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(90_000)
    });
  } catch (error) {
    const serviceError = new Error(error.name === 'TimeoutError' ? 'AI provider request timed out' : 'AI provider is unreachable');
    serviceError.code = 'AI_PROVIDER_UNAVAILABLE';
    throw serviceError;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(`AI provider returned HTTP ${response.status}${data.error?.code ? ` (${data.error.code})` : ''}`);
    error.code = 'AI_PROVIDER_ERROR';
    throw error;
  }
  return data;
};

const outputText = response => {
  if (typeof response.output_text === 'string' && response.output_text.trim()) return response.output_text;
  const parts = (response.output || []).flatMap(item => item.content || []).filter(part => part.type === 'output_text');
  return parts.map(part => part.text || '').join('\n').trim();
};

export const createStructuredResponse = async ({ instructions, input, name, schema, maxOutputTokens = 1600 }) => {
  const config = providerConfig();
  const response = await providerRequest('/responses', {
    model: config.model,
    store: false,
    max_output_tokens: maxOutputTokens,
    input: [
      { role: 'system', content: [{ type: 'input_text', text: instructions }] },
      { role: 'user', content: input }
    ],
    text: { format: { type: 'json_schema', name, strict: true, schema } }
  });
  const text = outputText(response);
  if (!text) throw Object.assign(new Error('AI provider returned no structured output'), { code: 'AI_INVALID_OUTPUT' });
  try { return JSON.parse(text); }
  catch { throw Object.assign(new Error('AI provider returned invalid structured output'), { code: 'AI_INVALID_OUTPUT' }); }
};

export const createTextResponse = async ({ instructions, input, maxOutputTokens = 1600 }) => {
  const config = providerConfig();
  const response = await providerRequest('/responses', {
    model: config.model,
    store: false,
    max_output_tokens: maxOutputTokens,
    input: [
      { role: 'system', content: [{ type: 'input_text', text: instructions }] },
      { role: 'user', content: [{ type: 'input_text', text: input }] }
    ]
  });
  const text = outputText(response);
  if (!text) throw Object.assign(new Error('AI provider returned no draft text'), { code: 'AI_INVALID_OUTPUT' });
  return text;
};

export const createEmbedding = async input => {
  const config = providerConfig();
  const response = await providerRequest('/embeddings', {
    model: config.embeddingModel,
    input: input.slice(0, 24_000),
    encoding_format: 'float'
  });
  const vector = response.data?.[0]?.embedding;
  if (!Array.isArray(vector) || !vector.length || vector.some(value => !Number.isFinite(value))) {
    throw Object.assign(new Error('AI provider returned an invalid embedding'), { code: 'AI_INVALID_OUTPUT' });
  }
  return vector;
};

export const candidateAnalysisSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    experienceSummary: { type: 'string' },
    skills: { type: 'array', items: { type: 'string' } },
    searchProfile: { type: 'string' }
  },
  required: ['summary', 'experienceSummary', 'skills', 'searchProfile'],
  additionalProperties: false
};

export const interviewQuestionsSchema = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          focus: { type: 'string' },
          followUp: { type: 'string' }
        },
        required: ['question', 'focus', 'followUp'],
        additionalProperties: false
      }
    }
  },
  required: ['questions'],
  additionalProperties: false
};
