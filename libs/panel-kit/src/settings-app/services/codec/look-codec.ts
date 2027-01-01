/**
 * The APPEARANCE_CUSTOM_COLORS wire string in all its lives: the sparse ~6 and ~7 formats it writes, the ~3, ~4,
 * and ~5 strings older pages wrote, and the ~ positional and oldest 5 char per module formats a pasted import
 * can still carry. This whole string is the interchange format the import/export textarea and the one
 * APPEARANCE_CUSTOM_COLORS key carry. The watch splits it across three persist keys internally.
 *
 * The tag says what a colour record's id means and where the colours show. A ~6 or ~7 record is the panel's own
 * and shows in every theme. A ~3, ~4, or ~5 record is a colour group's head, which every panel in the group
 * wears, and a ~3 or ~4 string's colours show only under the old Custom theme, so a watch updated before the
 * page has been through draws the same. A ~7 colour record carries a fifth char, the panel's background, and
 * the rest carry four. The body of every tag is otherwise the same sparse records.
 *
 * A watch from before ~7 refuses a tag it does not know and draws every panel plain, its header and border
 * switches too. So the page writes ~7 only when some panel has a background of its own, and ~6 otherwise.
 *
 * What this writes has to match the C decoder exactly, so keep the encoder in step with src/c/look/custom_colors.c
 * and src/c/look/look_string.c or the watch reads the string wrong.
 *
 * What this reads is wider than C. The watch treats an untagged or bare ~ string as carrying nothing, and the
 * store's codec reads a saved one that way too, since it checks the tag before it calls this. Only an import
 * reads the older formats, since pasting one is the wearer's own choice.
 */

import { BASE64URL } from '../../../../paf/ts/pkjs/wire';
import type { ColorMap, ColorRecord, FlagMap } from '../../models/panel.models';

/** The colour and flag maps a wire string parses into. */
export interface AppearanceMaps {
  colors: ColorMap;
  headerless: FlagMap;
  borderless: FlagMap;
}

// one url-safe base64 char per 64-colour index, the framework's own alphabet. "." leaves the channel mono
// keep in step with the C decoder
export const COLOR_ALPHABET = BASE64URL;

// a tagged string carries this so it cannot be mistaken for the old
// per-module format. must not be a base64 char or "." so it can never read
// as a record. mirrors the C marker
export const FORMAT_MARKER = '~';

// a module id from 64 up is written as this then one base64 char for id - 64, so ids 64 to 127
// fit. a ~4, ~5, ~6, or ~7 string can hold one, and a ~3 string never does. must not be a base64 char, ".",
// "|" or the marker. mirrors the C decoders
export const ID_ESCAPE = '!';

/** The tag this page writes when no panel has a background, whose records are each panel's own and show in every theme. */
export const LOOK_TAG = '6';

/** The tag this page writes once some panel has a background, the same as ~6 with a fifth char a colour record. */
export const BACKGROUND_TAG = '7';

/**
 * Whether a tag's records are each panel's own, rather than a colour group head's.
 *
 * @param tag The tag char, or null.
 * @return True for ~6 and ~7.
 */
export function ownTag(tag: string | null): boolean {
  return tag === LOOK_TAG || tag === BACKGROUND_TAG;
}

/**
 * How many colour chars follow a colour record's id under a tag.
 *
 * @param tag The tag char.
 * @return Five for ~7, four for the rest.
 */
function colourBody(tag: string): number {
  return tag === BACKGROUND_TAG ? 5 : 4;
}

/**
 * Which of the tagged formats the watch reads a Look string is in, ~3, ~4, ~5, ~6, or ~7.
 *
 * @param text The saved or pasted string.
 * @return The tag char, or null for an empty, untagged, or bare ~ string, which the watch reads as nothing.
 */
export function savedTag(text: string): string | null {
  const tag = text.charAt(1);

  return text.charAt(0) === FORMAT_MARKER && (tag === '3' || tag === '4' || tag === '5' || ownTag(tag)) ? tag : null;
}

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
 * Reads the colour chars of a record starting at offset into the colours map.
 *
 * @param colors The colour map, changed in place. A record with every channel mono adds nothing.
 * @param text The string being read.
 * @param id The module id the record is for.
 * @param offset Where its first colour char is.
 * @param withBackground Whether a fifth char, the background, follows the four. A record without one keeps the
 *   background on the theme.
 */
export function readColours(colors: ColorMap, text: string, id: number, offset: number, withBackground = false): void {
  const accent = decodeChannel(text.charAt(offset));
  const value = decodeChannel(text.charAt(offset + 1));
  const icon = decodeChannel(text.charAt(offset + 2));
  const subtitle = decodeChannel(text.charAt(offset + 3));
  const background = withBackground ? decodeChannel(text.charAt(offset + 4)) : null;

  if (accent != null || value != null || icon != null || subtitle != null || background != null) {
    colors[id] = withBackground ? { accent, value, icon, subtitle, background } : { accent, value, icon, subtitle };
  }
}

/**
 * Whether a colour record sets any channel.
 *
 * @param record The record, or undefined.
 * @return True when a channel has a colour.
 */
function anyColour(record: ColorRecord | undefined): record is ColorRecord {
  if (!record) {
    return false;
  }

  return record.accent != null || record.value != null || record.icon != null || record.subtitle != null || record.background != null;
}

