import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\NIKELESH\\.gemini\\antigravity\\brain\\5e824019-177b-414f-854e-1155f2ad94cb';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9222;

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('Launching headless Chrome...');
  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${PORT}`,
    '--headless=new',
    '--window-size=1920,1080',
    '--disable-gpu-sandbox',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--no-first-run',
    '--no-default-browser-check',
    '--user-data-dir=' + path.join(process.cwd(), '.chrome-profile')
  ]);

  let isClosed = false;
  chrome.on('exit', () => { isClosed = true; });

  await sleep(1500);

  try {
    const verRes = await fetch(`http://localhost:${PORT}/json/version`);
    const verData = await verRes.json();
    console.log('Chrome Debugger attached:', verData.Browser);

    const newTabRes = await fetch(`http://localhost:${PORT}/json/new?http://localhost:4173/?audit`, { method: 'PUT' });
    const tabData = await newTabRes.json();
    const wsUrl = tabData.webSocketDebuggerUrl;
    console.log('Connecting to page WebSocket:', wsUrl);

    const ws = new WebSocket(wsUrl);
    let msgId = 1;
    const callbacks = new Map();
    const consoleLogs = [];

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.method === 'Runtime.consoleAPICalled') {
        const text = data.params.args.map(a => a.value || JSON.stringify(a)).join(' ');
        consoleLogs.push(text);
      }
      if (data.id && callbacks.has(data.id)) {
        callbacks.get(data.id)(data);
        callbacks.delete(data.id);
      }
    };

    await new Promise(r => ws.onopen = r);

    function send(method, params = {}) {
      return new Promise(resolve => {
        const id = msgId++;
        callbacks.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log('Waiting for page and Three.js gallery to load...');
    await sleep(4000);

    // Evaluate audit results from page
    const auditEval = await send('Runtime.evaluate', {
      expression: `JSON.stringify(window.__runLoftAudit ? window.__runLoftAudit() : window.__loftAuditResults)`,
      returnByValue: true
    });
    console.log('Audit Results evaluated from page:');
    try {
      const parsed = JSON.parse(auditEval.result.result.value);
      console.log('  Before fix (Pillar at 0.0m) blocked:', parsed.before?.blocked);
      console.log('  After fix (Pillar at 0.45m) blocked:', parsed.after?.blocked);
      if (parsed.before?.blockedItems) {
        parsed.before.blockedItems.forEach(b => console.log('    - Blocked:', b.viewpoint, '->', b.exhibit));
      }
    } catch (e) {
      console.log('Raw audit eval result:', auditEval.result);
    }

    // Wait for frames to accumulate for performance metrics
    await sleep(2500);

    const perfEval = await send('Runtime.evaluate', {
      expression: `JSON.stringify(window.__loftPerformance || {})`,
      returnByValue: true
    });
    console.log('Performance evaluation:', perfEval.result.result.value);

    // Click "Enter 3D Gallery" button to transition to 100% full gallery
    console.log('Entering 3D gallery full view...');
    await send('Runtime.evaluate', {
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Enter 3D Gallery'));
        if (btn) btn.click();
      `
    });

    await sleep(1500);

    // Also click the in-canvas "Click to enter the gallery" bar
    await send('Runtime.evaluate', {
      expression: `
        const enterBar = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('enter the gallery'));
        if (enterBar) enterBar.click();
      `
    });

    await sleep(2000);

    // VIEWPOINT 1: South entrance looking north
    console.log('Capturing Viewpoint 1: South entrance looking north...');
    await send('Runtime.evaluate', {
      expression: `
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.__r3f) {
          const state = canvas.__r3f.root.getState();
          state.camera.position.set(0, 1.65, 5.0);
          state.camera.lookAt(0, 1.65, 0.0);
        }
      `
    });
    await sleep(800);
    const vp1Shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'viewpoint-1-south-entrance.png'), Buffer.from(vp1Shot.result.data, 'base64'));
    console.log('Saved viewpoint-1-south-entrance.png');

    // VIEWPOINT 2: Middle of the hall looking toward the stairs
    console.log('Capturing Viewpoint 2: Middle of the hall looking toward the stairs...');
    await send('Runtime.evaluate', {
      expression: `
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.__r3f) {
          const state = canvas.__r3f.root.getState();
          state.camera.position.set(0, 1.65, 0.5);
          state.camera.lookAt(8.5, 2.0, 1.0);
        }
      `
    });
    await sleep(800);
    const vp2Shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'viewpoint-2-hall-to-stairs.png'), Buffer.from(vp2Shot.result.data, 'base64'));
    console.log('Saved viewpoint-2-hall-to-stairs.png');

    // VIEWPOINT 3: Mezzanine view from the ground
    console.log('Capturing Viewpoint 3: Mezzanine view from the ground...');
    await send('Runtime.evaluate', {
      expression: `
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.__r3f) {
          const state = canvas.__r3f.root.getState();
          state.camera.position.set(-2.0, 1.65, 1.0);
          state.camera.lookAt(0.0, 3.8, -4.6);
        }
      `
    });
    await sleep(800);
    const vp3Shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'viewpoint-3-mezzanine-from-ground.png'), Buffer.from(vp3Shot.result.data, 'base64'));
    console.log('Saved viewpoint-3-mezzanine-from-ground.png');

    // VIEWPOINT 4: Beside projector looking toward wall to show beam in profile
    console.log('Capturing Viewpoint 4: Beside projector looking toward wall to show beam in profile...');
    await send('Runtime.evaluate', {
      expression: `
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.__r3f) {
          const state = canvas.__r3f.root.getState();
          state.camera.position.set(-4.5, 4.8, 1.8);
          state.camera.lookAt(-10.49, 2.3, 0.0);
        }
      `
    });
    await sleep(800);
    const vp4Shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'viewpoint-4-projector-beam-profile.png'), Buffer.from(vp4Shot.result.data, 'base64'));
    console.log('Saved viewpoint-4-projector-beam-profile.png');

    console.log('All 4 viewpoint screenshots captured successfully!');

    ws.close();
  } catch (err) {
    console.error('Verification error:', err);
  } finally {
    chrome.kill();
  }
}

main();
