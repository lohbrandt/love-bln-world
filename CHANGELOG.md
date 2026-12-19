# Änderungen / Changelog

Im Zweifel gilt die deutsche Fassung. / In case of doubt, the German version applies.

[Deutsch](#deutsch) · [English](#english) · [Français](#français) · [Español](#español) · [中文](#中文) · [Русский](#русский)

## Deutsch

### Unveröffentlicht

- **Pflege zu Hause (Tamagotchi):** Füttern und Wasser wechseln einmal am Tag; ohne Pflege wird der Fisch schwach, stirbt daran aber nicht. Jeder Fisch hat sein eigenes Zeitgefühl (aus dem Erbgut). Ein Fisch lebt 1 Jahr und wird nur im Club wieder jung. Nach etwa 7 Tagen ohne Club sehnt er sich nach dem Tanzen, mit Link zum RA-Event-Guide Berlin. Gezählt wird nur in ganzen Tagen, gespeichert nur im Browser des eigenen Geräts.
- **Verzeichnis-Prototyp** (`verzeichnis/`): signiertes Log mit drei Zeugen, Schnittstelle und Prüfer, nur lokal mit Docker Compose. Ein Vorschlag an den CCC, sofern er zustimmt; Anleitung in sechs Sprachen.

### v0.1.0 – 2026-12-08 (erste Veröffentlichung)

- **RFC 0001** in sechs Sprachen: Regelwerk, Partner unter Vorbehalt, Supporter (Statements in `docs/supporters/`).
- **RFC 0002** (Konzept): USB-Stick und NFC-Chip als gleichwertige Träger, mit offen benannten Sicherheitsgrenzen.
- **Riff-App:** `python3 src/riff.py panorama|zuhause`, Fisch-Börse (zwei Fische hinaus, einer zurück), iPad-Fassung 0.1.0.
- **Sicherheit:** Server nur für diesen Rechner (Schutz vor DNS-Rebinding), Höchstzahl auch bei gleichzeitigen Anfragen.
- **Tests und CI:** Unit-Tests (JS, Python), Browser-Tests (Playwright), Prüfung auf private Daten.
- **Mitwirken:** Ordner `mitwirken/`, Vorlagen für Issues und Pull Requests, Projekt-Skill.

## English

### Unreleased

- **Care at home (Tamagotchi):** feed it and change the water once a day; without care the fish grows weak, but never dies of it. Every fish has its own sense of time (from its genes). A fish lives for 1 year and only gets young again at the club. After about 7 days without the club it longs to dance, with a link to the RA event guide Berlin. Only whole days are counted, stored only in the browser of your own device.
- **Directory prototype** (`verzeichnis/`): signed log with three witnesses, interface and checker, local only with Docker Compose. A proposal to the CCC, subject to its consent; guide in six languages.

### v0.1.0 – 2026-12-08 (first release)

- **RFC 0001** in six languages: rules, partners subject to consent, supporters (statements in `docs/supporters/`).
- **RFC 0002** (concept): USB stick and NFC chip as equal carriers, with security limits stated openly.
- **Riff app:** `python3 src/riff.py panorama|zuhause`, fish exchange (two fish out, one back), iPad edition 0.1.0.
- **Security:** server answers only this computer (DNS rebinding protection), limit holds under concurrent requests.
- **Tests and CI:** unit tests (JS, Python), browser tests (Playwright), check for private data.
- **Contributing:** `mitwirken/` folder, issue and pull request templates, project skill.

## Français

### Non publié

- **Soins à la maison (Tamagotchi) :** nourrir et changer l'eau une fois par jour ; sans soins le poisson s'affaiblit, mais n'en meurt jamais. Chaque poisson a sa propre perception du temps (selon son patrimoine génétique). Un poisson vit 1 an et ne rajeunit qu'au club. Après environ 7 jours sans club, il a envie de danser, avec un lien vers le guide des soirées RA Berlin. Seuls des jours entiers sont comptés, enregistrés uniquement dans le navigateur de ton propre appareil.
- **Prototype de répertoire** (`verzeichnis/`) : journal signé avec trois témoins, interface et vérificateur, uniquement en local avec Docker Compose. Une proposition au CCC, sous réserve de son accord ; mode d'emploi en six langues.

### v0.1.0 – 2026-12-08 (première version)

- **RFC 0001** en six langues : règles, partenaires sous réserve d'accord, soutiens (déclarations dans `docs/supporters/`).
- **RFC 0002** (concept) : clé USB et puce NFC comme supports équivalents, avec les limites de sécurité nommées ouvertement.
- **Application Riff :** `python3 src/riff.py panorama|zuhause`, bourse aux poissons (deux poissons sortent, un revient), version iPad 0.1.0.
- **Sécurité :** le serveur ne répond qu'à cet ordinateur (protection contre le DNS rebinding), la limite tient aussi en cas de requêtes simultanées.
- **Tests et CI :** tests unitaires (JS, Python), tests navigateur (Playwright), contrôle des données privées.
- **Contribuer :** dossier `mitwirken/`, modèles d'issues et de pull requests, skill du projet.

## Español

### Sin publicar

- **Cuidado en casa (Tamagotchi):** dar de comer y cambiar el agua una vez al día; sin cuidados el pez se debilita, pero nunca muere por ello. Cada pez tiene su propia percepción del tiempo (según su genoma). Un pez vive 1 año y solo rejuvenece en el club. Tras unos 7 días sin club echa de menos bailar, con un enlace a la guía de eventos de RA Berlín. Solo se cuentan días enteros, guardados solo en el navegador de tu propio dispositivo.
- **Prototipo del registro** (`verzeichnis/`): bitácora firmada con tres testigos, interfaz y verificador, solo en local con Docker Compose. Una propuesta al CCC, sujeta a su aprobación; guía en seis idiomas.

### v0.1.0 – 2026-12-08 (primera versión)

- **RFC 0001** en seis idiomas: reglas, socios sujetos a su aprobación, apoyos (declaraciones en `docs/supporters/`).
- **RFC 0002** (concepto): memoria USB y chip NFC como soportes equivalentes, con los límites de seguridad nombrados abiertamente.
- **App Riff:** `python3 src/riff.py panorama|zuhause`, bolsa de peces (dos peces salen, uno vuelve), versión iPad 0.1.0.
- **Seguridad:** el servidor solo responde a este ordenador (protección contra DNS rebinding), el límite se mantiene con peticiones simultáneas.
- **Tests y CI:** tests unitarios (JS, Python), tests de navegador (Playwright), control de datos privados.
- **Colaborar:** carpeta `mitwirken/`, plantillas de issues y pull requests, skill del proyecto.

## 中文

### 未发布

- **在家照料（电子宠物）：** 每天喂食和换水一次；没人照顾鱼会变虚弱，但不会因此死去。每条鱼都有自己的时间感（来自基因）。一条鱼活 1 年，只有在俱乐部才能重新变年轻。大约 7 天没去俱乐部，它就渴望跳舞，并附有 RA 柏林活动指南的链接。只按整天计算，只保存在你自己设备的浏览器里。
- **目录原型**（`verzeichnis/`）：带三个见证方的签名日志、接口和检查程序，仅在本机用 Docker Compose 运行。这是向 CCC 提出的建议，以其同意为前提；说明有六种语言。

### v0.1.0 – 2026-12-08（首次发布）

- **RFC 0001** 六种语言：规则、待同意的合作伙伴、支持者（声明见 `docs/supporters/`）。
- **RFC 0002**（概念）：U 盘与 NFC 芯片作为同等载体，并公开说明安全上的局限。
- **Riff 应用：** `python3 src/riff.py panorama|zuhause`，鱼交换（最多带出两条，带回一条），iPad 版 0.1.0。
- **安全：** 服务器只响应本机（防御 DNS 重绑定），并发请求时上限依然有效。
- **测试与 CI：** 单元测试（JS、Python）、浏览器测试（Playwright）、私人数据检查。
- **参与：** `mitwirken/` 文件夹、issue 与 pull request 模板、项目 skill。

## Русский

### Не выпущено

- **Уход дома (тамагочи):** кормить и менять воду раз в день; без ухода рыбка слабеет, но никогда от этого не умирает. У каждой рыбки своё чувство времени (из генов). Рыбка живёт 1 год и молодеет только в клубе. Примерно через 7 дней без клуба она скучает по танцам, есть ссылка на гид по вечеринкам RA Берлин. Считаются только целые дни, хранятся только в браузере твоего устройства.
- **Прототип реестра** (`verzeichnis/`): подписанный журнал с тремя свидетелями, интерфейс и проверяющий, только локально с Docker Compose. Предложение для CCC при условии его согласия; руководство на шести языках.

### v0.1.0 – 2026-12-08 (первый выпуск)

- **RFC 0001** на шести языках: правила, партнёры при условии согласия, сторонники (заявления в `docs/supporters/`).
- **RFC 0002** (концепция): USB-флешка и NFC-чип как равноправные носители, с открыто названными ограничениями безопасности.
- **Приложение Riff:** `python3 src/riff.py panorama|zuhause`, биржа рыбок (две рыбки наружу, одна обратно), версия для iPad 0.1.0.
- **Безопасность:** сервер отвечает только этому компьютеру (защита от DNS rebinding), лимит соблюдается и при одновременных запросах.
- **Тесты и CI:** модульные тесты (JS, Python), браузерные тесты (Playwright), проверка на личные данные.
- **Участие:** папка `mitwirken/`, шаблоны issues и pull requests, skill проекта.
