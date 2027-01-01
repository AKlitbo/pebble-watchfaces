/**
 * One stats spot's pick: its name, then the mark it wears beside a select of every pick, each complication named
 * by what the Pebble app has in it.
 */

import { useId } from 'preact/hooks';
import type { SpotPickValue } from '../../models/spots';
import type { MarkKind } from '../spot-row/spot-row';
import { SpotMark } from '../spot-mark/spot-mark.component.tsx';
import './spot-pick.component.scss';

interface Props {
  label: string;
  value: SpotPickValue;
  options: { label: string; value: SpotPickValue }[];
  /** The mark the pick wears, or null for Nothing. */
  mark: MarkKind | null;
  onPick: (pick: SpotPickValue) => void;
}

/**
 * The pick.
 *
 * @param props The spot's name, its pick and the picks it offers, the mark, and what a pick does.
 * @return The row.
 */
export function SpotPick({ label, value, options, mark, onPick }: Props) {
  const id = useId();

  return (
    <div class="spot-pick">
      <label class="spot-pick-name" data-part="row-name" for={id}>
        {label}
      </label>
      <span class="spot-pick-line">
        <span class="spot-pick-mark">{mark && <SpotMark kind={mark} />}</span>
        <select id={id} class="spot-pick-select" data-part="select" value={String(value)} onChange={(event) => onPick(Number((event.target as HTMLSelectElement).value) as SpotPickValue)}>
          {options.map((option) => (
            <option key={option.value} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}
