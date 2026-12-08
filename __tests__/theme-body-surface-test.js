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

describe('soft layers (app-wide)', () => {
  const {ThemeSurfaceRoot} = require('../src/theme/BodySurface');
  const {useThemeColorStore} = require('../src/store/themeColorStore');
  const PRIMARY = '#1A60A3';

  const setSwitches = (softBody, softLayers) => {
    TestRenderer.act(() => {
      useThemeColorStore.getState().setThemeSources({user: {color_primary: PRIMARY}});
      useThemeColorStore.getState().setSoftBody(softBody);
      useThemeColorStore.getState().setSoftLayers(softLayers);
    });
    return useThemeColorStore.getState().palette;
  };

  const renderApp = element => {
    let tree;
    TestRenderer.act(() => {
      tree = TestRenderer.create(<ThemeSurfaceRoot>{element}</ThemeSurfaceRoot>);
    });
    const last = id => tree.root.findAll(n => n.props.testID === id).pop();
    return id => RN.StyleSheet.flatten(last(id).props.style);
  };

  const screen = (
    <RN.View testID="screen" style={{flex: 1, backgroundColor: '#fff'}}>
      <RN.View testID="row" style={{backgroundColor: '#fff'}} />
      <RN.View testID="card" style={{backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#CCCCCC'}}>
        <RN.View testID="inCard" style={{backgroundColor: '#fff'}} />
        <RN.View testID="status" style={{borderWidth: 1, borderColor: '#E53935'}} />
        <RN.Text testID="date" style={{color: '#888888'}}>12/03/2026</RN.Text>
        <RN.Text testID="name" style={{color: '#000000'}}>Name</RN.Text>
      </RN.View>
      <RN.View testID="menu" style={{backgroundColor: '#fff', position: 'absolute'}} />
      <RN.Modal visible={true}>
        <RN.View testID="dialogPage" style={{flex: 1, backgroundColor: '#fff'}} />
      </RN.Modal>
    </RN.View>
  );

  afterAll(() => {
    TestRenderer.act(() => {
      useThemeColorStore.getState().setSoftLayers(false);
      useThemeColorStore.getState().setSoftBody(false);
      useThemeColorStore.getState().clearThemeColors();
    });
  });

  it('only applies on top of Soft primary', () => {
    expect(setSwitches(false, true).soft).toBe(false);
    expect(setSwitches(true, false).soft).toBe(false);
    expect(setSwitches(true, true).soft).toBe(true);
  });

  it('paints the screen gradient, card layers, outlines and quieter text when on', () => {
    const palette = setSwitches(true, true);
    const flat = renderApp(screen);
    // The first full-screen view: the body with the gradient behind it.
    expect(flat('screen').backgroundColor).toBe(palette.body);
    expect(flat('screen').experimental_backgroundImage).toBe(palette.gradientImage);
    // A plain row under it lets the gradient through.
    expect(flat('row').backgroundColor).toBe('transparent');
    // A rounded / bordered one is a card layer with the soft outline.
    expect(flat('card').backgroundColor).toBe(palette.surface1);
    expect(flat('card').borderColor).toBe(palette.outline);
    // Plain white inside the card shows the card.
    expect(flat('inCard').backgroundColor).toBe('transparent');
    // A coloured border means something: it keeps its colour.
    expect(flat('status').borderColor).toBe('#E53935');
    // Grey text keeps a quieter tier; black text takes the full colour.
    expect(flat('date').color).not.toBe('#FFFFFF');
    expect(flat('date').color).not.toBe('#888888');
    expect(flat('name').color).toBe('#FFFFFF');
    // Floating things stay solid so they still hide what is under them.
    expect(flat('menu').backgroundColor).toBe(palette.body);
    // A dialog starts again with its own gradient page, not see-through.
    expect(flat('dialogPage').experimental_backgroundImage).toBe(palette.gradientImage);
  });

  it('leaves everything as it was when off', () => {
    const palette = setSwitches(true, false);
    const flat = renderApp(screen);
    expect(palette.surface1).toBeNull();
    expect(flat('screen').backgroundColor).toBe(palette.body);
    expect(flat('screen').experimental_backgroundImage).toBeUndefined();
    expect(flat('row').backgroundColor).toBe(palette.body);
    expect(flat('card').backgroundColor).toBe(palette.body);
    expect(flat('card').borderColor).toBe('#CCCCCC');
    expect(flat('date').color).toBe('#FFFFFF');
  });
});
