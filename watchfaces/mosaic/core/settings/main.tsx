/**
 * Starts a face's settings app: asks the phone for the page and the saved settings, reads them into
 * the Doc, and draws the app.
 */

import { render } from 'preact';
import type { PanelCatalogue } from '../../paf/ts/readings/plugin-panels';
import { App, AppOpening } from './components/app/app.tsx';
import { faceFor } from './face';
import type { FaceSetup } from './face';
import type { Host } from './host';
import { readPage } from './model/page';
import { openSettings } from './open-settings';
import { openDoc, readAssignment } from './store/codec';
import { openingToast } from './store/migrate';
import { StoreProvider } from './store/context';
import { followWide } from './wide';

const EMPTY_CATALOGUE: PanelCatalogue = { plugins: [], copy: {}, complications: [] };

/**
 * Draws the app into an element once the phone has answered.
 *
 * @param face The face.
 * @param host The phone, or the browser host in a browser.
 * @param root Where the app goes.
 * @return Resolves once the app is on the page.
 */
export async function startSettings(face: FaceSetup, host: Host, root: HTMLElement): Promise<void> {
  // the title bar and a line saying the settings are on their way, while the phone answers
  // textContent rather than replaceChildren, which a web view before Chrome 86 lacks
  root.textContent = '';
  // the wide layout's class goes on before anything draws, so the opening already sits in the wide frame
  followWide();
  render(<AppOpening name={face.name} />, root);

  const opened = await openSettings(host, () => waitForWatch(root, face.name));
  const shaped = faceFor(face, opened.platform);
  const page = readPage(opened.page, opened.platform);
  const catalogue = face.data.pluginFirstId !== null ? await host.readCatalogue() : EMPTY_CATALOGUE;
  const moved = openDoc(shaped, page, opened.values, catalogue);
  const doc = moved.doc;

  if (page.unknown.length > 0) {
    console.warn('settings: the page has rows the app cannot draw: ' + page.unknown.join(', '));
  }

  document.title = face.name + ' Settings';
  render(
    <StoreProvider face={shaped} page={page} host={host} platform={opened.platform} doc={doc} toast={openingToast(moved)} notKept={opened.notKept} assignment={readAssignment(doc, page, opened.values)} catalogue={catalogue}>
      <App />
    </StoreProvider>,
    root,
  );
}

/**
 * Says the watch has not sent its settings in a card under the title bar, and waits for the wearer to try
 * again. No setting can be changed meanwhile, since the app is not drawn.
 */
function waitForWatch(root: HTMLElement, name: string): Promise<void> {
  return new Promise((resolve) => {
    const retry = () => {
      render(<AppOpening name={name} />, root);
      resolve();
    };

    render(<AppOpening name={name} onRetry={retry} />, root);
  });
}