/**
 * Builds the sparse wire string: a colour section then "|" then a flag section. Colour records (an id token
 * and the channels) and flag records (an id token and two packed flag chars) are both keyed by each panel's
 * own id, so every panel has its own colours and switches. The string is tagged ~6, or ~7 once some panel has
 * a background, so the watch reads each record as its own panel's and shows the colours in every theme. A ~6
 * record carries four channels and a ~7 one five, the background last. A watch from before ~7 draws a ~7 string
 * plain, so ~6 is kept for a string that has no background to carry. An empty table serializes to "0". An id past
 * MAX_WIRE_ID is left out, since no token can carry it. So is an id `skip` names, such as a Plugin panel's,
 * which carries its own colour and header elsewhere, or one the face does not have, which would only fill the
 * watch's room.
 *
 * @param colors The colours, by module id.
 * @param headerless The header flags.
 * @param borderless The border flags.
 * @param skip Whether an id is left out, or undefined to keep every one.
 * @return The string to save.
 */
export function serializeAppearance(colors: ColorMap, headerless: FlagMap, borderless: FlagMap, skip?: (id: number) => boolean): string {
  const colorIds = Object.keys(colors).map((key) => parseInt(key, 10)).sort((one, two) => one - two);
  const kept = colorIds.filter((id) => id <= MAX_WIRE_ID && !(skip && skip(id)) && anyColour(colors[id]));
  const withBackground = kept.some((id) => colors[id].background != null);
  const colorRecs = kept.map((id) => {
    const c = colors[id];
    const four = idToken(id) + channelToken(c.accent) + channelToken(c.value) + channelToken(c.icon) + channelToken(c.subtitle);

    return withBackground ? four + channelToken(c.background ?? null) : four;
  });

  const flagSeen: Record<string, boolean> = {};
  let key;

  for (key in headerless) { flagSeen[key] = true; }

  for (key in borderless) { flagSeen[key] = true; }

  const flagIds = Object.keys(flagSeen).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
  const flagRecs = [];

  for (let j = 0; j < flagIds.length; j++) {
    const fid = parseInt(flagIds[j], 10);
    const byte = packFlags(headerless, borderless, fid);

    if (fid > MAX_WIRE_ID || (skip && skip(fid)) || byte === 0) {
      continue;
    }

    flagRecs.push(idToken(fid) + flagToken(byte & 63) + flagToken((byte >> 6) & 63));
  }

  if (colorRecs.length === 0 && flagRecs.length === 0) {
    return '0';
  }

  return FORMAT_MARKER + (withBackground ? BACKGROUND_TAG : LOOK_TAG) + colorRecs.join('') + '|' + flagRecs.join('');
}

/**
 * Reads a wire string back into fresh colour and flag maps. A ~3, ~4, ~5, ~6, or
 * ~7 string is the sparse format, a bare ~ one is the positional format, and an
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

  // sparse: "~3" to "~7", then colour records (id token + 4 chars, or 5 for ~7), "|", flag records (id
  // token + 2 chars). a ~3 string never holds an escaped id, so it reads exactly as it always has
  const tag = savedTag(text);

  if (tag !== null) {
    const body = colourBody(tag);
    const sparse = text.substring(2);
    const bar = sparse.indexOf('|');
    const colorPart = bar < 0 ? sparse : sparse.substring(0, bar);
    const flagPart = bar < 0 ? '' : sparse.substring(bar + 1);
    const readId = (part: string, at: number): { id: number; length: number } =>
      tag !== '3' ? readIdToken(part, at) : { id: COLOR_ALPHABET.indexOf(part.charAt(at)), length: 1 };
    let o = 0;

    while (o < colorPart.length) {
      const token = readId(colorPart, o);

      if (o + token.length + body > colorPart.length) {
        break;
      }

      if (token.id > 0) {
        readColours(colors, colorPart, token.id, o + token.length, body === 5);
      }

      o += token.length + body;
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

  // ~ (positional): a fixed 6-char record per id, which only an import still carries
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
 * Whether a section of a tagged string is whole records and nothing else, so the walk ends right on its end.
 *
 * @param part The colour or flag section.
 * @param escapes Whether an id may be the escape and one more char, which a ~3 string never holds.
 * @param body How many chars follow each id token.
 * @return True when no record is cut short.
 */
function wholeRecords(part: string, escapes: boolean, body: number): boolean {
  let offset = 0;

  while (offset < part.length) {
    offset += (escapes && part.charAt(offset) === ID_ESCAPE ? 2 : 1) + body;
  }

  return offset === part.length;
}

/**
 * Whether pasted text is a colour string in one of the formats parseAppearance reads.
 *
 * parseAppearance reads what it can and skips the rest, and its oldest format takes any untagged
 * text, so a layout string or a stray sentence would decode as junk colours. The import checks
 * this first so it can refuse that paste rather than wipe every panel with it.
 *
 * A tagged string has to be whole records, with one bar at most. One cut short inside a record would
 * read as fewer colours than it carried, often none, so the import refuses it rather than take the
 * rest. The page and the watch only ever write whole records, so a real export always passes.
 *
 * @param text The pasted text, already trimmed.
 * @return True for an empty table, a tagged string of whole records, or an older string of the right shape.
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

  const tag = savedTag(text);

  if (tag !== null) {
    const sparse = text.substring(2);
    const bar = sparse.indexOf('|');
    const colourPart = bar < 0 ? sparse : sparse.substring(0, bar);
    const flagPart = bar < 0 ? '' : sparse.substring(bar + 1);
    const escapes = tag !== '3';

    return only(sparse, plain + '|' + ID_ESCAPE) && flagPart.indexOf('|') < 0 && wholeRecords(colourPart, escapes, colourBody(tag)) && wholeRecords(flagPart, escapes, 2);
  }

  if (text.charAt(0) === FORMAT_MARKER) {
    const body = text.substring(1);

    return body.length > 0 && body.length % 6 === 0 && only(body, plain);
  }

  return text.length % 5 === 0 && only(text, plain);
}
