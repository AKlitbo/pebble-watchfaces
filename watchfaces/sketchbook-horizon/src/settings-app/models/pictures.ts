/**
 * The names the page asks for its pictures by: a scene in a palette, by day or by night, on one of the two
 * watches. Each is a watch screenshot in the scene's folder, which settingsPage.assets serves under the
 * folder's name, so `ridgeline/emery_sketchbook.png` works as an address in Chrome and as a name the phone hands
 * over, through the settings plugin's picture source.
 */

/** Each scene's folder, by the `APPEARANCE_SCENE` value. */
export const SCENE_FOLDERS: readonly string[] = ['ridgeline', 'shoreline', 'skyline', 'treeline', 'fuji', 'giza', 'half-dome', 'uluru', 'niagara', 'table-mountain', 'monument-valley'];

/** Each palette's file name, by the `APPEARANCE_THEME` value. */
export const PALETTE_FILES: readonly string[] = ['sketchbook', 'daybreak', 'alpenglow', 'blueprint', 'forest', 'mono', 'cyberpunk', 'neo-tokyo'];

/** The watches the shots were taken on. */
export const PICTURE_PLATFORMS: readonly string[] = ['emery', 'gabbro'];

/**
 * A scene in a palette.
 *
 * @param scene The scene, 0 to 10.
 * @param palette The palette, 0 to 7.
 * @param night Whether it is the palette's night look.
 * @param platform The watch, emery or gabbro.
 * @return The picture's name, such as `ridgeline/emery_sketchbook_night.png`, or null for a scene, a palette, or
 * a watch there is no shot of.
 */
export function scenePicture(scene: number, palette: number, night: boolean, platform: string): string | null {
  const folder = SCENE_FOLDERS[scene];
  const file = PALETTE_FILES[palette];

  if (!folder || !file || !PICTURE_PLATFORMS.includes(platform)) {
    return null;
  }

  return `${folder}/${platform}_${file}${night ? '_night' : ''}.png`;
}
