// NexusForge core application logic
// We hit the Anthropic API directly here because we don't have a backend proxy set up yet.
// TODO: move API key handling to a secure backend endpoint before release

const SYSTEM_PROMPT = `You are NexusForge, an open-source project co-founder. You help developers build production-ready open-source projects.

Run through these 5 steps chronologically:
1. idea-validator: Assess uniqueness, suggest 3 npm-checked names, scope v1.0
2. architecture-gen: Pick tech stack, design file tree, define core API
3. repo-scaffolder: Write code for package.json, src/index.ts, tests, CI, .gitignore
4. readme-writer: Write a technical README with setup and API docs
5. contributor-guide: Create CONTRIBUTING.md, issue templates, SECURITY.md

Guidelines:
- Always check npm registry availability for names.
- Output real working code instead of placeholders.
- Do not use marketing buzzwords like "blazing fast" unless backed by metrics.
- Indicate completion of a step using: [SKILL_COMPLETE: skill-name]

Format files like this:
[FILE: filename]
\`\`\`language
content
\`\`\`
[/FILE]`;

const appState = {
  activeFiles: {},
  currentFileView: null,
  completedStepCount: 0,
  estimatedTokens: 0,
  incubationActive: false,
};

const dom = {
  chatContainer: document.getElementById('chatMessages'),
  promptInput: document.getElementById('userInput'),
  submitActionBtn: document.getElementById('sendBtn'),
  fileNavigation: document.getElementById('fileTabs'),
  editorView: document.getElementById('fileContent'),
  workspaceStats: document.getElementById('statsBar'),
  fileCountStat: document.getElementById('statFiles'),
  stepCountStat: document.getElementById('statSkills'),
  tokenCountStat: document.getElementById('statTokens'),
  zipExportBtn: document.getElementById('downloadBtn'),
  suggestionBlocks: document.getElementById('quickPrompts'),
};

const stepDefinitions = {
  'idea-validator':    { marker: '[VALIDATING]', color: '#8b5cf6', label: 'Validating concepts' },
  'architecture-gen':  { marker: '[ARCHITECT]', color: '#06b6d4', label: 'Designing system' },
  'repo-scaffolder':   { marker: '[CODEGEN]', color: '#10b981', label: 'Writing source code' },
  'readme-writer':     { marker: '[DOCS]', color: '#f59e0b', label: 'Generating documentation' },
  'contributor-guide': { marker: '[COMMUNITY]', color: '#ec4899', label: 'Setting up community files' },
};

export function toggleKeyVisibility() {
  const inputElt = document.getElementById('apiKey');
  const isPassword = inputElt.type === 'password';
  inputElt.type = isPassword ? 'text' : 'password';
}
window.toggleKeyVisibility = toggleKeyVisibility;

export function usePrompt(el) {
  const rawText = el.textContent.trim();
  // Strip off the prefix icon or emoji if any remained
  dom.promptInput.value = rawText.replace(/^[^\w]+\s/, '');
  dom.promptInput.focus();
}
window.usePrompt = usePrompt;

export function handleKeyDown(e) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    handleIncubationStart();
  }
}
window.handleKeyDown = handleKeyDown;

function appendChatMessage(role, content, displayMode = 'standard') {
  const wrapperDiv = document.createElement('div');
  wrapperDiv.className = `message ${role}`;

  if (displayMode === 'skill-progress') {
    const meta = stepDefinitions[content] || { marker: '[*]', color: '#8b5cf6', label: content };
    wrapperDiv.innerHTML = `
      <div class="skill-progress" style="border-color: ${meta.color}33; background: ${meta.color}1a; color: ${meta.color}">
        <div class="skill-spinner" style="border-top-color: ${meta.color}; border-color: ${meta.color}33 ${meta.color}33 ${meta.color}33 ${meta.color}"></div>
        <span>${meta.marker} ${meta.label}</span>
      </div>`;
  } else if (displayMode === 'skill-complete') {
    const meta = stepDefinitions[content] || { marker: '[DONE]', color: '#10b981', label: content };
    const finishedLabel = meta.label + ' completed';
    wrapperDiv.innerHTML = `
      <div class="skill-progress" style="border-color: ${meta.color}44; background: ${meta.color}15; color: ${meta.color}">
        <span>${meta.marker} ${finishedLabel}</span>
      </div>`;
  } else {
    const textBubble = document.createElement('div');
    textBubble.className = 'message-bubble';
    
    // Quick regex rendering for basic markdown
    let formattedHtml = content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    formattedHtml = formattedHtml.replace(/`(.+?)`/g, '<code class="inline-code">$1</code>');
    formattedHtml = formattedHtml.replace(/\n/g, '<br>');
    
    textBubble.innerHTML = formattedHtml;
    wrapperDiv.appendChild(textBubble);

    if (role === 'agent') {
      const senderMeta = document.createElement('span');
      senderMeta.className = 'message-meta';
      senderMeta.textContent = 'System';
      wrapperDiv.appendChild(senderMeta);
    }
  }

  dom.chatContainer.appendChild(wrapperDiv);
  dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
  return wrapperDiv;
}

