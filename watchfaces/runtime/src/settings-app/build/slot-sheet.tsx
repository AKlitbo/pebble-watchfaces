/**
 * The readout sheet a slot's button opens: what the slot shows now, Swap With for the other three slots three
 * across, Put Back for Default and Nothing, then the readouts to pick from with their chips. A slot showing a
 * complication or a plugin readout says what it follows or where it is set, with the way into the plugin editor,
 * between what it shows and Swap With, as Gridlock's and LCARS's panel sheets lead with them. Swap With and Put
 * Back sit over the palette, so they are never buried under its tiles, and they stay compact, so the first
 * tiles still show on a phone without scrolling. A tap on a swap, a Put Back, or a tile makes one change on the
 * open setup and closes the sheet.
 *
 * The Complications and Plugins chips hold the complications picked in the Pebble app and the library's plugin
 * readouts, each drawn as this slot would show it. One already in another slot of the setup wears ✓ On, and a tap
 * on it swaps the two slots, with a toast naming both. New Plugin Readout opens the plugin editor, whose Save &
 * Place puts the new readout in this slot.
 */

import { useMemo } from 'preact/hooks';
import { Sheet } from '../../../paf/plugins/settings/app/components/sheet/sheet.tsx';
import { TilePalette } from '../../../paf/plugins/settings/app/components/tile-palette/tile-palette.tsx';
import type { PaletteTileView } from '../../../paf/plugins/settings/app/components/tile-palette/tile-palette.tsx';
import { newEditId } from '../../../paf/plugins/settings/app/plugins/editor/plugin-editor.ts';
import { IN_SPOT, isOnLayoutRow, newHereOf } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import { complicationIs } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { usePlugins } from '../../../paf/plugins/settings/app/plugins/ports';
import { waitingPicks } from '../../../paf/plugins/settings/app/plugins/tabs';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { PickAt } from '../face';
import type { RuntimeFace } from '../model/doc';
import type { RuntimeLook } from '../model/look';
import { PLUGIN_PICK_FIRST, SLOT_SIZE } from '../model/plugins';
import { ON_SETUP } from '../plugins/pick-list';
import type { SlotRow } from '../plugins/pick-list';
import { panelShow } from '../plugins/plugin-shows';
import type { PluginWords } from '../plugins/plugin-shows';
import type { RuntimePorts } from '../plugins/runtime-ports';
import { useBuild } from './build.tsx';
import { ALL, COMPLICATIONS, PLUGINS, chipsWith, countText, emptyText, isPanelChip, showAllText, tilesFor } from './palette';
import type { Readout } from './readouts';
import { PUT_BACK, defaultLine, slotShowing, slotTitle, slotViews } from './slots';
import { SlotTile, tileAspect, tileScale } from './screen.tsx';

/**
 * A readout as the slot draws it in the look.
 *
 * @param props The readout, the look and slot it is drawn in, the library and the phone's readings, and its
 *   scale, as SlotTile takes it.
 * @return The picture.
 */
function TilePicture({ id, look, slot, words, scale }: { id: number; look: RuntimeLook; slot: number; words: PluginWords; scale?: number }) {
  return <SlotTile class="rb-tile-shot" readout={id} look={look} slot={slot} words={words} scale={scale} />;
}

/**
 * A complication or a library panel as the slot would draw it, for one the library may not hold yet.
 *
 * @param props The panel, the look and slot it is drawn in, and the phone's readings.
 * @return The picture.
 */
function PanelPicture({ panel, look, slot, words }: { panel: PanelDef; look: RuntimeLook; slot: number; words: PluginWords }) {
  const show = useMemo(() => panelShow(panel, PLUGIN_PICK_FIRST, words.catalogue), [panel, words.catalogue]);

  return <SlotTile class="rb-tile-shot" readout={PLUGIN_PICK_FIRST} look={look} slot={slot} words={words} show={show} />;
}

/** The widest the Now tile draws beside its name on a 360 px phone. */
const NOW_MOST = 180;

/** One tile on the sheet: one of Runtime's own readouts, or a complication or a library panel. */
type SheetTile = { readout: Readout } | { row: SlotRow };

/**
 * The readout sheet, or nothing while no slot's sheet is open.
 *
 * @return The sheet.
 */
