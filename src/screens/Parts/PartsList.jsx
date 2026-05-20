import React, { useEffect, useState } from 'react'
import { Alert, SectionList, StyleSheet, Text, View } from 'react-native';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import PartsCatalogCard from './PartsCatalogCard';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { deletePartApi } from '../../services/PartsService';
import { useNavigation, useRoute } from '@react-navigation/native';
import { notesTagsTypes, partsCostMethod, PARTSDETAILS } from '../../utils/constants';
import SerialCatalogCard from './SerialCatalogCard';
import BarcodeScanner from './modal/BarcodeScanner';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { alignProps, FontsFamily } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useLoginDetailsStore } from '../../store/globalStore';


const PartsList = ({ data, setFilteredData, isRefresh, onRefresh, screenName,setDisableSave, isSearching, hasSearched,   loadMore,
  loadingMore }) => {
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

    const { cartCounter, setCartCounter, setPartSerialChecksApiData, partSerialChecksApiData,handleBulkDataCartCounter } = useTabData();
    
    const getInitialData = async () => {
        const partLogo = await getUserFromStorageAsync('companyLogo');
        const wareHouseCodeValue = useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];
        
        setPartslogo(partLogo ? { uri: `file://${partLogo}` } : require('../../assets/Images/nlogo.png'));
        setWareHouseCode(wareHouseCodeValue);
    }
    useEffect(() => {
        getInitialData();
        ()=>{
                handleBulkDataCartCounter({ type: 'RESET_CART'});
        }
    }, [])


    const handleIncrement = (item) =>
        setCartCounter({ part_number: item.part_number, operation: 'INC', isChange: true, costMethod: item.cost_method });

    const handleDecrement = (item) =>
        cartCounter[item.part_number]?.count === 1
            ? deleteApiCallHandler(item)
            : setCartCounter({ part_number: item.part_number, operation: 'DEC', isChange: true, costMethod: item.cost_method });

    const deleteApiCallHandler = async (item) => {
        
        const delObj = {
            wono: route?.params.sono,
            itemNo: item.part_number,
            reference_id: route?.params.sono,
            line_item_id: 0,
            reference_type: notesTagsTypes.work_order,
        };

        const deleteApiObj = await deletePartApi(delObj);
        if (deleteApiObj) {
                    setPartSerialChecksApiData(prev => {
            const updatedState = { ...prev };
            delete updatedState[item?.part_number];
            return updatedState;
        });
            screenName==="Registry" &&setFilteredData(prevData => prevData.filter(section => section.part_number !== item.part_number));
            setCartCounter({ part_number: item.part_number, operation: 'REMOVE' });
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
        });

    const handleManualChange = (item, inputValue) => {
        if (inputValue === '' || inputValue === '0') {
            return setCartCounter({
                part_number: item.part_number,
                operation: 'INPUT',
                quantity: 0,
                isChange: true,
                costMethod: item.cost_method,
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
            });
        }
    };


    const onSerialPartBarcodeScanned = ({ scannedSerialPart, partNumber, costMethod }) => {
        handleSerialCheck(scannedSerialPart, partNumber, costMethod);
    };

    const handleSerialCheck = async (item, partNumber, costMethod, description) => {
        const isEnterTotalCost = costMethod === "7" && !item.matched;

        if(costMethod !== "7" ) {
        await stateUpdateHandler(item, partNumber);
        await cartHandler(item, partNumber, costMethod, description)
        await serialCheck(item, partNumber)
    }
    if(costMethod === "7" && !item.matched) {
        
            await stateUpdateHandler(item, partNumber);
            // await cartHandler(item, partNumber, costMethod)
            setCartCounter({
            part_number: partNumber,
            operation: 'ADD',
            // description: item.description,
            isChange: true,
            costMethod: costMethod,
        });
            await serialCheck(item, partNumber, isEnterTotalCost)
        }
    };

    const serialCheck = (item, partNumber, isEnterTotalCost) => {
        setPartSerialChecksApiData(prev => {

            return updateSerialChange(prev, partNumber, item, isEnterTotalCost);
        });

    }

    const cartHandler = (item, partNumber, costMethod, description = "") => {
        if(cartCounter[partNumber]?.count === 1 && !item.matched){
            deleteApiCallHandler({ part_number: partNumber });
        }
        setCartCounter({
            part_number: partNumber,
            operation: item.matched ? "INC" : "DEC",
            isChange: true,
            costMethod: costMethod,
             description,
        });
    }

    const stateUpdateHandler = (item, partNumber) => {
        setFilteredData(prevData => prevData.find(section => section.part_number === partNumber)?.data.forEach(serialItem => {
            if (serialItem.serialNo === item.serialNo) {
                serialItem.matched = !serialItem.matched;
            }
        }) || prevData);
    }

    const updateSerialChange = (prevState, partNumber, item, isEnterTotalCost) => {
        const partData = prevState?.[partNumber] || {};
        const prevValue = partData?.[item?.serialNo]; // previous stored change
        const costObject = isEnterTotalCost ? { cost: Number(item?.cost) + Number(item?.old_edit_cost) } : {};
        // If serial already stored and user clicks → remove (revert)
        // if (prevValue !== undefined) {
        //     const updatedPart = { ...partData };
        //     delete updatedPart[item?.serialNo];
            
        //     // Remove partNumber if empty
        //     if (Object.keys(updatedPart).length === 0) {
        //         const updatedState = { ...prevState };
        //         delete updatedState[partNumber];
        
        //         return updatedState;
        //     }
            
        //     return {
        //         ...prevState,
        //         [partNumber]: updatedPart,
        //     };
        // }

        // Add serial with its new value (opposite of initial item.checked)
        return {
            ...prevState,
            [partNumber]: {
                ...partData,
                [item?.serialNo]: {
                    ...partData?.[item?.serialNo],
                    checked: item?.matched,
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
            
            handleSerialCheck(serialPartItem, scannedSerialPart?.part_number, scannedSerialPart?.cost_method, scannedSerialPart?.description);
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
                                data: data.data.map(serialItem =>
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
            <SectionList
                 sections={data}
              renderSectionHeader={({ section }) => (
    <PartsCatalogCard
      product={section}
      handleAddPress={handleAddPress}
      handleDecrement={handleDecrement}
      handleIncrement={handleIncrement}
      handleManualChange={handleManualChange}
      value={cartCounter[section.part_number]?.['count'] || 0}
      partDelLoader={partDelLoader}
      setPartDelLoader={setPartDelLoader}
      partslogo={partslogo}
      onSerialPartBarcodeScanned={onSerialPartBarcodeScanned}
      wareHouseCode={wareHouseCode}
      handleBarcodeScan={handleBarcodeScan}
      onDeletePress={onDeletePress}
      navigateToPartsDetails={navigateToPartsDetails}
      onToggleSerialParts={() =>
        onToggleSerialParts({
          partNumber: section?.part_number,
          isSerialExist: section?.data.length > 0,
        })
      }
      toggleSerialsParts={toggleSerialsParts[section?.part_number]}
      disbleToggleSerialParts={section?.data.length < 1}
      screenName={screenName}
      editingPartNumber={editingPartNumber}
      setEditingPartNumber={setEditingPartNumber}
    />
  )}

  renderItem={({ item, section, index }) => {
    if (
      partsCostMethod.includes(section.cost_method) &&
      toggleSerialsParts[section?.part_number]
    ) {
      return (
        <View
          style={styles.renderItemContainer(
            index === section?.data?.length - 1
          )}>
          <SerialCatalogCard
            serialNo={item?.serialNo}
            isLastItem={index === section?.data?.length - 1}
            checked={item.matched}
            cost={item?.cost}
            editCost={
              partSerialChecksApiData?.[section?.part_number]?.[item?.serialNo]?.cost ??
              item?.edit_cost ??
              ""
            }
            defaultEditCost={item?.edit_cost}
            onPress={() =>
              handleSerialCheck(
                item,
                section?.part_number,
                section?.cost_method,
                section?.description
              )
            }
            onChangeText={(cost) =>
              handleEditCost(cost, item, section)
            }
            costMethod={section?.cost_method}
            costErrorMsg={
              partSerialChecksApiData?.[section?.part_number]?.[item?.serialNo]?.errorMsg
            }
          />
        </View>
      );
    }
  }}

  stickySectionHeadersEnabled={false}
  automaticallyAdjustKeyboardInsets={true}
  keyboardShouldPersistTaps="handled"
  keyExtractor={(_, index) => index.toString()}
  refreshing={isRefresh}
  onRefresh={onRefresh}
  
  // ✅ IMPORTANT FIX (scroll issue)
  contentContainerStyle={{
    ...styles.contantStyle,
    flexGrow: 1
  }}

  // ✅ MAIN PAGINATION FIX
  onEndReached={() => {
    if (!isSearching && hasSearched && loadMore) {
      loadMore();
    }
  }}
  onEndReachedThreshold={0.7}

  // ✅ FOOTER LOADER
  ListFooterComponent={
    loadingMore ? (
      <Text style={styles.emptyText}>Loading more...</Text>
    ) : null
  }

  ListEmptyComponent={() => {
    const isEmpty = !data || data.length === 0;

  if (!isEmpty) return null;

  if (screenName === "Registry") {
    return <Text style={styles.emptyText}>No cart items</Text>;
  }

  if (!hasSearched) {
    return <Text style={styles.emptyText}>Please search a part number</Text>;
  }

  if (isSearching) return null; // 🔥 important

  return <Text style={styles.emptyText}>No Parts Found</Text>;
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

export default PartsList

const styles = StyleSheet.create({
    renderItemContainer: (isIndexMatch) => ({
        borderColor: '#ccc',
        borderLeftWidth: 1.5,
        borderRightWidth: 1.5,
        marginLeft:4,
        borderBottomWidth:
            isIndexMatch ? 1.5 : 0,
        borderBottomEndRadius:
            isIndexMatch ? 8 : 0,
        borderBottomStartRadius:
            isIndexMatch ? 8 : 0,
        borderTopWidth: 0,
        paddingHorizontal: 16,
    }),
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
});