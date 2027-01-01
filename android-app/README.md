# Eksena para sa Android

Ang buong Eksena (`../video-editor`) sa loob ng isang APK. Ang mga page, script, larawan at font ay galing sa app mismo; ang AI, mga account at auto-post lang ang galing sa server.

- `tools/site.mjs` – inilalagay ang mga file ng `../video-editor` sa app, kasama ang mga font
- `bridge.js` – unang script ng bawat page sa app: pag-save sa Gallery, share, copy, pagpigil sa pagtulog ng screen, mga file na ibinahagi ng ibang app
- `Site.java` – sumasagot sa mga page mula sa app; `Files.java` – mga file papunta sa Gallery o ibang app; `MainActivity.java` – ang screen, mga pahintot, pagpili ng file, at sign-in
- Google at Facebook: bumubukas sa tab ng browser at bumabalik sa app dahil sa `../video-editor/.well-known/assetlinks.json`

Pagbuo: `ANDROID_HOME=… gradle assembleRelease`. Kailangan ang `key.properties` (`file`, `password`, `alias`). **Huwag kailanman ilagay sa repository ang susi**; kung mawala ito, hindi na maa-update ang naka-install na app. Taasan ang `versionCode` sa bawat labas.
