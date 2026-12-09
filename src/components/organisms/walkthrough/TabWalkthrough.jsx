import React, {createContext, useContext} from 'react';
import Walkthrough from './Walkthrough';

/**
 * Which tab of a tabbed screen is on show, for the page tours inside its tabs
 * (work order details: TopTabsNavigation provides it). Read only by
 * TabWalkthrough, a leaf, so switching tabs re-renders the tours and not the
 * tab screens themselves (WorkFlow, Library, Registry).
 *
 *   value: { activeTabKey, ready }  ready: false holds every tab's tour
 */
export const TabTourContext = createContext(null);

/**
 * A page tour inside one tab: runs only while its tab (tabKey) is the one on
 * show and the host is ready. Outside a host (the screen opened on its own,
 * e.g. the Workflow stack screen) it behaves like a plain <Walkthrough>.
 * enabled: the screen's own switch (an estimate's tabs pass false).
 */
export default function TabWalkthrough({tabKey, enabled = true, ...props}) {
  const tabs = useContext(TabTourContext);
  const onShow = !tabs || (tabs.ready && tabs.activeTabKey === tabKey);
  return <Walkthrough {...props} enabled={enabled && onShow} />;
}
