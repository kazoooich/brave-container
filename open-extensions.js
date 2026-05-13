const { spawn } = require('child_process');

const BRAVE_EXE = 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe';

const proc = spawn(BRAVE_EXE, ['--new-window', 'brave://extensions'], { detached: true, stdio: 'ignore' });
proc.unref();