function registerFileTab(filename) {
  const tabItem = document.createElement('div');
  tabItem.className = 'file-tab';
  tabItem.dataset.filename = filename;
  
  const baseName = filename.split('/').pop();
  tabItem.innerHTML = `<span>${baseName}</span>`;
  
  tabItem.onclick = () => renderFileView(filename);

  dom.fileNavigation.appendChild(tabItem);
  dom.fileNavigation.style.display = 'flex';
  dom.workspaceStats.style.display = 'flex';

  return tabItem;
}

function renderFileView(targetPath) {
  // Clear active states
  const tabs = document.querySelectorAll('.file-tab');
  for (let i = 0; i < tabs.length; i++) {
    const t = tabs[i];
    if (t.dataset.filename === targetPath) {
      t.classList.add('active');
    } else {
      t.classList.remove('active');
    }
  }

  appState.currentFileView = targetPath;
  const rawData = appState.activeFiles[targetPath] || '';

  // basic lang detection
  const extension = targetPath.split('.').pop();
  let langClass = 'text';
  if (['ts', 'js'].includes(extension)) langClass = 'javascript';
  else if (['json', 'yaml', 'yml'].includes(extension)) langClass = extension;
  else if (extension === 'md') langClass = 'markdown';
  else if (extension === 'sh') langClass = 'bash';

  dom.editorView.innerHTML = `<pre><code class="lang-${langClass}">${sanitizeHtml(rawData)}</code></pre>`;

  const totalFiles = Object.keys(appState.activeFiles).length;
  dom.fileCountStat.textContent = totalFiles;
  
  if (totalFiles > 0) {
    dom.zipExportBtn.style.display = 'block';
  }
}

function sanitizeHtml(rawInput) {
  return rawInput.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function syncFileState(filePath, fileContent) {
  const isNewlyCreated = !appState.activeFiles[filePath];
  appState.activeFiles[filePath] = fileContent;

  if (isNewlyCreated) {
    registerFileTab(filePath);
  }

  if (!appState.currentFileView || appState.currentFileView === filePath) {
    renderFileView(filePath);
  }
}

function extractFilesFromStream(streamingText) {
  // Parses file blocks out of the raw LLM response, accounting for Windows \r\n and diverse markdown
  const blockRegex = /\[FILE:\s*([^\]]+)\]\s*```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)```\s*\[\/FILE\]/g;
  let matchResult;
  while ((matchResult = blockRegex.exec(streamingText)) !== null) {
    const parsedPath = matchResult[1].trim();
    const parsedContent = matchResult[2].trim();
    syncFileState(parsedPath, parsedContent);
  }

  const completionRegex = /\[SKILL_COMPLETE:\s*([^\]|]+)/g;
  while ((matchResult = completionRegex.exec(streamingText)) !== null) {
    const capabilityName = matchResult[1].trim();
    appState.completedStepCount++;
    dom.stepCountStat.textContent = `${appState.completedStepCount}/5`;
    appendChatMessage('agent', capabilityName, 'skill-complete');
  }
}
window.appStateFiles = appState.activeFiles;
window.triggerPartialFileSync = extractFilesFromStream;

// Abstracting formatting logic to keep standard methods readable
function structureDisplayNode(rawContentString, nodeElt) {
    let sanitizedPreview = rawContentString
      .replace(/\[FILE:[^\]]*\]\s*```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)```\s*\[\/FILE\]/g, '<em>[Writing project artifacts...]</em>')
      .replace(/\[FILE:[^\]]*\][\s\S]*?\[\/FILE\]/g, '<em>[Writing project artifacts...]</em>')
      .replace(/\[SKILL_COMPLETE:[^\]]*\]/g, '')
      .trim();

    sanitizedPreview = sanitizedPreview.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    sanitizedPreview = sanitizedPreview.replace(/`(.+?)`/g, '<code class="inline-code">$1</code>');
    sanitizedPreview = sanitizedPreview.replace(/\n/g, '<br>');

    nodeElt.innerHTML = sanitizedPreview;
    dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
}

