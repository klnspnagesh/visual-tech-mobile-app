/**
 * The tenant body colour app-wide, like web's --bodycolor: installScaling
 * swaps react-native's View, lists, Pressable and Touchables for wrappers
 * that paint white backgrounds with the body colour and tint the ink inside
 * (src/theme/SurfaceTint.js). These pin that every wrapped export still
 * renders - the lists read statics such as ScrollView.Context off the
 * export - and that the install itself is silent.
 */
import React from 'react';
import TestRenderer from 'react-test-renderer';

const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
require('../src/theme/installScaling');
const RN = require('react-native');
const {BodyColorContext} = require('../src/theme/SurfaceTint');

const BODY = '#1F2A44';

const PROPS = {
  FlatList: {data: [1], renderItem: () => null},
  SectionList: {sections: [], renderItem: () => null},
  VirtualizedList: {data: [], getItem: () => null, getItemCount: () => 0, renderItem: () => null},
  TouchableOpacity: {children: <RN.View />},
  TouchableHighlight: {children: <RN.View />},
};

const renderOnBody = element => {
  let tree;
  TestRenderer.act(() => {
    tree = TestRenderer.create(
      <BodyColorContext.Provider value={BODY}>{element}</BodyColorContext.Provider>,
    );
  });
  return tree;
};

describe('the body colour wrappers', () => {
  it('install without warnings', () => {
    expect(warn.mock.calls.map(c => String(c[0]))).toEqual([]);
  });

  it.each([
    'View',
    'ScrollView',
    'FlatList',
    'SectionList',
    'VirtualizedList',
    'Pressable',
    'TouchableOpacity',
    'TouchableHighlight',
    'KeyboardAvoidingView',
    'ImageBackground',
    'TextInput',
  ])('%s still renders', name => {
    const Component = RN[name];
    expect(() =>
      renderOnBody(<Component {...PROPS[name]} style={{backgroundColor: '#fff'}} />),
    ).not.toThrow();
  });

  it('paints a white screen and makes its text and fields read on it', () => {
    const tree = renderOnBody(
      <RN.View testID="screen" style={{backgroundColor: '#fff'}}>
        <RN.Text testID="label" style={{color: '#000'}}>Label</RN.Text>
        <RN.Text testID="link" style={{color: '#1A60A3'}}>Link</RN.Text>
        <RN.TextInput
          testID="field"
          style={{backgroundColor: '#fff', color: '#333'}}
          placeholderTextColor="#999"
        />
        <RN.View style={{backgroundColor: '#E0E0E0'}}>
          <RN.Text testID="chip" style={{color: '#000'}}>Chip</RN.Text>
        </RN.View>
      </RN.View>,
    );
    const last = id => tree.root.findAll(n => n.props.testID === id).pop();
    const flat = id => RN.StyleSheet.flatten(last(id).props.style);

    expect(flat('screen').backgroundColor).toBe(BODY);
    expect(flat('label').color).toBe('#FFFFFF');
    expect(flat('link').color).toBe('#1A60A3');
    expect(flat('field').backgroundColor).toBe(BODY);
    expect(flat('field').color).toBe('#FFFFFF');
    expect(last('field').props.placeholderTextColor).toBe('#FFFFFFCC');
    // A light grey chip keeps its dark label.
    expect(flat('chip').color).toBe('#000');
  });

  // A background change (a dropdown opening, a field disabled, a row
  // selected) must not change the element's tree shape: React would remount
  // everything below it, and a TextInput would lose its focus and text.
  it.each([
    ['white -> pale grey', '#FFFFFF', '#F2F2F2'],
    ['pale grey -> blue', '#F2F2F2', '#1565C0'],
    ['white -> unset', '#FFFFFF', undefined],
  ])('keeps the content mounted when a background changes (%s)', (_, from, to) => {
    let mounts = 0;
    const Child = () => {
      React.useEffect(() => {
        mounts++;
      }, []);
      return <RN.Text>Child</RN.Text>;
    };
    const screen = bg => (
      <BodyColorContext.Provider value={BODY}>
        <RN.View style={{backgroundColor: bg}}>
          <Child />
        </RN.View>
      </BodyColorContext.Provider>
    );
    let tree;
    TestRenderer.act(() => {
      tree = TestRenderer.create(screen(from));
    });
    TestRenderer.act(() => tree.update(screen(to)));
    TestRenderer.act(() => tree.update(screen(from)));
    expect(mounts).toBe(1);
  });

  // The body colour itself turning on or off (a tenant login, a profile
  // colour save, logout) must not remount the app either: Login remounted
  // mid-sign-in lost its loader and ran its mount-time logout.
  it.each(['View', 'Pressable', 'ScrollView', 'FlatList'])(
    'keeps %s content and its state when the body colour turns on and off',
    name => {
      const Component = RN[name];
      let mounts = 0;
      let setLoading;
      const Child = () => {
        const [loading, set] = React.useState(false);
        setLoading = set;
        React.useEffect(() => {
          mounts++;
        }, []);
        return <RN.Text testID="state">{loading ? 'loading' : 'idle'}</RN.Text>;
      };
      const props =
        name === 'FlatList' ? {data: [1], renderItem: () => <Child />, keyExtractor: String} : {};
      const screen = body => (
        <BodyColorContext.Provider value={body}>
          <Component {...props}>{name === 'FlatList' ? null : <Child />}</Component>
        </BodyColorContext.Provider>
      );
      let tree;
      TestRenderer.act(() => {
        tree = TestRenderer.create(screen(null));
      });
      TestRenderer.act(() => setLoading(true));
      TestRenderer.act(() => tree.update(screen(BODY)));
      TestRenderer.act(() => tree.update(screen(null)));

      expect(mounts).toBe(1);
      expect(tree.root.findByProps({testID: 'state'}).props.children).toBe('loading');
    },
  );
});
