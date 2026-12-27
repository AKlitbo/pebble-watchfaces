/**
 * The esbuild plugins the mosaic settings app builds with, which the dev page and the framework's own
 * settings page build both use. Each face names this file as `settingsPage.plugins` in its appinfo.
 */
import path from 'node:path';
import type { Plugin } from 'esbuild';
import * as sass from 'sass';

/** The shared style partials every component's scss can use. */
const STYLES = path.resolve(import.meta.dirname, '..', '..', 'settings', 'styles');

/** Compiles each .scss a component imports, with the shared partials on its load path. */
export const sassPlugin: Plugin = {
  name: 'sass',
  setup(build) {
    build.onLoad({ filter: /\.scss$/ }, (args) => {
      const result = sass.compile(args.path, { loadPaths: [STYLES], style: 'compressed' });

      return { contents: result.css, loader: 'css', watchFiles: result.loadedUrls.map((url) => url.pathname) };
    });
  },
};

export default [sassPlugin];
