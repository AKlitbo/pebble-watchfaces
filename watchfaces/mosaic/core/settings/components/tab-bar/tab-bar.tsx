/**
 * The bar along the foot of the screen: Build, then the pages that open over it. The tab showing wears an
 * orange edge along its top. Plugins carries a count of the complications picked in the Pebble app that the
 * open layout has not placed yet, while the layout has room for one.
 */

import type { PageName } from '../../store/store';
import { useTabBar } from './tab-bar.ts';
import type { TabIcon } from './tab-bar.ts';
import './tab-bar.scss';

interface Props {
  /** Opens a page, or goes back to the builder for null. */
  onGo: (page: PageName) => void;
}

/**
 * The bar along the foot.
 *
 * @param props What a tap on a tab does.
 * @return The bar.
 */
export function TabBar({ onGo }: Props) {
  const bar = useTabBar();

  return (
    <nav class="tab-bar" aria-label="Pages">
      <div class="tab-bar-tabs" style={{ gridTemplateColumns: `repeat(${bar.tabs.length}, minmax(0, 1fr))` }}>
        {bar.tabs.map((tab) => {
          const badge = tab.page === 'plugins' && bar.unplaced > 0;

          return (
            <button key={tab.label} type="button" class="tab-bar-tab" aria-current={bar.current === tab.page ? 'page' : undefined} onClick={() => onGo(tab.page)}>
              <Icon icon={tab.icon} />
              <span class="tab-bar-label">{tab.label}</span>
              {badge && (
                <>
                  <span class="tab-bar-badge" aria-hidden="true">
                    {bar.unplaced}
                  </span>
                  <span class="tab-bar-hidden">{', ' + bar.unplaced + (bar.unplaced === 1 ? ' complication' : ' complications') + ' to place'}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** A tab's line drawing, 20 px square in the tab's ink. */
function Icon({ icon }: { icon: TabIcon }) {
  return (
    <svg class="tab-bar-icon" viewBox="0 0 24 24" aria-hidden="true">
      {icon === 'build' && (
        <>
          <rect x="3" y="3" width="8" height="8" />
          <rect x="13" y="3" width="8" height="8" />
          <rect x="3" y="13" width="8" height="8" />
          <rect x="13" y="13" width="8" height="8" />
        </>
      )}
      {icon === 'plugins' && <path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4" />}
      {icon === 'look' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v18M12 12l6.4-6.4" />
        </>
      )}
      {icon === 'settings' && (
        <>
          <path d="M4 6h16M4 12h16M4 18h16" />
          <rect class="tab-bar-icon-knob" x="7" y="4" width="4" height="4" />
          <rect class="tab-bar-icon-knob" x="13" y="10" width="4" height="4" />
          <rect class="tab-bar-icon-knob" x="8" y="16" width="4" height="4" />
        </>
      )}
    </svg>
  );
}
