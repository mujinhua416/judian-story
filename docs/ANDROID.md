# 安卓手机版（APK）说明

除了 PWA，本项目还提供了一个**可直接安装的 Android 应用**，把故事、课程、场景、立绘与界面全部装进手机，不需要再依赖电脑上的预览服务。

## 安装包

- 文件：`release/judian-story-v1.0.1.apk`（约 1.52 MB；v1.0.1，versionCode 10001）
- 应用名：句点物语　·　包名：`com.judian.story`
- 最低 Android 7.0（API 24），targetSdk 34，竖屏
- 签名：仓库内 `android/keystore/judian-sideload.keystore` 的**自签名 sideload 密钥**（storepass / keypass 都是 `judian2026`），仅用于本地安装测试；正式上架应用商店前请替换为自己的密钥
- v1.0.0 已安装并真机验证于 `vivo V2403A`（Android 17）；v1.0.1 构建完成后手机已断开连接，尚未做真机覆盖安装复测，请从 Release 下载安装（覆盖安装保留数据）：

```powershell
adb install -r release/judian-story-v1.0.1.apk
```

或把 APK 发到手机（微信/QQ/数据线均可），在手机上点开并允许「安装未知来源应用」。首次启动无需登录，学习进度存在应用自己的本地存储里。

## 这个 APK 里有什么

- 一个纯原生 Android 壳（`android/java/com/judian/story/MainActivity.java`），没有用 Capacitor / React Native / Gradle 插件
- 把 `dist/` 的全部静态资源放进 APK 的 `assets/www/`（故事、课程、题库、8 张场景、11 张立绘/头像、字体、酒馆与声线工坊页面）
- v1.0.1 正式版：在酒馆、RVC × IndexTTS 声线工坊、自定义立绘上传之上，新增**主题工坊**（4 个预设 + 自定义配色）、悬浮简约底部导航、滑动指示块与点击/切页动效、**爱发电赞助入口**（设置页 / 档案页）；修复答题快进时的滚动抢跑、波纹引发的点击丢失、档案页旧版本号，以及 Windows aapt2 资源路径 404
- v0.3.0 加入：自定义立绘上传（WebView 文件选择器）、句点酒馆（自定义角色 + AI 聊天 / 预置桌边闲话）、RVC × IndexTTS 声线工坊
- 应用启动时在 `127.0.0.1:41731` 启动一个仅监听本机回环地址的微型 HTTP 服务，用 WebView 打开打包资源（固定端口是为了让 `localStorage` 等应用数据跨启动保留；若端口被占用会顺延到 41732–41745）
- Android 壳**不使用 Service Worker**（资源已在本机，离线天然可用）；启动时会清理旧版残留的 SW / CacheStorage，避免跨版本缓存污染。请求入口带 `?appv=<时间戳>`，`index.html` 以 `Cache-Control: no-store` 返回
- v1.0.1 新增 WebView 文件选择器：`onShowFileChooser` → 系统 `ACTION_GET_CONTENT` 选图 → `onActivityResult` 回传 URI，供人物工坊上传自定义立绘
- 原生 TTS：WebView 没有 `speechSynthesis`，所以通过 `JudianNative.speak` → Android `TextToSpeech` 实现角色朗读与听力示范；启用声线工坊后，角色朗读会先走 RVC × IndexTTS（需可访问的服务），失败自动回退原生 TTS
- 原生跟读识别：`JudianNative.startSpeech` → Android `SpeechRecognizer`，通过事件桥回传 partial/final/error 给 `src/lib/speech.ts`，由现有的逐词评分逻辑评分
- 运行时权限：`INTERNET`、`RECORD_AUDIO`（首次跟读时请求）、`MODIFY_AUDIO_SETTINGS`；不申请存储、定位、通讯录等权限
- 硬件返回键：优先回退 WebView 浏览历史，再退出应用
- 外部链接在系统浏览器打开；应用自身完全离线可用（需要联网的只有翻译/AI、语音识别、以及你配置的 RVC/IndexTTS 服务）
- 自定义立绘、酒馆角色卡与聊天记录保存在 WebView 本地存储；声线参考音频保存在 IndexedDB（`judian-voice-refs`）

## 真机验收记录

在 `vivo V2403A`（Android 17，1260×2800，360dp 宽 WebView）上：

