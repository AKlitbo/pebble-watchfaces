/**
 * The Look page: the open layout's theme, then the page's own look rows, which every layout shares, split
 * between the Style card and a card for the face's own look, then one list of the built-in panels, each with
 * its colours and its header and border at each size under its size tabs, the open layout's panels first. A
 * plugin or complication panel sets its look on the Plugins page, which a line at the top of the list links to.
 */

import { memo } from 'preact/compat';
import { useRef, useState } from 'preact/hooks';
import type { ChannelKey } from '../../models/panel.models';
import { captionAt, headerlessAt } from './look-cards';
import type { LookPanel } from './look-cards';
import type { ModuleData } from '../../models/settings-data.models';
import type { Section as PageSection } from '../../../../paf/plugins/settings/app/rows/page';
import { useStore } from '../../services/store/store.context';
import { ColourPicker } from '../../../../paf/plugins/settings/app/colour/colour-picker/colour-picker.component.tsx';
import { ExamplePanel } from './components/example-panel/example-panel.component.tsx';
import { titleOn } from '../../models/panel-colours';
import { PanelPicture } from '../../components/panel-picture/panel-picture.component.tsx';
import { layoutTheme } from '../../components/panel-picture/panel-picture.ts';
import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { SettingsRows } from '../../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.component.tsx';
import { LookCard } from './components/look-card/look-card.component.tsx';
import { ThemeShot } from './components/theme-shot/theme-shot.component.tsx';
import { StyleSample } from './components/style-sample/style-sample.component.tsx';
import { HEADER_FONT_KEY, PANEL_STYLE_KEY, splitStyle } from './components/style-sample/style-sample.ts';
import { readChoice } from '../../../../paf/plugins/settings/app/store/values';
import { sizeTab } from '../../../../paf/plugins/settings/app/components/size-tabs/size-tabs.component.tsx';
import { CHANNELS, cardId, colourRecordOf, pickerExample, pickerValuesOf, sheetBox, sizeRowLabel, useAppearance } from './look.ts';
import './look.page.scss';

type Look = ReturnType<typeof useAppearance>;

interface Props {
  /** The page's own Appearance section, such as Header Font, whose rows draw in the Style card and the card after it. */
  section?: PageSection;
}

/**
 * The Look page for the open layout. It stays mounted under Build once opened, so a drag on the builder
 * never redraws it.
 *
 * @param props The page's own Appearance section, if the face has one.
 * @return The page.
 */
export const Appearance = memo(function AppearanceView({ section }: Props) {
  const look = useAppearance();
  const { face } = useStore();
  const split = section && splitStyle(section);
  // a card starts again on the size the watch shows whenever that changes, as after a panel is placed at another size
  const card = (module: LookPanel<ModuleData>) => <PanelCard key={module.value + ':' + look.placed(module).join(',')} module={module} look={look} />;
  const pluginLink = (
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
          already says which theme, and each chip shows the open layout drawn in its theme, or the Default
          starter while the layout is empty. the styles above it work the same way, on a face that has them */}
      {look.styles && (
        <Section id="look-face-style" title={look.styles.title} status={'On ' + look.layout}>
          <div class="appearance-chips" role="group" aria-label={look.styles.title}>
            {look.styles.list.map((style) => (
              <button key={style.value} type="button" class="appearance-chip" aria-pressed={look.style === style.value} onClick={() => look.pickStyle(style.value)}>
                <ThemeShot theme={look.theme} style={style.value} />
                <span>{style.name}</span>
              </button>
            ))}
          </div>
          <p class="appearance-help">Each layout keeps its own style.</p>
        </Section>
      )}

      <Section id="look-theme" title="Theme" status={'On ' + look.layout}>
        <div class={'appearance-chips' + (look.themes.length > 3 ? ' is-four' : '')} role="group" aria-label="Theme">
          {look.themes.map((theme) => (
            <button key={theme.value} type="button" class="appearance-chip" aria-pressed={look.theme === theme.value} onClick={() => look.pickTheme(theme.value)}>
              <ThemeShot theme={theme.value} style={look.style} />
              <span>{theme.name}</span>
            </button>
          ))}
        </div>
        <p class="appearance-help">Each layout keeps its own theme.</p>
      </Section>

      {/* the page's own rows, such as Header Font, are one setting for every layout. the panel pictures are
          painted from masks shot in the standard font and corners, so the line says they keep that look. the
          sample above the rows shows the picks */}
      {split && split.style.rows.length > 0 && (
        <Section id="look-style" title="Style" status="Every Layout">
          <p class="appearance-note">These show on your watch. The panel pictures here keep the standard look.</p>
          <div class="appearance-rows">
            <StyleRows section={split.style} />
          </div>
        </Section>
      )}

      {/* the rest of the face's look, such as its dial or its pointer colours, which the sample does not show */}
      {split && split.own.rows.length > 0 && (
        <Section id="look-own" title={face.lookCard || split.own.title} status="Every Layout">
          <div class="appearance-rows">
            <SettingsRows section={split.own} />
          </div>
        </Section>
      )}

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

      {look.picking && <ModuleColourPicker title={look.picking.module.label} module={look.picking.module} size={look.picking.size} onClose={() => look.setPicking(null)} />}
    </div>
  );
});

/**
 * The Style card's rows under one sample, a panel in the picked Header Font with the picked Panel Style's
 * corners, as the watch draws it. A face with no Panel Style row keeps the sample's corners square.
 */
function StyleRows({ section }: { section: PageSection }) {
  const { face, settings } = useStore();
  const fonts = face.data.headerFonts;
  const font = fonts.find((each) => each.value === readChoice(settings, HEADER_FONT_KEY, fonts.length, 0)) || fonts[0];
  const cornered = section.rows.some((row) => row.key === PANEL_STYLE_KEY);
  const rounded = cornered && readChoice(settings, PANEL_STYLE_KEY, 2, 0) === 1;

  return (
    <>
      <StyleSample font={font} rounded={rounded} />
      <SettingsRows section={section} />
    </>
  );
}

interface ModulePickerProps {
  title: string;
  /** The built-in panel whose colours it changes. */
  module: ModuleData;
  /** The size the example draws the panel at. */
  size: string;
  onClose: () => void;
}

/**
 * A built-in panel's colour picker, its example the panel at the size it was opened from, painted in the staged
 * colours on the open layout's theme, with Theme for a channel left to the theme. A size with no mask draws the
 * stand-in panel in the same colours. Apply saves them.
 *
 * @param props The panel, the size, and what closing does.
 * @return The picker sheet.
 */
export function ModuleColourPicker({ title, module, size, onClose }: ModulePickerProps) {
  const { face, doc, state, change } = useStore();
  const theme = layoutTheme(face, doc, state.open);
  const box = sheetBox(size);
  const example = (staged: Record<ChannelKey, string>) => {
    const { picture, paint } = pickerExample(face.data, doc, theme, module, size, staged);

    return picture ? <PanelPicture picture={picture} width={box.width} height={box.height} /> : <ExamplePanel label={module.label} colours={paint.slots[0]} ink={titleOn(paint.slots[0].accent)} header={paint.header && !headerlessAt(module, size)} border={paint.border} />;
  };

  return <ColourPicker title={title} channels={CHANNELS} values={pickerValuesOf(doc.colors, module.value)} first="accent" unsetLabel="Theme" example={example} onApply={(values) => change({ type: 'colours', module: module.value, record: colourRecordOf(values) })} onClose={onClose} />;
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
