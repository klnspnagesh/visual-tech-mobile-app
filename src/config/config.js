const ENV = {
  dev: {
    DEV_NINEPACK_URL: 'https://vtapi-dev.azurewebsites.net',
    DEV_AZUREMIDDLEWARENINEPACK_URL:
      'https://vtmiddleware-dev-axa7bdhfc6ajaeb7.canadacentral-01.azurewebsites.net/api',
    AZURE_SHAREURL: 'https://thankful-field-07bf45b0f.4.azurestaticapps.net/',
    // 'https://ambitious-mushroom-06bb6a80f.5.azurestaticapps.net/',
  },
  live: {
    DEV_NINEPACK_URL:
      'https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net',
    DEV_AZUREMIDDLEWARENINEPACK_URL:
      'https://vt-script-middleware.azurewebsites.net/api',
    AZURE_SHAREURL:
      'https://ambitious-mushroom-06bb6a80f.5.azurestaticapps.net/',
  },
};

const getConfig = () => {
  if (process.env.NODE_ENV === 'production') {
    return ENV.live;
  }
  return ENV.live;
};

export default getConfig();
