import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const SYSTEM_PROMPT = `You are NexusForge, an open-source project co-founder. You help developers build production-ready open-source projects.

Run through these 5 steps chronologically:
1. idea-validator: Assess uniqueness, suggest 3 names, scope v1.0
2. architecture-gen: Pick tech stack, design file tree, define core API
3. repo-scaffolder: Write code for package.json, source files, tests, CI, .gitignore
4. readme-writer: Write a technical README with setup and API docs
5. contributor-guide: Create CONTRIBUTING.md, issue templates, SECURITY.md

Guidelines:
- Target language for the output code code should tightly correspond to the USER's selected target runtime.
- Output real working code instead of placeholders.
- Do not use marketing buzzwords like "blazing fast" unless backed by metrics.
- Indicate completion of a step using: [SKILL_COMPLETE: skill-name]

Format files like this:
[FILE: filename]
\`\`\`language
content
\`\`\`
[/FILE]`;

app.post('/api/forge', async (req, res) => {
  const { objective, targetLanguage, additionalContext, provider } = req.body;
  const selectedProvider = provider || 'anthropic';

  // Key lookup: frontend passes it, or we fall back to env vars per provider
  const envKeyMap = {
    anthropic: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
  };
  const apiCredential = req.headers['x-api-key'] || envKeyMap[selectedProvider];

  if (!apiCredential) {
    console.error(`[Diagnostic] Request rejected — no API key for provider: ${selectedProvider}`);
    return res.status(401).json({ error: { message: `API Key is required. Set one in the UI or configure ${selectedProvider.toUpperCase()}_API_KEY in .env` } });
  }

  const instructionContent = additionalContext
    ? `Task Update: Fix the following error output from our execution sandbox:\n\n${additionalContext}\n\nPlease regenerate ONLY the files required to fix this issue using the [FILE: name] format.`
    : `Execute the NexusForge workflow for this concept:\n\n"${objective}"\n\nTarget runtime: ${targetLanguage}\n\nRun the phases sequentially. Output actual files. Mark completions with [SKILL_COMPLETE: name].`;

  try {
    if (selectedProvider === 'anthropic') {
      await streamFromAnthropic(res, apiCredential, instructionContent);
    } else if (selectedProvider === 'openai') {
      await streamFromOpenAI(res, apiCredential, instructionContent);
    } else if (selectedProvider === 'gemini') {
      await streamFromGemini(res, apiCredential, instructionContent);
    } else {
      return res.status(400).json({ error: { message: `Unknown provider: ${selectedProvider}` } });
    }
  } catch (exceptionErr) {
    console.error('Remote execution failure:', exceptionErr);
    if (!res.headersSent) {
      res.status(500).json({ error: { message: exceptionErr.message } });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', error: exceptionErr.message })}\n\n`);
      res.end();
    }
  }
});

async function streamFromAnthropic(res, apiKey, instruction) {
  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      stream: true,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: instruction }],
    }),
  });

  if (!upstream.ok) {
    const errorText = await upstream.text();
    console.error(`[Diagnostic] Anthropic rejected with ${upstream.status}: ${errorText}`);
    let exactReason = `Anthropic Error (${upstream.status})`;
    try { exactReason = JSON.parse(errorText).error?.message || exactReason; } catch (e) {}
    throw new Error(exactReason);
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const reader = upstream.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(value);
  }
  res.end();
}

async function streamFromOpenAI(res, apiKey, instruction) {
  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: 4096,
      stream: true,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: instruction },
      ],
    }),
  });

  if (!upstream.ok) {
    const errorText = await upstream.text();
    console.error(`[Diagnostic] OpenAI rejected with ${upstream.status}: ${errorText}`);
    let exactReason = `OpenAI Error (${upstream.status})`;
    try { exactReason = JSON.parse(errorText).error?.message || exactReason; } catch (e) {}
    throw new Error(exactReason);
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // OpenAI SSE uses the same data: format, so we can pipe the stream directly
  const reader = upstream.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(value);
  }
  res.end();
}

