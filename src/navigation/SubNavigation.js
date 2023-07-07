export const SubNavigation = (props) =>{
    props.navigation.navigate(props.to, props);
};
export const LogoutNavigation = (props) =>{
    props.navigation.reset({index: 0, routes: [{name: `${props.to}`}]});
};


