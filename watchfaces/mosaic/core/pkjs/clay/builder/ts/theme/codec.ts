/**
 * The APPEARANCE_CUSTOM_COLORS wire string in all its lives: the sparse ~3
 * and ~4 formats it writes, plus the ~ positional and the oldest 5 char per
 * module formats it still reads and migrates. This whole string
 * is the interchange format the import/export textarea and the one
 * APPEARANCE_CUSTOM_COLORS key carry. The watch splits it into two persist
 * keys internally.
 *
 * What this writes has to match the C decoder exactly, so keep the encoder
 * in step with it or the watch reads the string wrong. Gridlock decodes in its
 * settings_schema.c and sidereel in its theme/custom_colors.c.
 *
 * What this reads is wider than C. The watch only understands the
 * two tagged formats and treats an untagged string as carrying nothing, so a
 * saved 5 char string paints plain on the wrist. Reading it here anyway is the
 * way back: the config page shows the colours the string holds, and saving
 * re-emits them as ~3 for the watch. So the two decoders disagreeing on an
 * untagged string is the migration, not a drift to go and fix.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's
 * initialize, which runs in the config webview, so it sticks to browser APIs.
 */

import type { ColorMap, FlagMap } from '../types';

/** The colour and flag maps a wire string parses into. */
export interface AppearanceMaps {
  colors: ColorMap;
  headerless: FlagMap;
  borderless: FlagMap;
}

// one url-safe base64 char per 64-colour index. "." leaves the channel mono
// keep in step with the C decoder
export const COLOR_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

// a tagged string carries this so it cannot be mistaken for the old
// per-module format. must not be a base64 char or "." so it can never read
// as a record. mirrors the C marker
export const FORMAT_MARKER = '~';

// a module id from 64 up is written as this then one base64 char for id - 64, so ids 64 to 127
// fit. a string holding one is tagged ~4 rather than ~3, and ~3 strings never contain it. must
// not be a base64 char, ".", "|" or the marker. mirrors the C decoders
export const ID_ESCAPE = '!';

/** The highest module id the wire string can carry. */
export const MAX_WIRE_ID = 127;

// the four placement sizes in the bit order the packed flags use. mirrors
// ModuleSize in the C catalogue so JS and firmware agree on which bit is which size
export const SIZE_ORDER = ['1x2', '2x2', '1x4', '2x4'];

/**
 * A colour byte as its wire char, "." for a channel left mono.
 *
 * @param byte The argb byte, or null for mono.
 * @return One character.
 */
export function channelToken(byte: number | null): string {
  return byte == null ? '.' : COLOR_ALPHABET.charAt(byte & 63);
}

/**
 * One 6 bit slice of the flags byte as a base64 char, "." for zero so a
 * blank record reads "......" instead of a run of A's.
 *
 * @param sixBits The slice, 0 to 63.
 * @return One character.
 */
export function flagToken(sixBits: number): string {
  return sixBits === 0 ? '.' : COLOR_ALPHABET.charAt(sixBits & 63);
}

/**
 * Reads one flag char back.
 *
 * @param ch The character.
 * @return The value, or 0 for "." and any junk.
 */
export function flagValue(ch: string): number {
  const idx = COLOR_ALPHABET.indexOf(ch);

  return idx < 0 ? 0 : idx;
}

/**
 * A module id as its wire token: one base64 char for 1 to 63, or the escape and one char for 64
 * to 127.
 *
 * @param id The module id, 1 to MAX_WIRE_ID.
 * @return The token to write in front of the record.
 */
export function idToken(id: number): string {
  return id < 64 ? COLOR_ALPHABET.charAt(id) : ID_ESCAPE + COLOR_ALPHABET.charAt(id - 64);
}

/**
 * Reads the module id token at offset, escaped or not.
 *
 * @param text The section being walked.
 * @param offset Where the token starts.
 * @return The id, -1 for a char that names none, and how many chars the token took.
 */
export function readIdToken(text: string, offset: number): { id: number; length: number } {
  if (text.charAt(offset) === ID_ESCAPE) {
    const low = COLOR_ALPHABET.indexOf(text.charAt(offset + 1));

    return { id: low < 0 ? -1 : 64 + low, length: 2 };
  }

  return { id: COLOR_ALPHABET.indexOf(text.charAt(offset)), length: 1 };
}

/**
 * Reads one colour char back into its argb byte.
 *
 * @param ch The character.
 * @return The byte, or null when the character names no colour.
 */
export function decodeChannel(ch: string): number | null {
  const idx = COLOR_ALPHABET.indexOf(ch);

  return idx < 0 ? null : 192 + idx;
}

/**
 * Reads a per size flag without tripping over a missing module entry.
 *
 * @param map The flags to read.
 * @param moduleValue The module id.
 * @param size The size, such as "2x2".
 * @return True when the flag is set.
 */
export function flagOn(map: FlagMap, moduleValue: number, size: string): boolean {
  return Boolean(map[moduleValue] && map[moduleValue][size]);
}

