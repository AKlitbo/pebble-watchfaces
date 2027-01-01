/**
 * A stand-in panel that shows where each of a wearer's colours lands: the background behind it all, the
 * accent on the header and border, then a line each in the value, sub, and icon colours. It names the channels rather than
 * showing a reading. The colour picker draws it for a built-in panel with no mask at the size it opened on.
 */

import './example-panel.component.scss';

/** The example's five colours as css, the background its box's fill. */
export interface ExampleColours {
  accent: string;
  value: string;
  icon: string;
  subtitle: string;
  background: string;
}

interface Props {
  label: string;
  colours: ExampleColours;
  /** The colour the face draws a header title in over the accent. */
  ink: string;
  header: boolean;
  border: boolean;
}

/**
 * A made up panel in the staged colours, the way the Clay appearance editor draws its own.
 *
 * @param props The name in its header, the colours, the title's colour, and whether the header and border show.
 * @return The example.
 */
export function ExamplePanel({ label, colours, ink, header, border }: Props) {
  const accent = colours.accent;

  return (
    <span class="example-panel" style={{ borderColor: border ? accent : 'transparent', background: colours.background, '--example-accent': accent }} aria-hidden="true">
      {header && (
        <span class="example-panel-header">
          <span class="example-panel-title" style={{ background: accent, color: ink }}>
            {label.toUpperCase()}
          </span>
        </span>
      )}
      <span class="example-panel-value" style={{ color: colours.value }}>
        VALUE
      </span>
      <span class="example-panel-sub" style={{ color: colours.subtitle }}>
        SUB
      </span>
      <span class="example-panel-icon" style={{ color: colours.icon }}>
        ● ICON
      </span>
    </span>
  );
}
