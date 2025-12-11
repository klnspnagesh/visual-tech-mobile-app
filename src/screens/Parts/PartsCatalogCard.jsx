import React, { useCallback, memo, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Image,
} from 'react-native';
import Colors from '../../utils/Colors';
import { SubNavigation } from '../../navigation/SubNavigation';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  JustifyContentProps,
} from '../../utils/Values';
import CartItemCounter from '../../components/CartItemCounter';
import { PARTSDETAILS } from '../../utils/constants';
import { useNavigation } from '@react-navigation/native';


const { width } = Dimensions.get('window');

const PartsCatalogCard = ({ product, handleAddPress, handleDecrement, handleIncrement,  handleManualChange, handleDelete, value }) => {


  const navigation = useNavigation()

  const isSmallScreen = width < 375;


  const sizes = useMemo(
    () => ({
      font: isSmallScreen ? 14 : 15,
      title: isSmallScreen ? 18 : 18,
    }),
    [isSmallScreen]
  );
console.log( product,'productakjsdjasdhajsd')
  const ManufacturerDesc = product?.manufacturer_description ;
  const  itemType= product?.part_number ;
  const category = product?.description;
  const netPrice = product?.net_price ??   product?.unit_price ?? 0;
  const extendedPrice = product?.extended_price ?? 0;
  const stock =  product?.quantity_on_hand;
  const manufactureCode = product?.manufacturer_code ?? "Code";
  const manufactureDescription =  product?.manufacturer_description ?? "Description";

  const handlePartsDetails = useCallback(() => {
    SubNavigation({
      to: PARTSDETAILS,
      params: product,
      navigation,
    });
  }, [navigation, product]);



  return (
    <TouchableOpacity
      onPress={handlePartsDetails}
      activeOpacity={0.9}
      style={styles.touchContainer}
    >
      <View style={styles.card}>
        <View style={styles.imageContainer}>
          <Image
            source={require('../../assets/Images/nlogo.png')}
            size={10}
            style={{ height: 80, width: 100 }}
            resizeMode="contain"
          />

        </View>

        <View style={styles.content}>
          {ManufacturerDesc &&
            <Text style={[styles.title, { fontSize: sizes.title }]}>
              {ManufacturerDesc}
            </Text>
          }

          {manufactureCode &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              {manufactureCode}
            </Text>
          }

          {/* {itemType &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              {itemType}
            </Text>
          } */}

    
          {/* {manufactureDescription &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              {manufactureDescription}
            </Text>
          } */}
          {/* {category &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              Category : {category}
            </Text>
          } */}

      

          <View style={{ flexDirection: 'row' }}>
            <Text style={[styles.subtitle, { width: 70 }]}>Net Price :</Text>
            <Text style={styles.valueText}>US${netPrice}</Text>
          </View>

          <View style={{ flexDirection: 'row' }}>
            <Text style={[styles.subtitle, { width: 70 }]}>Ext. Price :</Text>
            <Text style={styles.valueText}>US${extendedPrice}</Text>
          </View>

          <Text style={[styles.stock, { fontSize: sizes.font }]}>
            {stock} in Stock
          </Text>

          <View style={styles.floatingContainer}>
            <CartItemCounter
              handleAddPress={handleAddPress}
              handleDecrement={handleDecrement}
              handleDelete={handleDelete}
              handleIncrement={handleIncrement}
              handleManualChange={handleManualChange}
              item={product}
              value={value}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default memo(PartsCatalogCard, (prev, next) =>
  prev.value === next.value
);

const styles = StyleSheet.create({
  touchContainer: {
    marginVertical: 5,
  },
  card: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderRadius: 10,
    padding: 5,
    borderWidth: 1.5,
    borderColor: Colors.tochableColor,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    position: 'relative',
  },
  imageContainer: {
    width: 90,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginRight: 16,
  },
  content: {
    flex: 1,
    paddingRight: 40,
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  },
  subtitle: {
    color: '#666',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // marginTop: 4,
  },
  usd: {
    color: Colors.black,
    marginRight: 4,
    marginTop: 4,
  },
  price: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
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
  //  subtitle: {
  //   fontFamily: FontsFamily.SOFIAPROMEDIUM,
  //   color: Colors.black,
  //   fontSize: 16,
  // },
  valueText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    fontSize: 16,
  },
  priceText:{ 
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
     color: Colors.black, 
     fontSize: 16 }
});
