import React, { useCallback, memo, useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  Image,
} from 'react-native';
import Colors from '../../utils/Colors';
import { SubNavigation } from '../../navigation/SubNavigation';
import {
  alignProps,
  FlexProps,
  FontsFamily,
} from '../../utils/Values';
import CartItemCounter from '../../components/CartItemCounter';
import { PARTSDETAILS } from '../../utils/constants';
import { useNavigation } from '@react-navigation/native';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import SerialCatalogCard from './SerialCatalogCard';
import BarCodeIcon from '../../assets/Images/Qr_code.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import BarcodeScannerModal from './modal/BarcodeScannerModal';
import { getSerialPartsDataAync } from '../../services/PartsService';

const { width } = Dimensions.get('window');

const PartsCatalogCard = ({
  product,
  handleAddPress,
  handleDecrement,
  handleIncrement,
  handleManualChange,
  handleDelete,
  value,
  screenName,
  partslogo,
  // handleSerialAddPress,
  onBarcodeScanned,
  index
}) => {
  console.log(product,'aksdjaksj')
  const [wareHouseCode, setWareHouseCode] = useState(null);
  const [partsDeleteModal, setPartsDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteItem, setDeleteItem] = useState({});
  const [barcodeScannerVisible, setBarcodeScannerVisible] = React.useState(false);
  const [serialsData, setSerialsData] = useState([])
  const [code, setCode] = useState("")
  const navigation = useNavigation();

  const isSmallScreen = width < 375;

  const sizes = useMemo(
    () => ({
      font: isSmallScreen ? 14 : 15,
      title: isSmallScreen ? 18 : 18,
    }),
    [isSmallScreen]
  );

  const itemType = product?.part_number;
  const category = product?.description;
  const netPrice = product?.net_price ?? product?.unit_price ?? 0;
  const stock = product?.quantity_on_hand;
  const manufactureCode = product?.manufacturer_code ?? 'Code';

  const logo = partslogo
    ? { uri: `file://${partslogo}` }
    : require('../../assets/Images/nlogo.png');

  const handlePartsDetails = useCallback(() => {
    const partObj = { ...product, partslogo };
    SubNavigation({
      to: PARTSDETAILS,
      params: partObj,
      navigation,
    });
  }, [navigation, product]);

  // useEffect(() => {
  //   const fetchWarehouseCode = async () => {
  //     if (product.cost_method == "4") {
  //       const res = await getSerialPartsDataAync(product);
  //       setSerialsData(res)
  //     }
  //     try {
  //       const code = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
  //       setWareHouseCode(code);
  //     } catch (error) {
  //       console.log('Error fetching warehouse code', error);
  //     }
  //   };
  //   fetchWarehouseCode();
  // }, []);

  const onDeletePress = (item) => {
    setDeleteItem(item);
    setPartsDeleteModal(true);
  };


  const handleBarcodeScan = () => {
    setBarcodeScannerVisible(true);
  };

  const handleBarcodeScanned = (barcode) => {
    console.log(barcode,'barcodev')
    setCode(barcode)
    
    setBarcodeScannerVisible(false);
    if (onBarcodeScanned) {
      onBarcodeScanned(barcode);
    }
  };

  const handleCloseScanner = () => {
    setBarcodeScannerVisible(false);
  };

  const onConfirmDeletePart = async () => {
    try {
      setDeleteLoading(true);
      await handleDelete(deleteItem);
    } catch (e) {
      console.error(e);
    } finally {
      setDeleteLoading(false);
      setPartsDeleteModal(false);
    }
  };


  const handleSerialSelected = (serialId) => {
  console.log("Selected Serial:", serialId);
  // Increase cart quantity by 1
  handleIncrement(product);
  // OPTIONAL: you can store the selected serials if required
  // setSelectedSerials(prev => [...prev, serialId]);
};

  const price =
    product?.line_item_count === value
      ? product?.extended_price
      : netPrice * value;

  return (
    <Pressable
      // onPress={handlePartsDetails}
      activeOpacity={0.9}
      style={{  
        borderWidth: 1.5,
    borderColor: "#ccc",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: "#fff",
    padding: 12,
    marginHorizontal: 10,
    borderBottomWidth: product.cost_method != "4" ? 1.5 :0,
    borderBottomStartRadius:  product.cost_method != "4" ? 8 : 0,
    borderBottomEndRadius: product.cost_method != "4"? 8 : 0,
    marginTop: 10,
    }}
    >
      <View style={styles.card}>

        {/* ✅ CAMERA ICON TOP RIGHT */}
        {product?.cost_method === "4" &&
        <View style={styles.cameraIconWrapper}>
          <Pressable  onPress={handleBarcodeScan}>
            <BarCodeIcon
              width={28}
              height={28}
              style={{color:'red'}}
            />
          </Pressable>
        </View>
}

        {/* TOP ROW : IMAGE + DETAILS */}
        <View style={{ flexDirection: 'row' }}>
          <View style={styles.imageContainer}>
            <Image
              source={logo}
              style={{ height: 80, width: 90 }}
              resizeMode="contain"
            />
          </View>

          <View style={styles.content}>
            <Text style={[styles.title, { fontSize: sizes.title }]}>
              {category}
            </Text>

            {manufactureCode && (
              <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
                Manufacture # : {manufactureCode}
              </Text>
            )}

            {itemType && (
              <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
                Part # : {itemType}
              </Text>
            )}

            <View style={{ flexDirection: 'row' }}>
              {screenName === 'Registry' && (
                <Text style={[styles.subtitle, { width: 70 }]}>
                  Net Price :
                </Text>
              )}
              <Text style={styles.valueText}>${netPrice}</Text>
            </View>

            {screenName === 'Registry' ? (
              <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
                Ext. Price : ${price}
              </Text>
            ) : (
              <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
                Warehouse : {wareHouseCode}
              </Text>
            )}

            <Text style={[styles.stock, { fontSize: sizes.font }]}>
              {stock} in Stock
            </Text>

            <View style={styles.floatingContainer}>
              <CartItemCounter
                handleAddPress={handleAddPress}
                // handleSerialAddPress={handleSerialAddPress}
                handleDecrement={handleDecrement}
                handleDelete={onDeletePress}
                handleIncrement={handleIncrement}
                handleManualChange={handleManualChange}
                item={product}
                value={value}
                disable={String(product?.cost_method) === "4"}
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


              <BarcodeScannerModal
                visible={barcodeScannerVisible}
                onClose={handleCloseScanner}
                onBarcodeScanned={handleBarcodeScanned}
              />

            </View>
          </View>
        </View>

        {/* SERIAL CATALOG CARD */}
        {/* {product?.cost_method === "4" &&
          Array.isArray(product?.data) &&
          product.data.length > 0 && (
            <View style={{ marginTop: 10 }}>
              <SerialCatalogCard
                serialsData={product?.data}
                barcode={code}
                onSerialSelect={handleSerialSelected}
              />
            </View>
          )} */}

      </View>
    </Pressable>
  );
};

export default memo(PartsCatalogCard, (prev, next) => prev.value === next.value);

const styles = StyleSheet.create({
  touchContainer: {
    marginVertical: 5,
    marginHorizontal: 8,
  },
  card: {
    // borderRadius: 10,
    // padding: 10,
    // borderWidth: 1.5,
    // borderColor: Colors.tochableColor,
    // backgroundColor: Colors.white,
  },

  /* ✅ CAMERA ICON STYLE */
  cameraIconWrapper: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 20,
    padding: 4,
  },

  imageContainer: {
    // width: 100,
    alignItems: 'center',
    // marginRight: 10,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    width:'70%'
  },
  subtitle: {
    color: '#666',
  },
  stock: {
    color: Colors.DEFAULTGREEN,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginTop: 4,
  },
  floatingContainer: {
    position: 'absolute',
    bottom: 5,
    right: 5,
  },
  valueText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    fontSize: 16,
  },
});
