import React from 'react';
import {Text} from 'react-native';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';

const HighlightText = React.memo(({text, highlight, style, highlightStyle}) => {
  if (!highlight || !text) return <Text style={style}>{text}</Text>;
  const escaped = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <Text key={i} style={highlightStyle ?? styles.highlight}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
});

export default HighlightText;
