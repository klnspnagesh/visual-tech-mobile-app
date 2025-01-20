export const SubNavigation = props => {
  props.navigation.navigate(props.to, props.params);
};
// export const LogoutNavigation = props => {
//   props.navigation.reset({index: 0, routes: [{name: `${props.to}`}]});
// };

export const LogoutNavigation = props => {
  props.navigation.reset({
    index: 0,
    routes: [{name: `${props.to}`, params: props.params}],
  });
};
