/**
 * The sample at the top of the Style card: a panel with its header set in the picked Header Font and the
 * picked Panel Style's corners, drawn at twice the watch's pixels.
 */

import { HEADER_SAMPLE } from '../../../../models/settings-data.models';
import type { HeaderFontSample } from '../../../../models/settings-data.models';
import { HEADER_H } from '../../../../components/panel-picture/panel-picture.ts';
import { layLine } from './style-sample.ts';
import './style-sample.component.scss';

/** Page pixels to a watch pixel. */
const SCALE = 2;

/** The room either side of the header's words, as the watch leaves it. */
const PAD = 4;

/** How tall the sample panel's body is under its header. */
const BODY_H = 16;

/** How round a Rounded panel's corners are, as panel_styles.c draws them. */
const ROUNDED_RADIUS = 5;

interface Props {
  /** The picked Header Font's letters, or undefined for a face with none. */
  font: HeaderFontSample | undefined;
  /** Whether the corners are rounded. A face with no Panel Style keeps them square. */
  rounded: boolean;
}

/**
 * The sample.
 *
 * @param props The font and the corners.
 * @return The sample, or nothing with no font to draw.
 */
export function StyleSample({ font, rounded }: Props) {
  if (!font) {
    return null;
  }

  const line = layLine(font, HEADER_SAMPLE);
  const width = Math.ceil(line.width) + PAD * 2;
  // the capitals sit in the middle of the strip
  const baseline = (HEADER_H + font.capHeight) / 2;

  return (
    <div class="style-sample">
      <span class="style-sample-panel" style={{ borderRadius: rounded ? ROUNDED_RADIUS * SCALE : 0 }}>
        <svg class="style-sample-header" viewBox={`0 0 ${width} ${HEADER_H}`} width={width * SCALE} height={HEADER_H * SCALE} role="img" aria-label={'Sample header: ' + HEADER_SAMPLE}>
          <rect class="style-sample-strip" width={width} height={HEADER_H} />
          <g transform={`translate(${PAD} ${baseline})`}>
            {line.glyphs.map((glyph, index) => (
              <path key={index} class="style-sample-ink" d={glyph.d} transform={`translate(${glyph.x} 0)`} />
            ))}
          </g>
        </svg>
        <span class="style-sample-body" style={{ height: BODY_H * SCALE }} />
      </span>
    </div>
  );
}
