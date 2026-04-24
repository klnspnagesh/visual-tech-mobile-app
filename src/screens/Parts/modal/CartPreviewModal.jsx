import React, { memo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
} from 'react-native';

import { FontsFamily } from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { scale } from '../../../utils/Responsive';

const CartPreviewModal = ({ visible, onClose }) => {
  const tabData = useTabData();
  const RegistrycartCounter = tabData?.RegistrycartCounter || {};

  const cartData = Object.values(RegistrycartCounter);
  console.log(cartData,'adasdsa', RegistrycartCounter)

  const renderItem = ({ item }) => {
    return (
      <View style={styles.itemContainer}>
        <View style={styles.leftSection}>
          <Text numberOfLines={1} style={styles.partName}>
            Part Number : {item?.part_number || 'No Name'}
          </Text>
          <Text style={styles.partNumber}>
            Description : {item?.description || ''}
          </Text>
          <View style={{
            justifyContent: 'flex-end',
            alignItems: 'flex-end'
          }}>
            <Text style={{ borderWidth: 1, padding: scale(4), borderRadius: scale(4), fontSize: 14, fontFamily: FontsFamily.SOFIAPROMEDIUM }}> Quantity : {item?.count || ''}</Text>
          </View>
        </View>

      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* Overlay click closes modal */}
      <Pressable style={styles.overlay} onPress={onClose}>
        
        {/* Prevent closing when clicking inside modal */}
        <Pressable style={styles.container} onPress={() => {}}>
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Recently Added Parts</Text>
          </View>

          {/* List */}
          <FlatList
            data={cartData}
            keyExtractor={(item, index) => `${item?.itemno}_${index}`}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  No parts added yet
                </Text>
              </View>
            }
          />

          {/* Footer */}
          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>

        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default memo(CartPreviewModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',   // center vertically
    alignItems: 'center',       // center horizontally
  },

  container: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    width: '90%',
    maxHeight: '70%',   // enables scroll inside
  },

  header: {
    marginBottom: 10,
  },

  title: {
    fontSize: 18,
    fontFamily: FontsFamily?.SOFIAPROMEDIUM || 'System',
    color: Colors.black,
  },

  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  leftSection: {
    flex: 1,
    padding:scale(6)
    // paddingRight: 10,
  },

  partName: {
    fontSize: 14,
    color: Colors.black,
  },

  partNumber: {
    fontSize: 12,
    color: 'gray',
    marginTop: 2,
  },

  rightSection: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  qtyText: {
    fontSize: 14,
    fontFamily: FontsFamily?.SOFIAPROMEDIUM || 'System',
    color: Colors.blue7,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    color: Colors.gray || '#888',
  },

  closeButton: {
    marginTop: 15,
    backgroundColor: Colors.blue7,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },

  closeText: {
    color: Colors.white,
    fontFamily: FontsFamily?.SOFIAPROMEDIUM || 'System',
  },
});