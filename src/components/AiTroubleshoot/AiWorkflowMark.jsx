// How a workflow the AI assistant generated is shown wherever workflows are
// listed (the Workflows tab, Add Workflow's search and its selected list): its
// name without the "AI:" its label carries, followed by the AI mark.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import { theme } from '../../theme';

// The server keeps this at the start of an AI workflow's label (and of the
// workflow it is saved as), including after a rename.
const AI_LABEL = /^\s*AI:\s*/;

// The name to show for an AI workflow's label, or null when it is not one.
export const aiWorkflowName = label => {
  const text = String(label ?? '');
  return AI_LABEL.test(text) ? text.replace(AI_LABEL, '') : null;
};

// The AI mark, sized to sit after a name or a small count. Inside a <Text> it
// flows with the words; `inline` nudges it onto the text's baseline there.
const AiWorkflowMark = ({ inline = false, style, testID }) => (
  <View
    testID={testID}
    accessible={!!testID}
    accessibilityLabel={testID}
    style={[inline ? styles.inline : styles.mark, style]}
  >
    <MoleculeIcon width={theme.iconSize.px14} height={theme.iconSize.px14} />
  </View>
);

export default AiWorkflowMark;

const styles = StyleSheet.create({
  mark: {
    alignSelf: 'center',
  },
  inline: {
    paddingLeft: 6,
    transform: [{ translateY: 2 }],
  },
});
