import React, { useEffect, useState } from 'react'
import { SectionList, StyleSheet, Text, View } from 'react-native';
import useRegistryStore from '../../store/RegistryStore';
import usePartsStore from '../../store/PartsStore';
import PartsCatalogCard from './PartsCatalogCard';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { deletePartApi } from '../../services/PartsService';
import { useNavigation, useRoute } from '@react-navigation/native';
import { notesTagsTypes, PARTSDETAILS } from '../../utils/constants';
import BarcodeScanner from './modal/BarcodeScanner';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { alignProps, FontsFamily } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useLoginDetailsStore } from '../../store/globalStore';
import PartsTableView from './PartsTableView';


const CartList = ({ data, setFilteredData, isRefresh, onRefresh, screenName, setDisableSave,viewMode }) => {
    const navigation = useNavigation();
    const route = useRoute()
    const [partDelLoader, setPartDelLoader] = useState(false);
    const [wareHouseCode, setWareHouseCode] = useState(null);
    const [barcodeScannerVisible, setBarcodeScannerVisible] = React.useState(false);
    const [partslogo, setPartslogo] = useState('');
    const [scannedSerialPart, setScannedSerialPart] = useState(null);
    const [partsDeleteModal, setPartsDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteItem, setDeleteItem] = useState({});
    const [toggleSerialsParts, setToggleSerialParts] = useState({});
    const [editingPartNumber, setEditingPartNumber] = useState(null);
    

    const { RegistrycartCounter, RegistrySetCartCounter, RegistrySetPartSerialChecksApiData, RegistrypartSerialChecksApiData, RegistryHandleBulkDataCartCounter } = useRegistryStore();
    const { handleBulkDataCartCounter } = usePartsStore();
    
    const getInitialData = async () => {
        const partLogo = await getUserFromStorageAsync('companyLogo');
        const wareHouseCodeValue = useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];
        
        setPartslogo(partLogo ? { uri: `file://${partLogo}` } : require('../../assets/Images/nlogo.png'));
        setWareHouseCode(wareHouseCodeValue);
    }
    useEffect(() => {
        getInitialData();
    }, [])


    const handleIncrement = (item) =>
        RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'INC', isChange: true, costMethod: String(item.cost_method ?? '') });

    const handleDecrement = (item) =>
        RegistrycartCounter[item.line_item_id]?.count === 1
            ? deleteApiCallHandler(item)
            : RegistrySetCartCounter({ lineItemId: item.line_item_id, operation: 'DEC', isChange: true, costMethod: String(item.cost_method ?? '') });

    const deleteApiCallHandler = async (item) => {
        const delObj = {
            wono: route?.params?.sono,
            itemNo: item?.part_number,
            line_item_id: item?.line_item_id,
            reference_id: route?.params?.sono,
            reference_type: notesTagsTypes.work_order,
        };
        

        const deleteApiObj = await deletePartApi(delObj);
        if (deleteApiObj) {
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

    const handleAddPress = (item) =>
        RegistrySetCartCounter({
            lineItemId: item.line_item_id,
            operation: 'ADD',
            description: item.description,
            isChange: true,
            costMethod: String(item.cost_method ?? ''),
        });

    const handleManualChange = (item, inputValue) => {
        if (inputValue === '' || inputValue === '0') {
            return RegistrySetCartCounter({
                lineItemId: item.line_item_id,
                operation: 'INPUT',
                quantity: 0,
                isChange: true,
                costMethod: String(item.cost_method ?? ''),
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
            });
        }
    };


    const onSerialPartBarcodeScanned = ({ scannedSerialPart, partNumber, costMethod }) => {
        handleSerialCheck(scannedSerialPart, partNumber, costMethod);
    };

    const handleSerialCheck = async (item, partNumber, costMethod) => {
        const strCostMethod = String(costMethod ?? '');
        const isEnterTotalCost = strCostMethod === "7" && !item.matched;

        if(strCostMethod !== "7" ) {
        await stateUpdateHandler(item, partNumber);
        await cartHandler(item, partNumber, strCostMethod)
        await serialCheck(item, partNumber)
    }
    if(strCostMethod === "7" && !item.matched) {

            await stateUpdateHandler(item, partNumber);
            // await cartHandler(item, partNumber, strCostMethod)
            RegistrySetCartCounter({
            lineItemId: partNumber,
            operation: 'ADD',
            // description: item.description,
            isChange: true,
            costMethod: strCostMethod,
        });
            await serialCheck(item, partNumber, isEnterTotalCost)
        }
    if(strCostMethod === "7" && item.matched) {
            await stateUpdateHandler(item, partNumber);
            RegistrySetCartCounter({
            lineItemId: partNumber,
            operation: 'DEC',
            isChange: true,
            costMethod: strCostMethod,
        });
            await serialCheck(item, partNumber)
        }
    };

    const serialCheck = (item, partNumber, isEnterTotalCost) => {
        RegistrySetPartSerialChecksApiData(prev => {


            return updateSerialChange(prev, partNumber, item, isEnterTotalCost);
        });

    }

    const cartHandler = (item, lineItemId, costMethod) => {
        if(RegistrycartCounter[lineItemId]?.count === 1 && item.matched){
            deleteApiCallHandler({ line_item_id: lineItemId, part_number: item?.part_number });
        }
        RegistrySetCartCounter({
            lineItemId: lineItemId,
            operation: !item.matched ? "INC" : "DEC",
            isChange: true,
            costMethod: costMethod,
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

        if (item?.matched) {
            const updatedPart = { ...partData };
            delete updatedPart[item?.serialNo];

            // Remove partNumber if empty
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

        // Add serial with its new value (opposite of initial item.checked)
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
            
            handleSerialCheck(serialPartItem, scannedSerialPart?.line_item_id, scannedSerialPart?.cost_method);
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
        } catch (e) {
            console.error(e);
        } finally {
            setDeleteLoading(false);
            setPartsDeleteModal(false);
        }
        };

    const navigateToPartsDetails = (partObj) => {
        SubNavigation({
              to: PARTSDETAILS,
              params: partObj,
              navigation
            });
    }

    const onToggleSerialParts = ({partNumber, isSerialExist}) => {
        setToggleSerialParts((prev)=>{
            const val = {
                ...prev,
                [partNumber]: !prev[partNumber]
                
            }
            
                return val
            })
        // }
    }

   const handleEditCost = (cost, item, section) => {
        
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
        // if (numericCost >= item?.edit_cost && numericCost <= item?.cost) {
            // ✅ Valid — update state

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
        // }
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
                        wareHouseCode={wareHouseCode}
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
                    <Text style={styles.emptyText}>{screenName === "Registry" ? "No cart items" : "No Parts Found"}</Text>
                )}
            />
          ): (
                    data?.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>
                                {screenName === "Registry" ? "No cart items" : "No Parts Found"}
                            </Text>
                        </View>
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
        </>
    )
}

export default CartList

const styles = StyleSheet.create({
    emptyText: {
        textAlign: 'center',
        marginTop: 20,
        fontSize: 16,
        color: Colors.gray1,
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
    },
    contantStyle: {
        marginTop: 10,
        width: '98%',
        alignSelf: alignProps.SELFCENTER,
        paddingBottom: 20,
    },
    emptyContainer: {
  flex: 1,
//   justifyContent: 'center',
//   alignItems: 'center',
  marginTop: 20,
},
});