// Page tour for the Registry tab of Estimate Details: proposals and the cart.
const T = {
  WELCOME_TITLE: 'Registry',
  WELCOME_BODY:
    'The Registry holds the estimate’s proposals and its cart. Tap Next to move through this tutorial, or the X to close it.',
  TABS_TITLE: 'Tabs',
  TABS_BODY: 'Switch back to Details or to the other tabs your role allows.',
  PROPOSALS_TITLE: 'Proposals',
  PROPOSALS_BODY:
    'One card per proposal section with its total. Tap the pencil to edit a section. Once it has a total, tap the file icon to view it as a PDF.',
  ADD_PROPOSAL_TITLE: 'New proposal section',
  ADD_PROPOSAL_BODY: 'Tap + to start a new proposal section, such as Good, Better or Add On.',
  CART_TITLE: 'Cart',
  CART_BODY:
    'Every line item on the estimate, from all proposals and the cart itself, with the total. Tap Cart to collapse or expand it.',
  CATALOG_TITLE: 'Add from a catalog',
  CATALOG_BODY:
    'Tap to open the catalogs and pick parts or labor. What you pick is added to the cart.',
  VIEW_TITLE: 'List or groups',
  VIEW_BODY:
    'Switch between one list and groups by type (parts, labor and so on), each with its subtotal.',
};

export const ESTIMATE_REGISTRY_TOUR_ID = 'mobile_estimate_registry';

// Each step with `target` is found through
// useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, id): the tab bar in
// EstimateDetailsScreen (registered only while Registry is open), the rest in
// tabs/EstimateRegistryTab and its sections, whose ScrollView the tour
// scrolls. "+" (estimates.proposals.create) is skipped when not allowed, and
// the cart controls while the cart is collapsed.
export const ESTIMATE_REGISTRY_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'proposals', target: true, scroll: true, title: T.PROPOSALS_TITLE, body: T.PROPOSALS_BODY},
  {id: 'addProposal', target: true, scroll: true, title: T.ADD_PROPOSAL_TITLE, body: T.ADD_PROPOSAL_BODY},
  {id: 'cart', target: true, scroll: true, title: T.CART_TITLE, body: T.CART_BODY},
  {id: 'catalog', target: true, scroll: true, title: T.CATALOG_TITLE, body: T.CATALOG_BODY},
  {id: 'cartView', target: true, scroll: true, title: T.VIEW_TITLE, body: T.VIEW_BODY},
];
