import React, { useEffect, useRef, useState } from 'react'
import { SectionList, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import useRegistryStore from '../../store/RegistryStore';
import PartsCatalogCard from './PartsCatalogCard';
import { getCompanyLogoSource } from '../../services/LocalDeviceStorage';
import { deletePartAsync } from '../../services/PartsService';
import { deleteRegistryCartItem, removeItemFromRegistryCartSnapshot } from '../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { deletePendingTransactionByClientId } from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { useNavigation, useRoute } from '@react-navigation/native';
import { completedStatus, LOCK_PARTS_WHEN_WO_LOCKED, notesTagsTypes, PARTSDETAILS, partsCostMethod } from '../../utils/constants';
import usePartsStore from '../../store/PartsStore';
import BarcodeScanner from './modal/BarcodeScanner';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import Strings from '../../utils/Strings';
import { alignProps } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import PartsTableView from './PartsTableView';
import { getRolePermission, useRolePermission, useRolePermissionsReady } from '../../utils/rolePermissions';
import EmptyListView from '../../components/molecules/EmptyListView';
import PartsCancelDiscardModal from './modal/PartsCancelDiscardModal';

const CartList = ({ data, setFilteredData, isRefresh, onRefresh, screenName, setDisableSave,viewMode, isReadOnly, onReadOnlyPress }) => {
    const navigation = useNavigation();
    const route = useRoute()
    const isWoCompleted = LOCK_PARTS_WHEN_WO_LOCKED && completedStatus.includes(route?.params?.woObject?.status);
    const [partDelLoader, setPartDelLoader] = useState(false);
    const [barcodeScannerVisible, setBarcodeScannerVisible] = React.useState(false);
    const [partslogo, setPartslogo] = useState('');
    const [scannedSerialPart, setScannedSerialPart] = useState(null);
    const [partsDeleteModal, setPartsDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteItem, setDeleteItem] = useState({});
    const [toggleSerialsParts, setToggleSerialParts] = useState({});
    const [editingPartNumber, setEditingPartNumber] = useState(null);
    const [serialLastUncheckModal, setSerialLastUncheckModal] = useState(false);
    const pendingSerialUncheckRef = useRef(null);
    const [navDiscardModalVisible, setNavDiscardModalVisible] = useState(false);
    const pendingNavRef = useRef(null);


    const { RegistrycartCounter, RegistrySetCartCounter, RegistrySetPartSerialChecksApiData, RegistrypartSerialChecksApiData, RegistryHandleBulkDataCartCounter, RegistryRevertItem } = useRegistryStore();
    const pendingNavItemRef = useRef(null);
    
    const getInitialData = async () => {
        setPartslogo(await getCompanyLogoSource());
    }
    useEffect(() => {
        getInitialData();
    }, [])

    // Pending status pick (from the Status dropdown) wins over the saved LineStatus.
    const getLineStatus = (item) => RegistrycartCounter[item.line_item_id]?.lineStatus ?? item?.LineStatus;

    // Reactive reads: permissions can land after first paint. Until they do,
    // keep the dropdown (not the "denied" badge); handleStatusChange re-checks.
    const canEditCart = useRolePermission('parts.cart.edit');
    const permissionsReady = useRolePermissionsReady();

    // Single source for "is this line's status editable" — used by both the
    // card (list) and the table (grid). Serialized lines and unsynced offline
    // rows (Save only persists their count) keep the read-only badge.
    const canEditStatus = (item) =>
        (!permissionsReady || canEditCart)
        && !isReadOnly
        && !isWoCompleted
        && !partsCostMethod.includes(String(item?.cost_method))
        && !item?.pending;

    const handleStatusChange = (item, newStatus) => {
        if (isReadOnly) return onReadOnlyPress?.();
        if (!getRolePermission('parts.cart.edit') || !canEditStatus(item)) return;
        // Registry's Save refetches the cart when it lands, which would wipe a
        // pick made while it was in flight.
        if (usePartsStore.getState().isSavingCart) return;
        RegistrySetCartCounter({
            lineItemId: item.line_item_id,
            operation: 'STATUS',
            isChange: true,
            costMethod: String(item.cost_method ?? ''),
            whscode: item?.WhsCode,
            lineStatus: newStatus,
        });
    };

    const handleIncrement = (item) => {
        if (isReadOnly) return onReadOnlyPress?.();
        RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'INC', isChange: true, costMethod: String(item.cost_method ?? ''), whscode: item?.WhsCode, lineStatus: getLineStatus(item) });
    };

    const handleDecrement = (item) => {
        if (isReadOnly) return onReadOnlyPress?.();
        return RegistrycartCounter[item.line_item_id]?.count === 1
            ? deleteApiCallHandler(item)
            : RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'DEC', isChange: true, costMethod: String(item.cost_method ?? ''), whscode: item?.WhsCode, lineStatus: getLineStatus(item) });
    };

    const deleteApiCallHandler = async (item) => {
        if (!getRolePermission('parts.cart.edit') || !getRolePermission('parts.cart.remove')) return;

        // Pending items are local-only (queued offline add that hasn't synced yet,
        // see DbRegistryCart.getRegistryCartItems) — there's no server line_item_id
        // to call DeleteItemWo with, so drop the local row and the queued add instead.
        if (item?.pending) {
            await deleteRegistryCartItem(route?.params?.sono, item.part_number, item.WhsCode);
            await deletePendingTransactionByClientId(item?.client_id, { itemNo: item.part_number, whsCode: item.WhsCode });
            RegistrySetPartSerialChecksApiData(prev => {
                const updatedState = { ...prev };
                delete updatedState[item?.line_item_id];
                return updatedState;
            });
            if (screenName === "Registry") {
                setFilteredData(prevData => filterCheck(prevData, item));
            }
            RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'REMOVE' });
            usePartsStore.getState().notifyPartsChanged(route?.params?.sono);
            return;
        }

        const delObj = {
            wono: route?.params?.sono,
            itemNo: item?.part_number,
            line_item_id: item?.line_item_id,
            reference_id: route?.params?.sono,
            reference_type: notesTagsTypes.work_order,
            whsCode: item?.WhsCode,
            lineStatus: item?.LineStatus,
        };

        let deleteApiObj;
        try {
            deleteApiObj = await deletePartAsync(delObj);
        } catch (error) {
            return;
        }
        if (deleteApiObj?.success !== false) {
            // The part is already synced, so there's no local placeholder row to
            // drop like the pending branch above — drop it from the cached
            // server cart instead (whether this delete just went through online
            // or was queued for offline retry) so it doesn't reappear on the
            // next focus/refresh (see getPartsinCartList's offline branch in
            // Registry.jsx, which falls back to this cache whenever the device
            // is offline, not only right after a queued delete).
            await removeItemFromRegistryCartSnapshot(route?.params?.sono, item?.line_item_id);
                    RegistrySetPartSerialChecksApiData(prev => {
            const updatedState = { ...prev };
            delete updatedState[item?.line_item_id];
            return updatedState;
        });
            // screenName==="Registry" &&setFilteredData(prevData => prevData.filter(section => section.line_item_id !== item.line_item_id));
            if(screenName === "Registry"){
                setFilteredData(prevData => filterCheck(prevData, item));
            }
            RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'REMOVE' });
            usePartsStore.getState().notifyPartsChanged(route?.params?.sono);
        }
    };

    const filterCheck = (data, item) => {
        const updatedData = data.filter(section => section.line_item_id !== item.line_item_id)
        if(updatedData.length === 0){
            RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
            return updatedData;
        }

        return updatedData;
    }

    const handleAddPress = (item) => {
        if (isReadOnly) return onReadOnlyPress?.();
        RegistrySetCartCounter({
            lineItemId: item.line_item_id,
            operation: 'ADD',
            description: item.description,
            isChange: true,
            costMethod: String(item.cost_method ?? ''),
            whscode: item?.WhsCode,
            lineStatus: getLineStatus(item),
        });
    };

    const handleManualChange = (item, inputValue) => {
        if (isReadOnly) return onReadOnlyPress?.();
        if (inputValue === '' || inputValue === '0') {
            return RegistrySetCartCounter({
                lineItemId: item.line_item_id,
                operation: 'INPUT',
                quantity: 0,
                isChange: true,
                costMethod: String(item.cost_method ?? ''),
                whscode: item?.WhsCode,
                lineStatus: getLineStatus(item),
            });
        }

        const num = parseInt(inputValue, 10);
        if (!isNaN(num) && num > 0) {
            RegistrySetCartCounter({
                lineItemId: item.line_item_id,
                operation: 'INPUT',
                quantity: num,
                isChange: true,
                costMethod: String(item.cost_method ?? ''),
                whscode: item?.WhsCode,
                lineStatus: getLineStatus(item),
            });
        }
    };

    const onSerialPartBarcodeScanned = ({ scannedSerialPart, partNumber, costMethod }) => {
        handleSerialCheck(scannedSerialPart, partNumber, costMethod);
    };

    const applySerialCheck = (item, partNumber, strCostMethod, whscode) => {
        const isEnterTotalCost = strCostMethod === "7" && !item.matched;
        if (strCostMethod !== "7") {
            stateUpdateHandler(item, partNumber);
            cartHandler(item, partNumber, strCostMethod, whscode);
            serialCheck(item, partNumber);
        }
        if (strCostMethod === "7" && !item.matched) {
            stateUpdateHandler(item, partNumber);
            RegistrySetCartCounter({
                lineItemId: partNumber,
                operation: 'ADD',
                isChange: true,
                costMethod: strCostMethod,
                whscode,
            });
            serialCheck(item, partNumber, isEnterTotalCost);
        }
        if (strCostMethod === "7" && item.matched) {
            stateUpdateHandler(item, partNumber);
            RegistrySetCartCounter({
                lineItemId: partNumber,
                operation: 'DEC',
                isChange: true,
                costMethod: strCostMethod,
                whscode,
            });
            serialCheck(item, partNumber);
        }
    };

    const handleSerialCheck = (item, partNumber, costMethod, _description, whscode) => {
        if (isReadOnly) return onReadOnlyPress?.();
        const strCostMethod = String(costMethod ?? '');
        const isUnchecking = item.matched === true || item.matched === 1;
        if (isUnchecking) {
            const section = data?.find(s => s.line_item_id === partNumber);
            const checkedCount = (section?.data || []).filter(s => s.matched === true || s.matched === 1).length;
            if (checkedCount === 1) {
                pendingSerialUncheckRef.current = section;
                setSerialLastUncheckModal(true);
                return;
            }
        }
        applySerialCheck(item, partNumber, strCostMethod, whscode);
    };

    const onConfirmSerialUncheck = async () => {
        try {
            setDeleteLoading(true);
            await deleteApiCallHandler(pendingSerialUncheckRef.current);
        } catch (e) {
        } finally {
            setDeleteLoading(false);
            pendingSerialUncheckRef.current = null;
            setSerialLastUncheckModal(false);
        }
    };

    const serialCheck = (item, partNumber, isEnterTotalCost) => {
        RegistrySetPartSerialChecksApiData(prev => {

            return updateSerialChange(prev, partNumber, item, isEnterTotalCost);
        });

    }

    const cartHandler = (item, lineItemId, costMethod, whscode) => {
        RegistrySetCartCounter({
            lineItemId: lineItemId,
            operation: !item.matched ? "INC" : "DEC",
            isChange: true,
            costMethod: costMethod,
            whscode,
        });
    }

    const stateUpdateHandler = (item, partNumber) => {
        setFilteredData(prevData =>
            prevData.map(section =>
                section.line_item_id === partNumber
                    ? {
                          ...section,
                          data: (section.data || []).map(serialItem =>
                              serialItem.serialNo === item.serialNo
                                  ? { ...serialItem, matched: !serialItem.matched }
                                  : serialItem
                          ),
                      }
                    : section
            )
        );
    }

    const updateSerialChange = (prevState, partNumber, item, isEnterTotalCost) => {
        const partData = prevState?.[partNumber] || {};
        const costObject = isEnterTotalCost ? { cost: Number(item?.cost) + Number(item?.old_edit_cost) } : {};

        return {
            ...prevState,
            [partNumber]: {
                ...partData,
                [item?.serialNo]: {
                    ...partData?.[item?.serialNo],
                    isChecked: !item?.matched,
                    ...costObject
                },
            },
        };
    };

    const handleBarcodeScan = (product) => {
        setBarcodeScannerVisible(true);
        setScannedSerialPart(product);
    }

    const handleBarcodeScanned = (barcode) => {
        setBarcodeScannerVisible(false);
        const serialPartItem = scannedSerialPart?.data?.find(part => part.serialNo === barcode && !part.matched);
        if (serialPartItem) {

            handleSerialCheck(serialPartItem, scannedSerialPart?.line_item_id, scannedSerialPart?.cost_method, undefined, scannedSerialPart?.WhsCode);
        }
    }

    const handleCloseScanner = () => {
        setBarcodeScannerVisible(false);
    };

    const onDeletePress = (item) => {
        if (isReadOnly) return onReadOnlyPress?.();
        setDeleteItem(item);
        setPartsDeleteModal(true);
    };

    const onConfirmDeletePart = async () => {
        try {
            setDeleteLoading(true);
            await deleteApiCallHandler(deleteItem);
        } catch (e) {
        } finally {
            setDeleteLoading(false);
            setPartsDeleteModal(false);
        }
        };

    const navigateToPartsDetails = (partObj) => {
        const goToDetails = () => SubNavigation({
              to: PARTSDETAILS,
              // Same per-line rule the card/table use, so Part Details shows the
              // status dropdown only where the Registry list would.
              params: { ...partObj, partslogo, sono: route?.params?.sono, isStatusEditable: canEditStatus(partObj) },
              navigation
            });

        const hasChange = RegistrycartCounter[partObj?.line_item_id]?.isChange === true;
        if (hasChange) {
            pendingNavRef.current = goToDetails;
            pendingNavItemRef.current = partObj?.line_item_id;
            setNavDiscardModalVisible(true);
            return;
        }
        goToDetails();
    }

    const handleDiscardNav = () => {
        setNavDiscardModalVisible(false);
        RegistryRevertItem(pendingNavItemRef.current);
        pendingNavItemRef.current = null;
        pendingNavRef.current?.();
        pendingNavRef.current = null;
    };

    const handleCancelNav = () => {
        setNavDiscardModalVisible(false);
        pendingNavRef.current = null;
        pendingNavItemRef.current = null;
    };

    const onToggleSerialParts = ({partNumber}) => {
        setToggleSerialParts((prev) => ({
            ...prev,
            [partNumber]: !prev[partNumber],
        }));
    }

   const handleEditCost = (cost, item, section) => {
        if (isReadOnly) return onReadOnlyPress?.();
        const totalCost = Number(item?.cost) + Number(item?.old_edit_cost)
        let errorMessage = "";
        
        if(Number(cost) > totalCost) {
            errorMessage = "New edit cost must be less than or equal to total cost"
            setDisableSave(true)
            RegistrySetPartSerialChecksApiData(prev => ({
                ...prev,
                [section?.line_item_id]: {
                    ...prev?.[section?.line_item_id],
                    [item?.serialNo]: {
                        ...prev?.[section?.line_item_id]?.[item?.serialNo],
                        // isChecked: numericCost > 0,
                        cost: cost,
                        errorMsg: errorMessage,
                    }
                }
            }));
            return
        }
        else if(Number(cost) < item?.edit_cost) {
            errorMessage = "edit cost must be greater than old cost";
            setDisableSave(true)
            RegistrySetPartSerialChecksApiData(prev => ({
                ...prev,
                [section?.line_item_id]: {
                    ...prev?.[section?.line_item_id],
                    [item?.serialNo]: {
                        ...prev?.[section?.line_item_id]?.[item?.serialNo],
                        // isChecked: numericCost > 0,
                        cost: cost,
                        errorMsg: errorMessage,
                    }
                }
            }));
            return
        }
        setDisableSave(false)
        RegistrySetPartSerialChecksApiData(prev => ({
            ...prev,
            [section?.line_item_id]: {
                ...prev?.[section?.line_item_id],
                [item?.serialNo]: {
                    ...prev?.[section?.line_item_id]?.[item?.serialNo],
                    isChecked: Number(cost) > 0,
                    cost: cost,
                    errorMsg: errorMessage,
                }
            }
        }));
        handleAddPress(section);

        setFilteredData(prevData =>
            prevData.map(data =>
                data.line_item_id === section?.line_item_id
                    ? {
                            ...data,
                            data: (data.data || []).map(serialItem =>
                                serialItem.serialNo === item.serialNo
                                    ? { ...serialItem, matched: Number(cost) > 0 }
                                    : serialItem
                            )
                        }
                    : data
            )
        );
    }

    return (
        <>
          {viewMode === 'list' ? (
            <SectionList
                sections={data}
                renderSectionHeader={({ section }) => (
                    <PartsCatalogCard
                        product={section}
                        handleAddPress={handleAddPress}
                        handleDecrement={handleDecrement}
                        handleIncrement={handleIncrement}
                        handleManualChange={handleManualChange}
                        value={RegistrycartCounter[section.line_item_id]?.['count'] || 0}
                        partDelLoader={partDelLoader}
                        setPartDelLoader={setPartDelLoader}
                        partslogo={partslogo}
                        onSerialPartBarcodeScanned={onSerialPartBarcodeScanned}
                        handleBarcodeScan={handleBarcodeScan}
                        onDeletePress={onDeletePress}
                        navigateToPartsDetails={navigateToPartsDetails}
                        onToggleSerialParts={() => onToggleSerialParts({partNumber: section?.line_item_id, isSerialExist:section?.data?.length > 0 })}
                        isSerialOpen={toggleSerialsParts[section?.line_item_id]}
                        disbleToggleSerialParts={!(section?.data?.length > 0)}
                        screenName={screenName}
                        editingPartNumber={editingPartNumber}
                        setEditingPartNumber={setEditingPartNumber}
                        serialData={section.data}
                        partSerialChecksApiData={RegistrypartSerialChecksApiData}
                        onSerialCheck={handleSerialCheck}
                        onEditCost={handleEditCost}
                        section={section}
                        sectionId={section?.line_item_id}
                        isWoCompleted={isWoCompleted}
                        isReadOnly={isReadOnly}
                        status={getLineStatus(section)}
                        onStatusChange={canEditStatus(section) ? (newStatus) => handleStatusChange(section, newStatus) : undefined}
                    />
                )}
                renderItem={() => null}
                stickySectionHeadersEnabled={false}
                automaticallyAdjustKeyboardInsets={true}
                keyboardShouldPersistTaps="handled"
                keyExtractor={(_, index) => index.toString()}
                refreshing={isRefresh}
                onRefresh={onRefresh}
                contentContainerStyle={styles.contantStyle}
                ListEmptyComponent={() => (
                    <EmptyListView message={screenName === "Registry" ? Strings.NO_CART_ITEMS : Strings.NO_PARTS_FOUND_CAP} />
                )}
            />
          ): (
                    data?.length === 0 ? (
                        <ScrollView
                            contentContainerStyle={styles.emptyGridContainer}
                            refreshControl={<RefreshControl refreshing={!!isRefresh} onRefresh={onRefresh} />}
                        >
                            <EmptyListView
                                message={screenName === "Registry" ? Strings.NO_CART_ITEMS : Strings.NO_PARTS_FOUND_CAP}
                            />
                        </ScrollView>
                    ) : (
                        <PartsTableView
                            data={data}
                            RegistrycartCounter={RegistrycartCounter}
                            handleIncrement={handleIncrement}
                            handleDecrement={handleDecrement}
                            handleAddPress={handleAddPress}
                            handleManualChange={handleManualChange}
                            onDeletePress={onDeletePress}
                            editingPartNumber={editingPartNumber}
                            setEditingPartNumber={setEditingPartNumber}
                            navigateToPartsDetails={navigateToPartsDetails}
                            counterKeyField="line_item_id"
                            onSerialCheck={handleSerialCheck}
                            partSerialChecksApiData={RegistrypartSerialChecksApiData}
                            onEditCost={handleEditCost}
                            screenName={screenName}
                            isWoCompleted={isWoCompleted}
                            isReadOnly={isReadOnly}
                            getStatus={getLineStatus}
                            onStatusChange={handleStatusChange}
                            canEditStatus={canEditStatus}
                            refreshing={!!isRefresh}
                            onRefresh={onRefresh}
                        />
  )
          )}
            {barcodeScannerVisible && (<BarcodeScanner
                visible={barcodeScannerVisible}
                onClose={handleCloseScanner}
                onBarcodeScanned={handleBarcodeScanned}
            />)}

            {partsDeleteModal && (
                            <ContactDeleteModal
                              isDeleteModal={partsDeleteModal}
                              closeModal={() => setPartsDeleteModal(false)}
                              handleDeleteItem={onConfirmDeletePart}
                              deleteText={'Are you sure you want to delete the Part?'}
                              deleteProgress={deleteLoading}
                              deleteButtonText={Strings.DELETE}
                              deleteProgressButtonText={Strings.DELETING}
                              deleteCartLoader={deleteLoading}
                            />
                          )}
            {serialLastUncheckModal && (
                            <ContactDeleteModal
                              isDeleteModal={serialLastUncheckModal}
                              closeModal={() => setSerialLastUncheckModal(false)}
                              handleDeleteItem={onConfirmSerialUncheck}
                              deleteText={'Are you sure you want to delete the part?'}
                              deleteProgress={deleteLoading}
                              deleteButtonText={Strings.DELETE}
                              deleteProgressButtonText={Strings.DELETING}
                              deleteCartLoader={deleteLoading}
                            />
                          )}
            {navDiscardModalVisible && (
                <PartsCancelDiscardModal
                    visible={navDiscardModalVisible}
                    onDiscard={handleDiscardNav}
                    onCancel={handleCancelNav}
                />
            )}
        </>
    )
}

export default CartList

const styles = StyleSheet.create({
    contantStyle: {
        marginTop: 10,
        width: '98%',
        alignSelf: alignProps.SELFCENTER,
        paddingBottom: 20,
    },
    emptyGridContainer: {
        flexGrow: 1,
    },
    emptyContainer: {
  flex: 1,
//   justifyContent: 'center',
//   alignItems: 'center',
  marginTop: 20,
},
});