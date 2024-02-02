export const SubNavigation = props => {
  console.log(props,'subnavigation')
  props.navigation.navigate(props.to, props.params);
};
export const LogoutNavigation = props => {
  props.navigation.reset({index: 0, routes: [{name: `${props.to}`}]});
};