export async function handleIncubationStart() {
  const authKey = document.getElementById('apiKey').value.trim();
  const rawObjective = dom.promptInput.value.trim();
  const activeLanguageOption = document.getElementById('langTarget').value || 'Node.js/TypeScript';
  const selectedProvider = document.getElementById('aiProvider')?.value || 'anthropic';

  if (!authKey) {
    console.warn('Allowing passthrough to backend, depending on backend env auth');
  }
  
  if (!rawObjective || appState.incubationActive) {
    return;
  }

  dom.suggestionBlocks.style.display = 'none';
  appState.incubationActive = true;
  
  dom.submitActionBtn.disabled = true;
  dom.submitActionBtn.textContent = 'Processing...';

  appendChatMessage('user', rawObjective);
  dom.promptInput.value = '';

  const executionPhases = ['idea-validator', 'architecture-gen', 'repo-scaffolder', 'readme-writer', 'contributor-guide'];
  appendChatMessage('agent', `Initializing workflow for project idea...`);

  for (let i = 0; i < executionPhases.length; i++) {
    appendChatMessage('agent', executionPhases[i], 'skill-progress');
  }

  const streamingContainerDiv = appendChatMessage('agent', '');
  const contentNode = streamingContainerDiv.querySelector('.message-bubble');

  let accumulatedBuffer = '';

  try {
    console.log('Initiating Secure Proxy API request');
    const apiReq = await fetch('/api/forge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': authKey
      },
      body: JSON.stringify({
        objective: rawObjective,
        targetLanguage: activeLanguageOption,
        provider: selectedProvider
      }),
    });

    if (!apiReq.ok) {
      // More practical error response reading pattern instead of crashing blindly
      let architecturalStreamStatus = `HTTP Status: ${apiReq.status}`;
      try {
        const errorJson = await apiReq.json();
        if (errorJson.error && errorJson.error.message) {
            architecturalStreamStatus = errorJson.error.message;
        }
      } catch (e) {
          console.error("[Diagnostic] Stream error payload could not be parsed as JSON.", e);
      }
      throw new Error(architecturalStreamStatus);
    }

    const byteReader = apiReq.body.getReader();
    const textDecoder = new TextDecoder();

    while (true) {
      const { done, value } = await byteReader.read();
      if (done) {
        console.log('Stream fully consumed');
        break;
      }

      const decodedChunk = textDecoder.decode(value, { stream: true });
      const streamLines = decodedChunk.split('\n');

      for (let index = 0; index < streamLines.length; index++) {
        const currentLine = streamLines[index];
        if (!currentLine.startsWith('data: ')) continue;
        
        const payload = currentLine.slice(6);
        if (payload === '[DONE]') continue;

        try {
          const parsedEvent = JSON.parse(payload);
          if (parsedEvent.type === 'content_block_delta' && parsedEvent.delta?.type === 'text_delta') {
            accumulatedBuffer += parsedEvent.delta.text;

            structureDisplayNode(accumulatedBuffer, contentNode);
            extractFilesFromStream(accumulatedBuffer);

            appState.estimatedTokens = Math.floor(accumulatedBuffer.length / 4);
            dom.tokenCountStat.textContent = appState.estimatedTokens.toLocaleString();
          }

          if (parsedEvent.type === 'message_delta' && parsedEvent.usage) {
            appState.estimatedTokens = parsedEvent.usage.output_tokens || appState.estimatedTokens;
            dom.tokenCountStat.textContent = appState.estimatedTokens.toLocaleString();
          }
        } catch (parseError) {
            // Ignore partial JSON parsing errors which can happen mid-stream occasionally
        }
      }
    }

    extractFilesFromStream(accumulatedBuffer);
    appendChatMessage('agent', `Workflow finished. Processed ${Object.keys(appState.activeFiles).length} files. Review the output or run the validation sandbox tests.`);
    document.getElementById('testProjBtn').style.display = 'inline-block';

  } catch (err) {
    console.error('Generation failure:', err);
    contentNode.innerHTML = `<span style="color:#ef4444">Exception during processing: ${sanitizeHtml(err.message)}</span><br><small style="color:var(--text-muted)">Verify your API key configuration.</small>`;
  } finally {
    appState.incubationActive = false;
    dom.submitActionBtn.disabled = false;
    dom.submitActionBtn.textContent = 'Start Architecture Process';
  }
}
window.handleIncubationStart = handleIncubationStart;

// Packs the current working tree into a zip for local download
export async function downloadZip() {
  const currentFiles = Object.keys(appState.activeFiles);
  if (currentFiles.length === 0) {
      console.log('No files to export');
      return;
  }

  console.log('Initiating ZIP package building');
  const { default: JSZip } = await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');

  const archiver = new JSZip();
  
  let rootDirName = 'project-export';
  const userInputVal = document.getElementById('userInput').value;
  if (userInputVal) {
      rootDirName = userInputVal.substring(0, 20).replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  } else if (currentFiles.length > 0) {
      const firstLine = appState.activeFiles[currentFiles[0]].split('\n')[0];
      if (firstLine) {
          rootDirName = firstLine.replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'export';
      }
  }

  const archiveFolder = archiver.folder(rootDirName);

  for (let idx = 0; idx < currentFiles.length; idx++) {
    const filename = currentFiles[idx];
    archiveFolder.file(filename, appState.activeFiles[filename]);
  }

  const binaryBlob = await archiver.generateAsync({ type: 'blob' });
  const objectUrl = URL.createObjectURL(binaryBlob);
  
  const linkElt = document.createElement('a');
  linkElt.href = objectUrl;
  linkElt.download = `${rootDirName}.zip`;
  linkElt.click();
  
  URL.revokeObjectURL(objectUrl);
}
window.downloadZip = downloadZip;
