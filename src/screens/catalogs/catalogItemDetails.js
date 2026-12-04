import {PARTSDETAILS} from '../../utils/constants';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {CATALOG_TYPE, SERVICE_CATALOGS} from './catalogTypes';
import {NINE_PACK_LOGO} from '../../components/atoms/NinePackLogo';

// export const DEFAULT_PART_IMAGE = require('../../assets/Images/nlogo.png');

/**
 * Image for parts without their own: the company logo, as the parts catalog (PartsList) shows,
 * or NINE_PACK_LOGO when there isn't one (renderers draw <NinePackLogo> for it).
 */
export const getPartsLogoAsync = async () => {
  const companyLogo = await getUserFromStorageAsync('companyLogo').catch(() => null);
  // return companyLogo ? {uri: `file://${companyLogo}`} : DEFAULT_PART_IMAGE;
  return companyLogo ? {uri: `file://${companyLogo}`} : NINE_PACK_LOGO;
};

/**
 * Opens the catalog's own details page for an item it handed back
 * (parts cart row / labor, flat rate or miscellaneous catalog item).
 */
export const openCatalogItemDetails = async (navigation, type, item) => {
  // Labor / flat rate / miscellaneous: that catalog's details page.
  const serviceCatalog = SERVICE_CATALOGS[type];
  if (serviceCatalog) {
    navigation.navigate(serviceCatalog.detailsRoute, item);
    return;
  }
  if (type === CATALOG_TYPE.PARTS) {
    navigation.navigate(PARTSDETAILS, {...item, partslogo: await getPartsLogoAsync()});
  }
};
