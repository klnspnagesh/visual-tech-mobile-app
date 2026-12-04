import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Modal,
  Dimensions,
} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';

import CartItemCounter from '../../components/CartItemCounter';
import BarCodeIcon from '../../assets/Images/Bar_code_outline.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { partsCostMethod, PARTS_STATUS_OPTIONS } from '../../utils/constants';
import { isTablet, responsiveFont, scale } from '../../utils/Responsive';
import { parts_test_ids } from '../../utils/AutomationTestId';
import SerialCatalogCard from './SerialCatalogCard';
import PartImage, { isSvgUrl, usePartImage } from './PartImage';
import { getCompanyLogoPath, getNinePackLogoFileUri } from '../../services/LocalDeviceStorage';
import { isNinePackLogo } from '../../components/atoms/NinePackLogo';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import EmptyListView from '../../components/molecules/EmptyListView';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import CheckRing from '../../assets/Images/CheckRing.svg';
import { getRolePermission, useRolePermission } from '../../utils/rolePermissions';
import usePartsStore from '../../store/PartsStore';
import { renameText, useNodeText } from '../../Hooks/usePageNames';
import { PARTS_CARD_ELEMENTS, usePartsCardLayout } from './partsCardLayout';
import { STATUS_REFERENCE_TYPES, useHasStatusForReferenceType } from '../../utils/statusReferenceTypes';

const STATUS_OPTIONS = PARTS_STATUS_OPTIONS;

