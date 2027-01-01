/**
 * Puts Runtime's answers to the plugin pages on the page, read from the shell's store, for the plugin pages and the
 * readout sheet under it.
 */

import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import type { ShellStore } from '../../../paf/plugins/settings/app/context.tsx';
import { PluginsProvider } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PluginStore } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PickAt, RuntimeAction, RuntimeState } from '../face';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { PluginPreview } from './plugin-preview.tsx';
import { runtimePorts } from './runtime-ports';
import type { RuntimePorts } from './runtime-ports';

// the picker's spot while no readout sheet is open, which never changes so the rows it works out stay put
const NO_PICK: PickAt = { slot: -1 };

/**
 * Runtime's answers with one setup open, drawing panels with the page's own picture.
 *
 * @param open The setup open on the page.
 * @return The ports.
 */
export function pagePorts(open: number): RuntimePorts {
  return runtimePorts(open, PluginPreview);
}

/**
 * What the plugin pages read, from the shell's store.
 *
 * @param store The shell's store as it stands.
 * @param ports Runtime's answers.
 * @return The plugin pages' store.
 */
export function pluginStoreOf(store: ShellStore<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>, ports: RuntimePorts): PluginStore<RuntimeFace, RuntimeChange, number, PickAt> {
  const { state } = store;

  return {
    ports,
    face: store.doc.face,
    page: {
      open: state.open,
      editing: state.editing,
      editAt: state.editAt,
      pickAt: state.pickAt || NO_PICK,
      areaTab: state.areaTab,
      focusPanel: state.focusPanel,
      headerBefore: state.headerBefore,
      editorUndo: state.toast ? state.toast.editorUndo : undefined,
    },
    host: store.host,
    catalogue: store.catalogue,
    assignment: store.assignment,
    written: store.written,
    readPlugin: store.readPlugin,
    dispatch: store.dispatch,
    change: store.change,
  };
}

/**
 * Puts Runtime's answers on the page for the plugin pages and the readout sheet under it.
 *
 * @param props What it holds.
 * @return The provider.
 */
export function RuntimePlugins({ children }: { children: ComponentChildren }) {
  const store = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const open = store.state.open;
  const ports = useMemo(() => pagePorts(open), [open]);

  return <PluginsProvider value={pluginStoreOf(store, ports) as unknown as PluginStore}>{children}</PluginsProvider>;
}
