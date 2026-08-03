export default {
  packagerConfig: {
    asar: true,
    name: 'Vrind',
    executableName: 'Vrind',
  },
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'vrind',
        setupExe: 'Vrind-Setup.exe',
      },
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-vite',
      config: {
        concurrent: false,
        build: [
          {
            entry: 'src/main/main.ts',
            config: 'vite.main.config.ts',
          },
          {
            entry: 'src/preload/preload.ts',
            config: 'vite.preload.config.ts',
          },
        ],
        renderer: [
          {
            name: 'main_window',
            config: 'vite.renderer.config.ts',
          },
        ],
      },
    },
  ],
}