const PartsCatalogCard = ({
  product,
  handleAddPress,
  handleDecrement,
  handleIncrement,
  handleManualChange,
  value,
  screenName,
  partslogo,
  handleBarcodeScan,
  onDeletePress,
  navigateToPartsDetails,
  onToggleSerialParts,
  disbleToggleSerialParts,
  editingPartNumber,
  setEditingPartNumber,
  serialData,
  isSerialOpen,
  partSerialChecksApiData,
  onSerialCheck,
  onEditCost,
  section,
  sectionId,
  readOnly,
  isWoCompleted,
  isReadOnly,
  showDeleteWhenReadOnly,
  status,
  onStatusChange,
  testID,
  // Qty of this part the WO already has (Parts Catalog opened from Registry),
  // counted toward the over-stock check; 0 elsewhere.
  savedQty = 0,
}) => {
  const navigation = useNavigation();
  const [stockModal, setStockModal] = useState({ visible: false, message: '', onProceed: null });
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusAnchor, setStatusAnchor] = useState(null);
  const statusPillRef = useRef(null);
  const partImage = usePartImage(product?.image_url);
  const isSavingCart = usePartsStore((state) => state.isSavingCart);

  const openStatusDropdown = () => {
    if (isSavingCart) return;
    statusPillRef.current?.measureInWindow((x, y, width, height) => {
      setStatusAnchor({
        x,
        width,
        pillTop: y,
        pillBottom: y + height,
        top: y + height,
        ready: false,
      });
      setStatusModalVisible(true);
    });
  };

  const onStatusDropdownLayout = (e) => {
    const { height } = e.nativeEvent.layout;
    setStatusAnchor(prev => {
      if (!prev) return prev;
      const windowHeight = Dimensions.get('window').height;
      const fitsBelow = prev.pillBottom + height <= windowHeight;
      const top = fitsBelow ? prev.pillBottom : Math.max(0, prev.pillTop - height);
      if (prev.ready && Math.abs(top - prev.top) < 0.5) return prev;
      return { ...prev, top, ready: true };
    });
  };
  const canEditCart = getRolePermission('parts.cart.edit');
  // Reactive read: the card can outlive the permissions landing (rehydrate +
  // post-login fetch both resolve after first paint), and a getState() read
  // would keep showing the info icon from the previous session's value.
  const canViewPartsDetails = useRolePermission('parts.details.view');
  // Which elements show and in what order, as the sponsor set it in web
  // Settings > Dashboard Setup > Parts Card (partsCardLayout.js).
  const layout = usePartsCardLayout();
  const nt = useNodeText();
  // An element's label: the sponsor's name for its node, else the built-in one.
  const elementLabel = (key) => nt(PARTS_CARD_ELEMENTS[key].path, PARTS_CARD_ELEMENTS[key].label);

  const itemType = product?.part_number;
  // Part name: manufacturer_description, or the description when a part has
  // none (as the cart preview does) - many parts carry the name only there.
  const nameFromDescription = !String(product?.manufacturer_description ?? '').trim();
  const category = nameFromDescription ? product?.description : product?.manufacturer_description;
  // The Description line is left out when it is already shown as the name.
  const description = nameFromDescription && layout.show.partName ? null : product?.description;
  const netPrice = Number(product?.net_price ?? product?.unit_price ?? 0);
  const stock = product?.quantity_on_hand;
  const manufactureCode = product?.manufacturer_code ?? 'Code';
  const isCostMethod = partsCostMethod.includes(String(product?.cost_method))
  // Registry lines get the editable pill only when CartList passes
  // onStatusChange (it decides per line via canEditStatus); read-only registry
  // cards (warranty, workflow) keep the badge.
  const canEditRegistryStatus = screenName === 'Registry' && !readOnly && !!onStatusChange;
  // Line-item statuses are only offered once the status table has one (reference_type 30).
  const hasLineItemStatuses = useHasStatusForReferenceType(STATUS_REFERENCE_TYPES.LINE_ITEM);

  // Status pill, under the stock count (catalog and editable Registry lines).
  const renderStatusPill = (positionStyle) => (
    <Pressable
      ref={statusPillRef}
      testID={parts_test_ids.parts_catalog_card_status(itemType)}
      accessible={true}
      accessibilityLabel={parts_test_ids.parts_catalog_card_status(itemType)}
      disabled={isSavingCart}
      style={[styles.statusPill, positionStyle, statusModalVisible && styles.statusPillActive]}
      onPress={openStatusDropdown}
    >
      <Text
        style={[styles.statusPillText, statusModalVisible && styles.statusPillTextActive]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {status ?? 'Status'}
      </Text>
      <Icon
        name={statusModalVisible ? 'chevron-up' : 'chevron-down'}
        size={theme.iconSize.xs}
        color={statusModalVisible ? Colors.white : Colors.blue7}
      />
    </Pressable>
  );
 
 
  const price =
    product?.line_item_count === value
      ? Number(product?.extended_price ?? 0)
      : netPrice * value;
 
  // Header lines (part name, Manufacture #, Part #, Warehouse) in the
  // sponsor's order; an element with no value for this part is skipped. The
  // first one is the card title (title font); the part name shows its value
  // only, the others "Label : value".
  const headerValues = {
    partName: category,
    manufacturerNumber: manufactureCode,
    partNumber: itemType,
    warehouse: product?.WhsCode,
  };
  const renderHeaderLine = (key, extraStyle, isTitle) => (
    <Text
      key={key}
      testID={parts_test_ids.parts_catalog_card_element(key, itemType)}
      style={[isTitle ? styles.title : styles.subtitle, extraStyle]}
      numberOfLines={extraStyle ? 1 : undefined}
    >
      {key === 'partName' ? headerValues[key] : `${elementLabel(key)} : ${headerValues[key]}`}
    </Text>
  );
  const renderHeader = () => {
    const keys = layout.header.filter((key) => !!headerValues[key]);
    // Collect Payment (screenName "Invoice"): Part # and Warehouse share one
    // row, placed where the first of the two comes in the order.
    const pairOnOneRow =
      screenName === 'Invoice' && keys.includes('partNumber') && keys.includes('warehouse');
    const out = [];
    keys.forEach((key, i) => {
      const isTitle = i === 0;
      // The title keeps its own line, so the Invoice pair only forms below it.
      if (isTitle || !pairOnOneRow || (key !== 'partNumber' && key !== 'warehouse')) {
        out.push(renderHeaderLine(key, undefined, isTitle));
        return;
      }
      if (out.some((el) => el.key === 'partWhs')) return;
      const pair = keys.filter((k, j) => j > 0 && (k === 'partNumber' || k === 'warehouse'));
      if (pair.length < 2) {
        out.push(renderHeaderLine(key));
        return;
      }
      out.push(
        <View key="partWhs" style={styles.partWhsRow}>
          {pair.map((k) => renderHeaderLine(k, styles.partWhsText))}
        </View>,
      );
    });
    return out;
  };

  // Registry lines get the pill only when editable (else the badge, top-right).
  // Hidden until the status table has line-item statuses (reference_type 30).
  const showStatusPill =
    hasLineItemStatuses && screenName !== 'Invoice' && !isCostMethod && (screenName !== 'Registry' || canEditRegistryStatus);

  // Price, stock and status in the sponsor's order, beside the qty controls.
  const renderDetail = (key) => {
    if (key === 'price') {
      return (
        <View key={key} testID={parts_test_ids.parts_catalog_card_element(key, itemType)}>
          <View style={styles.NetPriceView}>
            {screenName === 'Registry' && (
              <Text style={styles.subtitle}>Net Price : </Text>
            )}
            <Text style={styles.valueText}>${netPrice?.toFixed(2)}</Text>
          </View>
          {screenName === 'Registry' && (
            <Text style={styles.subtitle}>Ext. Price : ${price?.toFixed(2)}</Text>
          )}
        </View>
      );
    }
    if (key === 'stock') {
      return (
        <Text
          key={key}
          testID={parts_test_ids.parts_catalog_card_element(key, itemType)}
          style={styles.stock}
        >
          {stock} in Stock
        </Text>
      );
    }
    if (key === 'status') {
      return showStatusPill ? <React.Fragment key={key}>{renderStatusPill()}</React.Fragment> : null;
    }
    return null;
  };

  const closeModal = () => setStockModal(prev => ({ ...prev, visible: false }));

  const warnAndProceed = (onProceed) =>
    setStockModal({
      visible: true,
      message: stock < 1
        ? `Out of stock,\n Are you sure you want to add it?`
        : `You are trying to add more than the available stock. Only ${stock} are in stock. Continue anyway?`,
      onProceed: () => {
        stockAckRef.current = true;
        onProceed();
      },
    });
 
  // Over-stock warning shows once per part per screen visit: the first change
  // that leaves the quantity above stock warns, even when the line was already
  // above it (5 in stock, 6 saved: 6 -> 7 warns). After Continue, further adds
  // go straight through; Cancel leaves it to ask again next time.
  const stockAckRef = useRef(false);
  // Only on an increase: clearing / lowering the box (blur sends '0') must not
  // warn just because savedQty alone is already over stock.
  const crossesStock = (nextQty) =>
    !isReadOnly && stock != null && nextQty > (value ?? 0) &&
    nextQty + savedQty > stock && !stockAckRef.current;
  // const crossesStock = (nextQty) =>
  //   !isReadOnly && stock != null && (value ?? 0) <= stock && nextQty > stock;

  const handleIncrementGuarded = (item) => {
    // if (!isReadOnly && stock != null && value + 1 > stock) {
    if (crossesStock((value ?? 0) + 1)) {
      warnAndProceed(() => handleIncrement(item));
      return;
    }
    handleIncrement(item);
  };
 
  const handleAddPressGuarded = (item) => {
    // if (!isReadOnly && stock != null && stock < 1) {
    if (crossesStock(1)) {
      warnAndProceed(() => handleAddPress(item));
      return;
    }
    handleAddPress(item);
  };
 
  const handleImagePress = async () => {
    // partslogo is a { uri } object (downloaded company logo, a data URI when
    // it's an SVG), or NINE_PACK_LOGO (or '' before it loads) when there's no
    // company logo — the card shows <NinePackLogo> then, so the viewer opens
    // that logo's file. The viewer renders SVG itself; it's told so via
    // file_type because <Image> can't decode it.
    const fallbackSource = partImage.showRemote ? { uri: partImage.url } : partslogo;
    // if (isNinePackLogo(fallbackSource)) return;
    // let uri = fallbackSource ? Image.resolveAssetSource(fallbackSource)?.uri : null;
    let uri =
      !fallbackSource || isNinePackLogo(fallbackSource)
        ? await getNinePackLogoFileUri()
        : Image.resolveAssetSource(fallbackSource)?.uri;
    if (!uri) return;
    const isSvg = isSvgUrl(uri);
    // Hand the viewer the logo's file rather than an inline data URI, so its
    // download/share action has a real file to copy. getCompanyLogoSource
    // returns an SVG logo as a data URI, and a raster one too if its cache copy
    // couldn't be made; the viewer reports a data URI as "Invalid Image path".
    // if (isSvg && uri.startsWith('data:') && !partImage.showRemote) {
    if (uri.startsWith('data:') && !partImage.showRemote) {
      const logoPath = await getCompanyLogoPath();
      if (logoPath) uri = `file://${logoPath}`;
    }

    const attachment = {
      id: product?.part_number,
      original_file_path: uri,
      file_type: isSvg ? 'image/svg+xml' : 'image/jpeg',
      attachment_name: itemType,
    };
    navigation.navigate('WoListImageScreen', {
      activeObject: attachment,
      workOrderAttachments: [attachment],
      Index: 0,
      handleImageIndex: () => {},
      deleteAttachment: () => {},
      screenName: 'PartsCatalog',
    });
  };

  const handleManualChangeGuarded = (item, text) => {
    const num = Number(text);
    // if (!isReadOnly && stock != null && num > stock) {
    if (crossesStock(num)) {
      warnAndProceed(() => handleManualChange(item, text));
      return;
    }
    handleManualChange(item, text);
  };
 
  return (
    <View style={styles.card}>
      <ShowMessageModal
        messageModalVisible={stockModal.visible}
        showMessage={stockModal.message}
        centerMessage={true}
        multipleActions={true}
        primaryResponseButton="Continue"
        secondaryResponseButton="Cancel"
        primaryButtonIcon={CheckRing}
        secondaryButtonIcon={CloseRoundIcon}
        handleMessageModal={() => { closeModal(); stockModal.onProceed?.(); }}
        closeModal={closeModal}
      />
      <Modal
        animationType="none"
        transparent={true}
        visible={statusModalVisible}
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <Pressable
          style={styles.statusModalBackdrop}
          onPress={() => setStatusModalVisible(false)}
          testID={parts_test_ids.parts_catalog_card_status_backdrop(itemType)}
          // Not accessible: it wraps the menu's own controls, and an accessible
          // container hides its children (and their testIDs) from iOS automation.
          accessible={false}
          accessibilityLabel={parts_test_ids.parts_catalog_card_status_backdrop(itemType)}
        >
          {statusAnchor && (
            <View
              onLayout={onStatusDropdownLayout}
              style={[
                styles.statusDropdownList,
                {
                  position: 'absolute',
                  top: statusAnchor.top,
                  left: statusAnchor.x,
                  minWidth: statusAnchor.width,
                  opacity: statusAnchor.ready ? 1 : 0,
                },
              ]}
            >
              {STATUS_OPTIONS.map((option) => (
                <Pressable
                  key={option}
                  testID={parts_test_ids.parts_catalog_card_status_item(itemType, option)}
                  accessible={true}
                  accessibilityLabel={parts_test_ids.parts_catalog_card_status_item(itemType, option)}
                  style={styles.statusDropdownItem}
                  onPress={() => {
                    onStatusChange?.(option);
                    setStatusModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.statusDropdownItemText,
                      option === status && styles.statusDropdownItemTextSelected,
                    ]}
                  >
                    {option}
                  </Text>
                  {option === status && (
                    <Icon name="checkmark" size={theme.iconSize.xs} color={Colors.blue7} />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Pressable>
      </Modal>
    <Pressable
    testID={testID ?? parts_test_ids.parts_catalog_card}
    accessible={true}
    accessibilityLabel={testID ?? parts_test_ids.parts_catalog_card}
       onPress={onToggleSerialParts}
       disabled={!isCostMethod || disbleToggleSerialParts}
      activeOpacity={0.9}
      style={styles.pressable}
    >
   
 
        {/*  CAMERA ICON TOP RIGHT */}
        {(!readOnly || screenName === 'Invoice' || screenName === 'Registry') && (
          <View style={styles.cameraIconWrapper}>
            {!readOnly && (
              <View style={{ flexDirection: 'row',gap:10,marginTop:3,paddingHorizontal:4,justifyContent:'flex-end' }}>
                {/* Info: the role key and the sponsor's Parts Card switch. */}
                {canViewPartsDetails && layout.show.info && (
                  <Pressable testID={parts_test_ids.parts_info_button} accessible={true} accessibilityLabel={parts_test_ids.parts_info_button} onPress={() => navigateToPartsDetails({ ...product, partslogo })}>
                    <Icon name="information-circle-outline" size={theme.iconSize.px29} color={"#222"} />
                  </Pressable>
                )}
                {product?.cost_method === "4" &&
                  <Pressable testID={parts_test_ids.parts_barcode_button} accessible={true} accessibilityLabel={parts_test_ids.parts_barcode_button} onPress={() => handleBarcodeScan(product)}>
                    <BarCodeIcon
                      width={theme.iconSize.base}
                      height={theme.iconSize.base}
                      style={{ marginTop:3}}
                    />
                  </Pressable>
                }
              </View>
            )}
            {(screenName === 'Invoice' || (screenName === 'Registry' && !canEditRegistryStatus)) && product?.LineStatus && (
              <View style={styles.lineStatusBadge}>
                <Text style={styles.lineStatusText}>{product.LineStatus}</Text>
              </View>
            )}
          </View>
        )}
 
        {/* TOP ROW : IMAGE + DETAILS */}
        <View style={{ flexDirection: 'row' }}>
          {layout.show.image && (
            <Pressable
              testID={parts_test_ids.parts_catalog_card_image}
              accessible={true}
              accessibilityLabel={parts_test_ids.parts_catalog_card_image}
              onPress={handleImagePress}
              style={styles.imageContainer}
            >
              <PartImage
                image={partImage}
                fallbackSource={partslogo}
                style={{ height: 64, width: 64 }}
                logoSize={theme.iconSize.giant}
              />
            </Pressable>
          )}

          <View style={[styles.content, !layout.show.image && styles.contentNoImage]}>
            {renderHeader()}

          {/* Not on the Collect Payment parts cards (screenName "Invoice"). */}
          {description && screenName !== 'Invoice' && (
            <View>
              <Text style={styles.subtitle}>
                Description  : {description}
              </Text>
            </View>
          )}

          <View style={styles.stockRow}>
            <View style={styles.stockContainer}>
              {layout.details.map(renderDetail)}
            </View>
            {readOnly ? (
              <View style={[styles.floatingContainer, styles.readOnlyQtyDeleteRow]}>
                {showDeleteWhenReadOnly && onDeletePress && (
                  <Pressable
                    testID={parts_test_ids.parts_delete}
                    accessible={true}
                    accessibilityLabel={parts_test_ids.parts_delete}
                    onPress={() => onDeletePress(product)}
                    style={styles.readOnlyDeleteButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon name="trash-outline" size={theme.iconSize.sm} color={Colors.black} />
                  </Pressable>
                )}
                <View style={styles.qtyBadge}>
                  <Text style={styles.qtyText}>{value}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.floatingContainer}>
                <CartItemCounter
                  // In flow beside the stock text, not floating over it.
                  containerStyle={styles.counterInFlow}
                  floatingStyle={styles.counterInFlow}
                  handleAddPress={handleAddPressGuarded}
                  handleDecrement={handleDecrement}
                  onDeletePress={onDeletePress}
                  handleIncrement={handleIncrementGuarded}
                  handleManualChange={handleManualChangeGuarded}
                  item={product}
                  value={value}
                  disable={isCostMethod}
                  isWoCompleted={isWoCompleted}
                  editingPartNumber={editingPartNumber}
                  setEditingPartNumber={setEditingPartNumber}
                />
              </View>
            )}
          </View>
        {isCostMethod && product?.data?.length === 0 ? (
      <EmptyListView message={Strings.NO_SERIAL_PARTS_TO_ADD} />
    ) : null}
          </View>
        </View>
 
    </Pressable>
 
      {isCostMethod && isSerialOpen && serialData?.length > 0 && (
        <View style={styles.serialContainer}>
          <View style={styles.serialHeader}>
            <Text style={styles.serialHeaderText}>{renameText('Serial Parts')}</Text>
         
          </View>
          {serialData.map((item, index) => {
            const serialKey = sectionId ?? section?.part_number;
            return (
              <SerialCatalogCard
                key={item.serialNo ?? index}
                serialNo={item?.serialNo}
                isLastItem={index === serialData.length - 1}
                checked={item.matched}
                cost={item?.cost}
                editCost={
                  partSerialChecksApiData?.[serialKey]?.[item?.serialNo]?.cost ??
                  item?.edit_cost ??
                  ""
                }
                defaultEditCost={item?.edit_cost}
                onPress={() => onSerialCheck(item, serialKey, section?.cost_method, section?.description, section?.WhsCode, section)}
                onChangeText={(cost) => onEditCost(cost, item, section)}
                costMethod={section?.cost_method}
                costErrorMsg={partSerialChecksApiData?.[serialKey]?.[item?.serialNo]?.errorMsg}
                isWoCompleted={isWoCompleted}
              />
            );
          })}
        </View>
      )}
    </View>
  );
};
 
// export default memo(PartsCatalogCard, (prev, next) => prev.value === next.value);
export default PartsCatalogCard;
const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 5,
    overflow: 'hidden',
  },
 
  pressable: {
    paddingVertical: scale(6),
  },
 
  serialContainer: {
    borderWidth: 0.5,
    borderColor: '#ccc',
    borderRadius: 8,
    marginHorizontal: 4,
    marginBottom: 10,
    overflow: 'hidden',
  },
  serialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
  },
  serialHeaderText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(13),
    color: Colors.blue7,
  },
  serialHeaderCount: {
    fontFamily: theme.fontFamily.medium,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(12),
    color: Colors.DEFAULTGREEN,
  },
 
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
  // Image hidden by the sponsor's parts card layout: keep text off the edge.
  contentNoImage: {
    paddingLeft: scale(8),
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    width:'70%',
    fontSize:theme.fontSize.sm,
  },
  subtitle: {
    color: '#666',
    fontSize:isTablet() ? responsiveFont(7.5) : responsiveFont(12),
    // fontSize: theme.fontSize.xs,
  },
  stock: {
    color: Colors.DEFAULTGREEN,
    fontFamily: theme.fontFamily.medium,
    // marginTop: 4,
    fontSize:isTablet() ? responsiveFont(7.5) : responsiveFont(16),
  },
  // Stock on the left, quantity controls on the right, laid out side by side
  // (they used to float over the stock text). They wrap onto their own line
  // when a large text size leaves no room for both.
  stockRow: {
    minHeight: 40,
    marginTop: 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 4,
  },
  floatingContainer: {
    marginLeft: 'auto',
    marginRight: 5,
  },
  partWhsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  // Each side shrinks (with an ellipsis) rather than pushing the other off the card.
  partWhsText: {
    flexShrink: 1,
  },
  counterInFlow: {
    flex: 0,
    position: 'relative',
  },
  stockContainer: {
    justifyContent: 'center',
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'flex-start',
    minWidth: 110,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 2,
    gap: 4,
    backgroundColor: Colors.white,
  },
  statusPillActive: {
    backgroundColor: Colors.blue7,
  },
  statusPillText: {
    flexShrink: 1,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(12),
  },
  statusPillTextActive: {
    color: Colors.white,
  },
  statusModalBackdrop: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  statusDropdownList: {
    marginTop: 2,
    minWidth: 110,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  statusDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  statusDropdownItemText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(12),
    color: Colors.black,
  },
  statusDropdownItemTextSelected: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.bold,
  },
  valueText: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    fontSize:isTablet() ? responsiveFont(10) : responsiveFont(16),
  },
  NetPriceView: { flexDirection: 'row', alignItems: 'center'},
  readOnlyQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
    paddingRight: 5,
    gap: 6,
  },
  readOnlyQtyLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray6,
  },
  readOnlyQtyBadge: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    minWidth: 36,
    alignItems: 'center',
  },
  readOnlyQtyText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.px13,
    color: Colors.black3,
  },
  qtyBadge: {
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.white,
  },
  qtyText: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
    fontSize: isTablet() ? responsiveFont(10) : responsiveFont(16),
  },
  readOnlyQtyDeleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  readOnlyDeleteButton: {
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 10,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lineStatusBadge: {
    alignSelf: 'flex-end',
    marginTop: 4,
    marginRight: 4,
    backgroundColor: Colors.blue7,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  lineStatusText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
    fontSize: isTablet() ? responsiveFont(7) : responsiveFont(11),
  },
});