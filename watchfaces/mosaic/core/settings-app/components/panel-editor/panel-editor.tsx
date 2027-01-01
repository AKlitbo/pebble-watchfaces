/**
 * One placed panel's settings, in a short sheet over the builder. The watch above it stays undimmed and
 * shows each change land. Build scrolls just enough to keep the panel above the sheet, or the pinned watch's
 * card rises that far, and either goes back as the sheet closes. On a wide screen the sheet opens beside the
 * watch, so neither moves. Closing keeps every change, since each has already saved, and Remove takes the
 * panel off with Undo on the toast. Swap and Remove sit in the sheet's foot, so Size, Look, and Move fit above
 * them without the sheet scrolling. A plugin or complication panel's way into its editor sits there too, full
 * width over them, so it stays in view however far down the sheet's own lines run.
 *
 * Colours opens the colour picker in the sheet's place, and closing the picker, by its own close or the phone's
 * back, comes back to the sheet.
 */

import { sizeText } from '../../../../paf/plugins/settings/app/plugins/model';
import { useStore } from '../../store/context';
import { Sheet } from '../../../../paf/plugins/settings/app/components/sheet/sheet.tsx';
import { Flag } from '../../../../paf/plugins/settings/app/components/flag/flag.tsx';
import { ModuleColourPicker } from '../appearance/appearance.tsx';
import { FlagNote } from '../flag-note/flag-note.tsx';
import { PanelColourPicker } from '../../../../paf/plugins/settings/app/plugins/editor/panel-colours.tsx';
import { sheetBox } from '../appearance/appearance.ts';
import { usePinnable, useWide } from '../../../../paf/plugins/settings/app/wide';
import { useLiftPanel, usePanelEditor } from './panel-editor.ts';
import './panel-editor.scss';

const STEP_ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };

/**
 * The selected placed panel's sheet.
 *
 * @return The sheet.
 */
export function PanelEditor() {
  const editor = usePanelEditor();
  const { doc } = useStore();
  // wide, the sheet sits beside the watch rather than over it, so the panel never needs lifting into view
  const wide = useWide();
  // the watch rides pinned only on an upright phone, so a short window scrolls the page as an unpinned one does
  const pinnable = usePinnable();
  const pinned = doc.pin && pinnable;

  useLiftPanel(editor && !wide ? editor.block : null, pinned, editor ? editor.coloursOpen : false);

  if (!editor) {
    return null;
  }

  const colours = editor.colours;

  if (editor.panel && editor.coloursOpen) {
    return <PanelColourPicker title={sizeText(editor.name)} panel={editor.panel} shown={sheetBox(editor.panel.size)} onApply={editor.setPanelColours} onClose={editor.closeColours} />;
  }

  if (colours && editor.coloursOpen) {
    return <ModuleColourPicker title={sizeText(editor.name)} module={colours} size={editor.size} onClose={editor.closeColours} />;
  }

  return (
    <Sheet
      title={sizeText(editor.name)}
      onClose={editor.back}
      light
      foot={
        <div class="panel-editor-foot">
          {editor.panel && (
            <button type="button" class="panel-editor-foot-button is-primary" onClick={editor.editPlugin}>
              {editor.complication ? 'Edit Complication' : 'Edit This Plugin Panel'}
            </button>
          )}
          <button type="button" class="panel-editor-foot-button" onClick={editor.swap}>
            ⇄ Swap Panel
          </button>
          {/* the foot leaves room for one word, so the full name goes to a screen reader */}
          <button type="button" class="panel-editor-foot-button is-danger" aria-label="Remove from This Layout" onClick={editor.remove}>
            Remove
          </button>
        </div>
      }
    >
      <div class="panel-editor">
        {editor.sizes.length > 1 && (
          <div class="panel-editor-card" role="group" aria-label="Size">
            <h4 class="panel-editor-card-title">Size</h4>
            <div class="panel-editor-chips">
              {editor.sizes.map((size) => (
                <button key={size.key} type="button" class="panel-editor-chip" aria-pressed={size.key === editor.size} onClick={() => editor.resize(size.key)}>
                  {size.label}
                  <span class="panel-editor-chip-key">{sizeText(size.key)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(!editor.plugin || editor.panel) && (
          <div class="panel-editor-card" role="group" aria-label="Look">
            <div class="panel-editor-card-head">
              {/* the lines on where the switches reach run beside the title, in the height the colours link takes anyway */}
              <div class="panel-editor-card-lead">
                <h4 class="panel-editor-card-title">Look</h4>
                <span class="panel-editor-card-note">
                  {' · ' + editor.lookHelp}
                  {editor.headerNote && ' ' + editor.headerNote}
                </span>
              </div>
              {(colours || editor.panel) && (
                <button type="button" class="panel-editor-link" onClick={editor.openColours}>
                  Colours
                </button>
              )}
            </div>
            <div class="panel-editor-flags">
              {editor.alwaysHeaderless ? <FlagNote /> : <Flag name="Header" owner={editor.name} on={editor.header} onToggle={() => editor.setHeader(!editor.header)} />}
              <Flag name="Border" owner={editor.name} on={editor.border} onToggle={() => editor.setBorder(!editor.border)} />
            </div>
          </div>
        )}

        {editor.complication && (
          <div class="panel-editor-card">
            <p class="panel-editor-line">
              Follows Complication {editor.complication.number} · {editor.complication.is}
            </p>
            <p class="panel-editor-help">Pick what it shows in the Pebble app, under Settings, Plugins, Complications.</p>
          </div>
        )}

        {editor.panel && !editor.complication && (
          <div class="panel-editor-card">
            <p class="panel-editor-line">A plugin panel. Its reading and header text are set in the plugin editor.</p>
          </div>
        )}

        <div class="panel-editor-card" role="group" aria-label="Move">
          <h4 class="panel-editor-card-title">Move on the Watch</h4>
          <div class="panel-editor-steps">
            {editor.steps.map(({ step, to }) => (
              <button key={step} type="button" class="panel-editor-step" aria-label={'Move ' + step} disabled={!to} onClick={() => editor.move(step)}>
                {STEP_ARROWS[step]}
              </button>
            ))}
          </div>
          {editor.stepHelp && <p class="panel-editor-help">{editor.stepHelp}</p>}
        </div>
      </div>
    </Sheet>
  );
}
