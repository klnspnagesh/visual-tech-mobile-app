import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
} from 'react-native';
import Colors from '../../utils/Colors';
import {FontsFamily,} from '../../utils/Values';
import CartItemCounter from '../../components/CartItemCounter';
import BarCodeIcon from '../../assets/Images/Qr_code.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import { partsCostMethod } from '../../utils/constants';
import { isTablet, responsiveFont, scale } from '../../utils/Responsive';
import { parts_test_ids } from '../../utils/AutomationTestId';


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
  onToggleSerialParts,
  toggleSerialsParts,
  disbleToggleSerialParts,
  editingPartNumber,
  setEditingPartNumber
}) => {

  const itemType = product?.part_number;
  const category = product?.manufacturer_description;
  const description = product?.description;
  const netPrice = product?.net_price ?? product?.unit_price ?? 0;
  const stock = product?.quantity_on_hand;
  const manufactureCode = product?.manufacturer_code ?? 'Code';
  const isCostMethod = partsCostMethod.includes(product?.cost_method)


  const price =
    product?.line_item_count === value
      ? product?.extended_price
      : netPrice * value;

  return (
    <Pressable
    testID={parts_test_ids.parts_catalog_card}
    accessible={true}
    accessibilityLabel={parts_test_ids.parts_catalog_card}
       onPress={onToggleSerialParts}
       disabled={!isCostMethod || disbleToggleSerialParts}
      activeOpacity={0.9}
      style={styles.card(!isCostMethod || !toggleSerialsParts)}
    >
   

        {/*  CAMERA ICON TOP RIGHT */}
        <View style={styles.cameraIconWrapper}>
        <View style={{ flexDirection: 'row' }}>
          <Pressable testID={parts_test_ids.parts_info_button} accessible={true} accessibilityLabel={parts_test_ids.parts_info_button} onPress={() => navigateToPartsDetails({ ...product, partslogo })} style={{ marginRight: scale(2)}}>
            <Icon name="information-circle-outline" size={30} color={"#222"} />
          </Pressable>
          {product?.cost_method === "4" &&
            <Pressable testID={parts_test_ids.parts_barcode_button} accessible={true} accessibilityLabel={parts_test_ids.parts_barcode_button} onPress={() => handleBarcodeScan(product)}>
              <BarCodeIcon
                width={28}
                height={28}
                style={{ color: 'red' }}
              />
            </Pressable>
          }
        </View>
        
        </View>

        {/* TOP ROW : IMAGE + DETAILS */}
        <View style={{ flexDirection: 'row' }}>
          <View style={styles.imageContainer}>
            <Image
              source={partslogo}
              style={{ height: 64, width: 64 }}
              resizeMode="contain"
            />
          </View>

          <View style={styles.content}>
            <Text style={styles.title}>
              {category}
            </Text>

            {manufactureCode && (
              <Text style={styles.subtitle}>
                Manufacture # : {manufactureCode}
              </Text>
            )}

            {itemType && (
              <Text style={styles.subtitle}>
                Part # : {itemType}
              </Text>
            )}
 
            <View style={styles.NetPriceView}>
              {screenName === 'Registry' && (
                <Text style={[styles.subtitle, ]}>
                  Net Price :
                </Text>
              )}
              <Text style={styles.valueText}>${netPrice?.toFixed(2)}</Text>
            </View>

            {screenName === 'Registry' ? (
              <Text style={styles.subtitle}>
                Ext. Price : ${price?.toFixed(2)}
              </Text>
            ) : (
              <Text style={styles.subtitle}>
                Warehouse : {wareHouseCode}
              </Text>
            )}
          {description && (
            <View>
              <Text style={styles.subtitle}>
                Description  : {description}
              </Text>
            </View>
          )}

            {/* </View> */}
          <View style={{ height: 40,marginTop: 2 }}>
            <View style={styles.stockContainer}>
              <Text style={styles.stock}>
                {stock} in Stock
              </Text>
            </View>
            <View style={styles.floatingContainer}>
              <CartItemCounter
                handleAddPress={handleAddPress}
                handleDecrement={handleDecrement}
                onDeletePress={onDeletePress}
                handleIncrement={handleIncrement}
                handleManualChange={handleManualChange}
                item={product}
                value={value}
                disable={isCostMethod}
                editingPartNumber={editingPartNumber}
                setEditingPartNumber={setEditingPartNumber}
              />
            </View>
          </View>
        {isCostMethod && product?.data?.length === 0 ? (
      <Text>No serial parts to add</Text>
    ) : null}
          </View>
        </View>

    </Pressable>
  );
};

// export default memo(PartsCatalogCard, (prev, next) => prev.value === next.value);
export default PartsCatalogCard;
const styles = StyleSheet.create({
  card: (isCostMethod) => ({  
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: "#fff",
    paddingVertical: scale(6),
    // marginLeft:5,
    marginBottom:5,
    borderBottomWidth: isCostMethod ? 1.5 :   0,
    borderBottomStartRadius:  isCostMethod ?  8 : 0,
    borderBottomEndRadius: isCostMethod ?  8 : 0,
    }),

  cameraIconWrapper: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 20,
    // padding: scale(2),
  },

  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 5,
  },
  content: {
    flex: 1,
    // padding:5
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    width:'70%',
    fontSize:14,
  },
  subtitle: {
    color: '#666',
    fontSize:isTablet() ? responsiveFont(7.5) : responsiveFont(12),
    // fontSize: 12,
  },
  stock: {
    color: Colors.DEFAULTGREEN,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    // marginTop: 4,
    fontSize:isTablet() ? responsiveFont(7.5) : responsiveFont(16),
  },
  floatingContainer: {
    position: 'absolute',
    bottom: 0,
    right: 5,
  },
  stockContainer: {
  justifyContent: 'center',   
  height: '100%',
},
  valueText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    fontSize:isTablet() ? responsiveFont(10) : responsiveFont(16),
  },
  NetPriceView: { flexDirection: 'row', alignItems: 'center'}
});
