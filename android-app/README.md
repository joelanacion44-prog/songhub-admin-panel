# Eksena para sa Android

Ang buong Eksena (`../video-editor`) sa loob ng isang APK. Ang mga page, script, larawan at font ay galing sa app mismo; ang AI, mga account at auto-post lang ang galing sa server.

- `tools/site.mjs` – inilalagay ang mga file ng `../video-editor` sa app, kasama ang mga font
- `bridge.js` – unang script ng bawat page sa app: pag-save sa Gallery, share, copy, pagpigil sa pagtulog ng screen, mga file na ibinahagi ng ibang app
- `Site.java` – sumasagot sa mga page mula sa app; `Files.java` – mga file papunta sa Gallery o ibang app; `MainActivity.java` – ang screen, mga pahintot, pagpili ng file, at sign-in
- **Native na screen** (`Shell.java`): Home na may Jarvis (`JarvisView.java`), Mga video (`Videos.java`, `Player.java`) at Lahat ng gamit; nasa ibabaw ng mga page, na tuloy lang sa ilalim
- **AI chat** (`ChatPage.java`, `Chats.java`, `Server.java`): native; walang internet, sumasagot ang `Offline.java` (mga handang kuwento at pattern, hindi AI) at naghihintay ang tanong; ipinapasa ito ng `AskJob.java` sa AI pagbalik ng internet kahit sarado ang app. `Net.java` ang nakakaalam kung online
- **Text to speech** (`Voice.java`, `VoicePage.java`): ang boses ng phone mismo, sa chat, sa sariling screen at sa narrator ng Nodes
- `WorkService.java` at `StageView.java` – tuloy ang paggawa ng video kahit nasa ibang app, may notification kung nasaan na
- Ang mga test (`gradle testDebugUnitTest`) ay gumuguhit ng mga native na screen sa `app/build/screens`
- Google at Facebook: bumubukas sa tab ng browser at bumabalik sa app dahil sa `../video-editor/.well-known/assetlinks.json`

Pagbuo: `ANDROID_HOME=… gradle assembleRelease`. Kailangan ang `key.properties` (`file`, `password`, `alias`). **Huwag kailanman ilagay sa repository ang susi**; kung mawala ito, hindi na maa-update ang naka-install na app. Taasan ang `versionCode` sa bawat labas.

The recorder (`CamPage`, `Lens`, `Prompter`) is native too: CameraX writes straight to the Gallery, and the takes go to the Live editor or the Editor over `app-hand.html`. `SplashView` is the moving opening.

Every tool has a native screen of its own (`Room`, with its picture in `Art`). Its lists come from the site itself: `tools/site.mjs` writes `screens.json` out of the recipes, bots, cursors and skills, and `bridge.js` tells the projects. `art/skills.webp` holds the samples of the 180 skills, in the order of `skills.js`.
