import { WebContainer } from '@webcontainer/api';
import { Terminal } from 'xterm';
import { FitAddon } from '@xterm/addon-fit';
import 'xterm/css/xterm.css';

let webcontainerInstance;
let xtermInstance;

export async function runSandboxTests() {
  const terminalArea = document.getElementById('sandbox-terminal');
  terminalArea.style.display = 'block';

  // Lazy init terminal
  if (!xtermInstance) {
    xtermInstance = new Terminal({
      theme: { background: '#0a0a0f' },
      convertEol: true
    });
    const fitAddon = new FitAddon();
    xtermInstance.loadAddon(fitAddon);
    xtermInstance.open(terminalArea);
    fitAddon.fit();
  }
  
  xtermInstance.write('\r\n\x1b[35m[NexusForge System]\x1b[0m Booting local WebContainer node sandbox...\r\n');

  if (!webcontainerInstance) {
    webcontainerInstance = await WebContainer.boot();
  }

  // Format active files to webcontainer tree
  const virtualFileSystem = {};
  for (const [filepath, content] of Object.entries(window.appStateFiles)) {
    const parts = filepath.split('/');
    let currentDir = virtualFileSystem;
    for (let i = 0; i < parts.length - 1; i++) {
        if (!currentDir[parts[i]]) {
            currentDir[parts[i]] = { directory: {} };
        }
        currentDir = currentDir[parts[i]].directory;
    }
    const fileName = parts[parts.length - 1];
    currentDir[fileName] = { file: { contents: content } };
  }

  await webcontainerInstance.mount(virtualFileSystem);
  xtermInstance.write('\x1b[35m[NexusForge System]\x1b[0m File system mounted. Installing dependencies...\r\n');

  // Launch process
  const installProcess = await webcontainerInstance.spawn('npm', ['install']);
  installProcess.output.pipeTo(new WritableStream({
    write(data) {
        xtermInstance.write(data);
    }
  }));
  
  const installExit = await installProcess.exit;
  if (installExit !== 0) {
      xtermInstance.write('\r\n\x1b[31m[Validation Error]\x1b[0m Failed install phase.\r\n');
      return;
  }

  xtermInstance.write('\r\n\x1b[35m[NexusForge System]\x1b[0m Running repository test command...\r\n');
  let testErrorLogs = '';
  
  const testProcess = await webcontainerInstance.spawn('npm', ['test']);
  testProcess.output.pipeTo(new WritableStream({
    write(data) {
        xtermInstance.write(data);
        testErrorLogs += data;
    }
  }));

  const testExit = await testProcess.exit;
  if (testExit === 0) {
      xtermInstance.write('\r\n\x1b[32m[Validation Success]\x1b[0m No runtime anomalies detected in generated logic.\r\n');
  } else {
      xtermInstance.write('\r\n\x1b[31m[Validation Error]\x1b[0m Anomaly detected. Initiating automated repair agent...\r\n');
      triggerValidationRepairLoop(testErrorLogs);
  }
}
window.runSandboxTests = runSandboxTests;

async function triggerValidationRepairLoop(logs) {
  const authKey = document.getElementById('apiKey').value.trim();
  const rawObjective = document.getElementById('userInput').value.trim();
  const activeLanguageOption = document.getElementById('langTarget').value || 'Node.js/TypeScript';

  const repairReq = await fetch('/api/forge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': authKey
      },
      body: JSON.stringify({
        objective: rawObjective,
        targetLanguage: activeLanguageOption,
        additionalContext: logs.substring(logs.length - 2000)
      }),
  });

  if (!repairReq.ok) {
     xtermInstance.write(`\r\n\x1b[31mFault in repair loop network stream:\x1b[0m ${repairReq.status}\r\n`);
     return;
  }

  xtermInstance.write('\r\n\x1b[35m[NexusForge System]\x1b[0m Applying patched file state from LLM stream...\r\n');

  const byteReader = repairReq.body.getReader();
  const textDecoder = new TextDecoder();
  let accumulatedPatchBuffer = '';
  
  while (true) {
      const { done, value } = await byteReader.read();
      if (done) break;

      const decodedChunk = textDecoder.decode(value, { stream: true });
      const streamLines = decodedChunk.split('\n');

      for (const line of streamLines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6);
          if (payload === '[DONE]') continue;
          
          try {
             const ev = JSON.parse(payload);
             if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
                 accumulatedPatchBuffer += ev.delta.text;
                 window.triggerPartialFileSync(accumulatedPatchBuffer);
             }
          } catch(e) {}
      }
  }
  xtermInstance.write('\r\n\x1b[35m[NexusForge System]\x1b[0m Codebase modified by auto-repair workflow. Re-run tests.\r\n');
}
window.triggerValidationRepairLoop = triggerValidationRepairLoop;
