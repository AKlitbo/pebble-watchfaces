/**
 * A section's rows as mosaic draws them. Most sections go to the shell's rows as they are. A section holding a
 * switch the face shows the other way round, such as Sidereel's Animations, which saves Reduce Motion, is drawn
 * here, so the saved key and its value stay what a released watch reads.
 */

import type { FaceSetup } from '../face';
import { useStore } from '../store/context';
import { isOn } from '../../../paf/plugins/settings/app/rows/page';
import type { Section } from '../../../paf/plugins/settings/app/rows/page';
import { SettingsRows, ToggleRow } from '../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.tsx';
import { useSettingsRows } from '../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.ts';

/**
 * Whether a section holds a switch the face shows the other way round.
 *
 * @param face The face, for its flipped switches.
 * @param section The section.
 * @return True when mosaic draws the section itself.
 */
export function holdsFlipped(face: FaceSetup, section: Section): boolean {
  const flipped = face.flippedSwitches || [];

  return section.rows.some((row) => row.type === 'toggle' && row.key !== undefined && flipped.includes(row.key));
}

/**
 * A section's rows, with any flipped switch showing on while its saved value is off.
 *
 * @param props The section.
 * @return The rows.
 */
export function FaceRows({ section }: { section: Section }) {
  const { face } = useStore();

  return holdsFlipped(face, section) ? <FlippedRows section={section} /> : <SettingsRows section={section} />;
}

/**
 * A section of switches with some of them flipped. A face only flips a switch in a section of switches, so every
 * row here draws as one, and the rest read and save as the shell's rows do.
 */
function FlippedRows({ section }: { section: Section }) {
  const { face } = useStore();
  const rows = useSettingsRows(section);
  const flipped = face.flippedSwitches || [];

  return (
    <div class="settings-rows">
      {rows.rows.map((row) => {
        const key = row.key || '';
        const flip = flipped.includes(key);
        const saved = isOn(rows.value(row));

        return <ToggleRow key={key} label={row.label || ''} value={flip ? !saved : saved} onChange={(on) => rows.set(key, flip ? !on : on)} help={row.help} />;
      })}
    </div>
  );
}
