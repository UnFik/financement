const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const SETTING = 'FINANCEMENT_TEST_BUILD';
const FILE = 'network_security_config';
const DEVELOPMENT = ['debug', 'debugOptimized'];

const localServer = `  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
  </domain-config>
`;

const networkRules = (isHttpPermitted, exceptions = '') => `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="${isHttpPermitted}" />
${exceptions}</network-security-config>
`;

function useNetworkRules(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  application.$['android:networkSecurityConfig'] = `@xml/${FILE}`;
  return manifest;
}

async function writeRules(root, sourceSet, rules) {
  const folder = join(root, 'app/src', sourceSet, 'res/xml');
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, `${FILE}.xml`), rules);
}

function withLocalServerHttp(config) {
  const exceptions = process.env[SETTING] === '1' ? localServer : '';
  const withManifest = withAndroidManifest(config, (result) => {
    result.modResults = useNetworkRules(result.modResults);
    return result;
  });
  return withDangerousMod(withManifest, [
    'android',
    async (result) => {
      const root = result.modRequest.platformProjectRoot;
      await writeRules(root, 'main', networkRules(false, exceptions));
      for (const sourceSet of DEVELOPMENT) await writeRules(root, sourceSet, networkRules(true));
      return result;
    },
  ]);
}

module.exports = withLocalServerHttp;
