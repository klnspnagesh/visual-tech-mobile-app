import React, { useEffect, useState } from 'react'
import { SectionList, StyleSheet, Text, View } from 'react-native';
import usePartsStore from '../../store/PartsStore';
import useRegistryStore from '../../store/RegistryStore';
import PartsCatalogCard from './PartsCatalogCard';
import { getCompanyLogoSource } from '../../services/LocalDeviceStorage';
import { deletePartAsync } from '../../services/PartsService';
import { useNavigation, useRoute } from '@react-navigation/native';
import { completedStatus, LOCK_PARTS_WHEN_WO_LOCKED, notesTagsTypes, PARTSDETAILS } from '../../utils/constants';
import BarcodeScanner from './modal/BarcodeScanner';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { alignProps } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useLoginDetailsStore } from '../../store/globalStore';
import PartsTableView from './PartsTableView';
import { getRolePermission } from '../../utils/rolePermissions';
import EmptyListView from '../../components/molecules/EmptyListView';

const PartsList = ({ data, setFilteredData, isRefresh, onRefresh, screenName,setDisableSave, isSearching, hasSearched,   loadMore,
  loadingMore,viewMode, isOffline }) => {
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

    const { cartCounter, setCartCounter, setPartSerialChecksApiData, partSerialChecksApiData, handleBulkDataCartCounter, pendingSerialUncheck, clearSerialUncheckQueue, lineStatusByKey, setLineStatus } = usePartsStore();

    const getLineStatus = (item) => lineStatusByKey[item.part_number + (item?.WhsCode || '')] ?? item?.LineStatus;

    // Opened from a WO's Registry: the catalog count starts at 0, so the
    // over-stock check also adds what the WO already has of this part in this
    // warehouse (5 in stock, 6 on the WO, adding 1 here warns).
    const RegistrycartCounter = useRegistryStore(state => state.RegistrycartCounter);
    const fromRegistry = !!route?.params?.fromRegistry;
    const getSavedQty = React.useCallback((item) => {
        if (!fromRegistry) return 0;
        return Object.values(RegistrycartCounter || {}).reduce(
            (sum, entry) =>
                String(entry?.part_number ?? '') === String(item?.part_number ?? '') &&
                String(entry?.whscode ?? '') === String(item?.WhsCode ?? '')
                    ? sum + (entry?.count || 0)
                    : sum,
            0,
        );
    }, [fromRegistry, RegistrycartCounter]);

    const getInitialData = async () => {
        setPartslogo(await getCompanyLogoSource());
    }
    useEffect(() => {
        getInitialData();
        return () => {
            handleBulkDataCartCounter({ type: 'RESET_CART' });
        };
    }, [])

    useEffect(() => {
        if (pendingSerialUncheck.length === 0) return;
        setFilteredData(prevData =>
            prevData.map(section => {
                const unchecked = pendingSerialUncheck.filter(u => u.partNumber === section.part_number);
                if (unchecked.length === 0) return section;
                const uncheckedSet = new Set(unchecked.map(u => u.serialNo));
                return {
                    ...section,
                    data: (section.data || []).map(serialItem =>
                        uncheckedSet.has(serialItem.serialNo)
                            ? { ...serialItem, matched: false }
                            : serialItem
                    ),
                };
            })
        );
        clearSerialUncheckQueue();
    }, [pendingSerialUncheck]);

    const handleIncrement = (item) =>
        setCartCounter({ part_number: item.part_number, operation: 'INC', isChange: true, costMethod: item.cost_method, whscode: item?.WhsCode, lineStatus: getLineStatus(item) });

    const handleDecrement = (item) =>
        cartCounter[item.part_number + (item?.WhsCode || '')]?.count === 1
            ? deleteApiCallHandler(item)
            : setCartCounter({ part_number: item.part_number, operation: 'DEC', isChange: true, costMethod: item.cost_method, whscode: item?.WhsCode, lineStatus: getLineStatus(item) });

    // Parts picked for another screen (proposal returnTo): nothing is on a
    // work order, so removing is local only.
    const isLocalCart = Boolean(route?.params?.returnTo);

    const deleteApiCallHandler = async (item) => {
        if (!getRolePermission('parts.cart.edit') || !getRolePermission('parts.cart.remove')) return;
        if (isLocalCart) {
            setPartSerialChecksApiData(prev => {
                const updatedState = { ...prev };
                delete updatedState[item?.part_number];
                return updatedState;
            });
            setCartCounter({ part_number: item.part_number, operation: 'REMOVE', whscode: item?.WhsCode });
            return;
        }
        const delObj = {
            wono: route?.params?.sono,
            itemNo: item?.part_number,
            reference_id: route?.params?.sono,
            line_item_id: 0,
            reference_type: notesTagsTypes.work_order,
            whsCode: item?.WhsCode,
            lineStatus: getLineStatus(item),
        };

        // Offline-aware wrapper (see CartList/PartsDetails) so a delete made
        // with no connectivity gets queued and replayed instead of silently
        // disappearing locally with no retry.
        let deleteApiObj;
        try {
            deleteApiObj = await deletePartAsync(delObj);
        } catch (error) {
            return;
        }
        if (deleteApiObj?.success !== false) {
                    setPartSerialChecksApiData(prev => {
            const updatedState = { ...prev };
            delete updatedState[item?.part_number];
            return updatedState;
        });
            if (screenName === "Registry") {
                setFilteredData(prevData => prevData.filter(section => section.part_number !== item.part_number));
            } else {
                setFilteredData(prevData =>
                    prevData.map(section =>
                        section.part_number === item.part_number
                            ? {
                                  ...section,
                                  data: (section.data || []).map(serialItem => ({ ...serialItem, matched: false })),
                              }
                            : section
                    )
                );
            }
            setCartCounter({ part_number: item.part_number, operation: 'REMOVE', whscode: item?.WhsCode });
            usePartsStore.getState().notifyPartsChanged(route?.params?.sono);
        }
    };

    const handleAddPress = (item) =>
        setCartCounter({
            part_number: item.part_number,
            operation: 'ADD',
            description: item.description,
            manufacturer_description: item.manufacturer_description,
            isChange: true,
            costMethod: item.cost_method,
            net_price: item.net_price ?? item.unit_price ?? 0,
            quantity_on_hand: item.quantity_on_hand,
            manufacturer_code: item.manufacturer_code,
            whscode: item?.WhsCode,
            lineStatus: getLineStatus(item),
        });

    const handleManualChange = (item, inputValue) => {
        if (inputValue === '' || inputValue === '0') {
            return setCartCounter({
                part_number: item.part_number,
                operation: 'INPUT',
                quantity: 0,
                isChange: true,
                costMethod: item.cost_method,
                whscode: item?.WhsCode,
                lineStatus: getLineStatus(item),
            });
        }

        const num = parseInt(inputValue, 10);
        if (!isNaN(num) && num > 0) {
            setCartCounter({
                part_number: item.part_number,
                operation: 'INPUT',
                quantity: num,
                isChange: true,
                costMethod: item.cost_method,
                whscode: item?.WhsCode,
                lineStatus: getLineStatus(item),
            });
        }
    };

    const onSerialPartBarcodeScanned = ({ scannedSerialPart, partNumber, costMethod, whscode }) => {
        handleSerialCheck(scannedSerialPart, partNumber, costMethod, undefined, whscode);
    };

    const handleSerialCheck = async (item, partNumber, costMethod, description, whscode, section) => {
        const hasToggleRecord = Object.prototype.hasOwnProperty.call(
            partSerialChecksApiData?.[partNumber] ?? {},
            item.serialNo,
        );
        const isCurrentlyChecked = hasToggleRecord
            ? !!partSerialChecksApiData[partNumber][item.serialNo]?.isChecked
            : !!item.matched;
        const effectiveItem = { ...item, matched: isCurrentlyChecked };
        const isEnterTotalCost = costMethod === "7" && !isCurrentlyChecked;
        const catalogFields = {
            manufacturer_description: section?.manufacturer_description,
            manufacturer_code: section?.manufacturer_code,
            net_price: section?.net_price ?? section?.unit_price,
            quantity_on_hand: section?.quantity_on_hand,
        };

        if(costMethod !== "7" ) {
            stateUpdateHandler(effectiveItem, partNumber);
            await cartHandler(effectiveItem, partNumber, costMethod, whscode, description, catalogFields);
            serialCheck(effectiveItem, partNumber);
        }
        if(costMethod === "7" && !isCurrentlyChecked) {
            stateUpdateHandler(effectiveItem, partNumber);
            setCartCounter({
                part_number: partNumber,
                operation: 'ADD',
                isChange: true,
                costMethod: costMethod,
                whscode,
                description,
                ...catalogFields,
            });
            serialCheck(effectiveItem, partNumber, isEnterTotalCost);
        }
        if(costMethod === "7" && isCurrentlyChecked) {
            stateUpdateHandler(effectiveItem, partNumber);
            setCartCounter({
                part_number: partNumber,
                operation: 'DEC',
                isChange: true,
                costMethod: costMethod,
                whscode,
                description,
                ...catalogFields,
            });
            serialCheck(effectiveItem, partNumber)
        }
    };

    const serialCheck = (item, partNumber, isEnterTotalCost) => {
        setPartSerialChecksApiData(prev => {

            return updateSerialChange(prev, partNumber, item, isEnterTotalCost);
        });

    }

    const cartHandler = async (item, partNumber, costMethod, whscode, description = "", catalogFields = {}) => {
        if(cartCounter[partNumber + (whscode || '')]?.count === 1 && item.matched){
            await deleteApiCallHandler({ part_number: partNumber, WhsCode: whscode });
            return;
        }
        setCartCounter({
            part_number: partNumber,
            operation: !item.matched ? "INC" : "DEC",
            isChange: true,
            costMethod: costMethod,
            whscode,
            description,
            ...catalogFields,
        });
    }

    const stateUpdateHandler = (item, partNumber) => {
        setFilteredData(prevData =>
            prevData.map(section =>
                section.part_number === partNumber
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
        const initialCost = isEnterTotalCost ? Number(item?.cost) + Number(item?.old_edit_cost) : undefined;
        const costObject = isEnterTotalCost ? { cost: initialCost, originalCost: initialCost } : {};

        if (item?.matched) {
            const updatedPart = { ...partData };
            delete updatedPart[item?.serialNo];

            if (Object.keys(updatedPart).length === 0) {
                const updatedState = { ...prevState };
                delete updatedState[partNumber];
                return updatedState;
            }

            return {
                ...prevState,
                [partNumber]: updatedPart,
            };
        }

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
            
            handleSerialCheck(serialPartItem, scannedSerialPart?.part_number, scannedSerialPart?.cost_method, scannedSerialPart?.description, scannedSerialPart?.WhsCode, scannedSerialPart);
        }
    }

    const handleCloseScanner = () => {
        setBarcodeScannerVisible(false);
    };

    const onDeletePress = (item) => {
        setDeleteItem(item);
        setPartsDeleteModal(true);
    };

    const onConfirmDeletePart = async () => {
        try {
            setDeleteLoading(true);
           await deleteApiCallHandler(deleteItem);
            setEditingPartNumber(null);
        } catch (e) {
        } finally {
            setDeleteLoading(false);
            setPartsDeleteModal(false);
        }
        };

    const navigateToPartsDetails = (partObj) => {
        SubNavigation({
              to: PARTSDETAILS,
              params: { ...partObj, partslogo, sono: route?.params?.sono, onLocalSave: route?.params?.onLocalSave, fromRegistry: route?.params?.fromRegistry },
              navigation
            });
    }

    const onToggleSerialParts = ({partNumber}) => {
        setToggleSerialParts((prev) => ({
            ...prev,
            [partNumber]: !prev[partNumber],
        }));
    }

   const handleEditCost = (cost, item, section) => {
        if(!/^\d{0,2}\.?\d{0,2}$/.test(cost)) return

        const totalCost = Number(item?.cost) + Number(item?.old_edit_cost)
        let errorMessage = "";
        if(Number(cost) > totalCost) {
            errorMessage = "New edit cost must be less than or equal to total cost"
            setDisableSave(true)
            setPartSerialChecksApiData(prev => ({
                ...prev,
                [section?.part_number]: {
                    ...prev?.[section?.part_number],
                    [item?.serialNo]: {
                        ...prev?.[section?.part_number]?.[item?.serialNo],
                        cost: cost,
                        originalCost: prev?.[section?.part_number]?.[item?.serialNo]?.originalCost ?? totalCost,
                        errorMsg: errorMessage,
                    }
                }
            }));
            return
        }
        else if( Number(cost) < item?.edit_cost) {

            errorMessage = "Edit cost cannot be lesser than prevoius edit cost";
            setDisableSave(true)
            setPartSerialChecksApiData(prev => ({
                ...prev,
                [section?.part_number]: {
                    ...prev?.[section?.part_number],
                    [item?.serialNo]: {
                        ...prev?.[section?.part_number]?.[item?.serialNo],
                        cost: cost,
                        originalCost: prev?.[section?.part_number]?.[item?.serialNo]?.originalCost ?? totalCost,
                        errorMsg: errorMessage,
                    }
                }
            }));
            return
        }

        // if (numericCost >= item?.edit_cost && numericCost <= item?.cost) {
            // ✅ Valid — update state
            setDisableSave(false)
            setPartSerialChecksApiData(prev => ({
                ...prev,
                [section?.part_number]: {
                    ...prev?.[section?.part_number],
                    [item?.serialNo]: {
                        ...prev?.[section?.part_number]?.[item?.serialNo],
                        isChecked: Number(cost) > 0,
                        cost: cost,
                        originalCost: prev?.[section?.part_number]?.[item?.serialNo]?.originalCost ?? totalCost,
                        errorMsg: errorMessage,
                    }
                }
            }));

            handleAddPress(section);

            setFilteredData(prevData =>
                prevData.map(data =>
                    data.part_number === section?.part_number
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
        // }
    }

    //  Only addition: show "hi" when grid mode is active
if (viewMode === 'grid') {
    return (
        <View style={{ flex: 1 }}>

            <PartsTableView
                data={data}
                RegistrycartCounter={cartCounter}
                handleAddPress={handleAddPress}
                handleIncrement={handleIncrement}
                handleDecrement={handleDecrement}
                handleManualChange={handleManualChange}
                onDeletePress={onDeletePress}
                editingPartNumber={editingPartNumber}
                setEditingPartNumber={setEditingPartNumber}
                navigateToPartsDetails={navigateToPartsDetails}
                hasSearched={hasSearched}
                isSearching={isSearching}
                screenName={screenName}
                onSerialCheck={handleSerialCheck}
                partSerialChecksApiData={partSerialChecksApiData}
                onEditCost={handleEditCost}
                getCounterKey={(item) => (item?.part_number || '') + (item?.WhsCode || '')}
                getSavedQty={getSavedQty}
                refreshing={isRefresh}
                onRefresh={onRefresh}
                loadMore={loadMore}
                loadingMore={loadingMore}
                isWoCompleted={isWoCompleted}
                getStatus={getLineStatus}
                onStatusChange={(item, newStatus) => setLineStatus(item.part_number + (item?.WhsCode || ''), newStatus)}
            />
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
        </View>
    );
    }

    return (
        <>
            <SectionList
                 sections={data}
              renderSectionHeader={({ section }) => (
    <PartsCatalogCard
      product={section}
      handleAddPress={handleAddPress}
      handleDecrement={handleDecrement}
      handleIncrement={handleIncrement}
      handleManualChange={handleManualChange}
      value={cartCounter[section.part_number + (section?.WhsCode || '')]?.['count'] || 0}
      savedQty={getSavedQty(section)}
      partDelLoader={partDelLoader}
      setPartDelLoader={setPartDelLoader}
      partslogo={partslogo}
      onSerialPartBarcodeScanned={onSerialPartBarcodeScanned}
      handleBarcodeScan={handleBarcodeScan}
      onDeletePress={onDeletePress}
      navigateToPartsDetails={navigateToPartsDetails}
      onToggleSerialParts={() =>
        onToggleSerialParts({
          partNumber: section?.part_number + (section?.WhsCode || ''),
          isSerialExist: section?.data?.length > 0,
        })
      }
      disbleToggleSerialParts={!(section?.data?.length > 0)}
      screenName={screenName}
      editingPartNumber={editingPartNumber}
      setEditingPartNumber={setEditingPartNumber}
      serialData={section.data}
      isSerialOpen={toggleSerialsParts[section?.part_number + (section?.WhsCode || '')]}
      partSerialChecksApiData={partSerialChecksApiData}
      onSerialCheck={handleSerialCheck}
      onEditCost={handleEditCost}
      section={section}
      isWoCompleted={isWoCompleted}
      status={getLineStatus(section)}
      onStatusChange={(newStatus) => setLineStatus(section.part_number + (section?.WhsCode || ''), newStatus)}
    />
  )}

  renderItem={() => null}

  stickySectionHeadersEnabled={false}
  automaticallyAdjustKeyboardInsets={true}
  keyboardShouldPersistTaps="handled"
  keyExtractor={(_, index) => index.toString()}
  refreshing={isRefresh}
  onRefresh={onRefresh}
  

  contentContainerStyle={{
    ...styles.contantStyle,
    flexGrow: 1
  }}

  onEndReached={() => {
    if (!isSearching && hasSearched && loadMore) {
      loadMore();
    }
  }}
  onEndReachedThreshold={0.7}

  ListFooterComponent={
    loadingMore ? (
      <Text style={styles.emptyText}>Loading more...</Text>
    ) : null
  }

  ListEmptyComponent={() => {
    const isEmpty = !data || data.length === 0;

  if (!isEmpty) return null;

  if (screenName === "Registry") {
    return <EmptyListView message={Strings.NO_CART_ITEMS} />;
  }

  if (!hasSearched) {
    return <EmptyListView message={Strings.SEARCH_A_PART_NUMBER} />;
  }

  if (isSearching) return null; // 🔥 important

  return <EmptyListView message={isOffline ? Strings.NO_PARTS_FOUND_OFFLINE : Strings.NO_PARTS_FOUND_CAP} />;
}}
            />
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
        </>
    )
}

export default React.memo(PartsList)

const styles = StyleSheet.create({
    emptyText: {
        textAlign: 'center',
        marginTop: 20,
        fontSize: theme.fontSize.base,
        color: Colors.gray1,
        fontFamily: theme.fontFamily.medium,
    },
    gridContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contantStyle: {
        marginTop: 10,
        width: '98%',
        alignSelf: alignProps.SELFCENTER,
        paddingBottom: 20,
    },
});