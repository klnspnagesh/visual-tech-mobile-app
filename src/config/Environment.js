const ENV = {
    dev: {
      DEV_NINEPACK_URL: 'https://vtapi-dev.azurewebsites.net',
      DEV_AZUREMIDDLEWARENINEPACK_URL:
        'https://vtmiddleware-dev-axa7bdhfc6ajaeb7.canadacentral-01.azurewebsites.net/api',
      AZURE_SHAREURL: 'https://thankful-field-07bf45b0f.4.azurestaticapps.net/',
    },
    staging: {
      DEV_NINEPACK_URL: 'https://vtapi-qa.azurewebsites.net',
      DEV_AZUREMIDDLEWARENINEPACK_URL:
        'https://vtmiddleware-qa-cnendvccggcbfah7.canadacentral-01.azurewebsites.net/api',
      AZURE_SHAREURL: 'https://icy-bush-07c557d0f.4.azurestaticapps.net/',
    },
    production: {
      DEV_NINEPACK_URL:
        'https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net',
      DEV_AZUREMIDDLEWARENINEPACK_URL:
        'https://vt-script-middleware.azurewebsites.net/api',
      AZURE_SHAREURL:
        'https://green-beach-0a2e8a30f.4.azurestaticapps.net/',
    },
  };

  const getEnvVar = () => {
    if (process.env.MY_ENV === 'production') {
      return ENV.production;
    }else if(process.env.MY_ENV === 'staging'){
      return ENV.staging;
    }else{
      return ENV.dev;
    }
  };
  export default getEnvVar();
