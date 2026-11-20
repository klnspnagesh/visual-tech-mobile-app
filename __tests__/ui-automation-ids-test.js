/**
 * Automation ids (testID / accessibilityLabel) are the contract with the
 * visual-tech-appium suite. These tests pin two ways they silently went
 * missing:
 *  - a component referenced `<area>_test_ids.<key>` for a key that was never
 *    added to AutomationTestId.js, so the control got testID={undefined};
 *  - CustomText dropped the testID / accessible / accessibilityLabel props it
 *    was given, so the work-order card's text fields had no id at all.
 */
import fs from 'fs';
import path from 'path';
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import * as testIds from '../src/utils/AutomationTestId';
import CustomText from '../src/components/atoms/CustomText';

const SRC = path.join(__dirname, '..', 'src');

const sourceFiles = dir =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(full);
    }
    return /\.(js|jsx)$/.test(entry.name) ? [full] : [];
  });

describe('AutomationTestId references', () => {
  it('every <area>_test_ids.<key> used under src/ is defined', () => {
    const missing = [];
    for (const file of sourceFiles(SRC)) {
      const text = fs.readFileSync(file, 'utf8');
      for (const [, group, key] of text.matchAll(
        /\b([a-z_]+_test_ids)\.([A-Za-z_][A-Za-z0-9_]*)/g,
      )) {
        // Only the exported id groups; a local object that happens to end in
        // _test_ids is not part of the contract.
        if (group in testIds && testIds[group][key] === undefined) {
          missing.push(`${path.relative(SRC, file)}: ${group}.${key}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('CustomText', () => {
  it('passes testID, accessible and accessibilityLabel to its Text', () => {
    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <CustomText
          testID="work_order_card_description"
          accessible={true}
          accessibilityLabel="work_order_card_description"
          text="Replace the fan motor"
        />,
      );
    });
    const text = tree.root.findByType(Text);
    expect(text.props.testID).toBe('work_order_card_description');
    expect(text.props.accessible).toBe(true);
    expect(text.props.accessibilityLabel).toBe('work_order_card_description');
  });

  it('adds no automation props when none are given', () => {
    let tree;
    act(() => {
      tree = ReactTestRenderer.create(<CustomText text="Plain label" />);
    });
    const text = tree.root.findByType(Text);
    expect(text.props.testID).toBeUndefined();
    expect(text.props.accessibilityLabel).toBeUndefined();
  });
});
