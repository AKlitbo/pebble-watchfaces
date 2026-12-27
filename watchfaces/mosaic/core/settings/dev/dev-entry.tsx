/**
 * The dev page: the face's settings app on the browser host with the made up phone in fixture.ts, and a
 * log of what the watch would get. build-dev.ts points `face:setup` and `face:config` at the face it builds.
 */

import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { face } from 'face:setup';
import config from 'face:config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { browserHost, platformFrom } from '../browser-host';
import { startSettings } from '../main';
import { devFixture, loggedHost } from './fixture';
import { pageStorage } from './page-storage';
import type { LogEntry } from './fixture';
import './dev-log.scss';

const LOG_MAX = 40;
const listeners = new Set<(entry: LogEntry) => void>();
const entries: LogEntry[] = [];

function log(entry: LogEntry): void {
  entries.unshift(entry);
  entries.length = Math.min(entries.length, LOG_MAX);
  listeners.forEach((listener) => listener(entry));
}

/** A small button in the corner that opens what the made up phone sent the watch. */
function DevLog() {
  const [open, setOpen] = useState(false);
  const [, setCount] = useState(0);

  useEffect(() => {
    const listener = () => setCount((count) => count + 1);

    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }, []);

  return (
    <div class="dev-log">
      {open && (
        <ol class="dev-log-list" aria-label="What the watch got">
          {entries.length === 0 && <li class="dev-log-entry">Nothing sent yet.</li>}
          {entries.map((entry, index) => (
            <li key={index} class={'dev-log-entry is-' + entry.kind}>
              <span class="dev-log-at">{entry.at}</span>
              {entry.text}
            </li>
          ))}
        </ol>
      )}
      <button type="button" class="dev-log-button" aria-expanded={open} onClick={() => setOpen(!open)}>
        Watch Log
      </button>
    </div>
  );
}

const app = document.getElementById('app') as HTMLElement;
const tools = document.createElement('div');

document.body.appendChild(tools);
render(<DevLog />, tools);
const host = browserHost({
  uuid: face.uuid,
  platform: platformFrom(location.search),
  page: () => Promise.resolve(config as ClayConfigItem[]),
  storage: pageStorage(window),
  // the dev page keeps its own copy, so its made up plugin panels never reach the site's when both are served from one place
  prefix: 'pebble-settings-dev',
  fixture: devFixture(log),
});

startSettings(face, loggedHost(host, new URLSearchParams(location.search).get('fail') === '1', log), app);
