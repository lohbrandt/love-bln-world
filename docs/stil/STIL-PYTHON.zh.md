# Python 风格规则

[Deutsch](STIL-PYTHON.de.md) · [English](STIL-PYTHON.en.md) · [Français](STIL-PYTHON.fr.md) · [Español](STIL-PYTHON.es.md) · **中文** · [Русский](STIL-PYTHON.ru.md)

*如有疑问，以德文版本为准。*

本规则描述 `src/riff.py`、`src/riff_server.py` 以及 `tests/python/` 中的测试已经采用的写法。
以 PEP 8 为基础；本文档与之不同之处，以本文档为准。

## 语言

- 名称、文档字符串、注释和测试名称使用**德语**：`lies_fisch`、`waehle_zuhause`、`baue_server`。
- 名称中的变音符号和 ß 要拼写出来：`ae`、`oe`、`ue`、`ss`（`zurueck`、`MAX_ZURUECK`）。
  在文档字符串、注释和文本中允许使用变音符号。
- 仅在 Python 或标准库要求时使用英语：`main`、`do_GET`、`log_message`、`setUp`。

## 命名

| 对象 | 写法 | 示例 |
|---|---|---|
| 文件、模块 | 小写、德语，单词之间用下划线 | `riff.py`、`riff_server.py`、`aufkleber.py` |
| 测试 | `test_` + 模块名，位于 `tests/python/` | `test_riff.py`、`test_aufkleber.py` |
| 类 | PascalCase，名词 | `Frisch`、`AufkleberTest` |
| 函数、方法 | snake_case，祈使动词 | `starte`、`baue_server`、`antworte`、`lies_fisch` |
| 返回结果的函数 | snake_case，结果用名词 | `fische`、`eigene_herkunft`、`kontur` |
| 变量、参数 | snake_case，名词 | `ordner`、`datei`、`zelle_b` |
| 常量（模块级） | 大写加下划线 | `HIER`、`MAX_BYTES`、`EBENEN`、`SPRACHEN` |
| 测试方法 | `test_` + snake_case 句子 | `test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick` |
| 仅供内部使用 | 前导下划线 | `_falsche_vorlage.json` |

- 短名称（`i`、`x`、`v`、`f`）仅用于小循环或表达式。
- 名称中标明单位，前提是单位不明显：`breite_mm`、`dauer_s`、`MAX_BYTES`。

## 文件结构

1. 对于直接启动的脚本，使用 `#!/usr/bin/env python3`。
2. 模块文档字符串：第一行为 `datei.py – 它做什么`，其下为调用方式、接口和边界。
3. 导入：先是标准库，按字母顺序排列；然后是自有模块。
4. 常量，然后是函数和类，最后是 `main()` 以及
   `if __name__ == "__main__": sys.exit(main())`。

## 依赖

- **仅使用标准库。** 唯一例外：一个用于检查鱼类签名（RFC 0002，参见 `CLAUDE.md`）的开源 Ed25519 库。
- 不接入互联网；服务器只绑定到 `127.0.0.1`。
- 不属于 Riff 应用本身的工具（例如预览图片）在开发中可以多做一些，但不会进入代码仓库。

## 格式

- 四个空格缩进。
- 双引号；组合文本使用 f-string。
- 每行不超过 120 个字符。
- 打开文件时始终使用 `encoding="utf-8"`；写入 JSON 时使用 `ensure_ascii=False`。
- 路径使用 `pathlib.Path`；模块所在文件夹称为 `HIER`。
- 允许使用类型注解，但不是必需的。使用的话，整个文件都要使用。

## 错误与外部数据

- 来自 U 盘、模板或网络的数据属于外部输入：检查、限制范围，且只能作为文本传递。
- 无效输入抛出 `ValueError`，并附带一条德文消息，说明允许的内容：
  `raise ValueError("form muss 'rund' oder 'rechteck' sein")`。
- 出错的 HTTP 响应为 JSON，包含 snake_case 格式的 `"art"` 字段：`{"art": "ordner_fehlt"}`。

## 测试

- 使用标准库中的 `unittest`；通过 `npm run test:unit` 运行。
- 每个主题一个测试类；测试名称是描述行为的句子。
- 测试会清理自己创建的内容（`try` / `finally` 或 `tempfile`）。
- 需要外部程序（如 Node）的测试，若缺少该程序，则使用 `unittest.skipUnless` 跳过。
- 先写测试，再写代码（测试驱动，参见 `CLAUDE.md`）。
