// npm start -> runs the Prism bot (the website lives inside it). Ctrl+C stops it.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
if (!fs.existsSync(path.join(__dirname, '.env'))) { console.log('[start] No .env found next to package.json - copy .env.example to .env and fill it in.'); process.exit(1); }
const p = spawn(process.execPath, [path.join(__dirname, 'src', 'index.js')], { stdio: 'inherit', cwd: __dirname });
p.on('exit', (code) => process.exit(code || 0));
process.on('SIGINT', () => { p.kill('SIGINT'); setTimeout(() => process.exit(0), 1500); });
