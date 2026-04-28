// Override os.tmpdir() BEFORE anything loads
const os = require('os');
const path = require('path');
const fs = require('fs');

const tmpDir = 'C:\\eas-tmp';
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

// Monkey-patch os.tmpdir
os.tmpdir = () => tmpDir;
process.env.TEMP = tmpDir;
process.env.TMP = tmpDir;
process.env.TMPDIR = tmpDir;
process.env.EAS_NO_VCS = '1';

// Now spawn eas-cli
const { execSync } = require('child_process');
try {
  execSync('npx eas-cli build --platform android --profile preview --non-interactive --no-wait', {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, TEMP: tmpDir, TMP: tmpDir, TMPDIR: tmpDir },
  });
} catch (e) {
  console.error('Build failed:', e.message);
  process.exit(1);
}
