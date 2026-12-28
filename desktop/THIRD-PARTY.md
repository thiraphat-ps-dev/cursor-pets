# Third-party software in the desktop app

- **Electron** (MIT) and Chromium: their notices ship with the app, in `LICENSE.electron.txt` and `LICENSES.chromium.html` where the platform package has them, and at https://github.com/electron/electron.
- **uiohook-napi 1.5.5** (MIT, Copyright (c) 2020 Alexander Drozdov): https://github.com/SnosMe/uiohook-napi
- **koffi 3.5.1** (MIT, Copyright (c) Niels Martignène): https://koffi.dev. Used on Windows only, to ask the system whether something is full screen.
- **libuiohook** (LGPL-3.0-or-later, Copyright (C) 2006-2023 Alexander Barker), built into uiohook-napi: https://github.com/kwhat/libuiohook. Its source is in the `uiohook-napi` npm package under `libuiohook/`. The licence texts are in `licenses/`. The library is a separate file, `app.asar.unpacked/node_modules/uiohook-napi/prebuilds/*/*.node`, so you can replace it with your own build.
