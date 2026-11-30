import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import {useRenamedText} from '../../../Hooks/usePageNames';

const Row = ({label, value}) => {
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  if (value === null || value === undefined || value === '') return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{rt(label)}</Text>
      <Text style={styles.rowValue}>{String(value)}</Text>
    </View>
  );
};

const SectionHeader = ({title}) => (
  <Text style={styles.sectionTitle}>{title}</Text>
);

const getInitials = (firstName, lastName) => {
  const f = (firstName ?? '').trim();
  const l = (lastName ?? '').trim();
  if (!f && !l) return '?';
  return `${f[0] ?? ''}${l[0] ?? ''}`.toUpperCase();
};

const GlobalSearchContactModal = ({visible, onClose, loading, contactData}) => {
  const fullName = contactData
    ? `${contactData.first_name ?? ''} ${contactData.last_name ?? ''}`.trim()
    : '';

  const isActive =
    contactData?.active === '1' || contactData?.active === 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <View style={styles.card}>
          {/* Header */}
          <ModalHeader
            title="Contact Details"
            onClose={onClose}
            closeTestID={global_search_test_ids.global_search_contact_modal_close}
            inset={{top: 18, horizontal: 16}}
            radius={16}
            style={styles.modalHeaderBar}
          />

          {loading ? (
            <ActivityIndicator
              style={styles.loader}
              size="large"
              color={Colors.blue7}
            />
          ) : contactData ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.body}>

              {/* Avatar + badge */}
              <View style={styles.avatarWrap}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText} allowFontScaling={false}>
                    {getInitials(contactData.first_name, contactData.last_name)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    {backgroundColor: isActive ? '#E6F4EA' : '#FDECEA'},
                  ]}>
                  <Text
                    style={[
                      styles.badgeText,
                      {color: isActive ? '#2E7D32' : '#C62828'},
                    ]}>
                    {isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              {!!fullName && <Text style={styles.name}>{fullName}</Text>}

              <View style={styles.divider} />

              {/* Basic Info */}
              <SectionHeader title="Basic Info" />
              <Row label="First Name" value={contactData.first_name} />
              <Row label="Last Name" value={contactData.last_name} />
              <Row label="Email" value={contactData.email} />
              <Row label="Phone" value={contactData.telephone} />
              <Row label="Phone 2" value={contactData.telephone_2} />
              <Row label="Note" value={contactData.note} />

              {/* IDs */}
              <Row label="Contact ID" value={contactData.contact_id} />
              <Row label="Customer ID" value={contactData.customer_id} />
              <Row label="Sponsor ID" value={contactData.sponsor_id} />
              <Row label="Interface No" value={contactData.interface_number} />
              <Row label="UUID" value={contactData.uuid_id} />
              <Row label="Transaction ID" value={contactData.transaction_id} />

              {/* Audit */}

            </ScrollView>
          ) : null}

          <DynamicButton
            testID={global_search_test_ids.global_search_contact_modal_close_button}
            title="Close"
            Icon={CloseMainIcon}
            onPress={onClose}
            style={styles.closeBtn}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    paddingVertical: 18,
    paddingHorizontal: 16,
    elevation: 12,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  modalHeaderBar: {
    marginBottom: 12,
  },
  headerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  },
  loader: {
    marginVertical: 40,
  },
  body: {
    paddingBottom: 8,
  },
  avatarWrap: {
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    color: Colors.black,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
  },
  name: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
    textAlign: 'center',
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray5,
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xs,
    color: Colors.blue7,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  rowLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.gray3,
    minWidth: 110,
  },
  rowValue: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 160,
  },
  closeBtn: {
    marginTop: 16,
    width: '50%',
    alignSelf: 'center',
  },
});

export default GlobalSearchContactModal;
