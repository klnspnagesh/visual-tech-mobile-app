export const SubNavigation = props => {
  if (props.push && typeof props.navigation.push === 'function') {
    props.navigation.push(props.to, props.params);
    return;
  }
  props.navigation.navigate(props.to, props.params);
};

export const replaceNavigation = props => {
  props.navigation.replace(props.to, props.params);
}