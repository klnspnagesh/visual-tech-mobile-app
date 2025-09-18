const ENV = {
  dev: {
    ninePackUrl: 'https://vtapi-dev.azurewebsites.net',
    middleWareUrl:
      'https://vtmiddleware-dev-axa7bdhfc6ajaeb7.canadacentral-01.azurewebsites.net/api',
    shareUrl: 'https://thankful-field-07bf45b0f.4.azurestaticapps.net/',
  },
  staging: {
    ninePackUrl: 'https://vtapi-qa.azurewebsites.net',
    middleWareUrl:
      'https://vt-middleware-release-c7hcffg4f2a6cqhf.canadacentral-01.azurewebsites.net/api',
    shareUrl: 'https://icy-bush-07c557d0f.4.azurestaticapps.net/',
  },
  production: {
    ninePackUrl:
      'https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net',
    middleWareUrl: 'https://vt-script-middleware.azurewebsites.net/api',
    shareUrl: 'https://9packvt.com/',
  },
};

export const secretKeys = {
 aiKey:"AIzaSyA_sVYR4A8Ffzqu1smTtA1YeCtrzNEVrqM",
 secretPin : '1234' //share
};

const getEnvVar = () => {
  if (process.env.MY_ENV === 'production') {
    return ENV.production;
  } else if (process.env.MY_ENV === 'staging') {
    return ENV.production;
  } else {
    return ENV.production;
  }
};

export default getEnvVar();