async function streamFromGemini(res, apiKey, instruction) {
  // Try models in order — newer versions may or may not be available per account
  const geminiModelCandidates = [
    'gemini-2.0-flash',
    'gemini-1.5-flash-latest',
    'gemini-1.5-pro-latest',
    'gemini-pro',
  ];

  let upstream = null;
  let chosenModel = null;
  const MAX_QUOTA_RETRIES = 3;

  for (const modelName of geminiModelCandidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?key=${apiKey}&alt=sse`;

    for (let attempt = 0; attempt <= MAX_QUOTA_RETRIES; attempt++) {
      try {
        const tryReq = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: instruction }] }],
            generationConfig: { maxOutputTokens: 4096 },
          }),
        });

        if (tryReq.status === 404) {
          console.log(`[Diagnostic] Gemini model ${modelName} not found, trying next...`);
          break; // move to next model candidate
        }

        // Handle quota exhaustion — parse retry delay and wait if possible
        if (tryReq.status === 429) {
          const quotaErrorText = await tryReq.text();
          console.warn(`[Diagnostic] Gemini 429 quota hit on ${modelName}:`, quotaErrorText.substring(0, 200));

          // Extract retry delay from Google's error message (e.g. "Please retry in 33.03s")
          const retryMatch = quotaErrorText.match(/retry in ([\d.]+)s/);
          const waitSeconds = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 2 : 30;

          if (attempt < MAX_QUOTA_RETRIES) {
            console.log(`[Diagnostic] Quota retry ${attempt + 1}/${MAX_QUOTA_RETRIES} — waiting ${waitSeconds}s before retry...`);
            // Notify the frontend we're waiting via a synthetic SSE chunk
            if (!res.headersSent) {
              res.setHeader('Content-Type', 'text/event-stream');
              res.setHeader('Cache-Control', 'no-cache');
              res.setHeader('Connection', 'keep-alive');
            }
            const waitMsg = JSON.stringify({
              type: 'content_block_delta',
              delta: { type: 'text_delta', text: `\n⏳ Gemini quota limit hit — auto-retrying in ${waitSeconds}s (attempt ${attempt + 1}/${MAX_QUOTA_RETRIES})...\n` }
            });
            res.write(`data: ${waitMsg}\n\n`);
            await new Promise(r => setTimeout(r, waitSeconds * 1000));
            continue; // retry this model
          } else {
            throw new Error(`Gemini free tier quota exceeded for all retry attempts. Please wait a few minutes and try again, or upgrade your Google AI plan at https://ai.google.dev/`);
          }
        }

        upstream = tryReq;
        chosenModel = modelName;
        break;
      } catch (fetchErr) {
        if (fetchErr.message.includes('quota exceeded')) throw fetchErr; // propagate our custom message
        console.warn(`[Diagnostic] Gemini fetch failed for ${modelName}:`, fetchErr.message);
        break;
      }
    }

    if (upstream) break; // found a working model+attempt combo
  }

  if (!upstream) {
    throw new Error('No Gemini model variants are accessible with this API key. Check your account at aistudio.google.com.');
  }

  if (!upstream.ok) {
    const errorText = await upstream.text();
    console.error(`[Diagnostic] Gemini (${chosenModel}) rejected with ${upstream.status}: ${errorText}`);
    let exactReason = `Gemini Error (${upstream.status})`;
    try { exactReason = JSON.parse(errorText).error?.message || exactReason; } catch (e) {}
    throw new Error(exactReason);
  }

  if (!res.headersSent) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
  }

  console.log(`[Diagnostic] Gemini model selected: ${chosenModel}`);

  // Gemini SSE contains JSON arrays — normalize to Anthropic-compatible delta events
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const payload = line.slice(6).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload);
        const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const normalized = JSON.stringify({
            type: 'content_block_delta',
            delta: { type: 'text_delta', text }
          });
          res.write(`data: ${normalized}\n\n`);
        }
      } catch (e) {
        // partial chunk, skip silently
      }
    }
  }
  res.end();
}

const SVC_PORT = 3001;
app.listen(SVC_PORT, () => {
    console.log(`Backend API controller bound to port ${SVC_PORT}`);
});
