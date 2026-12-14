
const { spawn } = require('child_process');
const path = require('path');

try {
    require('dotenv').config({
        path: path.join(__dirname, '.env')
    });
} catch (error) {
    console.log('[start] Using Railway environment variables.');
}

console.log('[start] Starting Prism Customs...');

const bot = spawn(
    process.execPath,
    [path.join(__dirname, 'src', 'index.js')],
    {
        cwd: __dirname,
        stdio: 'inherit',
        env: process.env
    }
);

bot.on('error', (error) => {
    console.error('[start] Failed to start:', error);
    process.exitCode = 1;
});

bot.on('exit', (code, signal) => {
    console.log('[start] Process stopped. Code:', code, 'Signal:', signal);
    process.exitCode = code ?? 1;
});

process.on('SIGINT', () => {
    bot.kill('SIGINT');
});

process.on('SIGTERM', () => {
    bot.kill('SIGTERM');
});
