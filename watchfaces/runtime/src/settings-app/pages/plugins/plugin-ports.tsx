/**
 * Puts Runtime's answers to the plugin pages on the page, read from the shell's store, for the plugin pages and the
 * readout sheet under it.
 */

import type { ComponentChildren } from 'preact';
import { useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import { PluginsProvider, pluginStoreOf } from '../../../../paf/plugins/settings/app/plugins/ports';
import type { PluginStore } from '../../../../paf/plugins/settings/app/plugins/ports';
import type { PickAt, RuntimeAction, RuntimeState } from '../../face';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import { PluginPreview } from './plugin-preview.component.tsx';
import { runtimePorts } from './runtime-ports';
import type { RuntimePorts } from './runtime-ports';

// the picker's spot while no readout sheet is open, which never changes so the rows it works out stay put
const NO_PICK: PickAt = { slot: -1 };

/** Runtime's answers, drawing panels with the page's own picture. */
export const PAGE_PORTS: RuntimePorts = runtimePorts(PluginPreview);

/**
 * Puts Runtime's answers on the page for the plugin pages and the readout sheet under it.
 *
 * @param props What it holds.
 * @return The provider.
 */
export function RuntimePlugins({ children }: { children: ComponentChildren }) {
  const store = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();

  return <PluginsProvider value={pluginStoreOf(store, PAGE_PORTS, NO_PICK) as unknown as PluginStore}>{children}</PluginsProvider>;
}