/**
 * Writes one per size flag, creating the module entry when needed.
 *
 * @param map The flags, changed in place.
 * @param moduleValue The module id.
 * @param size The size, such as "2x2".
 * @param on Whether the flag is set.
 */
export function setFlag(map: FlagMap, moduleValue: number, size: string, on: boolean): void {
  if (!map[moduleValue]) {
    map[moduleValue] = {};
  }

  map[moduleValue][size] = on;
}

/**
 * Packs a module's per size header/border flags into one byte: bit s is
 * headerless at size s, and bit 4+s is borderless at size s (s is the SIZE_ORDER
 * index, mirroring C ModuleSize).
 *
 * @param headerless The sizes each module hides its header at.
 * @param borderless The sizes each module hides its border at.
 * @param id The module id.
 * @return The byte, 0 when nothing is hidden.
 */
export function packFlags(headerless: FlagMap, borderless: FlagMap, id: number): number {
  let byte = 0;

  for (let s = 0; s < SIZE_ORDER.length; s++) {
    const size = SIZE_ORDER[s];

    if (flagOn(headerless, id, size)) {
      byte |= 1 << s;
    }

    if (flagOn(borderless, id, size)) {
      byte |= 1 << (4 + s);
    }
  }

  return byte;
}

/**
 * Spreads a packed byte back across the per size maps. It only ever sets a flag,
 * so a size the byte leaves out keeps what the map already has.
 *
 * @param headerless The header flags, changed in place.
 * @param borderless The border flags, changed in place.
 * @param id The module id.
 * @param byte The packed byte.
 */
export function unpackFlags(headerless: FlagMap, borderless: FlagMap, id: number, byte: number): void {
  for (let s = 0; s < SIZE_ORDER.length; s++) {
    const size = SIZE_ORDER[s];

    if (byte & (1 << s)) {
      setFlag(headerless, id, size, true);
    }

    if (byte & (1 << (4 + s))) {
      setFlag(borderless, id, size, true);
    }
  }
}

/**
 * Reads the four colour chars of a record starting at offset into the colours map.
 *
 * @param colors The colour map, changed in place. A record with every channel mono adds nothing.
 * @param text The string being read.
 * @param id The module id the record is for.
 * @param offset Where its first colour char is.
 */
export function readColours(colors: ColorMap, text: string, id: number, offset: number): void {
  const accent = decodeChannel(text.charAt(offset));
  const value = decodeChannel(text.charAt(offset + 1));
  const icon = decodeChannel(text.charAt(offset + 2));
  const subtitle = decodeChannel(text.charAt(offset + 3));

  if (accent != null || value != null || icon != null || subtitle != null) {
    colors[id] = { accent: accent, value: value, icon: icon, subtitle: subtitle };
  }
}

/**
 * Builds the sparse wire string: a colour section then "|" then a flag
 * section. Colour records (an id token + four channels) are keyed by the
 * group's primary id, so a grouped member emits nothing and inherits at draw
 * time. Flag records (an id token + two packed flag chars) are keyed by each
 * module's own id, so every panel toggles independently. The string is ~3
 * unless an id needs the escape, then ~4, so a watch that only reads ~3 still
 * reads every string it can. An empty table serializes to "0". An id past
 * MAX_WIRE_ID is left out, since no token can carry it.
 *
 * @param colors The colours, by module id.
 * @param headerless The header flags.
 * @param borderless The border flags.
 * @return The string to save.
 */
export function serializeAppearance(colors: ColorMap, headerless: FlagMap, borderless: FlagMap): string {
  const colorIds = Object.keys(colors).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
  const colorRecs = [];

  for (let i = 0; i < colorIds.length; i++) {
    const id = parseInt(colorIds[i], 10);
    const c = colors[id];

    if (id > MAX_WIRE_ID || !c || (c.accent == null && c.value == null && c.icon == null && c.subtitle == null)) {
      continue;
    }

    colorRecs.push(idToken(id) + channelToken(c.accent) + channelToken(c.value) +
                   channelToken(c.icon) + channelToken(c.subtitle));
  }

  const flagSeen: Record<string, boolean> = {};
  let key;

  for (key in headerless) { flagSeen[key] = true; }

  for (key in borderless) { flagSeen[key] = true; }

  const flagIds = Object.keys(flagSeen).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
  const flagRecs = [];

  for (let j = 0; j < flagIds.length; j++) {
    const fid = parseInt(flagIds[j], 10);
    const byte = packFlags(headerless, borderless, fid);

    if (fid > MAX_WIRE_ID || byte === 0) {
      continue;
    }

    flagRecs.push(idToken(fid) + flagToken(byte & 63) + flagToken((byte >> 6) & 63));
  }

  if (colorRecs.length === 0 && flagRecs.length === 0) {
    return '0';
  }

  const body = colorRecs.join('') + '|' + flagRecs.join('');

  return FORMAT_MARKER + (body.indexOf(ID_ESCAPE) < 0 ? '3' : '4') + body;
}

