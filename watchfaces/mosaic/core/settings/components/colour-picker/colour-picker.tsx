/**
 * The colour picker: an example panel that repaints as colours stage, a tab for each channel wearing the
 * colour staged on it, the picked colour's name with Reset beside it, the unset choice and the 64 Pebble
 * colours in a grid of seven, then Cancel and Apply. A tap outside does nothing while a pick is staged.
 */

import type { ComponentChildren } from 'preact';
import { titleOn } from '../example-panel/example-panel.ts';
import { Sheet } from '../sheet/sheet.tsx';
import { allReset, channelTabs, gridMove, hasStaged, pickedName, swatchFor, swatchesOf, useColourPicker } from './colour-picker.ts';
import './colour-picker.scss';

interface Props<K extends string> {
  title: string;
  channels: { key: K; label: string }[];
  /** Each channel as it stands, a css hex or UNSET. */
  values: Record<K, string>;
  first: K;
  /**
   * What the unset swatch says, Theme for a channel that follows the theme or Mono for one left mono, or
   * nothing for a colour that is always set.
   */
  unsetLabel?: string;
  /** Draws the example from the staged colours. */
  example: (staged: Record<K, string>) => ComponentChildren;
  onApply: (values: Record<K, string>) => void;
  onClose: () => void;
  /** Whether a swatch tap applies and closes, for a picker with one channel and nothing to stage between. */
  applyOnTap?: boolean;
}

/**
 * Moves the focus to a swatch without scrolling the page, then scrolls the sheet's own body just enough
 * to show it, so an arrow key never leaves the focus out of sight. A stuck example covers the body's top, so
 * the swatch has to come out from under it.
 */
function focusSwatch(button: HTMLElement) {
  button.focus({ preventScroll: true });

  const body = button.closest('.sheet-body');

  if (!body) {
    return;
  }

  const box = button.getBoundingClientRect();
  const view = body.getBoundingClientRect();
  const example = body.querySelector('.colour-picker-example');
  const covered = example && getComputedStyle(example).position === 'sticky' ? Math.max(view.top, example.getBoundingClientRect().bottom) : view.top;

  if (box.top < covered) {
    body.scrollTop -= covered - box.top;
  } else if (box.bottom > view.bottom) {
    body.scrollTop += box.bottom - view.bottom;
  }
}

/**
 * A colour picker sheet: a tab per channel, the 64 colours, and Reset All to Theme, staged until Apply.
 *
 * @param props The channels and their values, the example to draw, and what Apply and closing do.
 * @return The sheet.
 */
export function ColourPicker<K extends string>({ title, channels, values, first, unsetLabel, example, onApply, onClose, applyOnTap }: Props<K>) {
  const picker = useColourPicker(channels.map((channel) => channel.key), values, first);
  const swatches = swatchesOf(unsetLabel);
  const tabs = channelTabs(channels, picker.staged, swatches);
  const label = (channels.find((channel) => channel.key === picker.channel) || channels[0]).label;
  const picked = swatchFor(swatches, picker.staged[picker.channel]);
  const apply = () => {
    onApply(picker.staged);
    onClose();
  };
  const pick = (value: string) => {
    if (applyOnTap) {
      onApply({ ...picker.staged, [picker.channel]: value });
      onClose();
    } else {
      picker.pick(value);
    }
  };
  // the arrow keys walk the grid of seven, and the focus moves without scrolling the page
  const onGridKey = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
    const index = Number((event.target as HTMLElement).dataset.index);
    const next = Number.isNaN(index) ? null : gridMove(index, event.key, swatches.length, Boolean(unsetLabel));
    const button = next === null ? null : event.currentTarget.querySelector<HTMLElement>('[data-index="' + next + '"]');

    if (button) {
      event.preventDefault();
      focusSwatch(button);
    }
  };

  return (
    <Sheet
      title={title}
      onClose={onClose}
      // a tap outside keeps the picker up while it holds picks Apply has not landed, so reaching for the
      // page above never drops them. Cancel, the close button, and the phone's back still close it
      holdOnTapOutside={hasStaged(picker.staged, values)}
      foot={
        <>
          <button type="button" class="colour-picker-button" onClick={onClose}>
            Cancel
          </button>
          {!applyOnTap && (
            <button type="button" class="colour-picker-button is-primary" onClick={apply}>
              Apply
            </button>
          )}
        </>
      }
    >
      <div class="colour-picker-example">{example(picker.staged)}</div>
      {/* the reset clears every channel, so with several it sits over the tabs rather than beside one channel's name. with
          nothing left to reset it only looks disabled, so the focus stays on it after a press */}
      {unsetLabel && channels.length > 1 && (
        <div class="colour-picker-all">
          <button type="button" class="colour-picker-reset" aria-disabled={allReset(picker.staged)} onClick={picker.reset}>
            Reset All to {unsetLabel}
          </button>
        </div>
      )}
      {channels.length > 1 && (
        <div class={'colour-picker-channels' + (channels.length > 4 ? ' is-five' : '')} role="group" aria-label="Colour to edit">
          {tabs.map((tab) => (
            <button key={tab.key} type="button" class="colour-picker-channel" aria-pressed={tab.key === picker.channel} aria-label={tab.label + ', ' + tab.name} onClick={() => picker.setChannel(tab.key)}>
              <span class={'colour-picker-chip' + (tab.css ? '' : ' is-unset')} style={tab.css ? { background: tab.css } : undefined} aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <div class={channels.length > 1 ? 'colour-picker-box' : undefined}>
        <div class="colour-picker-picked">
          <span class="colour-picker-name" aria-live="polite">
            {channels.length > 1 && <span class="colour-picker-name-channel">{label}: </span>}
            {pickedName(swatches, picker.staged[picker.channel])}
          </span>
          {unsetLabel && channels.length === 1 && (
            <button type="button" class="colour-picker-reset" aria-disabled={allReset(picker.staged)} onClick={picker.reset}>
              Reset to {unsetLabel}
            </button>
          )}
        </div>
        <div class="colour-picker-grid" role="group" aria-label={label + ' colour'} onKeyDown={onGridKey}>
          {swatches.map((swatch, index) => {
            const isPicked = picked !== null && swatch.value === picked.value;

            return (
              <button key={swatch.value} type="button" data-index={index} class={'colour-picker-swatch' + (swatch.css ? '' : ' is-unset')} style={swatch.css ? { background: swatch.css, color: titleOn(swatch.css) } : undefined} aria-label={swatch.name} aria-pressed={isPicked} title={swatch.name} onClick={() => pick(swatch.value)}>
                {swatch.css ? isPicked && <span aria-hidden="true">✓</span> : swatch.name}
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
