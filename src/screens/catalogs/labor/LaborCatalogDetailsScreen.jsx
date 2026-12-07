import React, {useCallback, useMemo} from 'react';
import CatalogDetailsLayout from '../../../components/catalog/CatalogDetailsLayout';
import {labor_catalog_test_ids} from '../../../utils/AutomationTestId';
import {serviceCatalogOfRoute} from '../catalogTypes';
import {formatLaborHours, formatLaborPrice} from './laborCatalogModel';
import {renameText} from '../../../Hooks/usePageNames';

/**
 * Labor counterpart of Part Details, also the Miscellaneous Details page
 * (which one comes from the route name, see SERVICE_CATALOGS).
 * route.params: a service catalog item (see toLaborCatalogItem).
 */
const LaborCatalogDetailsScreen = ({navigation, route}) => {
  const serviceCatalog = serviceCatalogOfRoute(route?.name);
  const labor = useMemo(() => route?.params ?? {}, [route?.params]);

  // Only what this catalog has (flat rate: no service, hours or status).
  const fields = useMemo(
    () =>
      [
        {key: 'name', label: renameText(serviceCatalog.nameLabel), value: labor.name},
        {key: 'category', label: 'Service', value: labor.category},
        {key: 'description', label: 'Description', value: labor.description},
        {key: 'price', label: 'Rate', value: `US$${formatLaborPrice(labor.price ?? 0)}`},
        {key: 'hours', label: 'Total Hours', value: formatLaborHours(labor.hours)},
        {key: 'status', label: 'Status', value: labor.isActive === false ? 'Inactive' : 'Active'},
      ].filter(field => serviceCatalog.fields.includes(field.key)),
    [labor, serviceCatalog.nameLabel, serviceCatalog.fields],
  );

  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  return (
    <CatalogDetailsLayout
      title={renameText(serviceCatalog.detailsTitle)}
      sectionTitle="Service Information"
      fields={fields}
      onBack={handleBack}
      backTestID={labor_catalog_test_ids.details_back}
    />
  );
};

export default LaborCatalogDetailsScreen;
