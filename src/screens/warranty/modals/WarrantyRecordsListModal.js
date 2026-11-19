import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {ModalPositions, SearchDimensions} from '../../../utils/Values';
import {getSponsorWarrantyErpNames} from '../../../services/WarrantyService';
import EmptyListView from '../../../components/molecules/EmptyListView';
import ModalHeader from '../../../components/molecules/ModalHeader';
import Strings from '../../../utils/Strings';
// import CloseMainIcon from '../../../assets/Images/CloseOverlay.svg';
import Search from '../../workorder/search/Search';
import ClaimNotAllowedModal from './ClaimNotAllowedModal';
import {POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES} from '../utils/WarrantyFields';
import {warranty_records_list_modal_test_ids} from '../../../utils/AutomationTestId';

// Normalizes whatever shape the backend answers with into a flat array of
// warranty name rows. Confirmed envelope: GetSponsorWarrantyErpNames returns
// response.data as a bare array of plain name strings, e.g.
// ["Follett", "Global Warranty", "Hatco", ...]. The other branches guard
// against alternate wrapping if the API changes.
const normalizeWarrantyNames = res => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.payLoad?.entities)) return res.data.payLoad.entities;
  return [];
};

const getWarrantyNameLabel = item =>
  item?.warrantyName ?? item?.erpName ?? item?.name ?? item?.vendor ?? String(item ?? '');

const isPostClaimUnsupported = name => {
  const normalized = String(name || '').trim().toLowerCase();
  return POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES.some(v => normalized.includes(v));
};

const WarrantyRecordsListModal = ({visible, onClose, fontSize, iconSizeValue, onSelectWarranty}) => {
  const {height: windowHeight} = useWindowDimensions();
  const [warrantyNames, setWarrantyNames] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [claimNotAllowedVendor, setClaimNotAllowedVendor] = useState(null);

  const handleSelectWarranty = name => {
    if (isPostClaimUnsupported(name)) {
      setClaimNotAllowedVendor(name);
      return;
    }
    onSelectWarranty?.(name);
  };

  useEffect(() => {
    if (!visible) return;
    const fetchWarrantyNames = async () => {
      setIsLoading(true);
      try {
        const res = await getSponsorWarrantyErpNames();
        setWarrantyNames(normalizeWarrantyNames(res));
      } catch (err) {
        console.error('getSponsorWarrantyErpNames error', err);
        setWarrantyNames([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchWarrantyNames();
  }, [visible]);

  useEffect(() => {
    if (!visible) setSearchText('');
  }, [visible]);

  const filteredWarrantyNames = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return warrantyNames;
    return warrantyNames.filter(item =>
      getWarrantyNameLabel(item).toLowerCase().includes(query),
    );
  }, [warrantyNames, searchText]);

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      visible={visible}
      onRequestClose={onClose}>
      <View style={styles.centeredView}>
        <View style={[styles.modalView, {height: (windowHeight * 60) / 100}]}>
          <ModalHeader
            title="Add Warranty"
            numberOfLines={0}
            onClose={onClose}
            closeTestID={warranty_records_list_modal_test_ids.close_button}
            inset={16}
            radius={12}
            style={styles.modalHeaderBar}
          />
          {/* <View style={styles.headerRow}> */}
          {/*   <Text style={styles.titleText(fontSize)}>Add Warranty</Text> */}
          {/*   <Pressable */}
          {/*     testID={warranty_records_list_modal_test_ids.close_button} */}
          {/*     accessible={true} */}
          {/*     accessibilityLabel={warranty_records_list_modal_test_ids.close_button} */}
          {/*     style={styles.closeButton} */}
          {/*     hitSlop={10} */}
          {/*     onPress={onClose}> */}
          {/*     <CloseMainIcon width={iconSizeValue} height={iconSizeValue} /> */}
          {/*   </Pressable> */}
          {/* </View> */}
          <View style={{width: '100%'}}>
            <Search
              onChangeText={setSearchText}
              placeholder={Strings.SEARCH}
              value={searchText}
              width={'100%'}
              height={SearchDimensions.HEIGHT}
              borderWidth={1}
              borderColor={Colors.gray4}
              elevation={5}
              backgroundColor={Colors.white}
              inputStyle={{
                fontFamily: theme.fontFamily.medium,
                fontSize: theme.fontSize.md,
                height: 42,
                marginTop: 2,
              }}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
            />
          </View>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          ) : (
            <FlatList
              style={styles.listScroll}
              nestedScrollEnabled={true}
              data={filteredWarrantyNames}
              keyExtractor={(_, index) => String(index)}
              renderItem={({item, index}) => (
                <Pressable
                  testID={warranty_records_list_modal_test_ids.warranty_item(index)}
                  accessible={true}
                  accessibilityLabel={warranty_records_list_modal_test_ids.warranty_item(index)}
                  style={styles.rowCard}
                  onPress={() => handleSelectWarranty(getWarrantyNameLabel(item))}>
                  <Text style={styles.rowText(fontSize)}>{getWarrantyNameLabel(item)}</Text>
                </Pressable>
              )}
              ListEmptyComponent={<EmptyListView message={Strings.WARRANTY_LIST_NOT_FOUND} />}
            />
          )}
        </View>
      </View>
      <ClaimNotAllowedModal
        visible={!!claimNotAllowedVendor}
        vendorName={claimNotAllowedVendor}
        onClose={() => setClaimNotAllowedVendor(null)}
      />
    </Modal>
  );
};

export default WarrantyRecordsListModal;

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalView: {
    width: '90%',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modal padding (16) so the red bar runs edge to edge.
    marginTop: -16,
    marginHorizontal: -16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  // Shrinks (wraps) at large text so the close icon keeps its place.
  titleText: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    flexShrink: 1,
  }),
  closeButton: {
    flexShrink: 0,
    marginLeft: 8,
  },
  // Keeps the old header's gap above the search field.
  modalHeaderBar: {
    marginBottom: 10,
  },
  listScroll: {
    flex: 1,
    marginTop: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  rowCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: Colors.white,
  },
  rowText: fontSize => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black2,
  }),
});
