/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face shows no
 * coordinates, so it opts into the plain weather feature. The stocks and calendar features read
 * their panels from plugins, the phone feature brings the phone's battery, and the music feature brings the
 * track and its art for Now Playing. roundPanels gives the layout builder its pictures when the
 * page opens for a round watch. The page's custom components register here: the look every control
 * shares, the layout grid, and the panel appearance page. The framework registers the hidden stores
 * that keep the layout library and the night and Quiet Time layouts. Clay stops building the page
 * at the first item whose component is missing, so everything below it never shows.
 */
import app from '../../../paf/ts/pkjs/app';
import controlsComponent from './clay/controls-component.g';
import layoutComponent from './clay/layout-component.g';
import themeComponent from './clay/theme-component.g';
import weather from '../../../paf/ts/weather/feature';
import stocks from '../../../paf/ts/stock/feature';
import calendar from '../../../paf/ts/calendar/feature';
import phone from '../../../paf/ts/phone/feature';
import music from '../../../paf/ts/music/feature';
import { roundPanels } from '../../../core/pkjs/round-panels';
import clayConfig from './config';
import roundPictures from './clay/round-panels.g';

app.startPebbleApp({
  clayConfig,
  components: [controlsComponent, layoutComponent, themeComponent],
  // the art fills the 2x4 Now Playing panel's square, its 83px tile less 2px all round. the 1x4 draws
  // it shrunk, in music_now_playing.c
  features: [weather, stocks, calendar, phone, music.withArtwork({ w: 79, h: 79 }), roundPanels(roundPictures)],
  // the events and the quotes come from plugins alone, so the notes say where each is set up, and the layout
  // builder's warnings end by linking the suggested plugin
  pluginTexts: {
    calendar: {
      source: "Calendar panels show the events from the Pebble app's calendar plugin. Calendar Enhanced + iCal adds your iCal feeds.",
      noPlugin: 'Calendar panels need a calendar plugin. The Pebble app has one built in, and Calendar Enhanced + iCal adds your iCal feeds. {panel} lists both.',
      suggested: 'calendar-ical',
    },
    stocks: {
      source: "Stock panels show the first four tickers of your stock plugin's watchlist. Stocks + Crypto adds crypto, your own Finnhub, Twelve Data, or Alpha Vantage key, and the market's state.",
      noPlugin: 'Stock panels need a stock plugin, such as Stocks + Crypto. {panel} links it.',
      suggested: 'stocks-crypto',
    },
  },
});
