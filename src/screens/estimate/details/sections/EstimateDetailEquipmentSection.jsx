import React, {useCallback, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {FormSection, FormSectionAddButton} from '../../../../components/form';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {ADDEQUIPMENT, CREATEEQUIPMENT} from '../../../../utils/constants';
import {equipmentDeleteProp, SearchDimensions} from '../../../../utils/Values';
import Strings from '../../../../utils/Strings';
import {useRolePermission} from '../../../../utils/rolePermissions';
import {useLoginDetailsStore} from '../../../../store/globalStore';
import {getCustomerEquipmentCount} from '../../../../services/EquipmentServices';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {refreshEstimateChildren, useEstimateChildren} from '../../data/estimateChildren';
import {ESTIMATE_PARENT} from '../../../workflow/WorkflowParent';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import Search from '../../../workorder/search/Search';
import EquipIcon from '../../../../assets/Images/equipment.svg';

const SEARCH_FIELDS = ['equipment_type', 'equipment_name', 'name', 'serial_number', 'model_number', 'note'];

const matches = (equipment, query) =>
  SEARCH_FIELDS.map(field => equipment?.[field])
    .filter(Boolean)
    .some(value => String(value).toLowerCase().includes(query));

/**
 * Estimate Details > Equipment: the estimate's equipment (estimate_equipment)
 * with the work order equipment card, a search box and "+", like the work order
 * Details tab Equipment section.
 *
 * "+" opens the same Add Equipment / Create Equipment screens as a work order
 * (with the estimate as their parent, so they save estimate equipment); removing
 * equipment is done there too. The card's own delete is off for estimates.
 *
 * Shown with estimates.details.equipment.view (EstimateDetailsTab); "+" needs
 * estimates.details.equipment.create and the login's create_equipment flag, as on a work order.
 */
const EstimateDetailEquipmentSection = ({row, navigation}) => {
  const estimateId = row?.estimate_id;
  const canCreate = useRolePermission('estimates.details.equipment.create');
  const createEquipmentEnabled = useLoginDetailsStore(state => state.create_equipment);
  const erpSearch = useLoginDetailsStore(state => state.erp_search);
  const isConnected = useIsConnected();
  // From the estimate cache the card filled, so it shows on first paint
  const {equipment} = useEstimateChildren(estimateId);
  const [query, setQuery] = useState('');

  // Back from Add / Create Equipment (or an equipment card's own screens): re-read.
  // Not on the first focus - the cache is already current then.
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) {
        refreshEstimateChildren(estimateId);
      }
      focusedOnce.current = true;
    }, [estimateId]),
  );

  const visible = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return trimmed ? equipment.filter(item => matches(item, trimmed)) : equipment;
  }, [equipment, query]);

  // Route params the equipment screens read (sono = the estimate's id), with the
  // estimate as their parent (WorkflowParent.js)
  const params = useMemo(
    () => ({
      sono: String(estimateId),
      custNo: row?.customer_id,
      customerName: row?.customer_name,
      interfacenumber: row?.interface_number || String(estimateId),
      customerDesc: row?.description,
      work_order_workflow_id: 0,
      workorder_step_id: 0,
      parent: ESTIMATE_PARENT,
    }),
    [estimateId, row?.customer_id, row?.customer_name, row?.interface_number, row?.description],
  );

  // Same choice as the work order section: pick from the customer's equipment when
  // there is any (or the ERP can be searched), else create a new one
  const openAddEquipment = useCallback(async () => {
    const customerCount = await getCustomerEquipmentCount(row?.customer_id).catch(() => 0);
    if (equipment.length > 0 || customerCount > 0 || (erpSearch && isConnected)) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation,
        params: {...params, pageName: 'workorder', onPressing: Strings.CURRENT_EQUIPMENT},
      });
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation,
        params: {...params, equipment_id: 0, type: 'Add', pageName: 'workorder'},
      });
    }
  }, [row?.customer_id, equipment.length, erpSearch, isConnected, params, navigation]);

  const cardRoute = useMemo(() => ({params: {...params, pageName: 'workorder'}}), [params]);
  const mBoardProps = useMemo(
    () => ({
      sono: String(estimateId),
      custNo: row?.customer_id,
      customerName: row?.customer_name,
      customerDesc: row?.description,
      interfacenumber: params.interfacenumber,
      work_order_workflow_id: 0,
    }),
    [estimateId, row?.customer_id, row?.customer_name, row?.description, params.interfacenumber],
  );

  return (
    <FormSection
      title={`Equipment (${equipment.length})`}
      Icon={EquipIcon}
      testID={estimate_details_test_ids.equipment_section}
      rightAccessory={
        canCreate && createEquipmentEnabled ? (
          <FormSectionAddButton
            onPress={openAddEquipment}
            testID={estimate_details_test_ids.equipment_add_button}
          />
        ) : null
      }>
      <View style={styles.search}>
        <Search
          value={query}
          onChangeText={setQuery}
          placeholder={Strings.SEARCHEQUIPMENT}
          automationTestId={estimate_details_test_ids.equipment_search}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={{
            fontFamily: theme.fontFamily.medium,
            fontSize: theme.fontSize.md,
            height: 42,
            marginTop: 2,
          }}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
      </View>

      {visible.length > 0 ? (
        visible.map((item, index) => (
          <EquipmentCard
            key={String(item?.equipment_id ?? index)}
            item={item}
            index={index}
            woViewExpanded
            navigation={navigation}
            woId={String(estimateId)}
            route={cardRoute}
            mBoardProps={mBoardProps}
            pageName={'workorder'}
            deleteProp={equipmentDeleteProp?.workorder}
            canDeleteEquipment={false}
            equipmentUpdate={() => {}}
            taglistupdate={() => {}}
          />
        ))
      ) : (
        <EmptyListView message={Strings.NOEQUIPMENTS} />
      )}
    </FormSection>
  );
};

export default React.memo(EstimateDetailEquipmentSection);

const styles = StyleSheet.create({
  search: {
    marginTop: 6,
  },
});
