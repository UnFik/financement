const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const CHANGES = 'android:configChanges';

function handleTextSize(manifest) {
  const activity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
  const changes = (activity.$[CHANGES] ?? '').split('|').filter(Boolean);
  activity.$[CHANGES] = [...new Set([...changes, 'fontScale'])].join('|');
  return manifest;
}

const withTextSizeChange = (config) =>
  withAndroidManifest(config, (result) => {
    result.modResults = handleTextSize(result.modResults);
    return result;
  });

module.exports = withTextSizeChange;
