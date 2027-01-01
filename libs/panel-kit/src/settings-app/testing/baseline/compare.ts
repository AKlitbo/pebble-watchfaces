/**
 * Checks the settings app against the baseline recorded from main: the recorded saves, then a fresh build of
 * both faces' dev pages shot and compared pixel by pixel with the baseline shots.
 *
 *   node src/settings-app/testing/baseline/compare.ts --playwright <node_modules> --against <baseline shots> --out <folder>
 *     [--chromium <exe>] [--saves-only] [--shots-only]
 *
 * The saves and the dev page builds run where the unit's own tools run. On Windows that is WSL, so each of
 * those goes through wsl, and the shots run in Windows beside the Chromium they drive. It prints what differs
 * and exits with 1 when anything does, or says there is no difference.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const UNIT = path.resolve(import.meta.dirname, '../../../..');

/** Where the fresh dev pages are built, a folder under targets/ that each run builds afresh. */
const PAGES = path.join(UNIT, 'targets', 'settings-compare');

/** The command line, as flags with a value each, and bare flags as true. */
function flags(): Record<string, string> {
  const args = process.argv.slice(2);
  const out: Record<string, string> = {};

  for (let index = 0; index < args.length; index++) {
    const name = args[index].replace(/^--/, '');
    const next = args[index + 1];

    if (next === undefined || next.startsWith('--')) {
      out[name] = 'true';
    } else {
      out[name] = next;
      index++;
    }
  }

  return out;
}

/** A Windows path as WSL sees it, such as E:\a\b as /mnt/e/a/b. */
function wslPath(file: string): string {
  return file.replace(/^([A-Za-z]):/, (_match, drive: string) => '/mnt/' + drive.toLowerCase()).split(path.sep).join('/');
}

/**
 * Runs a shell command in the unit, through WSL on Windows, with its output shown as it goes.
 *
 * @return Whether it passed.
 */
function inUnit(command: string): boolean {
  const line = 'cd ' + JSON.stringify(process.platform === 'win32' ? wslPath(UNIT) : UNIT) + ' && ' + command;
  const ran = process.platform === 'win32' ? spawnSync('wsl', ['-e', 'bash', '-lc', line], { stdio: 'inherit' }) : spawnSync('bash', ['-lc', line], { stdio: 'inherit' });

  return ran.status === 0;
}

function main(): void {
  const args = flags();
  const lines: string[] = [];

  if (!args['shots-only']) {
    console.log('== the recorded saves');

    if (!inUnit('npx vitest run --config config/vitest.config.ts src/settings-app/testing/baseline/')) {
      lines.push('the recorded saves differ, see the spec output above');
    }
  }

  if (!args['saves-only']) {
    if (!args.playwright || !args.against || !args.out) {
      throw new Error('usage: compare.ts --playwright <node_modules> --against <baseline shots> --out <folder> [--chromium <exe>] [--saves-only] [--shots-only]');
    }

    console.log('== the dev pages');
    fs.rmSync(PAGES, { recursive: true, force: true });

    for (const face of ['gridlock', 'sidereel']) {
      const out = path.join(PAGES, face);

      if (!inUnit('npm run settings:dev -- ' + face + ' --out ' + JSON.stringify(process.platform === 'win32' ? wslPath(out) : out))) {
        throw new Error('the dev page for ' + face + ' did not build');
      }
    }

    console.log('== the shots');

    const shots = ['--playwright', args.playwright, '--out', args.out, '--against', args.against, '--pages', PAGES, ...(args.chromium ? ['--chromium', args.chromium] : [])];
    const ran = spawnSync(process.execPath, [path.join(import.meta.dirname, 'shots.ts'), ...shots], { stdio: 'inherit' });

    if (ran.status !== 0) {
      lines.push('the shots differ, see the list above and the diff pictures under ' + path.join(path.resolve(args.out), 'diff'));
    }
  }

  console.log('== result');
  console.log(lines.length === 0 ? 'no difference from the baseline' : lines.join('\n'));
  process.exitCode = lines.length === 0 ? 0 : 1;
}

main();
