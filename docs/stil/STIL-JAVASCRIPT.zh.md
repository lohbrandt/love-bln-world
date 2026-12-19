# JavaScript 样式规则

[Deutsch](STIL-JAVASCRIPT.de.md) · [English](STIL-JAVASCRIPT.en.md) · [Français](STIL-JAVASCRIPT.fr.md) · [Español](STIL-JAVASCRIPT.es.md) · **中文** · [Русский](STIL-JAVASCRIPT.ru.md)

如有疑问，以德语版本为准。

这些规则描述 `src/web/` 中的代码已经是如何编写的。新代码遵循它们；旧代码在无论如何都要修改时再进行调整，而不单独提交重构 PR。

## 语言

- 名称、注释、测试名称和错误信息都使用**德语**：`zeichne`、`halbhoehe`、`Schwarm`、`FARBEN`。
- 名称中的变音符号和 ß 要拼写出来：`ae`、`oe`、`ue`、`ss`（`Schildkroete3D`、`groesse`、`Boerse`）。
  在注释、文本和测试名称中，允许使用变音符号。
- 只有在外部规定的情况下才使用英语：浏览器和 Node 接口（`requestAnimationFrame`、`module.exports`）、第三方库，以及没有合适德语词汇的标准术语（`seed`、`yaw`、`pitch`）。

## 命名

| 对象 | 写法 | 示例 |
|---|---|---|
| 文件 | 小写，德语，单词之间用连字符 | `raster.js`、`quallen-netz.js`、`fisch3d.js` |
| 测试 | 文件名 + `.test.js`，放在同一文件夹 | `raster.test.js` |
| 第三方代码（压缩版） | 原名 + `.min.js` | `yuka.min.js` |
| 类 | PascalCase，名词 | `Raster`、`Kamera`、`Fisch3D`、`FolgeVerhalten` |
| 图形的 3D 版本 | 名称 + `3D` | `Qualle3D`、`Seestern3D` |
| 函数、方法 | camelCase，祈使动词 | `zeichne`、`setze`、`leeren`、`stelle` |
| 返回结果的函数 | camelCase，结果用名词 | `halbhoehe`、`abstand`、`strichzeichen` |
| 变量、字段 | camelCase，名词 | `spalten`、`tiefe`、`wiegPhase` |
| 常量（固定，模块范围） | 大写加下划线 | `RAMPE`、`PROFIL_S`、`SCHWIMM_RUHE` |
| 布尔值 | 属性或疑问 | `wiegen`、`istLeer`、`hatFutter` |

- 短名称（`i`、`x`、`n`、`t`）仅用于小型循环和数学运算；此时含义写在注释中（`t` = 以秒为单位的时间）。
- 名称中在单位不明显时要标明单位：`dauerMs`、`breiteMm`、`winkelRad`。

## 文件结构

1. 第一行：注释，包含文件名和用途，`// raster.js – Zeichenraster mit Tiefenpuffer …`。
2. 其下，如有需要，放一个全大写标题的块，用于坐标、比例和性能。
3. 代码置于一个可在浏览器和 Node 中运行的外壳中：

```js
(function (wurzel) {
  "use strict";
  // …
  const API = { Raster, farbe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
```

- 没有构建步骤，不使用网络上的模块，不会有任何内容发送到互联网（参见 `CLAUDE.md`）。
- 仅在 Node 下运行的工具（例如 `src/aufkleber/fischbild.js`）不需要该外壳。

## 格式

- 缩进为两个空格，不使用制表符。
- 字符串使用双引号；反引号仅用于占位符。
- 每条语句末尾加分号。
- 默认使用 `const`；只有值会改变时才用 `let`；永远不用 `var`。
- 行长约 120 个字符以内；只有在换行能让公式更易读时，才允许更长的行。
- 有含义的数值写成带注释的常量：`const SAUM = 0.016; // Breite des dunklen Saums`。

## 注释

- 注释解释**为什么**以及单位，而不是显而易见的内容。
- 对性能敏感的代码要说明它不做什么：„`zeichne` legt nichts an"。
- 来自外部的数据（摇杆、网络）要进行检查并限制范围；注释要写明边界。

## 测试

- 使用 `node:test` 和 `node:assert/strict`，不使用其他库。
- 测试名称是描述行为的完整德语句子：
  `test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", …)`。
- 随机性只通过固定的 `seed` 产生，以确保测试可重复。
- 先写测试，再写代码（测试驱动，参见 `CLAUDE.md`）。
