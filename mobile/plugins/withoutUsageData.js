const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const LIBRARY = 'com.google.android.datatransport.runtime';
const JOBS = `${LIBRARY}.scheduling.jobscheduling`;

const senders = {
  service: [`${LIBRARY}.backends.TransportBackendDiscovery`, `${JOBS}.JobInfoSchedulerService`],
  receiver: [`${JOBS}.AlarmManagerSchedulerBroadcastReceiver`],
};

function removeSenders(manifest) {
  AndroidConfig.Manifest.ensureToolsAvailable(manifest);
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  for (const [kind, names] of Object.entries(senders)) {
    const others = (application[kind] ?? []).filter(({ $ }) => !names.includes($['android:name']));
    const removals = names.map((name) => ({
      $: { 'android:name': name, 'tools:node': 'remove' },
    }));
    application[kind] = [...others, ...removals];
  }
  return manifest;
}

const withoutUsageData = (config) =>
  withAndroidManifest(config, (result) => {
    result.modResults = removeSenders(result.modResults);
    return result;
  });

module.exports = withoutUsageData;
