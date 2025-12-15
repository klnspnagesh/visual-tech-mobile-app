import React, { useCallback, memo, useMemo,useEffect,useState} from 'react';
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
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';


const { width } = Dimensions.get('window');

const PartsCatalogCard = ({ product, handleAddPress, handleDecrement, handleIncrement,  handleManualChange, handleDelete, value,screenName,partDelLoader,setPartDelLoader}) => {
console.log(screenName,value,"screenName")
const [wareHouseCode, setWareHouseCode] = useState(null);
  const [partsDeleteModal, setPartsDeleteModal] = useState(false);
 
  const [deleteItem,setDeleteItem] = useState({});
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


  
useEffect(() => {
  const fetchWarehouseCode = async () => {
    try {
      const code = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
      setWareHouseCode(code);
    } catch (error) {
      console.log("Error fetching warehouse code", error);
    }
  };

  fetchWarehouseCode();
}, []);


const onDeletePress = (item) => {
  setDeleteItem(item);
  setPartsDeleteModal(true);
};


const onConfirmDeletePart = async () => {
  try {
    setPartDelLoader(true);
    await handleDelete(deleteItem);
    setPartsDeleteModal(false);
  } catch (error) {
    console.error('Error while deleting part:', error);
  } finally {
    setPartDelLoader(false);
  }
};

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


          {screenName === 'Registry' ? (
            <Text style={[styles.title, { fontSize: sizes.title }]}>
              {category}
            </Text>
          ) : (
            <Text style={[styles.title, { fontSize: sizes.title }]}>
              {ManufacturerDesc}
            </Text>
          )}



          {manufactureCode &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              Manufacture # : {manufactureCode}
            </Text>
          }

          {itemType &&
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              Part # : {itemType}
            </Text>
          }

          <View style={{ flexDirection: 'row' }}>
            {screenName==="Registry" && <Text style={[styles.subtitle, { width: 70 }]}>Net Price :</Text>}
            <Text style={styles.valueText}>US${netPrice}</Text>
          </View>

              {screenName==="Registry" ? 
              <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              Ext. Price  : ${product?.extended_price}
            </Text>
           :
            <Text style={[styles.subtitle, { fontSize: sizes.font - 2 }]}>
              Warehouse : {wareHouseCode}
            </Text>
         }

          {/* <View style={{ flexDirection: 'row' }}>
            <Text style={[styles.subtitle, { width: 70 }]}>Net Price :</Text>
            <Text style={styles.valueText}>US${netPrice}</Text>
          </View>

          <View style={{ flexDirection: 'row' }}>
            <Text style={[styles.subtitle, { width: 70 }]}>Ext. Price :</Text>
            <Text style={styles.valueText}>US${extendedPrice}</Text>
          </View> */}

          <Text style={[styles.stock, { fontSize: sizes.font }]}>
            {stock} in Stock
          </Text>

          <View style={styles.floatingContainer}>
            <CartItemCounter
              handleAddPress={handleAddPress}
              handleDecrement={handleDecrement}
              handleDelete={onDeletePress}
              handleIncrement={handleIncrement}
              handleManualChange={handleManualChange}
              item={product}
              value={value}
            />
            {partsDeleteModal && <ContactDeleteModal
              isDeleteModal={partsDeleteModal}
              closeModal={()=>setPartsDeleteModal(false)}
              handleDeleteItem={onConfirmDeletePart}
              deleteText={'Are you sure you want to delete the Part?'}
              deleteProgress={partDelLoader}
              deleteButtonText={Strings.DELETE}
              deleteProgressButtonText={Strings.DELETING}
            />}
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
    // paddingRight: 40,
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  },
  subtitle: {
    color: '#666',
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
  valueText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    fontSize: 16,
  },
});
