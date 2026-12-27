/**
 * The Look page: the open layout's theme, then the page's own look rows, which every layout shares, then one
 * list of the built-in panels, each with its colours and its header and border at each size under its size
 * tabs, the open layout's panels first. A plugin or complication panel sets its look on the Plugins page,
 * which a line at the top of the list links to.
 */

import { memo } from 'preact/compat';
import { useRef, useState } from 'preact/hooks';
import type { ChannelKey } from '../../types';
import { captionAt, headerlessAt } from '../../theme/model';
import type { LookPanel } from '../../theme/model';
import type { ModuleData } from '../../data';
import type { PanelColours, PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import type { Section as PageSection } from '../../model/page';
import { useStore } from '../../store/context';
import { ColourPicker } from '../colour-picker/colour-picker.tsx';
import { ExamplePanel } from '../example-panel/example-panel.tsx';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { pluginPicture } from '../panel-picture/panel-picture.ts';
import { Section } from '../section/section.tsx';
import { SettingsRows } from '../settings-rows/settings-rows.tsx';
import { LookCard, sizeTab } from '../look-card/look-card.tsx';
import { CHANNELS, PANEL_CHANNELS, cardId, colourRecordOf, panelColoursOf, panelPickerValues, pickerExample, pickerValuesOf, sheetBox, sizeRowLabel, useAppearance } from './appearance.ts';
import './appearance.scss';

// the editors draw the same header and border switches as a card
export { Flag, FlagNote } from '../look-card/look-card.tsx';

type Look = ReturnType<typeof useAppearance>;

interface Props {
  /** The page's own Appearance section, such as Header Font, whose rows draw in the Style card. */
  section?: PageSection;
}

/**
 * The Look page for the open layout. It stays mounted under Build once opened, so a drag on the builder
 * never redraws it.
 *
 * @param props The page's own Appearance section, if the face has one.
 * @return The page.
 */
export const Appearance = memo(function Appearance({ section }: Props) {
  const look = useAppearance();
  // a card starts again on the size the watch shows whenever that changes, as after a panel is placed at another size
  const card = (module: LookPanel<ModuleData>) => <PanelCard key={module.value + ':' + look.placed(module).join(',')} module={module} look={look} />;
  const pluginLink = look.hasPlugins && (
    <div class="appearance-link">
      <p class="appearance-help is-flush">Plugin and complication panels set their look on the Plugins page.</p>
      <button type="button" class="appearance-link-button" onClick={look.openPlugins}>
        Open Plugins
      </button>
    </div>
  );

  return (
    <div class="appearance">
      {/* the theme is the open layout's own, so the header says which layout is being styled. the picked chip
          already says which theme */}
      <Section id="look-theme" title="Theme" status={'On ' + look.layout}>
        <div class="appearance-chips" role="group" aria-label="Theme">
          {look.themes.map((theme) => (
            <button key={theme.value} type="button" class="appearance-chip" aria-pressed={look.theme === theme.value} onClick={() => look.pickTheme(theme.value)}>
              {theme.name}
            </button>
          ))}
        </div>
        <p class="appearance-help">Each layout keeps its own theme.</p>
      </Section>

      {/* the page's own rows, such as Header Font, are one setting for every layout. the pictures are painted
          from masks shot in the standard font and corners, so the line says only the watch shows them */}
      {section && (
        <Section id="look-style" title="Style" status="Every Layout">
          <p class="appearance-note">These show on your watch. The pictures here keep the standard look.</p>
          <div class="appearance-style">
            <SettingsRows section={section} />
          </div>
        </Section>
      )}

      {look.hasPanels && (
        <Section
          id="look-panels"
          title="Panels"
          status={look.all ? 'Showing Every Panel' : 'Showing ' + look.layout}
          foot={
            look.hidden > 0 && (
              <button type="button" class="appearance-more" onClick={() => look.setAll(!look.all)}>
                {look.all ? 'Show Only This Layout’s Panels' : 'Show Every Panel (' + look.hidden + ' More)'}
              </button>
            )
          }
        >
          {pluginLink}
          <div class="appearance-panels-head">
            <p class="appearance-help is-flush">{look.shown.length > 0 ? 'Each panel’s colours show on every layout, in every theme.' : 'Nothing on this layout yet.'}</p>
            <span class="appearance-share">
              <button type="button" class="appearance-small" onClick={look.importColours}>
                Import
              </button>
              <button type="button" class="appearance-small" onClick={look.exportColours}>
                Export
              </button>
            </span>
          </div>
          <ul class="appearance-list">
            {look.shown.map(card)}
            {look.rest.map(card)}
          </ul>
        </Section>
      )}

      {look.picking && <ModuleColourPicker title={look.picking.module.label} module={look.picking.module} size={look.picking.size} onClose={() => look.setPicking(null)} />}
    </div>
  );
});

interface ModulePickerProps {
  title: string;
  /** The built-in panel whose colours it changes. */
  module: ModuleData;
  /** The size the example draws the panel at. */
  size: string;
  first?: ChannelKey;
  onClose: () => void;
}

/**
 * A built-in panel's colour picker, its example the panel at the size it was opened from, painted in the staged
 * colours on the open layout's theme, with Theme for a channel left to the theme. A size with no mask draws the
 * stand-in panel in the same colours. Apply saves them.
 *
 * @param props The panel, the size, the channel to open on, and what closing does.
 * @return The picker sheet.
 */
export function ModuleColourPicker({ title, module, size, first = 'accent', onClose }: ModulePickerProps) {
  const { face, doc, state, change } = useStore();
  const theme = doc.layouts[state.open].theme;
  const box = sheetBox(size);
  const example = (staged: Record<ChannelKey, string>) => {
    const { picture, paint } = pickerExample(face.data, doc, theme, module, size, staged);

    return picture ? <PanelPicture picture={picture} width={box.width} height={box.height} /> : <ExamplePanel label={module.label} colours={paint.slots[0]} header={paint.header && !headerlessAt(module, size)} border={paint.border} />;
  };

  return <ColourPicker title={title} channels={CHANNELS} values={pickerValuesOf(doc.colors, module.value)} first={first} unsetLabel="Theme" example={example} onApply={(values) => change({ type: 'colours', module: module.value, record: colourRecordOf(values) })} onClose={onClose} />;
}

interface PluginPickerProps {
  title: string;
  /** The panel as it stands, a library panel or the plugin editor's draft. */
  panel: PanelDef;
  first?: keyof PanelColours;
  /** The size the example draws at, or the sheet's own size by default. */
  shown?: { width: number; height: number };
  onApply: (colours: PanelColours) => void;
  onClose: () => void;
}

/**
 * A plugin panel's colour picker, its example the panel as the watch draws it, with Theme for a channel on
 * the theme.
 *
 * @param props The panel, the channel to open on, and what Apply and closing do.
 * @return The picker sheet.
 */
export function PluginColourPicker({ title, panel, first = 'accent', shown, onApply, onClose }: PluginPickerProps) {
  const { doc, state, catalogue, shape } = useStore();
  const theme = doc.layouts[state.open].theme;
  const size = shown || sheetBox(panel.size);

  return (
    <ColourPicker title={title} channels={PANEL_CHANNELS} values={panelPickerValues(panel.colours)} first={first} unsetLabel="Theme" example={(staged) => <PanelPicture picture={pluginPicture({ ...panel, colours: panelColoursOf(staged) }, catalogue, theme, shape.round !== null)} width={size.width} height={size.height} />} onApply={(values) => onApply(panelColoursOf(values))} onClose={onClose} />
  );
}

/**
 * One panel: its name, the size the open layout shows it at, and whose colours the parts inside it take, with
 * Reset Colours beside them while it has colours of its own. Under them its size tabs, a panel with one size
 * having none, then the size picked with its picture, Header, and Border, and the Colours row that opens the
 * picker.
 */
function PanelCard({ module, look }: { module: LookPanel<ModuleData>; look: Look }) {
  const card = useRef<HTMLLIElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const line = look.cardLine(module);
  const inside = look.insideLine(module);
  const id = cardId(module);
  const placed = look.placed(module);
  const at = picked ?? placed[0] ?? 0;
  const size = module.sizes[at];
  const headerOn = look.header(module.value, size);
  const borderOn = look.border(module.value, size);
  // an unset sub follows the Look accent once one is picked, as the watch reads it
  const subUnset = look.colour(module.value, 'accent') === null ? undefined : 'Accent';

  // Reset Colours goes once it has done its work, so the focus moves to the Colours row rather than off the page
  const reset = () => {
    look.resetColours(module.value);
    card.current?.querySelector<HTMLElement>('.colours-row')?.focus({ preventScroll: true });
  };

  return (
    <li class="appearance-card" id={id} ref={card}>
      <div class="appearance-card-head">
        <div class="appearance-card-top">
          <span class="appearance-card-name">{module.label}</span>
          {line && <span class="appearance-card-kind">{line}</span>}
          {inside && <span class="appearance-card-kind">{inside}</span>}
        </div>
        {look.coloured(module.value) && (
          <button type="button" class="appearance-reset" onClick={reset}>
            Reset Colours<span class="appearance-hidden"> on {module.label}</span>
          </button>
        )}
      </div>
      <LookCard
        id={id}
        name={module.label}
        tabs={look.tabsOf(module, placed).map((tab) => sizeTab(tab.label, tab.grid, tab.onWatch ? 'On Watch' : undefined, !tab.onWatch))}
        at={at}
        onPick={setPicked}
        shown={look.sizePicture(module, size)}
        caption={captionAt(module, size) || undefined}
        owner={sizeRowLabel(module, size)}
        header={headerlessAt(module, size) ? null : { on: headerOn, onToggle: () => look.setFlag(module.value, size, 'header', !headerOn) }}
        border={{ on: borderOn, onToggle: () => look.setFlag(module.value, size, 'border', !borderOn) }}
        swatches={CHANNELS.map((channel) => ({
          key: channel.key,
          label: channel.label,
          css: look.colour(module.value, channel.key),
          shown: look.defaultsShown(module.value)[channel.key],
          unset: channel.key === 'subtitle' ? subUnset : undefined,
        }))}
        onColours={() => look.setPicking({ module, size })}
      />
    </li>
  );
}
