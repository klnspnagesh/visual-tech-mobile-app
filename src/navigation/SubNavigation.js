export const SubNavigation = props => {
  props.navigation.navigate(props.to, props.params);
};

export const replaceNavigation = props => {
  props.navigation.replace(props.to, props.params);
}