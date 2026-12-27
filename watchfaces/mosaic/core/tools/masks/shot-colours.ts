/**
 * How the emulator's screenshots show each of the Pebble 64 colours. pebble-tool's screenshot command
 * corrects each colour toward what the watch's screen looks like, and every committed panel picture is such
 * a shot. A mask is painted in watch colours, so it goes through this table to match a shot, and a shot comes
 * back through it to be decoded.
 *
 * The table is pebble-tool's own, from `_correct_colours` in its screenshot command, indexed by the 6 bit rgb
 * value r << 4 | g << 2 | b.
 */
const SHOT_HEX = [
  '000000', '001e41', '004387', '0068ca', '2b4a2c', '27514f', '16638d', '007dce', '5e9860', '5c9b72', '57a5a2', '4cb4db', '8ee391', '8ee69e', '8aebc0', '84f5f1',
  '4a161b', '482748', '40488a', '2f6bcc', '564e36', '545454', '4f6790', '4180d0', '759a64', '759d76', '71a6a4', '69b5dd', '9ee594', '9de7a0', '9becc2', '95f6f2',
  '99353f', '983e5a', '955694', '8f74d2', '9d5b4d', '9d6064', '9a7099', '9587d5', 'afa072', 'aea382', 'ababab', 'a7bae2', 'c9e89d', 'c9eaa7', 'c7f0c8', 'c3f9f7',
  'e35462', 'e25874', 'e16aa3', 'de83dc', 'e66e6b', 'e6727c', 'e37fa7', 'e194df', 'f1aa86', 'f1ad93', 'efb5b8', 'ecc3eb', 'ffeeab', 'fff1b5', 'fff6d3', 'ffffff',
];

/** Each colour as a screenshot shows it, as a 24 bit 0xRRGGBB. */
export const SHOT_COLOURS: number[] = SHOT_HEX.map((hex) => parseInt(hex, 16));

const RGB_OF_SHOT = new Map(SHOT_COLOURS.map((shot, rgb) => [shot, rgb]));

/**
 * The watch colour a screenshot pixel shows.
 *
 * @param shot The pixel as 0xRRGGBB.
 * @return Its 6 bit rgb, or -1 for a colour no Pebble colour is shown as.
 */
export function rgbOfShot(shot: number): number {
  return RGB_OF_SHOT.get(shot) ?? -1;
}
