/**
 * ModalHeader's string title at a large text size: a one-line title (the
 * default) shrinks to fit instead of being cut with an ellipsis, and a caller
 * that asks for wrapping (numberOfLines 0 or 2+) keeps wrapping, unshrunk.
 */
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import ModalHeader from '../src/components/molecules/ModalHeader';

const renderTitle = props => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <ModalHeader
        title="Add Memory Board Note"
        titleTestID="modal_title"
        onClose={() => {}}
        closeTestID="modal_close"
        {...props}
      />,
    );
  });
  return tree.root.find(
    node => node.type === Text && node.props.testID === 'modal_title',
  );
};

describe('ModalHeader title', () => {
  it('shrinks a one-line title to fit by default', () => {
    const title = renderTitle();
    expect(title.props.numberOfLines).toBe(1);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    expect(title.props.minimumFontScale).toBe(0.5);
  });

  it.each([0, 2])('lets a numberOfLines={%i} title wrap without shrinking', lines => {
    const title = renderTitle({numberOfLines: lines});
    expect(title.props.numberOfLines).toBe(lines);
    expect(title.props.adjustsFontSizeToFit).toBe(false);
    expect(title.props.minimumFontScale).toBeUndefined();
  });

  it('leaves a title passed as an element as it is', () => {
    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <ModalHeader
          title={
            <Text testID="custom_title" numberOfLines={2}>
              Labor Catalog Filters
            </Text>
          }
          onClose={() => {}}
        />,
      );
    });
    const title = tree.root.find(
      node => node.type === Text && node.props.testID === 'custom_title',
    );
    expect(title.props.numberOfLines).toBe(2);
    expect(title.props.adjustsFontSizeToFit).toBeUndefined();
  });
});
