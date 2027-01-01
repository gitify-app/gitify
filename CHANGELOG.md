# Changelog

## [8.5.0](https://github.com/gitify-app/gitify/compare/v8.4.0...v8.5.0) (2027-01-01)


### 🚀 Features

* add an option to hide the inbox SSO warning ([#3868](https://github.com/gitify-app/gitify/issues/3868)) ([694ed24](https://github.com/gitify-app/gitify/commit/694ed24fd36892e4c8a53bfe074e903cdb139d6f))
* **windows:** add an Arm64 installer ([#3881](https://github.com/gitify-app/gitify/issues/3881)) ([e90c61c](https://github.com/gitify-app/gitify/commit/e90c61c3c3ec518b9c40ce1639fa5eabf41741c5))


### 🐛 Bug Fixes

* **bitbucket:** read notifications from the account's Atlassian site ([#3871](https://github.com/gitify-app/gitify/issues/3871)) ([b43b266](https://github.com/gitify-app/gitify/commit/b43b266d2ce728b0f1d3df000584660df1366733))
* **ci:** skip SonarCloud analysis on fork PRs ([#3885](https://github.com/gitify-app/gitify/issues/3885)) ([1fc7674](https://github.com/gitify-app/gitify/commit/1fc7674ba9dc8fa0b9210d15606fb108649993ce))
* **ci:** unblock required checks on fork PRs ([#3883](https://github.com/gitify-app/gitify/issues/3883)) ([68761b2](https://github.com/gitify-app/gitify/commit/68761b2cf12ecb8391075c237468358069092821))
* **github:** open the right page when the API cannot be read ([#3869](https://github.com/gitify-app/gitify/issues/3869)) ([9d45759](https://github.com/gitify-app/gitify/commit/9d457595d03a1e0180caaa86bd0e64be633f54cb))
* **inbox:** pin the right repository after a failed action ([#3840](https://github.com/gitify-app/gitify/issues/3840)) ([327afce](https://github.com/gitify-app/gitify/commit/327afceeab5b32a160a29d1423aa6e297aa75052))
* **metrics:** keep popovers above headers and restore tooltip styles ([#3838](https://github.com/gitify-app/gitify/issues/3838)) ([aa557ac](https://github.com/gitify-app/gitify/commit/aa557ac1a11c21ff7a1bebf132156082030444bd))


### 🤖 Continuous Integration

* harden PR triage for forks ([#3859](https://github.com/gitify-app/gitify/issues/3859)) ([da1b301](https://github.com/gitify-app/gitify/commit/da1b3010f2ca507cb95b14b7b873353daf039e05))


### 📦 Dependency Updates (Core)

* **deps-core:** update @primer/css to v22.3.5 ([#3844](https://github.com/gitify-app/gitify/issues/3844)) ([eb6fde6](https://github.com/gitify-app/gitify/commit/eb6fde621e2d13bdcfd75c1a8692af1101e36833))
* **deps-core:** update electron to v45.8.2 ([#3845](https://github.com/gitify-app/gitify/issues/3845)) ([a1087ef](https://github.com/gitify-app/gitify/commit/a1087efc86b5b4e0fce699d5105b80578d3d3830))
* **deps-core:** update electron-log to v5.5.0 ([#3874](https://github.com/gitify-app/gitify/issues/3874)) ([7d1a37d](https://github.com/gitify-app/gitify/commit/7d1a37d26072943ef881fd27ab0b9119db809a54))

## [8.4.0](https://github.com/gitify-app/gitify/compare/v8.3.0...v8.4.0) (2026-12-17)


### 🚀 Features

* add i18n support for native application UI ([#3652](https://github.com/gitify-app/gitify/issues/3652)) ([701c16b](https://github.com/gitify-app/gitify/commit/701c16bbb1ad889f5f60e6d5a65384033191f089))
* add Simplified Chinese translation ([#3619](https://github.com/gitify-app/gitify/issues/3619)) ([8f05f5d](https://github.com/gitify-app/gitify/commit/8f05f5d1846e363cf69b2df32a1c10d932d245cd))
* centralize application language in main ([#3653](https://github.com/gitify-app/gitify/issues/3653)) ([9f3178c](https://github.com/gitify-app/gitify/commit/9f3178c68b90932bbd7fbf4b4f74c71276ec8497))
* copy notification links without opening or marking them read ([#3814](https://github.com/gitify-app/gitify/issues/3814)) ([055b3cb](https://github.com/gitify-app/gitify/commit/055b3cb5941defaa274ca16458bb18aaf3cce3af))
* define and validate portable Gitify configuration ([#3809](https://github.com/gitify-app/gitify/issues/3809)) ([3898ece](https://github.com/gitify-app/gitify/commit/3898ece6f989c591948a8a77834b0912b2250372))
* explain when GitHub organization SSO limits notifications ([#3817](https://github.com/gitify-app/gitify/issues/3817)) ([0bd88a9](https://github.com/gitify-app/gitify/commit/0bd88a9faa6e01b2ce6109b1e0438d8827fd7812))
* **inbox:** make sticky repository headers optional ([#3828](https://github.com/gitify-app/gitify/issues/3828)) ([e3c7751](https://github.com/gitify-app/gitify/commit/e3c7751a024251d6eb960fd1504b4d48a752ae0d))
* **issues:** surface GitHub issue statuses ([#3737](https://github.com/gitify-app/gitify/issues/3737)) ([9e94cfd](https://github.com/gitify-app/gitify/commit/9e94cfda31b0a886e795fa91365ce7c8d88d6d9e))
* keep repository headers visible while scrolling the inbox ([#3816](https://github.com/gitify-app/gitify/issues/3816)) ([ae05dfc](https://github.com/gitify-app/gitify/commit/ae05dfc78328c620421298c32afbbc961e27c5f2))
* load Gitify settings and filters from the configuration file ([#3810](https://github.com/gitify-app/gitify/issues/3810)) ([2b71886](https://github.com/gitify-app/gitify/commit/2b7188632ac7273012c4b6b754ae533140689d60))
* manage portable configuration in Settings and document agent edits ([#3811](https://github.com/gitify-app/gitify/issues/3811)) ([eb78b3c](https://github.com/gitify-app/gitify/commit/eb78b3c14b9346cdf3bb89b4d0874e12859f5a81))
* **settings:** add a test desktop notification button ([#3764](https://github.com/gitify-app/gitify/issues/3764)) ([a8aa053](https://github.com/gitify-app/gitify/commit/a8aa0538c8c94085abbd7dca8a4cd5789ebf9004))
* **settings:** support launch at startup on Linux ([#3833](https://github.com/gitify-app/gitify/issues/3833)) ([3e9982e](https://github.com/gitify-app/gitify/commit/3e9982e43dd6258771eb310a9831a648716a9726))
* **settings:** sync Launch at startup with the operating system ([#3588](https://github.com/gitify-app/gitify/issues/3588)) ([334cb9a](https://github.com/gitify-app/gitify/commit/334cb9a547c3dace3dad38fcefa30cb40f1357e5))


### 🐛 Bug Fixes

* **auth:** bound and cancel device authorization attempts ([#3804](https://github.com/gitify-app/gitify/issues/3804)) ([2bc08d9](https://github.com/gitify-app/gitify/commit/2bc08d9d591b237b8086d34af7f785803ed86849))
* **auth:** stop indefinite progress animations and clarify login states ([#3803](https://github.com/gitify-app/gitify/issues/3803)) ([c24588d](https://github.com/gitify-app/gitify/commit/c24588d1af820e6f82a1218d8d2d338e5bc5e501))
* complete renderer localization coverage ([#3651](https://github.com/gitify-app/gitify/issues/3651)) ([bcd09a4](https://github.com/gitify-app/gitify/commit/bcd09a43a40d1890fd4ee7a29f23a0fbac487574))
* **config:** detect external edits during watcher startup ([#3827](https://github.com/gitify-app/gitify/issues/3827)) ([f91550d](https://github.com/gitify-app/gitify/commit/f91550d57679dadc02b08bac6abd416980d1a008))
* **config:** remove unknown keys on the next save and protect newer files ([#3832](https://github.com/gitify-app/gitify/issues/3832)) ([a444681](https://github.com/gitify-app/gitify/commit/a44468143c8e58f4f080bfb06fdb45fb29f2626e))
* **deps:** repair stale i18next lockfile references ([#3826](https://github.com/gitify-app/gitify/issues/3826)) ([93d5258](https://github.com/gitify-app/gitify/commit/93d52587ea73a0e3bb8d863673ad764e3a33bc52))
* keep the review-request classification a notification arrived with ([#3807](https://github.com/gitify-app/gitify/issues/3807)) ([b40760b](https://github.com/gitify-app/gitify/commit/b40760b18b2985a867eb68a9fdd3f1792b74a2ea))
* **notifications:** explain GitHub IP allowlist denials ([#3834](https://github.com/gitify-app/gitify/issues/3834)) ([8e4e673](https://github.com/gitify-app/gitify/commit/8e4e6730957af6c900481143512ba30f34a83884))
* retry notification fetches when the network returns after wake ([#3808](https://github.com/gitify-app/gitify/issues/3808)) ([5f6f25d](https://github.com/gitify-app/gitify/commit/5f6f25d87ffb592372b50557c786b7906b0209e0))
* **security:** validate external links in the main process ([#3755](https://github.com/gitify-app/gitify/issues/3755)) ([5fd9286](https://github.com/gitify-app/gitify/commit/5fd9286f9241fafc84ab05231b18a71d83b2a72e))
* separate notification reasons from the last update time ([#3815](https://github.com/gitify-app/gitify/issues/3815)) ([50ea87f](https://github.com/gitify-app/gitify/commit/50ea87f8a121c0eba40408346f6856d3eac63714))
* show update download status in tray menu ([#3735](https://github.com/gitify-app/gitify/issues/3735)) ([b1d3b76](https://github.com/gitify-app/gitify/commit/b1d3b7629fb4e32a5e1ad65188dd795e4cf54a69))
* synchronize window state with menubar lifecycle ([#3650](https://github.com/gitify-app/gitify/issues/3650)) ([de19b00](https://github.com/gitify-app/gitify/commit/de19b0074bc3e77393c6562748917619e272c14a))


### 🧼 Code Refactoring

* **config:** define portable settings and filters with Zod 4 ([#3831](https://github.com/gitify-app/gitify/issues/3831)) ([3f3b193](https://github.com/gitify-app/gitify/commit/3f3b193021616010faeabadf4cc828845c4ad84a))


### 🤖 Continuous Integration

* run verified actionlint releases without Docker Hub ([#3812](https://github.com/gitify-app/gitify/issues/3812)) ([d13cebc](https://github.com/gitify-app/gitify/commit/d13cebc72a5cd0fcd50266b61955642994233298))
* use self-repository references for reusable workflows ([#3733](https://github.com/gitify-app/gitify/issues/3733)) ([e382d54](https://github.com/gitify-app/gitify/commit/e382d54659387d579458a45daa7e97ddca115866))


### 📦 Dependency Updates (Core)

* **deps-core:** update @octokit/graphql to v9.0.6 ([#3752](https://github.com/gitify-app/gitify/issues/3752)) ([af54283](https://github.com/gitify-app/gitify/commit/af542836f377b1770588076874b397bc14a26e97))
* **deps-core:** update @octokit/openapi-types to v30 ([#3780](https://github.com/gitify-app/gitify/issues/3780)) ([e692d6a](https://github.com/gitify-app/gitify/commit/e692d6a9623df497b8febd05e223a2d1b2b0b07d))
* **deps-core:** update @octokit/request to v10.0.19 ([#3766](https://github.com/gitify-app/gitify/issues/3766)) ([8709b74](https://github.com/gitify-app/gitify/commit/8709b74b1ef6510029dcc0b72c27faa1a8aee358))
* **deps-core:** update @octokit/types to v19 ([#3781](https://github.com/gitify-app/gitify/issues/3781)) ([41afd24](https://github.com/gitify-app/gitify/commit/41afd245787797644d4a122da1f94807a40f703d))
* **deps-core:** update @primer/css to v22.3.4 ([#3785](https://github.com/gitify-app/gitify/issues/3785)) ([2fbe0d8](https://github.com/gitify-app/gitify/commit/2fbe0d8a59e9a12985779ef0689313ad23b80b91))
* **deps-core:** update @primer/octicons-react to v19.43.0 ([#3744](https://github.com/gitify-app/gitify/issues/3744)) ([cb2d68f](https://github.com/gitify-app/gitify/commit/cb2d68fc2382b70e0b6c7b4943c62688040d6011))
* **deps-core:** update @primer/octicons-react to v19.43.1 ([#3786](https://github.com/gitify-app/gitify/issues/3786)) ([b769f50](https://github.com/gitify-app/gitify/commit/b769f50e62aa53af2cd00c1c561b1fe8d99a7eb6))
* **deps-core:** update @primer/react to v38.47.0 ([#3745](https://github.com/gitify-app/gitify/issues/3745)) ([c606154](https://github.com/gitify-app/gitify/commit/c606154e0b639b9f1dc9740d2174249002d15863))
* **deps-core:** update @primer/react to v38.48.0 ([#3774](https://github.com/gitify-app/gitify/issues/3774)) ([1edd5fb](https://github.com/gitify-app/gitify/commit/1edd5fb9d53be1dbd92940b78eba9ea0f10f727d))
* **deps-core:** update @primer/react to v38.49.0 ([#3795](https://github.com/gitify-app/gitify/issues/3795)) ([ec3a909](https://github.com/gitify-app/gitify/commit/ec3a909f290d5120499cad1f733ee64a3da6408b))
* **deps-core:** update Electron to 45.8.1 and refresh dependencies ([#3835](https://github.com/gitify-app/gitify/issues/3835)) ([a0a5625](https://github.com/gitify-app/gitify/commit/a0a5625bfb5b803513c3d037bb89637ca57640ec))
* **deps-core:** update electron to v45.5.0 ([#3746](https://github.com/gitify-app/gitify/issues/3746)) ([f1a6316](https://github.com/gitify-app/gitify/commit/f1a6316129487997c7ba484a8773d701525e57ae))
* **deps-core:** update electron to v45.6.1 ([#3775](https://github.com/gitify-app/gitify/issues/3775)) ([288b6ed](https://github.com/gitify-app/gitify/commit/288b6eda9255845b2c3b58196b39927ee070818c))
* **deps-core:** update electron to v45.7.0 ([#3796](https://github.com/gitify-app/gitify/issues/3796)) ([31ad178](https://github.com/gitify-app/gitify/commit/31ad17874d74ca9f24806ecbc1a1e2ec44362a27))
* **deps-core:** update electron-menubar to v11.1.4 ([#3799](https://github.com/gitify-app/gitify/issues/3799)) ([3d33ea2](https://github.com/gitify-app/gitify/commit/3d33ea2e32b4dcb534ad141ef339396afba4dba3))

## [8.3.0](https://github.com/gitify-app/gitify/compare/v8.2.0...v8.3.0) (2026-11-25)


### 🚀 Features

* **auth:** let users pick among stored CLI accounts ([#3682](https://github.com/gitify-app/gitify/issues/3682)) ([b46ec23](https://github.com/gitify-app/gitify/commit/b46ec23e4d8fb4756b25916a1b28b0b07c00e1b7))


### 🐛 Bug Fixes

* **auth:** open the inbox before notifications finish loading ([#3708](https://github.com/gitify-app/gitify/issues/3708)) ([56e2529](https://github.com/gitify-app/gitify/commit/56e2529d44a4fef61509fd5949b5d3c421fb7148))
* changelog URL for twemoji package ([b4fb29d](https://github.com/gitify-app/gitify/commit/b4fb29df9c6d7da8adab79a385ec9288b5241e92))
* **deps:** keep Vite+ and its bundled Vite core in sync ([#3728](https://github.com/gitify-app/gitify/issues/3728)) ([b9dae41](https://github.com/gitify-app/gitify/commit/b9dae411dd289d1725afe7905ea0532700c75616))
* **notifications:** treat offline as a connection state, not an error ([#3706](https://github.com/gitify-app/gitify/issues/3706)) ([1511c79](https://github.com/gitify-app/gitify/commit/1511c7969b4078c4311235ff3c662f136b501d19))


### 🤖 Continuous Integration

* **release:** gate release PRs on Apple notarization readiness ([#3703](https://github.com/gitify-app/gitify/issues/3703)) ([a0fa6d5](https://github.com/gitify-app/gitify/commit/a0fa6d505084d9290843dd607d4368a8500e0e1d))
* **renovate:** scope npm runtime dependencies as deps-core ([#3707](https://github.com/gitify-app/gitify/issues/3707)) ([021f036](https://github.com/gitify-app/gitify/commit/021f03644d650f49b1ae2761209fc94a2b04496f))


### 📦 Dependency Updates (Core)

* **deps-core:** update @primer/react to v38.46.0 ([#3717](https://github.com/gitify-app/gitify/issues/3717)) ([595e880](https://github.com/gitify-app/gitify/commit/595e880ed00f411ee4c9113835fa7e3127bb3715))
* **deps-core:** update electron to v45.3.1 ([#3689](https://github.com/gitify-app/gitify/issues/3689)) ([f9d0d0a](https://github.com/gitify-app/gitify/commit/f9d0d0a16309f60ba39e8ceb6577d04f0bd945e2))
* **deps-core:** update electron to v45.4.1 ([#3718](https://github.com/gitify-app/gitify/issues/3718)) ([4cd2cfd](https://github.com/gitify-app/gitify/commit/4cd2cfde02e48727931d8d7a4968a392273c77b4))

## [8.2.0](https://github.com/gitify-app/gitify/compare/v8.1.0...v8.2.0) (2026-11-13)


### 🚀 Features

* link the KDE Plasma KWin script from Linux settings ([#3675](https://github.com/gitify-app/gitify/issues/3675)) ([880e754](https://github.com/gitify-app/gitify/commit/880e7544903126300a52a0c0f92dd9f8d28f0496))


### 🐛 Bug Fixes

* **glass:** blend the hover action rail into the row on every platform ([#3672](https://github.com/gitify-app/gitify/issues/3672)) ([5efe1cf](https://github.com/gitify-app/gitify/commit/5efe1cf71165d91a174cf91d605cf743ac44ef54))
* treat Linux installs on a system Electron as package-managed ([#3674](https://github.com/gitify-app/gitify/issues/3674)) ([d62d52b](https://github.com/gitify-app/gitify/commit/d62d52b5f94a1021f604f3b501d798f5aaed7fdd))


### 📚 Documentation

* run project commands through vp ([#3679](https://github.com/gitify-app/gitify/issues/3679)) ([dd0d249](https://github.com/gitify-app/gitify/commit/dd0d24966a4434e528bdd95c0d6a2fd18460a586))
* trim Copilot instructions to current, non-derivable guidance ([#3680](https://github.com/gitify-app/gitify/issues/3680)) ([f54c985](https://github.com/gitify-app/gitify/commit/f54c9851a525e1134ef0429232f1af0f566d31dc))


### 🏗️ Build System

* replace concurrently with vp run tasks ([#3673](https://github.com/gitify-app/gitify/issues/3673)) ([e1c32d1](https://github.com/gitify-app/gitify/commit/e1c32d1819dfcd249d4c92c3c649a0cf1707389a))
* run start script through vp run ([#3678](https://github.com/gitify-app/gitify/issues/3678)) ([ab14442](https://github.com/gitify-app/gitify/commit/ab144424c8d5ba05c3ada99c8d0bde28363ec544))

## [8.1.0](https://github.com/gitify-app/gitify/compare/v8.0.0...v8.1.0) (2026-11-10)


### 🚀 Features

* **notifications:** animate repository header out with its last row ([#3645](https://github.com/gitify-app/gitify/issues/3645)) ([221c833](https://github.com/gitify-app/gitify/commit/221c833f4e166569781a92f0fb414883d96cf037))
* show the existing window when Gitify is launched again ([#3646](https://github.com/gitify-app/gitify/issues/3646)) ([0ffddd2](https://github.com/gitify-app/gitify/commit/0ffddd2da5571669503e556cc732d8b4d4c0d9d0))


### 🐛 Bug Fixes

* **a11y:** reveal notification actions on keyboard focus ([#3647](https://github.com/gitify-app/gitify/issues/3647)) ([f2706e2](https://github.com/gitify-app/gitify/commit/f2706e245ec1f16b0c643b4e2a824e13812125aa))
* prevent metric pill layout render loops ([#3632](https://github.com/gitify-app/gitify/issues/3632)) ([4df2964](https://github.com/gitify-app/gitify/commit/4df29646ebef9f304e3b19c53690b0af8c90e6e2))
* show the existing window when Gitify is launched again ([0ffddd2](https://github.com/gitify-app/gitify/commit/0ffddd2da5571669503e556cc732d8b4d4c0d9d0))
* **ui:** only highlight header chevron when hovering it or empty row space ([#3633](https://github.com/gitify-app/gitify/issues/3633)) ([bab52b3](https://github.com/gitify-app/gitify/commit/bab52b38a597102a679d4e5b99c3d4b19a4e4ed2))


### 🤖 Continuous Integration

* allow devDependencies that are production transitives ([#3671](https://github.com/gitify-app/gitify/issues/3671)) ([370d19d](https://github.com/gitify-app/gitify/commit/370d19d232ae1673649ce2880a31421511549bbe))
* derive the packaged dependency check from the project ([#3665](https://github.com/gitify-app/gitify/issues/3665)) ([cde7807](https://github.com/gitify-app/gitify/commit/cde7807c5375142df2512fd9c32553f5e0c956e8))
* verify packaging produced every configured artifact ([#3663](https://github.com/gitify-app/gitify/issues/3663)) ([cbfb94f](https://github.com/gitify-app/gitify/commit/cbfb94fc00b35b2473826b00a49ab27542f443be))


### 📦 Dependency Updates (Core)

* **deps-core:** update @primer/react to v38.44.0 ([#3629](https://github.com/gitify-app/gitify/issues/3629)) ([3558998](https://github.com/gitify-app/gitify/commit/35589983f128f327c00b2add9325b483a3da367d))
* **deps-core:** update @primer/react to v38.45.0 ([#3667](https://github.com/gitify-app/gitify/issues/3667)) ([1f56d54](https://github.com/gitify-app/gitify/commit/1f56d546138dd748635ee68ec0aa2118cc168184))
* **deps-core:** update electron to v45.2.3 ([#3627](https://github.com/gitify-app/gitify/issues/3627)) ([f0a6944](https://github.com/gitify-app/gitify/commit/f0a6944e15c90872bc88cc2b6c2debfc7abf982d))
* **deps-core:** update electron-menubar to v11.1.3 ([#3664](https://github.com/gitify-app/gitify/issues/3664)) ([d8ce040](https://github.com/gitify-app/gitify/commit/d8ce04096647891bcd887db4d6664a8cf854514f))

## [8.0.0](https://github.com/gitify-app/gitify/compare/v7.10.0...v8.0.0) (2026-11-04)


### ⚠ BREAKING CHANGES

* **auth:** migrate custom OAuth app login to the device flow ([#3449](https://github.com/gitify-app/gitify/issues/3449))
* **renderer:** remove legacy context storage migration ([#3515](https://github.com/gitify-app/gitify/issues/3515))

### 🚀 Features

* add CI checks pill for pull requests ([#3548](https://github.com/gitify-app/gitify/issues/3548)) ([89c63d6](https://github.com/gitify-app/gitify/commit/89c63d61df14a36ca04c1a1c835409a2f8c3bba7))
* add screen reader labels to metric pills ([#3542](https://github.com/gitify-app/gitify/issues/3542)) ([98af9f0](https://github.com/gitify-app/gitify/commit/98af9f09ed576e3f2e19a9e1eacffeb6f666d803))
* align stacked and linked issue pill labels to Type: value format ([4e4ae21](https://github.com/gitify-app/gitify/commit/4e4ae213e5606544f613bc8947024420595d9bcc))
* align stacked PR and linked issue pill labels to Type: value format ([#3551](https://github.com/gitify-app/gitify/issues/3551)) ([4e4ae21](https://github.com/gitify-app/gitify/commit/4e4ae213e5606544f613bc8947024420595d9bcc))
* **auth:** migrate custom OAuth app login to the device flow ([#3449](https://github.com/gitify-app/gitify/issues/3449)) ([358206c](https://github.com/gitify-app/gitify/commit/358206c8f94baa94a6a3311ed8f95997271b4b40))
* **i18n:** add internationalization support ([#3523](https://github.com/gitify-app/gitify/issues/3523)) ([f5b1698](https://github.com/gitify-app/gitify/commit/f5b16987636afe3a70a63d3249fec26051fdf30e))
* **login:** refine GitHub secondary auth methods ([#3568](https://github.com/gitify-app/gitify/issues/3568)) ([90ffede](https://github.com/gitify-app/gitify/commit/90ffede5e481f49625a8af31d0c02701d741309c))
* **notifications:** add actionable native notifications ([#3574](https://github.com/gitify-app/gitify/issues/3574)) ([61925f5](https://github.com/gitify-app/gitify/commit/61925f5acb673445f024509050b9485bad7af4f5))
* **notifications:** add loading state for initial fetch ([#3460](https://github.com/gitify-app/gitify/issues/3460)) ([51ec01a](https://github.com/gitify-app/gitify/commit/51ec01af9a4ed8f70ec6c7717a864a5afeda3625))
* **notifications:** collapse overflowing metric pills ([#3589](https://github.com/gitify-app/gitify/issues/3589)) ([94d41ff](https://github.com/gitify-app/gitify/commit/94d41ff5919195808ecba377efd6613c6482114c))
* **notifications:** improve single notification copy ([#3575](https://github.com/gitify-app/gitify/issues/3575)) ([3f944d8](https://github.com/gitify-app/gitify/commit/3f944d83d94226eeacfed19b61e3bf540579bd5e))
* **notifications:** show loading state on initial fetch ([51ec01a](https://github.com/gitify-app/gitify/commit/51ec01af9a4ed8f70ec6c7717a864a5afeda3625))
* open linked issue when clicking the linked issues pill ([#3546](https://github.com/gitify-app/gitify/issues/3546)) ([dff5e3e](https://github.com/gitify-app/gitify/commit/dff5e3ed9100837192429ef168c560a2eb2dcfcb))
* pause polling while locked or suspended ([#3590](https://github.com/gitify-app/gitify/issues/3590)) ([cce9aad](https://github.com/gitify-app/gitify/commit/cce9aad91a3ba616f37d00b1991c5eb4aa099de0))
* **renderer:** add route and app error boundaries ([#3594](https://github.com/gitify-app/gitify/issues/3594)) ([ff55103](https://github.com/gitify-app/gitify/commit/ff551035b39cd5bccb42bfb7b637f424d76c02c2))
* **renderer:** adopt data router navigation ([#3593](https://github.com/gitify-app/gitify/issues/3593)) ([cdf770b](https://github.com/gitify-app/gitify/commit/cdf770b1f542c6180fe6f4c30bfd26d695860347))
* **settings:** add help tooltips to remaining controls ([#3494](https://github.com/gitify-app/gitify/issues/3494)) ([3bf9e9b](https://github.com/gitify-app/gitify/commit/3bf9e9b271f1a2d583caa22b144a7d1bf79bc070))
* show milestone state in milestone pill tooltip ([#3544](https://github.com/gitify-app/gitify/issues/3544)) ([db167ef](https://github.com/gitify-app/gitify/commit/db167ef019f02db0a8e63154f3a7508e70100e05))
* show only issue number in parent issue pill ([#3540](https://github.com/gitify-app/gitify/issues/3540)) ([7b6e3bc](https://github.com/gitify-app/gitify/commit/7b6e3bc808b57a4bcee163ef21cb8d35cf3b1186))
* show review required indicator in reviews pill ([#3549](https://github.com/gitify-app/gitify/issues/3549)) ([4d47efd](https://github.com/gitify-app/gitify/commit/4d47efd88cfe55cff12da9b6a9ecec781828e845))
* **tray:** show the unread count on the Linux tray icon ([#3603](https://github.com/gitify-app/gitify/issues/3603)) ([fdbddf9](https://github.com/gitify-app/gitify/commit/fdbddf9da3aaeaa9d10ee47bac25a66be1fc09b1))
* **updater:** link release notes from update dialog ([#3592](https://github.com/gitify-app/gitify/issues/3592)) ([e136808](https://github.com/gitify-app/gitify/commit/e13680813a6d583e01801ad12aa7577f5df0f699))


### 🐛 Bug Fixes

* **a11y:** accessible names for help buttons and scope status icons ([#3558](https://github.com/gitify-app/gitify/issues/3558)) ([3866936](https://github.com/gitify-app/gitify/commit/3866936cf557c1ecb5daf0877d7cfcc5a9386120))
* **a11y:** give help buttons and scope status icons accessible names ([3866936](https://github.com/gitify-app/gitify/commit/3866936cf557c1ecb5daf0877d7cfcc5a9386120))
* clarify GitHub device-flow and classic PAT login copy ([#3298](https://github.com/gitify-app/gitify/issues/3298)) ([9687027](https://github.com/gitify-app/gitify/commit/9687027ee1db747d02b4de5e5401e1d268ac564c))
* **dev:** run the lint checker through vp lint ([#3582](https://github.com/gitify-app/gitify/issues/3582)) ([bd30890](https://github.com/gitify-app/gitify/commit/bd30890331b1776af64c6fd07c810bb431c0a88f))
* enforce zoom limits on shortcuts and hide login scrollbar ([#3569](https://github.com/gitify-app/gitify/issues/3569)) ([e9da8ab](https://github.com/gitify-app/gitify/commit/e9da8ab02440a7bb916a8941a57e85abf99c806d))
* **github:** optimize notification enrichment requests ([#3583](https://github.com/gitify-app/gitify/issues/3583)) ([db4e3a2](https://github.com/gitify-app/gitify/commit/db4e3a2c8faf241faa35403acf4a95a9ddd11b1c))
* **github:** reduce merged GraphQL batch size to avoid resource limits ([#3559](https://github.com/gitify-app/gitify/issues/3559)) ([ea7d72f](https://github.com/gitify-app/gitify/commit/ea7d72fa6344386c9443b3c54044d5fc7a0b4bec))
* **glass:** blend the Linux hover action rail into the hovered row ([#3604](https://github.com/gitify-app/gitify/issues/3604)) ([e93b71d](https://github.com/gitify-app/gitify/commit/e93b71d0c1b3bf4156a411510fe0c6fb12b5ebb6))
* launch dev builds alongside installed Gitify ([#3567](https://github.com/gitify-app/gitify/issues/3567)) ([360f0c1](https://github.com/gitify-app/gitify/commit/360f0c10994671782700b867f549f38da304caf9))
* **notifications:** align chevron disclosure and expose expanded state ([#3620](https://github.com/gitify-app/gitify/issues/3620)) ([4f23d5c](https://github.com/gitify-app/gitify/commit/4f23d5c7ed258e17f9e8954397cd5f16880859cc))
* **notifications:** bound notification exit animation ([#3584](https://github.com/gitify-app/gitify/issues/3584)) ([1397f08](https://github.com/gitify-app/gitify/commit/1397f089fa13692d43b96452ef6769754b91cced))
* **notifications:** size GitHub enrichment batches at 50 ([#3597](https://github.com/gitify-app/gitify/issues/3597)) ([eff295f](https://github.com/gitify-app/gitify/commit/eff295f9dcff3aa4a1a279b1c41f351aee910dc6))
* remove duplicate tab stop on non-clickable metric pills ([#3545](https://github.com/gitify-app/gitify/issues/3545)) ([c4ffed3](https://github.com/gitify-app/gitify/commit/c4ffed30d37d515667ebb109d6010f98fb0b04c3))
* respect package-managed updates and user preferences ([#3346](https://github.com/gitify-app/gitify/issues/3346)) ([67614ae](https://github.com/gitify-app/gitify/commit/67614ae88cfdb3a754a299df38c85c5dbddb937b))
* **settings:** center the toggle switch on/off glyphs ([#3606](https://github.com/gitify-app/gitify/issues/3606)) ([b101838](https://github.com/gitify-app/gitify/commit/b1018385f2b9ceac32d65d3478e370b776ec97b1))
* test unique keys ([0ee38fb](https://github.com/gitify-app/gitify/commit/0ee38fbcc2417f18f6d30a80a5bf936792da7dfe))
* tests ([727b191](https://github.com/gitify-app/gitify/commit/727b19131a624d9dc25d59dbdb9b1ec665995996))
* use stack icon and gray color for stacked pull request pill ([#3543](https://github.com/gitify-app/gitify/issues/3543)) ([dce51bc](https://github.com/gitify-app/gitify/commit/dce51bc5beab592456e0b2abe1e977249469c0ee))


### ⚡️ Performance

* decouple notification actions from the notifications query ([#3426](https://github.com/gitify-app/gitify/issues/3426)) ([3df1176](https://github.com/gitify-app/gitify/commit/3df1176142b975ae716847ac6b0f06fa6b56a20d))


### 🧼 Code Refactoring

* **auto-launch:** drop unsupported openAsHidden ([9c0e07b](https://github.com/gitify-app/gitify/commit/9c0e07b2795babef25a41aaf14814c84208552c7))
* drop unsupported openAsHidden ([#3587](https://github.com/gitify-app/gitify/issues/3587)) ([9c0e07b](https://github.com/gitify-app/gitify/commit/9c0e07b2795babef25a41aaf14814c84208552c7))
* **filters:** adopt Primer checkbox and help popover ([#3497](https://github.com/gitify-app/gitify/issues/3497)) ([9035425](https://github.com/gitify-app/gitify/commit/90354257649cda31037600bbc6385f2256d61ae5))
* **lint:** share renderer boundary file globs ([#3488](https://github.com/gitify-app/gitify/issues/3488)) ([f821b1f](https://github.com/gitify-app/gitify/commit/f821b1fb4992e39a216b452af21fd28ab3abf288))
* make milestone pill prop optional ([#3547](https://github.com/gitify-app/gitify/issues/3547)) ([1a01ca2](https://github.com/gitify-app/gitify/commit/1a01ca2868939c2e46dcef354fa195dbd6f879a5))
* **notifications:** read alert settings with useEffectEvent ([#3595](https://github.com/gitify-app/gitify/issues/3595)) ([365dfbd](https://github.com/gitify-app/gitify/commit/365dfbd5f22f72c9b5c190cffedbc4ad969f2ad9))
* remove tooltip on overflow metric pill ([f129490](https://github.com/gitify-app/gitify/commit/f12949059e14aa4c58d8c05216a116300bd0a157))
* **renderer:** break import cycles and enable no-cycle globally ([#3489](https://github.com/gitify-app/gitify/issues/3489)) ([d9d166e](https://github.com/gitify-app/gitify/commit/d9d166e3da0db2a92a61f412ed9ad8c45c834ff4))
* **renderer:** import store modules directly in utils ([#3490](https://github.com/gitify-app/gitify/issues/3490)) ([0676c29](https://github.com/gitify-app/gitify/commit/0676c29e14ebdabb04e8b5a5f592232bcd561059))
* **renderer:** model chevron icon choice as a direction ([#3527](https://github.com/gitify-app/gitify/issues/3527)) ([215bb5c](https://github.com/gitify-app/gitify/commit/215bb5ce3b11582f43ffd8e1f8160f7e6eca9cff))
* **renderer:** polish tooltip copy ([#3495](https://github.com/gitify-app/gitify/issues/3495)) ([8ed45cf](https://github.com/gitify-app/gitify/commit/8ed45cf71c067bec01c5dedc5e604f853d613503))
* **renderer:** remove legacy Context storage migration ([2a15119](https://github.com/gitify-app/gitify/commit/2a15119f70518b1d1726fc6c5ee63c695d4a9fd0))
* **renderer:** remove legacy context storage migration ([#3515](https://github.com/gitify-app/gitify/issues/3515)) ([2a15119](https://github.com/gitify-app/gitify/commit/2a15119f70518b1d1726fc6c5ee63c695d4a9fd0))
* reorder metric pills into a logical flow ([#3541](https://github.com/gitify-app/gitify/issues/3541)) ([73207d5](https://github.com/gitify-app/gitify/commit/73207d548cdf45de6282b63a8832356d3ebaa681))
* **settings:** align control visibility gating ([#3493](https://github.com/gitify-app/gitify/issues/3493)) ([095a2b9](https://github.com/gitify-app/gitify/commit/095a2b95e1fb2bc5f1218cb0cd3daf804ab0052b))
* **settings:** refresh controls with Primer ([#3496](https://github.com/gitify-app/gitify/issues/3496)) ([6797023](https://github.com/gitify-app/gitify/commit/679702375a08f020639092d0d1b451e7e8febdb7))
* **settings:** split inbox and alert sections ([#3492](https://github.com/gitify-app/gitify/issues/3492)) ([f9510fe](https://github.com/gitify-app/gitify/commit/f9510fe50ac8dbf9f97b5a98068d5d05356df281))
* tooltips copy ([8ed45cf](https://github.com/gitify-app/gitify/commit/8ed45cf71c067bec01c5dedc5e604f853d613503))


### 📚 Documentation

* complete TSDoc accuracy and add guardrails ([#3530](https://github.com/gitify-app/gitify/issues/3530)) ([ada11aa](https://github.com/gitify-app/gitify/commit/ada11aa89f9fb2693ba66ec5116dd713f0615d43))
* complete TSDoc accuracy and guardrails ([ada11aa](https://github.com/gitify-app/gitify/commit/ada11aa89f9fb2693ba66ec5116dd713f0615d43))
* define TSDoc convention and align IPC docs ([#3528](https://github.com/gitify-app/gitify/issues/3528)) ([635e09d](https://github.com/gitify-app/gitify/commit/635e09df8a2d7cb5e2f9dddfd939d9d2698b1f75))
* update Homebrew install copy ([#3626](https://github.com/gitify-app/gitify/issues/3626)) ([867955c](https://github.com/gitify-app/gitify/commit/867955cff772d9f82d22e412c6a66f7ee503ab11))
* Update Homebrew installation instructions ([eff14d3](https://github.com/gitify-app/gitify/commit/eff14d3c24a7402895c360e3d46d1df8668a002d))


### 🏗️ Build System

* **dev:** run development from a branded Electron app bundle ([#3576](https://github.com/gitify-app/gitify/issues/3576)) ([bcddd5f](https://github.com/gitify-app/gitify/commit/bcddd5ffb74e89c09e2db5073700d8029da6b44c))
* harden packaged builds with Electron fuses ([#3442](https://github.com/gitify-app/gitify/issues/3442)) ([6700bb0](https://github.com/gitify-app/gitify/commit/6700bb0d38d0e30716168de823f4255094094abd))
* validate runtime dependency classification ([#3573](https://github.com/gitify-app/gitify/issues/3573)) ([b951835](https://github.com/gitify-app/gitify/commit/b951835a0dd167b00565f0cbb5e5cc7ea92d1b54))


### 🤖 Continuous Integration

* keep milestone description in sync with release version ([#3552](https://github.com/gitify-app/gitify/issues/3552)) ([5b97ade](https://github.com/gitify-app/gitify/commit/5b97adebf6a937774474a41ed1d61bab86f7bad9))
* **labeler:** accept breaking-change markers in PR titles ([#3513](https://github.com/gitify-app/gitify/issues/3513)) ([b37c1f3](https://github.com/gitify-app/gitify/commit/b37c1f32a7e39b5dd19e7c8a6068413e944e57e5))


### 📦 Dependency Updates (Core)

* **deps-core:** update @primer/css to v22.3.3 ([#3599](https://github.com/gitify-app/gitify/issues/3599)) ([23d8b3d](https://github.com/gitify-app/gitify/commit/23d8b3dbe654ff97b6007a18d9468d130c328ab7))
* **deps-core:** update @primer/octicons-react to v19.41.0 ([#3471](https://github.com/gitify-app/gitify/issues/3471)) ([4a5c670](https://github.com/gitify-app/gitify/commit/4a5c670108059fc498d65cd783309d441204f355))
* **deps-core:** update @primer/octicons-react to v19.42.0 ([#3532](https://github.com/gitify-app/gitify/issues/3532)) ([505c71c](https://github.com/gitify-app/gitify/commit/505c71cd8b985c5846f4ff6a73634a6f40d19d4e))
* **deps-core:** update @primer/react to v38.42.0 ([#3472](https://github.com/gitify-app/gitify/issues/3472)) ([d5574cb](https://github.com/gitify-app/gitify/commit/d5574cb9786f6991a3947124e665e3d10b920ad6))
* **deps-core:** update @primer/react to v38.43.0 ([#3533](https://github.com/gitify-app/gitify/issues/3533)) ([f64ab57](https://github.com/gitify-app/gitify/commit/f64ab57795e8444de04c89f360cfdc8a7bd66209))
* **deps-core:** update electron to v44.9.1 [security] ([#3462](https://github.com/gitify-app/gitify/issues/3462)) ([7867b82](https://github.com/gitify-app/gitify/commit/7867b824ef14e08513ab936df0576545129eb0c2))
* **deps-core:** update electron to v45 ([#3478](https://github.com/gitify-app/gitify/issues/3478)) ([66425fc](https://github.com/gitify-app/gitify/commit/66425fcd5bceddd2c67ebf86020d2520c1c77358))
* **deps-core:** update electron to v45.1.0 ([#3579](https://github.com/gitify-app/gitify/issues/3579)) ([cb16a3a](https://github.com/gitify-app/gitify/commit/cb16a3ac9eb929a71bd062aa0cc09f8228397302))
* **deps-core:** update electron to v45.2.1 ([#3614](https://github.com/gitify-app/gitify/issues/3614)) ([74da72e](https://github.com/gitify-app/gitify/commit/74da72edd9d9f728caf4c8c65252c4f2eafcb6ce))
* **deps-core:** update electron-menubar to v11.1.2 ([#3480](https://github.com/gitify-app/gitify/issues/3480)) ([c56b4f8](https://github.com/gitify-app/gitify/commit/c56b4f85a466566936714322e0d7e844d2f4d256))
* **deps-core:** update electron-updater to v6.8.11 ([#3467](https://github.com/gitify-app/gitify/issues/3467)) ([fbf4d98](https://github.com/gitify-app/gitify/commit/fbf4d98c84f0ad6d8e0591bfa0999b435a80ad8d))

## [7.10.0](https://github.com/gitify-app/gitify/compare/v7.9.0...v7.10.0) (2026-10-17)


### 🚀 Features

* **notifications:** rework hover actions and wrap metric pills ([#3407](https://github.com/gitify-app/gitify/issues/3407)) ([c9737b6](https://github.com/gitify-app/gitify/commit/c9737b6676bcce4daffbb4be1b990b175e90cb37))
* **notifications:** rework hover actions into a full-height rail ([c9737b6](https://github.com/gitify-app/gitify/commit/c9737b6676bcce4daffbb4be1b990b175e90cb37))
* **notifications:** show identifiers for releases and commits ([#3408](https://github.com/gitify-app/gitify/issues/3408)) ([3d6e444](https://github.com/gitify-app/gitify/commit/3d6e4442ce21446ae82c434bdc6b190ae19ec1b9))
* **notifications:** support copilot agent session ([#3384](https://github.com/gitify-app/gitify/issues/3384)) ([4e3041e](https://github.com/gitify-app/gitify/commit/4e3041eecc42cc999b1f276ab43af22ff2fb9cc3))
* release tag octicon ([#3443](https://github.com/gitify-app/gitify/issues/3443)) ([dd828ca](https://github.com/gitify-app/gitify/commit/dd828ca9176fc3d2d8a38525eeded6c803d2aa62))


### 🐛 Bug Fixes

* **ci:** stop tracking local Git worktrees ([f24dbab](https://github.com/gitify-app/gitify/commit/f24dbabd5705c413891b4b189ff4082dc0c498f3))
* **deps:** declare @graphql-codegen/typed-document-node devDependency ([#3450](https://github.com/gitify-app/gitify/issues/3450)) ([933e2ed](https://github.com/gitify-app/gitify/commit/933e2ed73ac97a2785cdbed07beb7110e8562393))
* **graphql:** support GitHub and Bitbucket schemas in the editor config ([#3451](https://github.com/gitify-app/gitify/issues/3451)) ([bd7711c](https://github.com/gitify-app/gitify/commit/bd7711c8b5b10fcd4363ff30b29b9d220b9b6e4e))
* migrate to CSS-based Primer theme provider ([#3394](https://github.com/gitify-app/gitify/issues/3394)) ([98dd13d](https://github.com/gitify-app/gitify/commit/98dd13d14eca8179433defbed28daef1047f7e34))
* **sonar:** handle app.whenReady rejection on startup (typescript:S9383) ([#3380](https://github.com/gitify-app/gitify/issues/3380)) ([50d7311](https://github.com/gitify-app/gitify/commit/50d7311c513501e0040b5898fc90110788d4dd23))
* **sonar:** resolve floating promises (typescript:S9383) ([#3359](https://github.com/gitify-app/gitify/issues/3359)) ([9c0cc59](https://github.com/gitify-app/gitify/commit/9c0cc59aae69e5b9b1f4a512b86b1b91818b7472))
* **sonar:** resolve nested ternary in review sort (typescript:S3358) ([#3376](https://github.com/gitify-app/gitify/issues/3376)) ([45891c3](https://github.com/gitify-app/gitify/commit/45891c3c6f4c217992cf206b59e4a0f32933d034))
* **sonar:** resolve S9383 floating promises ([9c0cc59](https://github.com/gitify-app/gitify/commit/9c0cc59aae69e5b9b1f4a512b86b1b91818b7472))
* stabilize account scopes icon components ([#3393](https://github.com/gitify-app/gitify/issues/3393)) ([a547cd8](https://github.com/gitify-app/gitify/commit/a547cd89004bd2960f12ad4ef639cf14caaa770c))
* test helper ([e348056](https://github.com/gitify-app/gitify/commit/e348056b36dd312eaf18d1359669660050f7d3da))
* validate OAuth state on the web-flow callback ([#3444](https://github.com/gitify-app/gitify/issues/3444)) ([10235b2](https://github.com/gitify-app/gitify/commit/10235b243e167a7c76eafd6a3d0ebc8c575eebc7))


### 🧼 Code Refactoring

* **renderer:** codify module boundaries and decompose notification state ([#3410](https://github.com/gitify-app/gitify/issues/3410)) ([bd0e08d](https://github.com/gitify-app/gitify/commit/bd0e08de65618e8348c6fc4e1d9593a8c2752b3a))
* **renderer:** extract login validation into utils/auth ([#3413](https://github.com/gitify-app/gitify/issues/3413)) ([f7f9ba2](https://github.com/gitify-app/gitify/commit/f7f9ba2676e0ed5b4703df6f7a0bc8441d1d1485))
* **renderer:** extract notification list builders into utils ([#3412](https://github.com/gitify-app/gitify/issues/3412)) ([e41ab92](https://github.com/gitify-app/gitify/commit/e41ab92173f5ffd63a836b1cde6fde4f9ed1c749))
* **renderer:** relocate shortcut-registration store into stores ([#3411](https://github.com/gitify-app/gitify/issues/3411)) ([f25d64f](https://github.com/gitify-app/gitify/commit/f25d64fe3b634db026f14b0ff2cc8cb4643336ee))
* **renderer:** use function declarations for React components ([#3421](https://github.com/gitify-app/gitify/issues/3421)) ([26abebd](https://github.com/gitify-app/gitify/commit/26abebd4f23c5d0f577379293160a12f1846dd0e))
* **sonar:** avoid awaiting promises sequentially in loops (S9382) ([77a5fb8](https://github.com/gitify-app/gitify/commit/77a5fb87b48942344842d1fef723de9012d9f490))
* **sonar:** avoid awaiting promises sequentially in loops (typescript:S9382) ([#3358](https://github.com/gitify-app/gitify/issues/3358)) ([77a5fb8](https://github.com/gitify-app/gitify/commit/77a5fb87b48942344842d1fef723de9012d9f490))
* **sonar:** mark component props as read-only (typescript:S6759) ([#3448](https://github.com/gitify-app/gitify/issues/3448)) ([f7617e7](https://github.com/gitify-app/gitify/commit/f7617e75cb8935fa65d0bc2ce64cb206479fb29d))
* **sonar:** reduce NotificationList cognitive complexity (typescript:S3776) ([#3372](https://github.com/gitify-app/gitify/issues/3372)) ([2d1a4b5](https://github.com/gitify-app/gitify/commit/2d1a4b5cf683fb5f1a7f1aac587cf6c577d56c4e))


### 📚 Documentation

* add emoji headings to the README ([#3418](https://github.com/gitify-app/gitify/issues/3418)) ([a887e83](https://github.com/gitify-app/gitify/commit/a887e836125538de34ec50129a607c5828d2199d))
* adopt the organization-wide code of conduct ([#3414](https://github.com/gitify-app/gitify/issues/3414)) ([c734d7a](https://github.com/gitify-app/gitify/commit/c734d7a878c37602179537c050cec9625457ed77))
* emoji headings in the contributing guide ([#3419](https://github.com/gitify-app/gitify/issues/3419)) ([756a77d](https://github.com/gitify-app/gitify/commit/756a77dee1a0147d5c961a277c1117c2c774fd6f))


### 🤖 Continuous Integration

* guard CI dependency version compatibility ([#3445](https://github.com/gitify-app/gitify/issues/3445)) ([5dfa48e](https://github.com/gitify-app/gitify/commit/5dfa48e448571821df32ab5f090d736fbfa02b30))
* refactor renovate.json configuration for clarity ([#3377](https://github.com/gitify-app/gitify/issues/3377)) ([d04db40](https://github.com/gitify-app/gitify/commit/d04db4028cd5534664faed52615ac46e797754fb))
* teach actionlint the ubuntu-26.04-arm runner label ([#3375](https://github.com/gitify-app/gitify/issues/3375)) ([3110760](https://github.com/gitify-app/gitify/commit/31107609151aa027ea70e0a2ee46ead2bab39475))


### 📦 Dependency Updates (Core)

* **deps-core:** update @primer/octicons-react to v19.40.0 ([#3435](https://github.com/gitify-app/gitify/issues/3435)) ([eafbbfb](https://github.com/gitify-app/gitify/commit/eafbbfb0c0acdcf6975718c9a9163a0af9dcc809))
* **deps-core:** update @primer/react to v38.40.1 ([#3378](https://github.com/gitify-app/gitify/issues/3378)) ([36b6b22](https://github.com/gitify-app/gitify/commit/36b6b22f586ad34021f6ef735f12429465eef5e0))
* **deps-core:** update electron to v44.7.0 ([#3398](https://github.com/gitify-app/gitify/issues/3398)) ([dccf749](https://github.com/gitify-app/gitify/commit/dccf749c8eae049b8decdaaa4372524e188b9b7a))
* **deps-core:** update electron to v44.7.1 ([#3446](https://github.com/gitify-app/gitify/issues/3446)) ([5cec8cc](https://github.com/gitify-app/gitify/commit/5cec8ccc656607603aea2294c8631bf0911412a6))
* **deps-core:** update electron to v44.7.2 ([#3453](https://github.com/gitify-app/gitify/issues/3453)) ([159bee3](https://github.com/gitify-app/gitify/commit/159bee3992f481a19ede404e97ffc3adaa094c54))
* **deps-core:** update electron-menubar to v11.1.1 ([#3342](https://github.com/gitify-app/gitify/issues/3342)) ([261e656](https://github.com/gitify-app/gitify/commit/261e65657d385e5195a5c600d2d554de4db6f44f))

## [7.9.0](https://github.com/gitify-app/gitify/compare/v7.8.0...v7.9.0) (2026-10-04)


### 🚀 Features

* **filters:** add catch-all `other` filter value to all sections ([#3354](https://github.com/gitify-app/gitify/issues/3354)) ([dd1eb7a](https://github.com/gitify-app/gitify/commit/dd1eb7a105156d8ea891dd995832406224c73fa9))
* **filters:** search by title keyword ([#3355](https://github.com/gitify-app/gitify/issues/3355)) ([3cbc13d](https://github.com/gitify-app/gitify/commit/3cbc13d3431897750ac38a01dd0c679abfcbc65a))
* **gitea:** accept optional ports in instance hostnames ([#3344](https://github.com/gitify-app/gitify/issues/3344)) ([73f9479](https://github.com/gitify-app/gitify/commit/73f94798aa7b4238d9a28116a694d1f9254ee8b8))
* **gitea:** allow explicit HTTP instance origins ([#3345](https://github.com/gitify-app/gitify/issues/3345)) ([32d6d7b](https://github.com/gitify-app/gitify/commit/32d6d7b79574f4e9c7b2353bbfa94cf2e545365a))
* **github:** add support for parent and sub issues ([#3279](https://github.com/gitify-app/gitify/issues/3279)) ([f7763e7](https://github.com/gitify-app/gitify/commit/f7763e73c989a458f6ed912f9c69078d836775c0))
* **metrics:** prepend issue fields as formatted labels ([#3276](https://github.com/gitify-app/gitify/issues/3276)) ([3e8a4c4](https://github.com/gitify-app/gitify/commit/3e8a4c466d703e9141ebc64de230cf5a46c00436))
* sign in with an existing GitHub CLI login ([#3316](https://github.com/gitify-app/gitify/issues/3316)) ([9b4eb34](https://github.com/gitify-app/gitify/commit/9b4eb343acc6668d0aaa27f4a153f02382318f35))


### 🐛 Bug Fixes

* `[@primer](https://github.com/primer)` motion animations for refresh ([#3289](https://github.com/gitify-app/gitify/issues/3289)) ([ccb9983](https://github.com/gitify-app/gitify/commit/ccb9983a4ecb33be195b3b0516188819bb98ed0e))
* align playwright versions ([#3299](https://github.com/gitify-app/gitify/issues/3299)) ([5544abe](https://github.com/gitify-app/gitify/commit/5544abeecfd962d6f7a3e51bdaafe1a45aa4bb75))
* **ci:** patch app-builder-lib keychain password for macOS signing ([#3284](https://github.com/gitify-app/gitify/issues/3284)) ([aa5f25d](https://github.com/gitify-app/gitify/commit/aa5f25d1df38f177cbcd3f7d643a857e4c26a8d8))
* **filter:** add missing commenter option in search tooltip ([#3356](https://github.com/gitify-app/gitify/issues/3356)) ([c33ff36](https://github.com/gitify-app/gitify/commit/c33ff36bf5ef6117947af5e82ea3c9e2662b054b))
* keep glass dropdown options readable in dark mode ([#3317](https://github.com/gitify-app/gitify/issues/3317)) ([aa79c60](https://github.com/gitify-app/gitify/commit/aa79c609ed7707ddc7587de5cd1b39e45a7e6994))
* restore Linux glass label tooltip contrast ([#3343](https://github.com/gitify-app/gitify/issues/3343)) ([c378ba6](https://github.com/gitify-app/gitify/commit/c378ba6b7c859d63e38234b0cdaa96b0a4819667))
* **sonar:** make JSX element spacing explicit (S6772) ([#3369](https://github.com/gitify-app/gitify/issues/3369)) ([5366d12](https://github.com/gitify-app/gitify/commit/5366d122f150eea5090404cf1884b80441f3788c))
* **sonar:** throw TypeError after type check (S7786) ([#3368](https://github.com/gitify-app/gitify/issues/3368)) ([e5fdcb3](https://github.com/gitify-app/gitify/commit/e5fdcb3de923743edcebe35c063ccd1a2950df7f))
* support standalone GNOME tray integration ([#3297](https://github.com/gitify-app/gitify/issues/3297)) ([72ccf73](https://github.com/gitify-app/gitify/commit/72ccf7351ab159b335fac550faeb880a7c5302b2))


### ⚡️ Performance

* virtualize the notification list ([#3319](https://github.com/gitify-app/gitify/issues/3319)) ([e2fea1a](https://github.com/gitify-app/gitify/commit/e2fea1ae2c0303e70d5196584aa4aad3b3a2f8c9))


### 🧼 Code Refactoring

* **sonar:** prefer optional chaining (S6582) ([#3367](https://github.com/gitify-app/gitify/issues/3367)) ([30fd086](https://github.com/gitify-app/gitify/commit/30fd0863ec8199a87dd466e8c304b567d6194244))
* **sonar:** resolve async functions without await (typescript:S7503) ([#3361](https://github.com/gitify-app/gitify/issues/3361)) ([3c46eff](https://github.com/gitify-app/gitify/commit/3c46efffc22924fb060a2596da1a882e171a1e55))
* **sonar:** resolve nested ternary operators (typescript:S3358) ([#3360](https://github.com/gitify-app/gitify/issues/3360)) ([ce299a4](https://github.com/gitify-app/gitify/commit/ce299a43280a92c770fedcb622ee143b6389211d))
* **sonar:** use concise regex digit classes (S6353) ([#3365](https://github.com/gitify-app/gitify/issues/3365)) ([80473c1](https://github.com/gitify-app/gitify/commit/80473c19807eeaece03b3b3d33edf8e89fce3767))


### 📚 Documentation

* update badge labels ([e9f087c](https://github.com/gitify-app/gitify/commit/e9f087c03be8458faf85a3dc560e1ff0d0ac130e))


### 🤖 Continuous Integration

* automate release milestones and notify included pull requests ([#3357](https://github.com/gitify-app/gitify/issues/3357)) ([d3dde75](https://github.com/gitify-app/gitify/commit/d3dde75aafc72bbb83485f1e2c6f722cf8fb8440))


### 📦 Dependency Updates (Core)

* **deps-core:** update @octokit/plugin-paginate-rest to v16 ([#3351](https://github.com/gitify-app/gitify/issues/3351)) ([f09f7a6](https://github.com/gitify-app/gitify/commit/f09f7a6b57de38a727c766eea63fa96cdb31eeb3))
* **deps-core:** update @primer/css to v22.3.1 ([#3300](https://github.com/gitify-app/gitify/issues/3300)) ([1cb38d2](https://github.com/gitify-app/gitify/commit/1cb38d2c83b946726f7b7f4bb7b7469652200556))
* **deps-core:** update @primer/css to v22.3.2 ([#3328](https://github.com/gitify-app/gitify/issues/3328)) ([43d3532](https://github.com/gitify-app/gitify/commit/43d353243c3018fd14bfb6e1184a278a49907d5b))
* **deps-core:** update @primer/octicons-react to v19.35.0 ([#3305](https://github.com/gitify-app/gitify/issues/3305)) ([cf300ed](https://github.com/gitify-app/gitify/commit/cf300ed9e1f5ef2180f1283d1650adb698a3e8f8))
* **deps-core:** update @primer/octicons-react to v19.38.0 ([#3331](https://github.com/gitify-app/gitify/issues/3331)) ([8ea939f](https://github.com/gitify-app/gitify/commit/8ea939f745f794e9e631281aee3b5efcc35571cb))
* **deps-core:** update @primer/react to v38.38.0 ([#3286](https://github.com/gitify-app/gitify/issues/3286)) ([22ddd2b](https://github.com/gitify-app/gitify/commit/22ddd2b21ac484eae93c0f28f9856ca3dbf1722f))
* **deps-core:** update @primer/react to v38.39.0 ([#3306](https://github.com/gitify-app/gitify/issues/3306)) ([9c2ac87](https://github.com/gitify-app/gitify/commit/9c2ac87f9670a7da8c6102dd2e5a2e1faa1c1e24))
* **deps-core:** update @primer/react to v38.40.0 ([#3332](https://github.com/gitify-app/gitify/issues/3332)) ([4e814ab](https://github.com/gitify-app/gitify/commit/4e814abd0b3032c6c6320a8d14ffdf1a4aa079ff))
* **deps-core:** update electron to v44.2.0 ([#3291](https://github.com/gitify-app/gitify/issues/3291)) ([e005c55](https://github.com/gitify-app/gitify/commit/e005c556248eaff7c0a135c85702d063e68c6f40))
* **deps-core:** update electron to v44.3.0 ([#3307](https://github.com/gitify-app/gitify/issues/3307)) ([9f0ca90](https://github.com/gitify-app/gitify/commit/9f0ca905b78da0977f2953c72ba50fc0c026ef2c))
* **deps-core:** update electron to v44.4.5 ([#3333](https://github.com/gitify-app/gitify/issues/3333)) ([302c90f](https://github.com/gitify-app/gitify/commit/302c90f2c83a4bed68e0150b6045e57185e796fa))
* **deps-core:** update electron to v44.5.1 ([#3349](https://github.com/gitify-app/gitify/issues/3349)) ([5623244](https://github.com/gitify-app/gitify/commit/56232440f213d581b17c93621d52392bb05c3068))
* **deps-core:** update electron-menubar to v11.1.0 ([#3341](https://github.com/gitify-app/gitify/issues/3341)) ([7ee353a](https://github.com/gitify-app/gitify/commit/7ee353aaf7be13bbfdfeddb4886a00478b294dbd))

## [7.8.0](https://github.com/gitify-app/gitify/compare/v7.7.1...v7.8.0) (2026-09-06)


### 🚀 Features

* **metrics:** use new Issue Relates To Icon for linked issues pill ([#3277](https://github.com/gitify-app/gitify/issues/3277)) ([ed2dc66](https://github.com/gitify-app/gitify/commit/ed2dc665ecf4ed5c6c745f3bf2d8dd5282dbcbee))
* use menubar-managed popup behavior ([#3280](https://github.com/gitify-app/gitify/issues/3280)) ([168c541](https://github.com/gitify-app/gitify/commit/168c54194b7d4bedbd072953885944ec25da842e))


### 🧼 Code Refactoring

* **api:** orderby reviews no longer supported ([#3278](https://github.com/gitify-app/gitify/issues/3278)) ([f8ca915](https://github.com/gitify-app/gitify/commit/f8ca9151c0ed540434e0bcdfcead57b6de5c736c))
* **forges:** bind account-scoped adapter operations via getAccountAdapter ([#3266](https://github.com/gitify-app/gitify/issues/3266)) ([525386e](https://github.com/gitify-app/gitify/commit/525386e43339a4c82263979f987742ea0cf534ed))


### 📦 Dependency Updates (Core)

* **deps-core:** update electron to v44.1.1 ([#3270](https://github.com/gitify-app/gitify/issues/3270)) ([23afa70](https://github.com/gitify-app/gitify/commit/23afa704e595f4f409aa9148141dfb1163dbd834))

## [7.7.1](https://github.com/gitify-app/gitify/compare/v7.7.0...v7.7.1) (2026-09-04)


### 🐛 Bug Fixes

* ci vp run args ([7a41c8d](https://github.com/gitify-app/gitify/commit/7a41c8dd39d150cf28b96e6080e41d25e78fda66))
* ci vp run args ([#3250](https://github.com/gitify-app/gitify/issues/3250)) ([9154444](https://github.com/gitify-app/gitify/commit/91544449fea7f329a1977bdae6a49bbae5537b20))
* **gitlab:** list required fine-grained permissions and surface login errors ([#3264](https://github.com/gitify-app/gitify/issues/3264)) ([4cee724](https://github.com/gitify-app/gitify/commit/4cee72491a40a6e8f28d872a6355e7fea1826a16))


### 🧼 Code Refactoring

* replace `cn` util with dep ([#3256](https://github.com/gitify-app/gitify/issues/3256)) ([14eb005](https://github.com/gitify-app/gitify/commit/14eb0051bfb0ece5d1076359d3352157dfeff5e8))
* **shortcuts:** forge specific issue and pull request urls ([#3255](https://github.com/gitify-app/gitify/issues/3255)) ([730f517](https://github.com/gitify-app/gitify/commit/730f517203a4ade3914be59642430817b81e5a66))


### 📚 Documentation

* specific workflow badges ([904b0a9](https://github.com/gitify-app/gitify/commit/904b0a9bb0519997e2afc164dcb1cd73d4f58a4a))
* update gh templates ([#3254](https://github.com/gitify-app/gitify/issues/3254)) ([7ee14d0](https://github.com/gitify-app/gitify/commit/7ee14d005286b270edbfbe9345379b23cd11e318))


### 🤖 Continuous Integration

* explicit `.nvmrc` ([986b681](https://github.com/gitify-app/gitify/commit/986b681c065d4d3f26258a82f915cb52b9f3eff8))
* explicit `.nvmrc` ([#3251](https://github.com/gitify-app/gitify/issues/3251)) ([12d4fca](https://github.com/gitify-app/gitify/commit/12d4fca463cd1e0b9dd8e9eea8a7b36f34da0d45))
* use setup-vp for JavaScript tooling ([#3245](https://github.com/gitify-app/gitify/issues/3245)) ([3c9e6dc](https://github.com/gitify-app/gitify/commit/3c9e6dc507b2035da9457aeb4d30d185eed8546c))


### 📦 Dependency Updates (Core)

* **deps-core:** update @octokit/openapi-types to v29 ([#3241](https://github.com/gitify-app/gitify/issues/3241)) ([fc08ce2](https://github.com/gitify-app/gitify/commit/fc08ce28c5c43cb34be395817d5e0d5072c3cb1d))
* **deps-core:** update @octokit/openapi-types to v29.0.1 ([#3246](https://github.com/gitify-app/gitify/issues/3246)) ([2054df0](https://github.com/gitify-app/gitify/commit/2054df0afc7c403208b52f6780924c7ad827b19e))
* **deps-core:** update @octokit/types to v18 ([#3248](https://github.com/gitify-app/gitify/issues/3248)) ([1d185fb](https://github.com/gitify-app/gitify/commit/1d185fb962755c2fbef1e8e0f6b0309000c97f63))
* **deps-core:** update @primer/react to v38.37.0 ([#3269](https://github.com/gitify-app/gitify/issues/3269)) ([05eb43e](https://github.com/gitify-app/gitify/commit/05eb43e4e8f10cd80ecb3fbf482e563cc3d546ca))
* **deps-core:** update electron to v43.5.1 ([#3265](https://github.com/gitify-app/gitify/issues/3265)) ([af9c3df](https://github.com/gitify-app/gitify/commit/af9c3df49057f1c6483486e09af6149e235be5d6))
* **deps-core:** update electron to v44.1.0 ([#3267](https://github.com/gitify-app/gitify/issues/3267)) ([70f3bd2](https://github.com/gitify-app/gitify/commit/70f3bd22206387d77d972fe246eccb6361ff77a7))
* **deps-core:** update octokit ([#3258](https://github.com/gitify-app/gitify/issues/3258)) ([3600bf4](https://github.com/gitify-app/gitify/commit/3600bf4e48762ff701011db16b41d31b8339a32e))

## [7.7.0](https://github.com/gitify-app/gitify/compare/v7.6.0...v7.7.0) (2026-08-26)


### 🚀 Features

* **forge:** add GitLab support ([#3225](https://github.com/gitify-app/gitify/issues/3225)) ([6711eb7](https://github.com/gitify-app/gitify/commit/6711eb71d6986cea6ac7f9e6363ca2d74e6ff081))
* **gitlab:** add brand icon and platform types ([c86e798](https://github.com/gitify-app/gitify/commit/c86e798a9061de363267b5a73a543b7c7ab36f46))
* **gitlab:** add forge adapter backed by the to-do API ([b917ac6](https://github.com/gitify-app/gitify/commit/b917ac63d3ad4307179980412bcafd434cb9f7a2))
* **gitlab:** add GitLabTodo subject type ([cb66678](https://github.com/gitify-app/gitify/commit/cb66678ee7a43ef1612eba4f5556a26c3b876654))
* **gitlab:** add personal access token login route ([fdefd7b](https://github.com/gitify-app/gitify/commit/fdefd7b3fa8f66ed7137209fcb66d4e65a4b8011))


### 🐛 Bug Fixes

* **deps:** declare Vitest test dependencies ([e34b6d8](https://github.com/gitify-app/gitify/commit/e34b6d87f8870ad08ad9ca87b594d17386142fad))
* **gitlab:** bound to-do pagination ([8c2fbe5](https://github.com/gitify-app/gitify/commit/8c2fbe50f559ed594726867999ba970d8f380b9d))
* **gitlab:** correct the to-do actor, draft state and action mappings ([fa12e89](https://github.com/gitify-app/gitify/commit/fa12e89decec2affc3cb9e546b00c3471e7951de))
* **gitlab:** remove the duplicate mark-as-done action ([364e125](https://github.com/gitify-app/gitify/commit/364e1252e5516c94854578a9d83c5fe8346de192))
* **notifications:** keep the GitLab brand name in the subject type label ([f54bf69](https://github.com/gitify-app/gitify/commit/f54bf69a0304e55ee0339e01e489a39229fd938b))


### 🧼 Code Refactoring

* **gitlab:** fetch login metadata in parallel and log dropped failures ([7b34c09](https://github.com/gitify-app/gitify/commit/7b34c0989d4ae9e03d0aa4fab409a662c5c10cf0))


### 📚 Documentation

* add GitLab to the supported forge matrix ([7c3a465](https://github.com/gitify-app/gitify/commit/7c3a465e6e38d40c866235a845a556b5b2ff2e38))
* assign GitLab forge maintainer and codeowner ([cad5e7d](https://github.com/gitify-app/gitify/commit/cad5e7d9f00a9c00d65bbf35f77c615c3474bec1))

## [7.6.0](https://github.com/gitify-app/gitify/compare/v7.5.0...v7.6.0) (2026-08-26)


### 🚀 Features

* **linux:** add opt-in X11 backend for tray-anchored positioning ([#3218](https://github.com/gitify-app/gitify/issues/3218)) ([d7df927](https://github.com/gitify-app/gitify/commit/d7df92723a68c029b374d575f08986d7a00127db))
* **updater:** add setting to opt-out of update notifications ([#3201](https://github.com/gitify-app/gitify/issues/3201)) ([54cf67a](https://github.com/gitify-app/gitify/commit/54cf67a1659f0899d9226e8e2062ddb5dfd56978))


### 📚 Documentation

* Update CONTRIBUTING.md ([d0a462b](https://github.com/gitify-app/gitify/commit/d0a462b9b0e4b869c93a5ece06ed2d95cfc8a720))


### 📦 Dependency Updates (Core)

* **deps-core:** update @octokit/request to v10.0.15 ([#3223](https://github.com/gitify-app/gitify/issues/3223)) ([7c74375](https://github.com/gitify-app/gitify/commit/7c74375ecbbaa67c8f619bb6193d46e9f0a8bdfe))
* **deps-core:** update @primer/react to v38.36.0 ([#3219](https://github.com/gitify-app/gitify/issues/3219)) ([ec10db1](https://github.com/gitify-app/gitify/commit/ec10db1ac999a4a3d8c5ee9040601557fc69f5ba))

## [7.5.0](https://github.com/gitify-app/gitify/compare/v7.4.0...v7.5.0) (2026-08-22)


### 🚀 Features

* **github:** improve pr enriched data ([#3204](https://github.com/gitify-app/gitify/issues/3204)) ([13aeba7](https://github.com/gitify-app/gitify/commit/13aeba72cc6f049b773f4597d50f6e3a69aaa260))


### 🐛 Bug Fixes

* **deps-core:** pin electron to 43.2.0 to restore Linux tray icons ([#3208](https://github.com/gitify-app/gitify/issues/3208)) ([73fb716](https://github.com/gitify-app/gitify/commit/73fb716da6ca219f36952bb3898a0d37327f592d))
* menubar icon state ([#3205](https://github.com/gitify-app/gitify/issues/3205)) ([9b08a09](https://github.com/gitify-app/gitify/commit/9b08a097f665b1e80fd0a979bd4e69913a14d1f5))

## [7.4.0](https://github.com/gitify-app/gitify/compare/v7.3.3...v7.4.0) (2026-08-16)


### 🚀 Features

* **github:** format and render Bot account names ([#3183](https://github.com/gitify-app/gitify/issues/3183)) ([12efd18](https://github.com/gitify-app/gitify/commit/12efd18d1ac4437c90c855fe07fddf9bfa0445ca))
* **github:** update actor display names (managed and unmanaged) ([#3182](https://github.com/gitify-app/gitify/issues/3182)) ([5353e92](https://github.com/gitify-app/gitify/commit/5353e9231ba40df87e4b8a56e696f5b7c030c6be))
* **metrics:** improve pr review metric pill ([#3184](https://github.com/gitify-app/gitify/issues/3184)) ([9db47c8](https://github.com/gitify-app/gitify/commit/9db47c879a9967765fb7a84fb8e20363c16d5ec8))


### 🐛 Bug Fixes

* **forge/github:** sanitize gql query docs based on gated feature compatibility ([#3178](https://github.com/gitify-app/gitify/issues/3178)) ([6ae87ca](https://github.com/gitify-app/gitify/commit/6ae87cad593e762edc7a54aa0bc3cba1cb34cc78))

## [7.3.3](https://github.com/gitify-app/gitify/compare/v7.3.2...v7.3.3) (2026-08-12)


### 🐛 Bug Fixes

* **metrics:** fetch stacked pr metrics only for GitHub Cloud ([#3175](https://github.com/gitify-app/gitify/issues/3175)) ([bfd2672](https://github.com/gitify-app/gitify/commit/bfd267267960d9b5254594de7d98f39e38deff9f))

## [7.3.2](https://github.com/gitify-app/gitify/compare/v7.3.1...v7.3.2) (2026-08-09)


### 🐛 Bug Fixes

* keep the scroll fade ramping in packaged builds ([#3170](https://github.com/gitify-app/gitify/issues/3170)) ([ef2aec0](https://github.com/gitify-app/gitify/commit/ef2aec062f27de8b54b01394696c492825b90fa9))

## [7.3.1](https://github.com/gitify-app/gitify/compare/v7.3.0...v7.3.1) (2026-08-08)


### 🐛 Bug Fixes

* restart to install update, and three update-flow bugs ([#3167](https://github.com/gitify-app/gitify/issues/3167)) ([01fed23](https://github.com/gitify-app/gitify/commit/01fed233f579a802ae2c03150095485714e777c8))

## [7.3.0](https://github.com/gitify-app/gitify/compare/v7.2.0...v7.3.0) (2026-08-08)


### 🚀 Features

* **metrics:** add pills for issue and stacked ([#3159](https://github.com/gitify-app/gitify/issues/3159)) ([c0b8718](https://github.com/gitify-app/gitify/commit/c0b8718e23f66faaf89212207201e2b38d27b2ea))
* **theme:** add a Glass option to show status icon colors ([19fa9fd](https://github.com/gitify-app/gitify/commit/19fa9fddf9222f028ebfaa6ce1d1390980058871))
* **theme:** add a Glass option to show status icon colors ([#3158](https://github.com/gitify-app/gitify/issues/3158)) ([a17ca8a](https://github.com/gitify-app/gitify/commit/a17ca8ac708ab6daa0286b966c50d4737956573c))
* **theme:** add design-language chrome token layer via [@theme](https://github.com/theme) inline ([f21a27a](https://github.com/gitify-app/gitify/commit/f21a27a63f3c782ee3115c9b494e71c30fe0b9d5))
* **theme:** add design-language settings axis with Classic/Glass selector ([21e4c9a](https://github.com/gitify-app/gitify/commit/21e4c9ac34e351f4c5e2a590d99168235597c98d))
* **theme:** add Glass design language ([#3130](https://github.com/gitify-app/gitify/issues/3130)) ([3505bbe](https://github.com/gitify-app/gitify/commit/3505bbec526cfc0125bfa31e8318f78918aa7eea))
* **theme:** add Glass shell surfaces with per-platform material branch ([b4c1e5e](https://github.com/gitify-app/gitify/commit/b4c1e5e25a22468b011428b3e9ad05cbb9d4564d))
* **theme:** add useAppearance hook with design-language root attributes ([83126c1](https://github.com/gitify-app/gitify/commit/83126c1c8d977c4f4b515735dd1de3a9ed891b07))
* **theme:** apply Glass to controls, list rows, and overlays ([fe3afab](https://github.com/gitify-app/gitify/commit/fe3afab181d362e778495e161c725417f9ae5ace))
* **theme:** bare the Glass account-profile button inside account cards ([22ab3d0](https://github.com/gitify-app/gitify/commit/22ab3d0a86c54e0330608a9f6fd675cd9b1203d0))
* **theme:** degrade Glass to solid under reduced transparency / contrast ([e5859d6](https://github.com/gitify-app/gitify/commit/e5859d61e8bc7344e539892216fdf32017389a0c))
* **theme:** desaturate Glass status palette toward a native tone ([627957e](https://github.com/gitify-app/gitify/commit/627957e87ee7b53b34f0d5e7275262a187db84c2))
* **theme:** dissolve sidebar into unified Glass and mute the primary CTA ([d9065bd](https://github.com/gitify-app/gitify/commit/d9065bdb00bbf66aa9cef43db41f23970911b85f))
* **theme:** float the Glass account header directly on the glass ([3aa607a](https://github.com/gitify-app/gitify/commit/3aa607a51ecaf8c3114197db8adcc1c9119b3593))
* **theme:** lighten Glass tints, soften blur, and use a translucent nav selection ([fb7fae2](https://github.com/gitify-app/gitify/commit/fb7fae21c6cba44353d21319c28b981c27a32d7b))
* **theme:** make Glass translucency always-on and add a visible sidebar divider ([86dcbf9](https://github.com/gitify-app/gitify/commit/86dcbf9c98d057443ccf489b3ecb0da373e278af))
* **theme:** make the sidebar logo follow the icon colour under Glass ([80b6298](https://github.com/gitify-app/gitify/commit/80b6298347b809ed390c0eeb5af06aa6753d94d6))
* **theme:** re-add high contrast for Classic, driven by the setting and the OS ([1446862](https://github.com/gitify-app/gitify/commit/1446862f5ed199dabe021c8b6ee94d97c7c195c9))
* **theme:** refine Glass surfaces ([26a88db](https://github.com/gitify-app/gitify/commit/26a88db642f0049fbc6397ca3d5eba205a941534))
* **theme:** soften notification grouping bands and count pills under Glass ([10db05d](https://github.com/gitify-app/gitify/commit/10db05d5e60aded26ff7832b55ef524d4dd9b113))
* **theme:** wire macOS window vibrancy via IPC for Glass ([8ecbe70](https://github.com/gitify-app/gitify/commit/8ecbe701746e90027c7d5d964b7ed50db2a2f2b3))
* **ui:** fade scrollable content at the top and bottom edges ([#3124](https://github.com/gitify-app/gitify/issues/3124)) ([cd6a1ad](https://github.com/gitify-app/gitify/commit/cd6a1ad8435f261318c21ddef87706204e1b7ec3))


### 🐛 Bug Fixes

* **bitbucket:** fallback for missing notification URLs ([#3131](https://github.com/gitify-app/gitify/issues/3131)) ([0fbe08f](https://github.com/gitify-app/gitify/commit/0fbe08f732dfdf2eaf0125b838fca801d8d4ed0a))
* correct online state on startup instead of waiting for a network event ([#3147](https://github.com/gitify-app/gitify/issues/3147)) ([1110bde](https://github.com/gitify-app/gitify/commit/1110bdea52018e0a31b3a7614f36c6aa1bda193e))
* online state ([3d45a5d](https://github.com/gitify-app/gitify/commit/3d45a5d77f775e6cf3b1a3ef3f9c824fd4df2cb1))
* rollback failed notification interaction with visual warning ([#3145](https://github.com/gitify-app/gitify/issues/3145)) ([cfa12a2](https://github.com/gitify-app/gitify/commit/cfa12a24ef2b93ff8d4edf8eaaccea24cd808130))
* seed online status from the online manager on first render ([b5f72e2](https://github.com/gitify-app/gitify/commit/b5f72e276f761df7bf6a3f24c4be345f045e1d5b))
* sonarqube issues ([046bb8e](https://github.com/gitify-app/gitify/commit/046bb8ecf6b5a5073b97b6b7aa3e91ada8befe22))
* **theme:** construct a transparent vibrant window on macOS so Glass material shows ([9cc01ea](https://github.com/gitify-app/gitify/commit/9cc01ea3df7aaced3287949c056b5635e902cbfd))
* **theme:** harden the native-theme sync ([9b3df25](https://github.com/gitify-app/gitify/commit/9b3df2524148c75cff5c8423c139d1a55a29ab00))
* **theme:** keep Glass status icons monochrome ([39744c0](https://github.com/gitify-app/gitify/commit/39744c01e0a704844687dd940bf1e8cf343005c0))
* **theme:** keep Glass translucent after a runtime Classic to Glass switch ([f926d56](https://github.com/gitify-app/gitify/commit/f926d56c02eebe594cb7ed40807c2be0cd5d172e))
* **theme:** make Glass vibrancy show the real desktop on macOS ([11433a1](https://github.com/gitify-app/gitify/commit/11433a131de2146fed642444eca0a996d3fc0ddc))
* **theme:** resolve Glass tokens under the System theme ([5242380](https://github.com/gitify-app/gitify/commit/5242380e59e1a830a4c4458d8517008eb9f49ab4))
* **theme:** resolve the base colour tokens under the System theme ([3d77d37](https://github.com/gitify-app/gitify/commit/3d77d37d28907f468e524edc60bf923336470c58))
* **theme:** restore the notification status icon colours ([850f7c0](https://github.com/gitify-app/gitify/commit/850f7c00787a5ba95ea49cb40767ad212625530f))


### 🧼 Code Refactoring

* **api:** configure gc and stale time ([#3146](https://github.com/gitify-app/gitify/issues/3146)) ([a9c0021](https://github.com/gitify-app/gitify/commit/a9c0021db9653412841457e5ca87152a9195a265))
* **bitbucket:** simplify repo url transform ([#3133](https://github.com/gitify-app/gitify/issues/3133)) ([c15b323](https://github.com/gitify-app/gitify/commit/c15b3230a9139f501ccd07f9a1aa17a6549993aa))
* **components:** import Primer directly instead of the ui barrel ([da34ca4](https://github.com/gitify-app/gitify/commit/da34ca49b7cf2faf50fed5aba95ac864e70d672f))
* correct online state before any query can run ([223992f](https://github.com/gitify-app/gitify/commit/223992f8560f6cf78de1496bdc2fb616fd4f724a))
* **settings:** drop the redundant "value display" comments ([a421629](https://github.com/gitify-app/gitify/commit/a421629e8256303446c210b4e02ec43773575460))
* simplify bitbucket repo url ([c15b323](https://github.com/gitify-app/gitify/commit/c15b3230a9139f501ccd07f9a1aa17a6549993aa))
* **theme:** drop the redundant light-dark scoping comment ([6c03cf7](https://github.com/gitify-app/gitify/commit/6c03cf7c5429d3d587f8429fa96164589f6c6591))
* **theme:** route renderer through app-owned ui/ layer with import boundary ([ab9fc5b](https://github.com/gitify-app/gitify/commit/ab9fc5b586ee41879afc02f6325c290c692b7d9f))
* **theme:** source the base colour tokens from Primer ([#3148](https://github.com/gitify-app/gitify/issues/3148)) ([28a3566](https://github.com/gitify-app/gitify/commit/28a3566af0ed4e6d68287d28f26807ac1361b637))
* **theme:** trim non-essential comments ([90dc3f3](https://github.com/gitify-app/gitify/commit/90dc3f3cff31a490e0fb84fca592db56df82ad81))


### 🤖 Continuous Integration

* deploy website after the release pipeline publishes ([#3123](https://github.com/gitify-app/gitify/issues/3123)) ([da807d2](https://github.com/gitify-app/gitify/commit/da807d2b8f9e5a4889a358ae495850657b24aeb2))
* format contributors section as unordered list ([#3126](https://github.com/gitify-app/gitify/issues/3126)) ([a9726d3](https://github.com/gitify-app/gitify/commit/a9726d30ae244e49fa7051d845fb4366407b4ecd))
* skip release PR generation when a release was just created ([#3120](https://github.com/gitify-app/gitify/issues/3120)) ([4fc6f83](https://github.com/gitify-app/gitify/commit/4fc6f8316e76fe7e33e887b735c768d689bd4574))

## [7.2.0](https://github.com/gitify-app/gitify/compare/v7.1.1...v7.2.0) (2026-07-29)


### 🚀 Features

* **macos:** launch as an agent app so no dock tile is ever created ([#3117](https://github.com/gitify-app/gitify/issues/3117)) ([b60df93](https://github.com/gitify-app/gitify/commit/b60df9345772d94d1e34acf730dae42a7c4851ae))


### 🐛 Bug Fixes

* **notifications:** drop subject type suffix from native notification body ([#3113](https://github.com/gitify-app/gitify/issues/3113)) ([585a2a9](https://github.com/gitify-app/gitify/commit/585a2a9e4781f12d2559726bb2020ca841922ae8))


### ⚡️ Performance

* **notifications:** refresh enriched details when window regains focus ([#3118](https://github.com/gitify-app/gitify/issues/3118)) ([ffc699c](https://github.com/gitify-app/gitify/commit/ffc699cc1ac8fffaa3e03182e6ce65ef008b7f1a))
* **notifications:** respect server-recommended poll interval ([#3116](https://github.com/gitify-app/gitify/issues/3116)) ([ea302a5](https://github.com/gitify-app/gitify/commit/ea302a5aa70d38b92317cb3005670ea27f26a976))
* **notifications:** skip re-enrichment of unchanged notifications ([#3102](https://github.com/gitify-app/gitify/issues/3102)) ([2ff02e1](https://github.com/gitify-app/gitify/commit/2ff02e148bc43960860271d4c4b9b54d767e7d01))


### 🧼 Code Refactoring

* vite config ([#3110](https://github.com/gitify-app/gitify/issues/3110)) ([d09ef0a](https://github.com/gitify-app/gitify/commit/d09ef0a05ac2260ee95f8f3d08e524dcb43a7723))


### 🤖 Continuous Integration

* add `core-deps` scope to surface within release-please generated changelog/release notes ([#3114](https://github.com/gitify-app/gitify/issues/3114)) ([672ce07](https://github.com/gitify-app/gitify/commit/672ce07a0a79573f7d244aaa4bfca8b50455d5d1))
* add release labeling ([#3112](https://github.com/gitify-app/gitify/issues/3112)) ([32aaf29](https://github.com/gitify-app/gitify/commit/32aaf29d1a89b3b7e684a5b12f84253f09a2ca0e))
* credit contributors in published release notes ([#3109](https://github.com/gitify-app/gitify/issues/3109)) ([968715f](https://github.com/gitify-app/gitify/commit/968715f7f6e35768c036cf97c14a3dd5682cc981))
* defer release-please PR creation while a draft release is pending ([#3108](https://github.com/gitify-app/gitify/issues/3108)) ([25d7f9b](https://github.com/gitify-app/gitify/commit/25d7f9bcb6c2a3aa3b43d11c9c3b3677034f81d7))

## [7.1.1](https://github.com/gitify-app/gitify/compare/v7.1.0...v7.1.1) (2026-07-29)


### 🐛 Bug Fixes

* re-hide macos dock icon after parentless dialogs ([#3100](https://github.com/gitify-app/gitify/issues/3100)) ([8f4b33a](https://github.com/gitify-app/gitify/commit/8f4b33a54ccdbfc9295ed4cdf35528cf3adfdd08))


### 🏗️ Build System

* update labeler for perf semantic commit type ([#3105](https://github.com/gitify-app/gitify/issues/3105)) ([9d29de4](https://github.com/gitify-app/gitify/commit/9d29de427cb9d9dcc91193b307ffd6558905200c))


### 🤖 Continuous Integration

* publish draft release by id to avoid HTTP 422 on tag lookup ([#3098](https://github.com/gitify-app/gitify/issues/3098)) ([c83528d](https://github.com/gitify-app/gitify/commit/c83528dd93b0239aa26e9650547628ef4dc7c024))
* update perf emoji ([b6c9c6e](https://github.com/gitify-app/gitify/commit/b6c9c6ef8683749fa816eefc30ecf55d8b997938))

## [7.1.0](https://github.com/gitify-app/gitify/compare/v7.0.1...v7.1.0) (2026-07-27)


### 🚀 Features

* **notifications:** include repository name and subject type in native Windows OS notifications ([#3058](https://github.com/gitify-app/gitify/issues/3058)) ([ec0701c](https://github.com/gitify-app/gitify/commit/ec0701c00a6c7359f2425ef48691fb7a71e2bb17))


### 🐛 Bug Fixes

* drop cached forge clients on app reset ([#3071](https://github.com/gitify-app/gitify/issues/3071)) ([316ab00](https://github.com/gitify-app/gitify/commit/316ab003329a8fcc04578d795006514df8a3b454))


### 🧼 Code Refactoring

* retire fetch type notification setting ([#3070](https://github.com/gitify-app/gitify/issues/3070)) ([94f37e2](https://github.com/gitify-app/gitify/commit/94f37e2f09b52384fbb0edc02c9153615387c6f6))


### 🤖 Continuous Integration

* add emoji prefixes to release-please changelog sections ([#3095](https://github.com/gitify-app/gitify/issues/3095)) ([47ec087](https://github.com/gitify-app/gitify/commit/47ec08709845e38e2a7c7285b48a4dec7ce3446b))