- `adb install -r` 成功；从桌面/ADB 启动后加载完成，无崩溃
- 真机完成了从欢迎页 → 入社登记（自填昵称和目标）→ 人物工坊 → 首页 → 序章选择 → 台词拼图 → 拆句台等页面的实际使用与截图检查；界面正常渲染，没有横向溢出
- 通过 WebView DevTools 检查：`window.JudianNative.hasNativeShell() === true`、`speechSynthesis` 为 `undefined`（所以走了原生 TTS 桥）、`navigator.serviceWorker.controller === true`
- **TTS 已验证**：通过桥调用 `Welcome to Judian Story.`，收到 `start` → `end` 事件，系统 TTS 引擎为 `com.vivo.aiservice`
- **语音识别桥已验证事件通路**：调用 `startSpeech('en-US')` 后，系统的语音识别服务在约 10 秒后返回 `error: network`，随后 `end`；JS 侧的 `speech.ts` 能把它映射成「语音识别需要联网」提示并结束本次监听。**本机未成功拿到识别文本**；这台 vivo 默认的 `CopilotRecognitionService` 没有返回结果，可能是机型系统语音服务或网络原因。换用 Chrome/Edge 打开 PWA 使用浏览器识别，或更换系统语音服务可用的机型，是当前可行的替代方案。
- **v1.0.0 真机检查**：v1.0.0 APK 覆盖安装成功（versionCode 10000 / versionName 1.0.0），用户原有数据仍在；启动后 WebView 正常加载，`#/studio` 与 `#/tavern` 均能渲染，`window.JudianNative` 存在，旧 SW 已清理（`regs: 0`, `caches: []`）。页面轮询时发现过一次「404 Not Found」——根因是**Windows aapt2 打包问题**（见下节），修复后同一构建实测 `GET /index.html` 返回 200，页面正常加载。
- **v1.0.1 赞助入口**：设置 →「支持句点物语」与档案页「支持句点物语」链接至 https://afdian.com/a/mujinhua416；Web 端 QA 已验证两处链接与跳转，Android 复用已有外链打开逻辑（`shouldOverrideUrlLoading` → 系统浏览器）。**本次 v1.0.1 构建后手机未连接，未在真机上复测赞助按钮。**
- **v1.0.0 Android 新界面检查**：WebView 中加载了新的悬浮底部导航（6 项、圆角指示块）、主题工坊页面（4 个预设 + 自定义色板）；页面切换/点击无崩溃；`getAssets().list("www")` 正常、`GET /index.html` 200；从 0.3.0 覆盖安装后数据保留。手机上真实触摸点击的动效、`prefers-reduced-motion` 与自定义取色器的系统交互未做逐项自动化；Web 端 QA 已覆盖。
- **未单独真机手测的部分**：自定义立绘的系统选图 → 上传全链路（Web 端 QA 已覆盖压缩、头像裁切、保存与跨页生效；Android 文件选择回调已接入，但未做真机自动化点击）；RVC/IndexTTS 真机连电脑服务（mock 验证在桌面浏览器完成，Android 需 `adb reverse` 或局域网 IP 并允许 CORS）。
- 语音识别仍是前述系统服务限制（本机返回 `network`），不是本次改动引入的问题；TTS 已验证可用。


## 已修复：更新 APK 后「404 Not Found」（aapt2 Windows 资源路径 bug）

更新到新版 APK 后曾出现整页 `404 Not Found`（本地 HTTP 服务对所有 `GET /index.html`、`/assets/*` 都返回 404）。**不是手机、网络或链接问题，而是 Windows 上 `aapt2.exe link -A` 的打包 bug**：

- aapt2 会把嵌套资源的 ZIP 条目写成带反斜杠的名字（`assets/www\index.html`）。Python `zipfile` 读中央目录时看似正常，但 Android `AssetManager` 列表里成了 `www\index.html`、`www=[]`，于是 `getAssets().open("www/index.html")` 永远 `FileNotFoundException`。WebView 因此只能看到 404。
- 修复：`scripts/fix-apk-asset-paths.py` 在 `aapt2 link` 之后立即用 Python 重写 ZIP 条目，把所有资源路径统一成 `/`；`scripts/build-android.ps1` 会自动调用它（需要 Python 3；找不到时传 `-PythonExe <path>`）。日志应出现类似 `asset path fix: rewrote 44 zip entries; backslash asset paths 74 -> 0`，并且 `backslash asset paths` 的剩余数必须为 0。
- 同时加入防缓存措施（避免以后升级时旧缓存/旧 SW 指向已换名的 JS/CSS）：WebView 启动 URL 追加 `?appv=<时间戳>`、`LOAD_NO_CACHE`、`index.html/sw.js` 用 `no-store`；Android 壳跳过 Service Worker 并在启动时清理旧 `judian-*` 缓存；Web PWA 的 SW 缓存名升到 `judian-story-shell-v9`。
- **以后重打 APK 一定要带上这个修复**，不要直接 `aapt2 link` 后跳过 `fix-apk-asset-paths.py`；也不要再分发 v0.2.1 的旧包。