export function SlotSheet() {
  const build = useBuild();
  const plugins = usePlugins();
  const ports = plugins.ports as unknown as RuntimePorts;
  const face = plugins.face as RuntimeFace;
  const { look, slot, open, words } = build;
  const at: PickAt = useMemo(() => ({ slot }), [slot]);
  const rows = useMemo(() => (look && slot >= 0 ? ports.pickList(face, open, at, plugins.catalogue, plugins.written) : null), [ports, face, open, at, plugins.catalogue, plugins.written, look, slot]);
  const waiting = look ? waitingPicks(ports, face, open, plugins.catalogue).length : 0;

  if (!look || slot < 0 || !rows) {
    return null;
  }

  const chip = build.chipOf(waiting > 0);
  const views = slotViews(look, face.library);
  const here = views[slot];
  const section = (name: string) => (rows.sections.find((each) => each.name === name)?.rows || []) as SlotRow[];
  const tiles: SheetTile[] = isPanelChip(chip) ? section(chip === COMPLICATIONS ? COMPLICATIONS : PLUGINS).map((row) => ({ row })) : tilesFor(chip).map((readout) => ({ readout }));
  const newHere = chip === PLUGINS ? newHereOf(ports, face, open, at, SLOT_SIZE, plugins.catalogue) : null;
  const showAll = showAllText(chip);
  const view = (tile: SheetTile): PaletteTileView => {
    if ('readout' in tile) {
      const readout = tile.readout;
      const picked = !here.isDefault && readout.id === here.pick;

      return {
        key: 'readout-' + readout.id,
        title: readout.name,
        spoken: readout.name + (picked ? ', in this slot' : ''),
        picture: <TilePicture id={readout.id} look={look} slot={slot} words={words} />,
        placed: false,
        noRoom: false,
        picked,
      };
    }

    const row = tile.row;
    const on = isOnLayoutRow(row, ON_SETUP);
    const picked = row.reason === IN_SPOT;
    const reason = on || picked ? undefined : row.reason;
    const from = on ? slotShowing(views, row.draw(), slot) : -1;
    const spoken = from >= 0 ? ', in ' + slotTitle(from) + ', swaps into this slot' : row.reason ? ', ' + row.reason : '';

    return {
      key: 'panel-' + row.key,
      title: row.title,
      spoken: row.title + spoken,
      picture: <PanelPicture panel={row.draw()} look={look} slot={slot} words={words} />,
      placed: on,
      reason,
      noRoom: false,
      picked,
    };
  };
  const activate = (tile: SheetTile) => {
    if ('readout' in tile) {
      build.pick(tile.readout.id);
    } else if (tile.row.tile) {
      build.pickPanel(tile.row.tile);
    } else if (isOnLayoutRow(tile.row, ON_SETUP)) {
      // a setup shows each panel once, so one already in another slot trades places with this one
      const from = slotShowing(views, tile.row.draw(), slot);

      if (from >= 0) {
        build.swapIn(from);
      }
    }
  };
  const startNew = () => {
    build.closeSlot();
    plugins.dispatch({ type: 'edit', id: newEditId(SLOT_SIZE), at: slot });
  };
  const panel = here.panel;
  const complication = panel ? panel.complication : undefined;
  const edit = () => {
    if (panel && panel.id) {
      build.closeSlot();
      plugins.dispatch({ type: 'edit', id: panel.id });
    }
  };

  return (
    <Sheet title={slotTitle(slot)} onClose={build.closeSlot}>
      <div class="rb-sheet">
        <div class="rb-now">
          <TilePicture id={here.shown} look={look} slot={slot} words={words} scale={tileScale(look.desktop, slot, NOW_MOST)} />
          <span class="rb-now-text">
            <span class="rb-now-name">{here.name}</span>
            {here.isDefault && <span class="rb-now-tag">Default</span>}
          </span>
        </div>

        {panel && (
          <div class="rb-card" data-part="card">
            {complication !== undefined ? (
              <>
                <p class="rb-card-line">
                  Follows Complication {complication} · {complicationIs(plugins.catalogue, complication)}
                </p>
                <p class="rb-help">Pick what it shows in the Pebble app, under Settings, Plugins, Complications.</p>
              </>
            ) : (
              <p class="rb-card-line">A plugin readout. Its reading and label are set in the plugin editor.</p>
            )}
            {panel.id && (
              <button type="button" class="rb-edit" data-part="button-primary" onClick={edit}>
                {complication !== undefined ? 'Edit Complication' : 'Edit This Plugin Readout'}
              </button>
            )}
          </div>
        )}

        <div class="rb-group" role="group" aria-label="Swap with">
          <span class="rb-group-title">Swap With</span>
          <div class="rb-swaps">
            {views
              .filter((other) => other.slot !== slot)
              .map((other) => (
                <button key={other.slot} type="button" class="rb-swap" data-part="button" aria-label={slotTitle(other.slot) + ': ' + other.name} onClick={() => build.swap(other.slot)}>
                  <TilePicture id={other.shown} look={look} slot={other.slot} words={words} scale={1} />
                  <span class="rb-swap-name" aria-hidden="true">
                    {other.slot + 1 + ': ' + other.short}
                  </span>
                </button>
              ))}
          </div>
        </div>

        <div class="rb-group" role="group" aria-label="Put back">
          <span class="rb-group-title">Put Back</span>
          <div class="rb-put-back">
            {PUT_BACK.map((each) => (
              <button key={each.pick} type="button" class="rb-put" data-part="chip" aria-pressed={here.pick === each.pick} onClick={() => build.pick(each.pick)}>
                {each.name}
              </button>
            ))}
          </div>
          <p class="rb-help">{defaultLine(look, slot)}</p>
        </div>

        <TilePalette<SheetTile>
          sizes={[]}
          size=""
          pickSize={() => undefined}
          chips={chipsWith(waiting)}
          chip={chip}
          pickChip={build.pickChip}
          action={newHere && !newHere.reason ? { label: '+ New Plugin Readout', onClick: startNew } : undefined}
          noRoom={null}
          wide={false}
          aspect={tileAspect(look.desktop, slot)}
          tiles={tiles}
          empty={emptyText(chip, newHere !== null)}
          view={view}
          onPress={() => undefined}
          onActivate={activate}
          status={{ text: countText(chip, tiles.length), all: showAll ? { label: showAll, onClick: () => build.pickChip(ALL) } : undefined }}
        />
      </div>
    </Sheet>
  );
}
