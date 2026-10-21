import Strings from '../../utils/Strings';
import {PARTSSCREEN} from '../../utils/constants';

/**
 * Catalogs a picker can switch between (Figma "Catalog filters" > Sort by).
 * `route` is the screen to open; null = no catalog screen yet.
 */
export const CATALOG_TYPE = {
  PARTS: 'parts',
  LABOR: 'labor',
  FLAT_RATE: 'flat_rate',
  MISC: 'misc',
};

export const CATALOG_TYPES = [
  {type: CATALOG_TYPE.PARTS, label: 'Parts Catalog', route: PARTSSCREEN},
  {type: CATALOG_TYPE.FLAT_RATE, label: 'Flat Rate Catalog', route: Strings.FLAT_RATE_CATALOG_SCREEN},
  {type: CATALOG_TYPE.LABOR, label: 'Labors Catalog', route: Strings.LABOR_CATALOG_SCREEN},
  {type: CATALOG_TYPE.MISC, label: 'Miscellaneous Catalog', route: Strings.MISC_CATALOG_SCREEN},
];

/** Every column / field a service catalog can show (card, table, details). */
const ALL_FIELDS = ['name', 'category', 'status', 'description', 'hours', 'price'];

/**
 * The service catalogs (one `catalogs` table, told apart by catalog_type) share
 * the labor screens; this is what differs. The screens pick theirs by route name.
 *   apiType: CatalogType sent to /Catalog/Catalogs/List
 *   fields:  what the card / table / details page show (Figma: flat rate has no
 *            service, status or hours)
 */
export const SERVICE_CATALOGS = {
  [CATALOG_TYPE.LABOR]: {
    type: CATALOG_TYPE.LABOR,
    apiType: 'labor',
    route: Strings.LABOR_CATALOG_SCREEN,
    detailsRoute: Strings.LABOR_CATALOG_DETAILS_SCREEN,
    title: 'Labors Catalog',
    detailsTitle: 'Labor Details',
    nameLabel: 'Labor Name',
    typeFilterLabel: 'Labor Type',
    emptyText: 'No labor found',
    errorText: 'Unable to load the labor catalog.',
    fields: ALL_FIELDS,
  },
  [CATALOG_TYPE.FLAT_RATE]: {
    type: CATALOG_TYPE.FLAT_RATE,
    apiType: 'flat_rate',
    route: Strings.FLAT_RATE_CATALOG_SCREEN,
    detailsRoute: Strings.FLAT_RATE_CATALOG_DETAILS_SCREEN,
    title: 'Flat Rate Catalog',
    detailsTitle: 'Flat Rate Details',
    nameLabel: 'Name',
    typeFilterLabel: 'Type',
    emptyText: 'No flat rate items found',
    errorText: 'Unable to load the flat rate catalog.',
    fields: ['name', 'description', 'price'],
  },
  [CATALOG_TYPE.MISC]: {
    type: CATALOG_TYPE.MISC,
    apiType: 'misc',
    route: Strings.MISC_CATALOG_SCREEN,
    detailsRoute: Strings.MISC_CATALOG_DETAILS_SCREEN,
    title: 'Miscellaneous Catalog',
    detailsTitle: 'Miscellaneous Details',
    nameLabel: 'Name',
    typeFilterLabel: 'Type',
    emptyText: 'No miscellaneous items found',
    errorText: 'Unable to load the miscellaneous catalog.',
    fields: ALL_FIELDS,
  },
};

/** Service catalog of a catalog / details screen route; labor for anything else. */
export const serviceCatalogOfRoute = routeName =>
  Object.values(SERVICE_CATALOGS).find(
    catalog => catalog.route === routeName || catalog.detailsRoute === routeName,
  ) ?? SERVICE_CATALOGS[CATALOG_TYPE.LABOR];

/**
 * Swap the open catalog for another one, keeping the params that tie it to
 * its caller (returnTo, custNo, ...). Replaces so back still returns to the caller.
 */
export const switchCatalog = (navigation, type, params) => {
  const target = CATALOG_TYPES.find(catalog => catalog.type === type);
  if (target?.route) {
    navigation.replace(target.route, params);
  }
};
