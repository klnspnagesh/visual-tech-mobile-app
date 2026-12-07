import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Icon from 'react-native-vector-icons/Ionicons';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import EditPencil from '../../../assets/Images/EditPencil.svg';
import UserIcon from '../../../assets/Images/user.svg';
import EquipmentIcon from '../../../assets/Images/equipment.svg';
import NoteIcon from '../../../assets/Images/Note.svg';
import RegistryIcon from '../../../assets/Images/CartFilled.svg';
import LaborIcon from '../../../assets/Images/Technician.svg';
import { LaborLineSection } from '../components/sections/LaborSection';
import LockIcon from '../../../assets/Images/lock_main.svg';
import CalendarIcon from '../../../assets/Images/calendarFilled.svg';
import ClockIcon from '../../../assets/Images/clock.svg';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import { dynamic_screen_header_test_ids, warranty_info_test_ids } from '../../../utils/AutomationTestId';
import PartsCatalogCard from '../../Parts/PartsCatalogCard';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { PARTSDETAILS, CREATEWARRANTY } from '../../../utils/constants';
import { openMapWithDestination } from '../../../components/molecules/MapUtil';
import { pollWarrantyClaimJob, updateWarrantyClaimId } from '../../../services/WarrantyService';
import { getCompanyLogoSource } from '../../../services/LocalDeviceStorage';
import EquipmentCard from '../../equipment/components/EquipmentCard';
import Strings from '../../../utils/Strings';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { getRolePermission } from '../../../utils/rolePermissions';
import { getInfoFields, formatDateDisplay, formatTimeDisplay, isWelbiltWarranty, REASON_FOR_DELAY } from '../utils/WarrantyFields';
import { getJobClaimNumber } from '../utils/WarrantyPayloads';
import { scaleIconBox } from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { WARRANTY_INFO_TOUR_ID, WARRANTY_INFO_WALKTHROUGH_STEPS } from './WarrantyInfoWalkthrough';
import { renameText } from '../../../Hooks/usePageNames';

// Stands in for the Edit button (10px padding each side of its icon), so it
// grows with that icon and the title stays centred at a large icon size.
const headerSpacerSize = () => ({
  width: 40 + scaleIconBox(theme.iconSize.sm) - theme.iconSize.sm,
});

const getInfoDisplayFields = warrantyName => [
  ...getInfoFields(warrantyName).map(field => ({
    key: field.key,
    label: field.label,
    isDate: field.type === 'date',
    isTime: field.type === 'time',
  })),
  // Asked for in a prompt rather than a form field; shown when given.
  ...(isWelbiltWarranty(warrantyName) ? [{ key: 'reasonForDelay', label: REASON_FOR_DELAY.LABEL }] : []),
];

const SectionTitle = ({ Icon: SectionIcon, title, expanded, onToggle }) => (
  <Pressable
    onPress={onToggle}
    style={({ pressed }) => [styles.sectionTitleRow, pressed && styles.pressed]}
    testID={warranty_info_test_ids.section_title(title)}
    accessible={true}
    accessibilityLabel={warranty_info_test_ids.section_title(title)}
  >
    <SectionIcon width={theme.iconSize.px22} height={theme.iconSize.px22} style={{ color: Colors.black2 }} />
    <Text style={styles.sectionTitleText}>{title}</Text>
    {/* <Icon
      name={expanded ? 'chevron-down' : 'chevron-forward'}
      size={theme.iconSize.px18}
      color={Colors.black2}
      style={styles.sectionChevron}
    /> */}
  </Pressable>
);

const InfoRow = ({ label, value, isDate, isTime }) => {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}: </Text>
        {!isDate && !isTime && value}
      </Text>
      {isDate && (
        <>
          <CalendarIcon width={theme.iconSize.px18} height={theme.iconSize.px18} style={styles.infoDateIcon} />
          <Text style={styles.infoText}>{formatDateDisplay(value)}</Text>
        </>
      )}
      {isTime && (
        <>
          <ClockIcon width={theme.iconSize.px18} height={theme.iconSize.px18} style={styles.infoDateIcon} />
          <Text style={styles.infoText}>{formatTimeDisplay(value)}</Text>
        </>
      )}
    </View>
  );
};

