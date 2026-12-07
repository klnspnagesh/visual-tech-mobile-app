import React, { memo, useEffect, useState } from 'react';
import { View, Text, Pressable, Image, StyleSheet } from 'react-native';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { scale } from '../../utils/Responsive';
import { alignProps, FlexProps, JustifyContentProps } from '../../utils/Values';
import { work_order_test_ids } from '../../utils/AutomationTestId';
import Strings from '../../utils/Strings';
import { SIGNATURE_STAGES, getSignatureSignerName, isStageRequired } from '../../services/WoSignatureService';
import { useWoSignatureEntry, useWoSignatureStore } from '../../store/WoSignatureStore';

const STAGE_TEST_IDS = {
  pre: {
    edit: work_order_test_ids.work_order_details_pre_work_signature_edit,
    thumb: work_order_test_ids.work_order_details_pre_work_signature_thumb,
    signedBy: work_order_test_ids.work_order_details_pre_work_signature_signed_by,
  },
  post: {
    edit: work_order_test_ids.work_order_details_post_work_signature_edit,
    thumb: work_order_test_ids.work_order_details_post_work_signature_thumb,
    signedBy: work_order_test_ids.work_order_details_post_work_signature_signed_by,
  },
};

// Walks the signature's image sources when one fails to load.
const SignatureImage = ({ uris }) => {
  const [uriIndex, setUriIndex] = useState(0);
  useEffect(() => setUriIndex(0), [uris]);
  const uri = uris[uriIndex];
  if (!uri) return null;
  return (
    <Image
      source={{ uri }}
      style={styles.signatureImage}
      resizeMode="contain"
      onError={() => setUriIndex(index => (index + 1 < uris.length ? index + 1 : index))}
    />
  );
};

// The captured pre/post-work signatures of a work order, from WoSignatureStore.
// Tapping one re-opens it in the pad — editable while its stage is still required.
const WoSignatureThumbnails = memo(({ sono, signedByName, isWoCompleted }) => {
  const entry = useWoSignatureEntry(sono);
  const captured = SIGNATURE_STAGES.filter(stage => entry?.signatures?.[stage.key]);
  if (!captured.length) return null;

  const openStage = stageKey => {
    if (isWoCompleted) return;
    useWoSignatureStore.getState().openWoSignature(sono, stageKey);
  };

  return (
    <View style={[
      styles.signaturesRow,
      // A lone column would be centered by space-around; pin it to the start.
      { justifyContent: captured.length > 1 ? JustifyContentProps.SPACEAROUND : JustifyContentProps.FLEXSTART },
    ]}>
      {captured.map(stage => {
        const testIds = STAGE_TEST_IDS[stage.key] || {};
        const canResign = !isWoCompleted && isStageRequired(entry?.settings, stage.key);
        return (
          <View key={stage.key} style={styles.signatureColumn}>
            <View style={styles.signatureLabelRow}>
              {/* Two lines, not one: each column is under half the screen, and
                  at a large text size one line cut the label to "Pre-…". */}
              <Text style={styles.signatureLabel} numberOfLines={2}>
                {stage.label} <Text style={styles.signatureRequired}>*</Text>
              </Text>
              {canResign && (
                <Pressable
                  testID={testIds.edit}
                  accessible={true}
                  accessibilityLabel={testIds.edit}
                  onPress={() => openStage(stage.key)}
                  hitSlop={10}>
                  <EditPencilIcon width={14} height={14} />
                </Pressable>
              )}
            </View>
            <Pressable
              testID={testIds.thumb}
              accessible={true}
              accessibilityLabel={testIds.thumb}
              onPress={() => openStage(stage.key)}
              disabled={isWoCompleted}
              style={styles.signatureThumb}>
              <SignatureImage uris={entry.signatures[stage.key].uris} />
            </Pressable>
            <Text style={styles.signedByText} numberOfLines={2} testID={testIds.signedBy}>
              {Strings.SIGNED_BY} <Text style={styles.signedByValue}>{getSignatureSignerName(entry.signatures[stage.key].attachment) || signedByName || ''}</Text>
            </Text>
          </View>
        );
      })}
    </View>
  );
});

export default WoSignatureThumbnails;

const styles = StyleSheet.create({
  signaturesRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    gap: scale(12),
    marginTop: scale(8),
    marginBottom: scale(4),
    paddingHorizontal: scale(2),
  },
  signatureColumn: {
    width: '46%',
  },
  signatureLabelRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginBottom: scale(4),
  },
  signatureLabel: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.md,
    paddingHorizontal: scale(2),
    flexShrink: 1,
  },
  signatureRequired: {
    color: Colors.requiredRed,
  },
  signatureThumb: {
    height: 60,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.sm,
    backgroundColor: Colors.white,
  },
  signatureImage: {
    width: '100%',
    height: '100%',
  },
  signedByText: {
    marginTop: scale(4),
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.md,
    paddingHorizontal: scale(2),
  },
  signedByValue: {
    fontFamily: theme.fontFamily.regular,
  },
});
