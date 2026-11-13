import AsyncStorage from "@react-native-async-storage/async-storage";

const ENV = {
  dev: {
    ninePackUrl: 'https://vt-api-dev.whiteocean-bada6c42.eastus.azurecontainerapps.io',
    middleWareUrl:
      'https://vt-middleware-dev.whiteocean-bada6c42.eastus.azurecontainerapps.io/api',
    shareUrl: 'https://thankful-field-07bf45b0f.4.azurestaticapps.net/',
    surveyUrl: 'https://visual-tech-survey.whiteocean-bada6c42.eastus.azurecontainerapps.io',
  },
  staging: {
    ninePackUrl: 'https://vtapi.jollyriver-ac70a079.eastus.azurecontainerapps.io',
    middleWareUrl:
      'https://vt-middleware.jollyriver-ac70a079.eastus.azurecontainerapps.io/api',
    shareUrl: 'https://icy-bush-07c557d0f.4.azurestaticapps.net/',
    surveyUrl: '',
  },
  production: {
    ninePackUrl:
      'https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net',
    middleWareUrl: 'https://visual-tech-middleware.happydesert-98590f98.eastus.azurecontainerapps.io/api',
    shareUrl: 'https://www.9packvt.com/',
    surveyUrl: '',
  },
};

export const jiraURL = {
urlMethod:'https://9packsoftware.atlassian.net'
};

export const secretKeys = {

 secretPin : '1234' //share
};

export const mapsNavigation = {
  locationUrl: `https://www.google.com/maps/dir/?api=1&destination=`,

  ios: {
    googleMaps: `comgooglemaps://?daddr=`,      
    appleMaps: `http://maps.apple.com/?daddr=`,  
  },

  android: {
    geoApp: `geo:0,0?q=`,                        
    webFallback: `https://www.google.com/maps/dir/?api=1&destination=`, 
  },
};
// const getEnvVar = () => {
//     if (process.env.MY_ENV === 'dev') {
//     return ENV.dev;
//   } else if (process.env.MY_ENV === 'staging') {
//     return ENV.dev;
//   } else {
//     return ENV.dev;
//   }
// };

// export default getEnvVar();

let currentMode = 'production'; // default

export const initEnvironment = async () => {
   const mode = await AsyncStorage.getItem('APP_MODE');
  currentMode = mode || 'production';
};

export const setEnvironmentMode = async (mode) => {
  await AsyncStorage.setItem('APP_MODE', mode);
  currentMode = mode;
};

const Environment = {
  get ninePackUrl() {
    return ENV[currentMode].ninePackUrl;
  },
  get middleWareUrl() {
    return ENV[currentMode].middleWareUrl;
  },
  get shareUrl() {
    return ENV[currentMode].shareUrl;
  },
  get surveyUrl() {
    return ENV[currentMode].surveyUrl;
  },
  // Active environment name (dev/staging/production) — recorded on alias pushes.
  get mode() {
    return currentMode;
  },
};

export default Environment;