#!/usr/bin/env node
/* eslint-disable no-console */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const TARGET_DIRS = ['app', 'features', 'lib', 'providers', 'constants', 'functions'];
const IGNORE_DIRS = new Set(['node_modules', '.git', '.expo', '.vscode']);
const MOJIBAKE_REGEX = /[\u00C3\u00C4\u00C5]/;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORE_DIRS.has(entry.name)) walk(abs, out);
      continue;
    }
    out.push(abs);
  }
  return out;
}

function isTextLike(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return [
    '.js',
    '.jsx',
    '.ts',
    '.tsx',
    '.json',
    '.md',
    '.txt',
    '.yml',
    '.yaml',
    '.rules',
  ].includes(ext);
}

function runLint() {
  console.log('> Running lint...');
  const cmd = process.platform === 'win32' ? 'cmd' : 'npm';
  const args = process.platform === 'win32' ? ['/c', 'npm', 'run', 'lint'] : ['run', 'lint'];
  const result = spawnSync(cmd, args, { stdio: 'inherit', cwd: ROOT });
  return result.status === 0;
}

function scanMojibake() {
  console.log('> Scanning mojibake characters...');
  const findings = [];
  const strict = process.env.STRICT_MOJIBAKE === '1';

  for (const dir of TARGET_DIRS) {
    const absDir = path.join(ROOT, dir);
    for (const filePath of walk(absDir)) {
      if (!isTextLike(filePath)) continue;
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split(/\r?\n/);
      lines.forEach((line, i) => {
        if (MOJIBAKE_REGEX.test(line)) {
          findings.push(`${path.relative(ROOT, filePath)}:${i + 1}: ${line.trim()}`);
        }
      });
    }
  }

  if (!findings.length) {
    console.log('✓ Mojibake scan clean');
    return true;
  }

  console.log(strict ? '✗ Mojibake findings:' : '⚠ Mojibake findings (non-blocking):');
  findings.slice(0, 80).forEach((line) => console.log(`  ${line}`));
  if (findings.length > 80) {
    console.log(`  ... and ${findings.length - 80} more`);
  }
  if (strict) return false;
  console.log('⚠ Continue mode: set STRICT_MOJIBAKE=1 to fail on mojibake findings.');
  return true;
}

function main() {
  const lintOk = runLint();
  const mojibakeOk = scanMojibake();

  if (!lintOk || !mojibakeOk) {
    process.exit(1);
  }
  console.log('✓ qa:quick passed');
}

main();