- 未做蓝牙/耳机、外放音量、锁屏久置、不同系统字体大小等更细的真机兼容性测试

## 重新构建 APK

### 需要

- Node.js 22.18+ / pnpm（先构建 Web）
- JDK 17（本次使用 Microsoft Build of OpenJDK 17.0.21.1）
- Android SDK：`cmdline-tools`、`platforms;android-35`、`build-tools;35.0.0`
- Windows PowerShell 5.1 / PowerShell 7（脚本 `scripts/build-android.ps1`）
- Python 3（用于修复 Windows aapt2 的反斜杠资源路径；可用 `-PythonExe` 指定）

### 命令

```powershell
pnpm install
pnpm build
powershell -ExecutionPolicy Bypass -File scripts/build-android.ps1
```

脚本会：复制 `dist/` → `aapt2 compile` + `link` → **运行 `fix-apk-asset-paths.py` 规范化 Windows 资源路径** → `javac`（`android.jar` + `core-lambda-stubs.jar`）→ `jar` + `d8` → 把 `classes.dex` 加进 APK → `zipalign` → `apksigner`，输出 `release/judian-story-v<version>.apk`。当前 `package.json` 版本为 `1.0.1`，versionCode `300`。

如果 JDK/SDK 不在环境变量里，可显式传入：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-android.ps1 -JdkHome 'C:\path\to\jdk-17' -AndroidSdk 'C:\path\to\android-sdk'
```

如 keystore 不存在，脚本会用 ASCII 的 keytool 参数生成一把自签名 key（密码 `judian2026`）。`-Version` 默认取 `package.json` 的版本号，`versionCode` 为 `主*10001 + 次*100 + 修`。

### 手动步骤（脚本本质）

1. `aapt2 compile --dir android/res -o .build/res.zip`
2. `aapt2 link -o .build/unsigned-base.apk -I android.jar --manifest android/AndroidManifest.xml -R .build/res.zip --java .build/gen --min-sdk-version 24 --target-sdk-version 34 --version-code 10001 --version-name 1.0.1 --auto-add-overlay -A android/assets`
2b. **`python scripts\fix-apk-asset-paths.py .build\unsigned-base.apk`**（关键：修复 Windows aapt2 反斜杠路径，否则运行时全部 404）
3. `javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "android.jar;core-lambda-stubs.jar" -d .build/classes .build/gen/com/judian/story/R.java android/java/com/judian/story/MainActivity.java`
4. `jar cf classes.jar -C classes .` → `d8 --release --lib android.jar --min-api 24 --output dex classes.jar`
5. `jar uf unsigned-base.apk -C dex classes.dex` → `zipalign -f -p 4 ...` → `apksigner sign ...`
6. 用 `adb install -r release/judian-story-v1.0.1.apk` 安装；打开后至少检查首页、`#/tavern`、`#/voice-lab` 能否加载，以及「我的 → 设置」版本显示 `v1.0.1`。

## 已知限制与注意

- **语音识别依赖系统服务**：不同厂商 ROM 的 `SpeechRecognizer` 行为不同；本次测试机只能返回网络错误。App 内会给出清晰错误并允许继续用「听示范 + 自己跟读/自评」；要稳定使用实时识别，仍推荐 Chrome / Edge 打开 PWA。
- **TTS 依赖系统语音包**：`TextToSpeech` 的语言支持因机型而异；没有英语语音包时可能改用默认语音或给出错误提示。
- **WebView 版本**：需要 Android System WebView 支持现代 CSS（本机为 Chrome 159 WebView）；过老系统可能样式退化。
- **应用商店**：本 APK 为自签名 sideload 包，没有上架 Google Play / 国内应用商店；iOS 版本未构建（需要 macOS/Xcode）。
- **调试**：当前 APK 开启了 `WebView.setWebContentsDebuggingEnabled(true)` 以便验收；正式发布前可改为 `false`。
- **数据**：进度只保存在该应用的 WebView 存储中；卸载应用/清除应用数据会丢失；不会同步到其他设备。
