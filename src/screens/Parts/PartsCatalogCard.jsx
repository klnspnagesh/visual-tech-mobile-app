import React, { useCallback, memo, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  Image,
  Alert,
} from 'react-native';
import Colors from '../../utils/Colors';
import { SubNavigation } from '../../navigation/SubNavigation';
import {FontsFamily,} from '../../utils/Values';
import CartItemCounter from '../../components/CartItemCounter';
import { PARTSDETAILS } from '../../utils/constants';
import { useNavigation } from '@react-navigation/native';
import Strings from '../../utils/Strings';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import BarCodeIcon from '../../assets/Images/Qr_code.svg';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

const { width } = Dimensions.get('window');

const PartsCatalogCard = ({
  product,
  handleAddPress,
  handleDecrement,
  handleIncrement,
  handleManualChange,
  value,
  screenName,
  partslogo,
  wareHouseCode,
  handleBarcodeScan,
  onDeletePress,
  navigateToPartsDetails,
}) => {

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

  // const logo = partslogo
  //   ? { uri: `file://${partslogo}` }
  //   : require('../../assets/Images/nlogo.png');



  const price =
    product?.line_item_count === value
      ? product?.extended_price
      : netPrice * value;

  return (
    <Pressable
       onPress={()=>navigateToPartsDetails({...product, partslogo })}
      activeOpacity={0.9}
      style={styles.card(product?.cost_method)}
    >
   

        {/* ✅ CAMERA ICON TOP RIGHT */}
        {product?.cost_method === "4" &&
        <View style={styles.cameraIconWrapper}>
          <Pressable  onPress={()=>handleBarcodeScan(product)}>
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
              source={partslogo}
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
                handleDecrement={handleDecrement}
                onDeletePress={onDeletePress}
                handleIncrement={handleIncrement}
                handleManualChange={handleManualChange}
                item={product}
                value={value}
                disable={String(product?.cost_method) === "4"}
              />

              


         

            </View>
          </View>
        </View>

    </Pressable>
  );
};

// export default memo(PartsCatalogCard, (prev, next) => prev.value === next.value);
export default PartsCatalogCard;
const styles = StyleSheet.create({
  card: (costMethod) => ({  
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: "#fff",
    padding: 12,
    borderBottomWidth: costMethod != "4" ? 1.5 :   0,
    borderBottomStartRadius:  costMethod != "4" ?  8 : 0,
    borderBottomEndRadius: costMethod != "4"?  8 : 0,
    marginTop: 10,
    }),
  /* ✅ CAMERA ICON STYLE */
  cameraIconWrapper: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 20,
    padding: 4,
  },

  imageContainer: {
    alignItems: 'center',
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
