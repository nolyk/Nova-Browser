const { createWindowsInstaller } = require('electron-winstaller');
const path = require('path');

async function main() {
  console.log('Creating Windows installer...');
  
  try {
    await createWindowsInstaller({
      appDirectory: path.resolve(__dirname, '..', 'release', 'NovaBrowser-win32-x64'),
      outputDirectory: path.resolve(__dirname, '..', 'release', 'installer'),
      authors: 'nolyk',
      exe: 'NovaBrowser.exe',
      title: 'NovaBrowser',
      name: 'NovaBrowser',
      description: 'A modern, fully-featured desktop web browser',
      version: '1.0.0',
      setupExe: 'NovaBrowser-1.0.0-Setup.exe',
      noMsi: true,
    });

    console.log('Installer created successfully!');
    console.log('Output: release/installer/NovaBrowser-1.0.0-Setup.exe');
  } catch (err) {
    console.error('Failed to create installer:', err);
    process.exit(1);
  }
}

main();