/**
 * Reads a wire string back into fresh colour and flag maps. A ~3 or ~4 string
 * is the current sparse format, a bare ~ one is the positional format, and an
 * untagged one is the oldest per module format. The older two migrate in
 * place, the single legacy flag applying to every size.
 *
 * @param text The saved or pasted string.
 * @return New maps, all empty when the string is blank or "0".
 */
export function parseAppearance(text: string): AppearanceMaps {
  const colors: ColorMap = {};
  const headerless: FlagMap = {};
  const borderless: FlagMap = {};
  const result: AppearanceMaps = { colors: colors, headerless: headerless, borderless: borderless };

  if (!text || text === '0') {
    return result;
  }

  // sparse: "~3" or "~4", then colour records (id token + 4 chars), "|", flag records (id token
  // + 2 chars). only ~4 may hold an escaped id, so a ~3 string reads exactly as it always has
  const tag = text.charAt(1);

  if (text.charAt(0) === FORMAT_MARKER && (tag === '3' || tag === '4')) {
    const sparse = text.substring(2);
    const bar = sparse.indexOf('|');
    const colorPart = bar < 0 ? sparse : sparse.substring(0, bar);
    const flagPart = bar < 0 ? '' : sparse.substring(bar + 1);
    const readId = (part: string, at: number): { id: number; length: number } =>
      tag === '4' ? readIdToken(part, at) : { id: COLOR_ALPHABET.indexOf(part.charAt(at)), length: 1 };
    let o = 0;

    while (o < colorPart.length) {
      const token = readId(colorPart, o);

      if (o + token.length + 4 > colorPart.length) {
        break;
      }

      if (token.id > 0) {
        readColours(colors, colorPart, token.id, o + token.length);
      }

      o += token.length + 4;
    }

    o = 0;

    while (o < flagPart.length) {
      const token = readId(flagPart, o);

      if (o + token.length + 2 > flagPart.length) {
        break;
      }

      if (token.id > 0) {
        const at = o + token.length;
        const fbyte = flagValue(flagPart.charAt(at)) | (flagValue(flagPart.charAt(at + 1)) << 6);

        unpackFlags(headerless, borderless, token.id, fbyte);
      }

      o += token.length + 2;
    }

    return result;
  }

  // ~ (positional): a fixed 6-char record per id. migrated on the next save to ~3
  if (text.charAt(0) === FORMAT_MARKER) {
    const body = text.substring(1);

    for (let offset = 0; offset + 6 <= body.length; offset += 6) {
      const id = offset / 6;

      if (id === 0) {
        continue; // module 0 is Empty
      }

      readColours(colors, body, id, offset);
      const byte = flagValue(body.charAt(offset + 4)) | (flagValue(body.charAt(offset + 5)) << 6);

      unpackFlags(headerless, borderless, id, byte);
    }

    return result;
  }

  // oldest: fixed 5-char slots with one readable flags char per module. migrate it
  for (let oldOffset = 0; oldOffset + 5 <= text.length; oldOffset += 5) {
    const oldId = oldOffset / 5;

    if (oldId === 0) {
      continue;
    }

    readColours(colors, text, oldId, oldOffset);
    const flag = text.charAt(oldOffset + 4);
    const hideHeader = flag === 'H' || flag === 'X';
    const hideBorder = flag === 'B' || flag === 'X';

    for (let s = 0; s < SIZE_ORDER.length; s++) {
      if (hideHeader) {
        setFlag(headerless, oldId, SIZE_ORDER[s], true);
      }

      if (hideBorder) {
        setFlag(borderless, oldId, SIZE_ORDER[s], true);
      }
    }
  }

  return result;
}

/**
 * Whether pasted text is a colour string in one of the formats parseAppearance reads.
 *
 * parseAppearance reads what it can and skips the rest, and its oldest format takes any untagged
 * text, so a layout string or a stray sentence would decode as junk colours. The import checks
 * this first so it can refuse that paste rather than wipe every panel with it.
 *
 * @param text The pasted text, already trimmed.
 * @return True for an empty table, a tagged string, or an older string of the right shape.
 */
export function looksLikeAppearance(text: string): boolean {
  if (text === '' || text === '0') {
    return true;
  }

  const plain = COLOR_ALPHABET + '.';

  function only(body: string, allowed: string): boolean {
    for (let index = 0; index < body.length; index++) {
      if (allowed.indexOf(body.charAt(index)) < 0) {
        return false;
      }
    }

    return true;
  }

  const tag = text.charAt(1);

  if (text.charAt(0) === FORMAT_MARKER && (tag === '3' || tag === '4')) {
    return only(text.substring(2), plain + '|' + ID_ESCAPE);
  }

  if (text.charAt(0) === FORMAT_MARKER) {
    const body = text.substring(1);

    return body.length > 0 && body.length % 6 === 0 && only(body, plain);
  }

  return text.length % 5 === 0 && only(text, plain);
}
