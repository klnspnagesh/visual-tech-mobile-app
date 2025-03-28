const ENV = {
  dev: {
    ninePackUrl: 'https://vtapi-dev.azurewebsites.net',
    middleWareUrl:
      'https://vtmiddleware-dev-axa7bdhfc6ajaeb7.canadacentral-01.azurewebsites.net/api',
    shareUrl: 'https://thankful-field-07bf45b0f.4.azurestaticapps.net/',
  },
  live: {
    ninePackUrl:
      'https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net',
    middleWareUrl: 'https://vt-script-middleware.azurewebsites.net/api',
    shareUrl: 'https://green-beach-0a2e8a30f.4.azurestaticapps.net/',
  },
};

const getConfig = () => {
  if (process.env.NODE_ENV === 'production') {
    return ENV.live;
  }
  return ENV.live;
};

export default getConfig();
