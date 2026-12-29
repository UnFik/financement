const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const SETTING = 'FINANCEMENT_TEST_BUILD';
const FILE = 'network_security_config';

const networkRules = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
  </domain-config>
</network-security-config>
`;

function useNetworkRules(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  application.$['android:networkSecurityConfig'] = `@xml/${FILE}`;
  return manifest;
}

function withLocalServerHttp(config) {
  if (process.env[SETTING] !== '1') return config;
  const withManifest = withAndroidManifest(config, (result) => {
    result.modResults = useNetworkRules(result.modResults);
    return result;
  });
  return withDangerousMod(withManifest, [
    'android',
    async (result) => {
      const folder = join(result.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, `${FILE}.xml`), networkRules);
      return result;
    },
  ]);
}

module.exports = withLocalServerHttp;