const WarrantyInfo = ({ route, navigation }) => {
  const {
    warrantyName,
    formValues = {},
    selectedEquipment = {},
    registryParts = [],
    // Labor lines added on CreateWarrantyScreen (or a saved claim's view_data.labor).
    laborLines = [],
    partslogo: partslogoParam = null,
    claimResult: initialClaimResult = null,
    sono,
    custNo,
    customerName,
    interfacenumber,
    customerDesc,
    WoData,
    warrantyId,
    onEditSavedClaim,
    // A saved claim opened from its card (Records/Fetch row). Edit opens it on
    // CreateWarrantyScreen, whose Save comes back here with these params updated.
    viewWarranty = null,
  } = route?.params ?? {};

  // Re-renders on an icon size change so the header spacer keeps matching the Edit button.
  useFontSize();
  const uId = useLoginDetailsStore.getState()?.[Strings.EMPID];
  const canViewWarrantyDetails = getRolePermission('warranty.details.view');
  const canViewWarrantyInfo = getRolePermission('warranty.details.warrantyInfo.view');
  const canViewWarrantyCustomer = getRolePermission('warranty.details.customer.view');
  // A saved claim's Edit updates its Welbilt portal claim (see CreateWarrantyScreen's existingClaimNumber).
  const canEditWarranty = getRolePermission('warranty.details.edit')
    && (!viewWarranty || isWelbiltWarranty(warrantyName));

  const equipmentRoute = {
    ...route,
    params: {
      ...route?.params,
      pageName: 'Customer',
      sono,
      custNo,
      customerName,
      interfacenumber,
    },
  };

  const equipmentMBoardProps = {
    sono,
    custNo,
    customerName,
    customerDesc,
    interfacenumber,
    WoData,
  };

  const [claimResult, setClaimResult] = useState(initialClaimResult);
  const [partslogo, setPartslogo] = useState(partslogoParam);
  const [customerExpanded, setCustomerExpanded] = useState(true);
  const [equipmentExpanded, setEquipmentExpanded] = useState(true);
  const [infoExpanded, setInfoExpanded] = useState(true);
  const [registryExpanded, setRegistryExpanded] = useState(true);
  const [laborExpanded, setLaborExpanded] = useState(true);
  // The poll below, settling to the last job seen (or null). Edit hands it to
  // the form, which takes the claim number from it once it lands.
  const pendingJobRef = useRef(null);
  // Page tour: the edit button, the sections, and the ScrollView it scrolls
  // to reach them.
  const tourScrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(WARRANTY_INFO_TOUR_ID, tourScrollRef, tourScrollYRef);
  const editTourRef = useWalkthroughTarget(WARRANTY_INFO_TOUR_ID, 'edit');
  const customerTourRef = useWalkthroughTarget(WARRANTY_INFO_TOUR_ID, 'customer');
  const infoTourRef = useWalkthroughTarget(WARRANTY_INFO_TOUR_ID, 'info');
  const registryTourRef = useWalkthroughTarget(WARRANTY_INFO_TOUR_ID, 'registry');
  const handleTourScroll = e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  };

  // Opened from a card, nothing passes the logo in.
  useEffect(() => {
    if (partslogo) return;
    let cancelled = false;
    getCompanyLogoSource()
      .then(logo => {
        if (!cancelled) setPartslogo(logo);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-runs when a saved claim's Edit comes back with the Save's result.
  useEffect(() => {
    setClaimResult(initialClaimResult);
    pendingJobRef.current = null;
    if (!initialClaimResult?.jobId || String(initialClaimResult?.status).toLowerCase() !== 'pending') {
      return;
    }

    let cancelled = false;
    pendingJobRef.current = pollWarrantyClaimJob(initialClaimResult.jobId, warrantyName)
      .then(job => {
        // Link the portal's claim number to the saved warranty row. Runs even
        // after leaving the screen. A draft can finish with no number yet, and
        // an update's result may carry none - keep the row's number then.
        const claimId = getJobClaimNumber(job);
        if (warrantyId && claimId && job?.result?.success === true) {
          updateWarrantyClaimId({ warranty_id: warrantyId, claim_id: claimId }).catch(() => {});
        }
        if (!cancelled) setClaimResult(job);
        return job;
      })
      .catch(pollError => {
        if (!cancelled && pollError?.lastJob) setClaimResult(pollError.lastJob);
        return pollError?.lastJob ?? null;
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialClaimResult]);

  useEffect(() => {
    if (!canViewWarrantyDetails) {
      navigation.goBack();
    }
  }, [canViewWarrantyDetails]);

  // A saved claim: open it for editing on CreateWarrantyScreen, filled from the row.
  // Otherwise back to the form it was submitted from. Welbilt (onEditSavedClaim)
  // edits this claim there, so Save updates its row and portal claim.
  const handleEditPress = () => {
    if (viewWarranty) {
      const { sono: woId, assignmentId, workorder_step_id, work_order_workflow_id, linkedEquipment } = route?.params ?? {};
      SubNavigation({
        to: CREATEWARRANTY,
        navigation,
        params: {
          sono: woId,
          assignmentId,
          workorder_step_id,
          work_order_workflow_id,
          warrantyName,
          linkedEquipment,
          viewWarranty,
          editFromInfo: true,
        },
      });
      return;
    }
    const claimId = getJobClaimNumber(claimResult);
    onEditSavedClaim?.({
      warrantyId,
      claimId,
      claimResult,
      // Still polling: leaving here stops this screen's update, not the poll.
      pendingJob: claimId ? null : pendingJobRef.current,
    });
    navigation.goBack();
  };

  const hasEquipment = Object.keys(selectedEquipment || {}).length > 0;
  const infoDisplayFields = getInfoDisplayFields(warrantyName);

  if (!canViewWarrantyDetails) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          // A new claim sits on its form; a saved one was opened from its card.
          onPress={() => (viewWarranty ? navigation.goBack() : navigation.pop(2))}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          {warrantyName ? `${warrantyName} ${renameText('Warranty')}` : renameText('Warranty Info')}
        </Text>
        {canEditWarranty ? (
          <Pressable
            ref={editTourRef}
            onPress={handleEditPress}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
            testID={dynamic_screen_header_test_ids.edit_button}
            accessible={true}
            accessibilityLabel={dynamic_screen_header_test_ids.edit_button}
          >
            <EditPencil width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
        ) : (
          <View style={[styles.headerSpacer, headerSpacerSize()]} />
        )}
      </View>

      <KeyboardAwareScrollView
        ref={tourScrollRef}
        onScroll={handleTourScroll}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Customer Info */}
        {canViewWarrantyCustomer && (
          <View ref={customerTourRef} collapsable={false} style={styles.section}>
            <SectionTitle
              Icon={UserIcon}
              title={renameText('Customer Info')}
              expanded={customerExpanded}
              onToggle={() => setCustomerExpanded(v => !v)}
            />
            {customerExpanded && (
              <>
                <View style={styles.sectionDivider} />
                {formValues.customerName ? (
                  <Text style={styles.customerName}>{formValues.customerName}</Text>
                ) : null}
                {formValues.customerPhone ? (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${formValues.customerPhone}`)}
                    testID={warranty_info_test_ids.customer_phone}
                    accessible={true}
                    accessibilityLabel={warranty_info_test_ids.customer_phone}
                  >
                    <Text style={styles.linkText}>{formValues.customerPhone}</Text>
                  </Pressable>
                ) : null}
                {formValues.customerEmail ? (
                  <Pressable
                    onPress={() => Linking.openURL(`mailto:${formValues.customerEmail}`)}
                    testID={warranty_info_test_ids.customer_email}
                    accessible={true}
                    accessibilityLabel={warranty_info_test_ids.customer_email}
                  >
                    <Text style={styles.linkText}>{formValues.customerEmail}</Text>
                  </Pressable>
                ) : null}
                {formValues.address ? (
                  <Pressable
                    onPress={() => openMapWithDestination(formValues.address)}
                    testID={warranty_info_test_ids.customer_address}
                    accessible={true}
                    accessibilityLabel={warranty_info_test_ids.customer_address}
                  >
                    <Text style={styles.linkText}>{formValues.address}</Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>
        )}

        {/* Equipment */}
        {/* <View style={styles.section}>
          <SectionTitle
            Icon={EquipmentIcon}
            title={renameText('Equipment')}
            expanded={equipmentExpanded}
            onToggle={() => setEquipmentExpanded(v => !v)}
          />
          {equipmentExpanded && (
            hasEquipment ? (
              <EquipmentCard
                item={selectedEquipment}
                navigation={navigation}
                woId={sono}
                uId={uId}
                route={equipmentRoute}
                mBoardProps={equipmentMBoardProps}
                pageName={'Customer'}
                equipmentUpdate={() => {}}
                taglistupdate={() => {}}
                deleteProp={''}
                hideActionIcons
              />
            ) : (
              <View style={styles.equipmentEmptyCard}>
                <LockIcon width={theme.iconSize.xxl} height={theme.iconSize.xxl} />
                <Text style={styles.equipmentEmptyTitle}>{renameText('No equipment linked')}</Text>
              </View>
            )
          )}
        </View> */}

        {/* Info */}
        {canViewWarrantyInfo && (
          <View ref={infoTourRef} collapsable={false} style={styles.section}>
            <SectionTitle
              Icon={NoteIcon}
              title="Info"
              expanded={infoExpanded}
              onToggle={() => setInfoExpanded(v => !v)}
            />
            {infoExpanded && infoDisplayFields.map(field => (
              <InfoRow
                key={field.key}
                label={renameText(field.label)}
                value={formValues[field.key]}
                isDate={field.isDate}
                isTime={field.isTime}
              />
            ))}
          </View>
        )}

        {/* Registry */}
        <View ref={registryTourRef} collapsable={false} style={styles.section}>
          <SectionTitle
            Icon={RegistryIcon}
            title="Registry"
            expanded={registryExpanded}
            onToggle={() => setRegistryExpanded(v => !v)}
          />
          {registryExpanded && (registryParts.length === 0 ? (
            <View style={styles.equipmentEmptyCard}>
              <LockIcon width={theme.iconSize.xxl} height={theme.iconSize.xxl} />
              <Text style={styles.equipmentEmptyTitle}>{renameText('No parts in registry')}</Text>
            </View>
          ) : (
            registryParts.map(part => (
              <PartsCatalogCard
                key={String(part.line_item_id)}
                product={part}
                value={part.line_item_count}
                partslogo={partslogo}
                screenName="Registry"
                handleAddPress={() => {}}
                handleDecrement={() => {}}
                handleIncrement={() => {}}
                handleManualChange={() => {}}
                onDeletePress={() => {}}
                navigateToPartsDetails={p => SubNavigation({ to: PARTSDETAILS, params: { ...p, partslogo }, navigation })}
                handleBarcodeScan={() => {}}
                onToggleSerialParts={() => {}}
                disbleToggleSerialParts
                readOnly
                editingPartNumber={null}
                setEditingPartNumber={() => {}}
                serialData={part.data ?? []}
                isSerialOpen={false}
                partSerialChecksApiData={{}}
                onSerialCheck={() => {}}
                onEditCost={() => {}}
                section={part}
                sectionId={part.line_item_id}
              />
            ))
          ))}
        </View>

        {/* Labor: the claim's labor lines, read-only (CreateWarrantyScreen's LaborSection rows). */}
        <View style={styles.section}>
          <SectionTitle
            Icon={LaborIcon}
            title={renameText('Labor')}
            expanded={laborExpanded}
            onToggle={() => setLaborExpanded(v => !v)}
          />
          {laborExpanded && (laborLines.length === 0 ? (
            <View style={styles.equipmentEmptyCard}>
              <LockIcon width={theme.iconSize.xxl} height={theme.iconSize.xxl} />
              <Text style={styles.equipmentEmptyTitle}>{renameText('No labor entries')}</Text>
            </View>
          ) : (
            laborLines.map((line, index) => (
              <LaborLineSection
                key={String(line.work_order_timesheet_id ?? line.interface_number ?? index)}
                line={line}
                readOnly
              />
            ))
          ))}
        </View>
      </KeyboardAwareScrollView>

      <Walkthrough tourId={WARRANTY_INFO_TOUR_ID} steps={WARRANTY_INFO_WALKTHROUGH_STEPS} />
    </View>
  );
};

export default WarrantyInfo;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    // paddingVertical: 6,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  headerButton: {
    padding: 10,
  },
  headerSpacer: {
    width: 40,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  sectionTitleText: {
    flex: 1,
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    marginLeft: 8,
  },
  sectionChevron: {
    marginLeft: 8,
  },
  sectionDivider: {
    marginBottom: 10,
  },
  customerName: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    marginBottom: 6,
  },
  linkText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.LINK,
    textDecorationLine: 'underline',
    marginBottom: 6,
  },
  equipmentEmptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginTop: 8,
  },
  equipmentEmptyTitle: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    textAlign: 'center',
    marginTop: 10,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 8,
  },
  infoLabel: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  infoText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    flexShrink: 1,
  },
  infoDateIcon: {
    marginRight: 4,
  },
});
