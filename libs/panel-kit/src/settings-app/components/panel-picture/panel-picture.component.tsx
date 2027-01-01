/** A panel as the wearer sees it on the watch, at the size it is given. */

import { useId, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { ROUND_WATCH } from '../../models/round-grid';
import { usePicture } from '../../../../paf/plugins/settings/app/pictures/source';
import { cropIndexed, useIndexed } from '../../../../paf/plugins/settings/app/pictures/indexed';
import { paintPanel } from './paint.ts';
import { titleOn } from '../../models/panel-colours';
import { HEADER_H, RIM_BAR_H, bareValue, barPlace, boxCaption, boxFontSize, headerFit, ringLabel, rowBars, rowCount } from './panel-picture.ts';
import type { BoxColours, Inset, Picture, RimBar, RingHeader } from './panel-picture.ts';
import './panel-picture.component.scss';

interface Props {
  picture: Picture;
  width: number;
  height: number;
  /**
   * Whether the picture fills its holder rather than drawing at the width and height, which then only set
   * how big a drawn box's words are, as on a palette tile that grows with the page.
   */
  fill?: boolean;
}

/**
 * A built-in panel's mask painted in its look, on a canvas at the mask's own pixels that the stylesheet scales
 * up. A round strip's mask paints only the spot's piece, and a spot past the bottom of the strip keeps its whole
 * box with the lines past the strip left empty. A mask that will not load, reads back with an index its table
 * lacks, or has no piece for the spot shows the panel's name.
 *
 * @param props The mask picture, its size, and whether it fills its holder.
 * @return The picture.
 */
function MaskPicture({ picture, width, height, fill }: { picture: Extract<Picture, { kind: 'mask' }>; width: number; height: number; fill: boolean }) {
  const mask = useIndexed(picture.src);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { look, formulas, area } = picture;
  // a new picture object comes with every draw, so the painting goes by what it paints
  const spot = area ? [area.x, area.y, area.width, area.height].join(',') : '';
  const key = picture.src + ' ' + spot + ' ' + look.background + ' ' + look.slots.map((slot) => [slot.accent, slot.value, slot.icon, slot.sub].join(',')).join(' ') + ' ' + look.border + ' ' + look.ground + ' ' + (look.ring ? [look.ring.left, look.ring.top, look.ring.radius, look.ring.background].join(',') : '');
  const painting = useMemo(() => {
    if (!mask || mask === 'failed') {
      return null;
    }

    // a round strip has the panel in every spot it can sit in, so only the spot's own piece is painted
    const part = area ? cropIndexed(mask, area) : mask;
    const rgba = part && paintPanel(part, formulas, look);

    return part && rgba ? new ImageData(rgba, part.width, part.height) : null;
  }, [key, mask]);

  useLayoutEffect(() => {
    const context = canvas.current && canvas.current.getContext('2d');

    if (context && painting) {
      context.putImageData(painting, 0, 0);
    }
  }, [painting]);

  if (mask === 'failed' || (mask && !painting)) {
    return <PanelPicture picture={{ kind: 'blank', label: picture.label }} width={width} height={height} fill={fill} />;
  }

  // until the mask is read the canvas stays empty at its size, so nothing around it moves. a round spot's
  // canvas is the whole spot, so a piece the strip cuts short sits at the top and the rest stays empty
  const pixels = area ? { width: area.width, height: area.height } : painting || { width: 1, height: 1 };

  return <canvas ref={canvas} class="panel-picture-shot" width={pixels.width} height={pixels.height} style={{ width: fill ? '100%' : width, height: fill ? '100%' : height }} />;
}

/** The middle of the watch from a box's corner, and whether the box is along the bottom of the watch. */
type Centre = Pick<RimBar, 'x' | 'y' | 'below'>;

/** A point on a circle round the watch's middle, an angle from straight up or down toward the right. */
function along(ring: Centre, radius: number, angle: number): string {
  const x = ring.x + radius * Math.sin(angle);
  const y = ring.y + (ring.below ? 1 : -1) * radius * Math.cos(angle);

  return x.toFixed(2) + ' ' + y.toFixed(2);
}

/** The piece of a band round the watch from one angle to another, left to right, as an SVG path. */
function bandPiece(ring: Centre, outer: number, inner: number, from: number, to: number): string {
  // left to right runs clockwise along the top of the watch and the other way along the bottom
  const sweep = ring.below ? 0 : 1;

  return `M${along(ring, outer, from)}A${outer} ${outer} 0 0 ${sweep} ${along(ring, outer, to)}L${along(ring, inner, to)}A${inner} ${inner} 0 0 ${1 - sweep} ${along(ring, inner, from)}Z`;
}

/**
 * A bar riding the ring, drawn in the watch's own pixels: its outline the whole way along, filled from its
 * start as far as it is full.
 *
 * @param props The bar's place, the box it sits in, how full it is, and its colour.
 * @return The bar.
 */
function RimBarPicture({ bar, inset, full, colour }: { bar: RimBar; inset: Inset; full: number; colour: string }) {
  const inner = bar.outer - RIM_BAR_H;
  const reach = bar.from + (bar.to - bar.from) * Math.min(1, Math.max(0, full));

  return (
    <svg class="panel-picture-ring is-bar" viewBox={`0 0 ${inset.width} ${inset.height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={bandPiece(bar, bar.outer - 0.5, inner + 0.5, bar.from, bar.to)} fill="none" stroke={colour} stroke-width="1" />
      {reach > bar.from && <path d={bandPiece(bar, bar.outer, inner, bar.from, reach)} fill={colour} />}
    </svg>
  );
}

/** A reading as the watch draws it: the number large and its unit small beside it, in the caption's colour. */
function Reading({ field, colours, kind }: { field: { value: string; unit?: string }; colours: BoxColours; kind: 'value' | 'row-value' }) {
  return (
    <span class={'panel-picture-' + kind} style={{ color: colours.value }}>
      {bareValue(field)}
      {field.unit && (
        <span class="panel-picture-unit" style={{ color: colours.sub }}>
          {field.unit}
        </span>
      )}
    </span>
  );
}

/** A bar as full as it is given, in the accent colour. */
function Bar({ full, colours, where }: { full: number; colours: BoxColours; where: string }) {
  return (
    <span class={'panel-picture-bar is-' + where} style={{ borderColor: colours.accent }}>
      <span style={{ width: Math.round(full * 100) + '%', background: colours.accent }} />
    </span>
  );
}

interface BandProps {
  ring: RingHeader;
  inset: Inset;
  label: string;
  colours: BoxColours;
  border: boolean;
  /** The theme's own background, which shows where the border would go with the border off. */
  ground: string;
}

/**
 * A box whose header follows the ring, drawn in the watch's own pixels the way the watch draws it: the box's
 * background cut to the ring, a solid block from straight up or down past the label, the checker on round the
 * rest of the band, the label's letters one by one along the circle in the background colour, and the border
 * along the ring and the box's straight edges inside it.
 *
 * @param props The ring, the box it sits in, the label, the box's colours, whether it has a border, and the theme's
 *   own background.
 * @return The header.
 */
function RingBand({ ring, inset, label, colours, border, ground }: BandProps) {
  const checker = useId();
  const glass = checker + '-glass';
  const inner = checker + '-inner';
  const fit = ringLabel(ring, label);
  const step = fit.length / Math.max(1, label.length);
  // the watch's checker fills the pixels whose two coordinates add up even, counted from the screen's corner
  const shift = (ROUND_WATCH / 2 - ring.x + ROUND_WATCH / 2 - ring.y) % 2;

  return (
    <svg class="panel-picture-ring" viewBox={`0 0 ${inset.width} ${inset.height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={checker} width="2" height="2" x={shift} patternUnits="userSpaceOnUse">
          <rect width="1" height="1" fill={colours.accent} />
          <rect x="1" y="1" width="1" height="1" fill={colours.accent} />
        </pattern>
        <clipPath id={glass}>
          <circle cx={ring.x} cy={ring.y} r={ring.outer} />
        </clipPath>
        <clipPath id={inner}>
          <rect x="1" y="1" width={inset.width - 2} height={inset.height - 2} />
        </clipPath>
      </defs>
      {/* the background stops inside where the border goes, with the border off as well, as the watch fills it */}
      {!border && <circle cx={ring.x} cy={ring.y} r={ring.outer} fill={ground} />}
      <circle cx={ring.x} cy={ring.y} r={border ? ring.outer : ring.outer - 1} fill={colours.background} clip-path={border ? undefined : `url(#${inner})`} />
      <circle cx={ring.x} cy={ring.y} r={ring.outer - HEADER_H / 2} fill="none" stroke={`url(#${checker})`} stroke-width={HEADER_H} />
      <path d={bandPiece(ring, ring.outer, ring.outer - HEADER_H, -fit.ends, fit.ends)} fill={colours.accent} />
      <circle cx={ring.x} cy={ring.y} r={ring.outer - HEADER_H + 0.5} fill="none" stroke={colours.accent} stroke-width="1" />
      {border && (
        // the straight edges keep inside the ring, and the box's outer side is the ring itself
        <g fill="none" stroke={colours.accent} stroke-width="1">
          <rect x="0.5" y="0.5" width={inset.width - 1} height={inset.height - 1} clip-path={`url(#${glass})`} />
          <circle cx={ring.x} cy={ring.y} r={ring.outer - 0.5} />
        </g>
      )}
      {[...label].map((letter, index) => {
        const angle = fit.centre + (index - (label.length - 1) / 2) * (step / fit.radius);
        const [x, y] = along(ring, fit.radius, angle).split(' ');
        // a letter's top points out from the middle along the top of the watch, and in toward it along the bottom
        const turn = ((ring.below ? -angle : angle) * 180) / Math.PI;

        return (
          <text key={index} x={x} y={y} transform={`rotate(${turn.toFixed(2)} ${x} ${y})`} font-size={fit.size} font-weight="700" fill={titleOn(colours.accent)} text-anchor="middle" dominant-baseline="central">
            {letter}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * A panel picture at a size.
 *
 * @param props The picture, its size, and whether a drawn box fills its holder.
 * @return The picture.
 */
export function PanelPicture({ picture, width, height, fill = false }: Props) {
  const src = usePicture(picture.kind === 'shot' || picture.kind === 'strip' ? picture.src : undefined);

  if (picture.kind === 'mask') {
    return <MaskPicture picture={picture} width={width} height={height} fill={fill} />;
  }

  if (picture.kind === 'shot') {
    return <img class="panel-picture-shot" src={src} width={width} height={height} alt="" draggable={false} style={{ filter: picture.filter, ...(fill ? { width: '100%', height: '100%' } : {}) }} />;
  }

  if (picture.kind === 'strip') {
    // a strip is as wide as the round watch, so it scales by the same amount as the spot it fills
    const scale = width / picture.width;

    return (
      <span
        class="panel-picture-strip"
        style={{
          width,
          height,
          backgroundImage: src ? `url(${src})` : undefined,
          backgroundSize: `${ROUND_WATCH * scale}px auto`,
          backgroundPosition: `${-picture.x * scale}px ${-picture.y * scale}px`,
          filter: picture.filter,
        }}
      />
    );
  }

  if (picture.kind === 'blank') {
    return (
      <span class="panel-picture-blank" style={{ width: fill ? '100%' : width, height: fill ? '100%' : height }}>
        {picture.label}
      </span>
    );
  }

  const { view, colours, border, tall, style, inset } = picture;
  const font = boxFontSize(picture, width, height);
  const label = headerFit(picture, width, font);
  const cut = inset ? width / inset.width : 0;
  const rows = style === 'rows' && tall && view.fields.length > 1;
  const [first] = view.fields;
  const ring = inset ? inset.ring : null;
  const straight = inset ? inset.header : null;
  // a header on the ring brings its own background and border, cut to the ring
  const onRing = ring !== null && view.header !== null;
  // on the round watch the header and the body each keep inside the ring on their own lines
  const bodyRoom = inset ? { marginLeft: inset.left * cut, marginRight: inset.right * cut, marginTop: inset.top * cut, marginBottom: inset.bottom * cut } : undefined;
  const place = barPlace(picture);
  const bars = rows && rowBars(picture);
  const bar = first.bar !== null && place !== 'none' && place !== 'ring' ? <Bar full={first.bar} colours={colours} where={place} /> : null;
  // a bar against the header goes along the body's bottom when the header edge is the box's bottom
  const headBelow = place === 'head' && inset !== undefined && inset.flatBelow;
  const captions = boxCaption(view, picture.size, picture.round, inset ? inset.narrow : false).lines.map((line, index) => (
    <span key={index} class="panel-picture-sub" style={{ color: colours.sub }}>
      {line}
    </span>
  ));

  return (
    <span
      class={'panel-picture-box' + (tall ? ' is-tall' : '') + (straight && straight.below ? ' is-header-below' : '') + (onRing ? ' is-ring' : '') + (fill ? ' is-fill' : '')}
      style={{
        width: fill ? '100%' : width,
        height: fill ? '100%' : height,
        background: onRing ? 'transparent' : colours.background,
        // the watch fills a box only inside the border's line, with the border off as well, so an unbordered box
        // keeps its background off the line and shows the theme's own there
        backgroundClip: border ? undefined : 'padding-box',
        // the watch fills a box only inside the ring, so its background stops there
        clipPath: inset && !fill ? `circle(${(inset.middle.radius - (border ? 0 : 1)) * cut}px at ${inset.middle.x * cut}px ${inset.middle.y * cut}px)` : undefined,
        borderColor: border ? colours.accent : picture.ground,
        // a box that fills its holder is drawn at the holder's width, not the width given, so its words scale with it
        ...(fill ? { '--box-font': font + 'px', '--box-font-share': (font / width) * 100 } : { fontSize: font }),
      }}
    >
      {onRing && inset && view.header !== null && <RingBand ring={ring} inset={inset} label={view.header} colours={colours} border={border} ground={picture.ground} />}
      {label && !ring && (
        <span class={'panel-picture-header' + (straight && straight.labelRight ? ' is-label-right' : '')} style={straight ? { marginLeft: straight.left * cut, marginRight: straight.right * cut } : undefined}>
          <span class={'panel-picture-label' + (label.whole ? ' is-whole' : '')} style={{ background: colours.accent, color: titleOn(colours.accent) }}>
            {label.text}
          </span>
          <span class="panel-picture-dither" style={{ color: colours.accent }} />
        </span>
      )}
      {rows ? (
        <span class="panel-picture-rows" style={bodyRoom}>
          {view.fields.slice(0, rowCount(picture, view.fields.length)).map((field) => (
            <span class="panel-picture-row" key={field.label}>
              <span class="panel-picture-row-label" style={{ color: colours.sub }}>
                {field.label}
              </span>
              {bars && field.bar !== null && <Bar full={field.bar} colours={colours} where="row" />}
              <Reading field={field} colours={colours} kind="row-value" />
            </span>
          ))}
        </span>
      ) : place === 'beside' ? (
        <span class="panel-picture-body is-beside" style={bodyRoom}>
          <Reading field={first} colours={colours} kind="value" />
          {bar}
        </span>
      ) : (
        <span class="panel-picture-body" style={bodyRoom}>
          {place === 'head' && !headBelow && bar}
          <span class="panel-picture-stack">
            <Reading field={first} colours={colours} kind="value" />
            {captions}
          </span>
          {(place === 'foot' || headBelow) && bar}
        </span>
      )}
      {place === 'ring' && inset && inset.rimBar && first.bar !== null && <RimBarPicture bar={inset.rimBar} inset={inset} full={first.bar} colour={colours.accent} />}
    </span>
  );
}
