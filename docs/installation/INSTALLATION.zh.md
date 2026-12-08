# 安装并启动小丑鱼礁

[Deutsch](INSTALLATION.de.md) · [English](INSTALLATION.en.md) · [Français](INSTALLATION.fr.md) · [Español](INSTALLATION.es.md) · [中文](INSTALLATION.zh.md) · [Русский](INSTALLATION.ru.md)

_译文。如有疑问，以德文版为准。_

这份指南适合所有人，不需要任何编程经验。你大约需要 15 分钟。

鱼礁有两种视图：

- **家：**你 U 盘里的小丑鱼。镜头会跟着它，它会随着房间里的音乐跳舞。
- **全景：**整个俱乐部的鱼礁，甚至可以跨多个屏幕显示，还有鱼类交易所。

一切都只在你自己的电脑上运行。没有账号，也不会向互联网发送任何内容。

## 1. 你需要准备什么

- 一台运行 macOS、Windows 或 Linux 的电脑
- 一个浏览器（Safari、Chrome、Firefox 或 Edge）
- **Python 3**（用来启动小型服务器的程序）
- **Git**（用来获取项目以及之后的更新）或者 **GitHub Desktop** 应用

## 2. 打开终端

终端是一个可以输入命令的窗口。每条命令你都要输入（或复制），然后按回车键。

| 系统 | 如何打开终端 |
|---|---|
| macOS | 按 `Cmd` + `空格`，输入“Terminal”，按回车键 |
| Windows | 按 `Windows` 键，输入“PowerShell”，按回车键 |
| Linux | 通常是 `Ctrl` + `Alt` + `T`，否则在菜单里搜索“终端” |

小提示：灰色框里的命令要原样输入。`#` 后面的文字只是说明。

## 3. 安装 Python 和 Git

先检查这两样是否已经装好：

```sh
python3 --version     # Windows：py --version
git --version
```

如果出现了版本号（例如 `Python 3.12.1`），说明都已经装好了。否则：

- **macOS：**在终端里输入 `xcode-select --install`，然后按窗口提示操作。这会同时装上 Git 和 Python 3。
- **Windows：**从 [python.org/downloads](https://www.python.org/downloads/) 下载 Python。安装时勾选 **“Add python.exe to PATH”**。从 [git-scm.com](https://git-scm.com/download/win) 下载 Git，并使用默认设置安装。之后关闭终端，再重新打开。
- **Linux（Debian、Ubuntu）：**`sudo apt install python3 git`

## 4. 获取项目

### 方式 A：使用终端（git）

```sh
cd ~                  # 进入你的用户文件夹
git clone https://github.com/lohbrandt/love-bln-world.git
cd love-bln-world
```

以后可以这样获取更新（在 `love-bln-world` 文件夹里）：

```sh
git pull
```

### 方式 B：不用终端，使用 GitHub Desktop

1. 下载并安装 [GitHub Desktop](https://desktop.github.com/)（支持 macOS 和 Windows）。克隆公开项目不需要 GitHub 账号；应用会询问，你可以跳过这一步。
2. 菜单 **File → Clone Repository → URL**，填入 `https://github.com/lohbrandt/love-bln-world`，选择目标文件夹，点击 **Clone**。
3. 以后：点击顶部的 **Fetch origin**，然后点击 **Pull origin** 来获取更新。
4. 启动（第 5 步）时你还是需要用一次终端：在 GitHub Desktop 中选择 **Repository → Open in Terminal**（Windows：**Open in Command Prompt**），它会直接在正确的文件夹里打开终端。

### 如果你更喜欢用开发环境（IDE）

IDE 是用来阅读和编辑代码的程序。推荐：[Visual Studio Code](https://code.visualstudio.com/)（免费，支持所有系统）。

1. 打开 VS Code，选择 **File → Open Folder**，然后选中 `love-bln-world` 文件夹。
2. 菜单 **Terminal → New Terminal** 会在底部打开一个终端，而且已经位于正确的文件夹。
3. 这份指南里的所有命令都可以在那里运行，包括 `git pull`。
4. 在左侧的 **Source Control**（带分支的图标）下可以看到更改；点击 **…→ Pull** 获取更新。

## 5. 启动

在终端里，进入 `love-bln-world` 文件夹后：

**家——U 盘里的鱼：**

```sh
python3 ipad/riff.py zuhause --stick U盘的路径
```

Windows：`py ipad\riff.py zuhause --stick E:\`

U 盘的路径是这样的：

| 系统 | U 盘的路径 |
|---|---|
| macOS | `/Volumes/U盘的名称` |
| Windows | 盘符，例如 `E:\` |
| Linux | `/media/你的用户名/U盘的名称` |

小提示：你可以把 U 盘从 Finder 或资源管理器拖到终端窗口里，路径就会自动出现。

不加 `--stick` 时，程序会使用练习文件夹 `ipad/boerse-demo`。

**全景——整个鱼礁：**

```sh
python3 ipad/riff.py panorama
```

浏览器会自动打开。点击 **点击开始** 并允许使用麦克风，鱼儿就会随着音乐跳舞。没有麦克风时：点击 **开始演示** 或按 `D` 键。

鱼礁运行期间，终端窗口必须保持打开。**退出：**在终端里按 `Ctrl` + `C`。

## 6. 家里游的是哪条鱼？

U 盘上最多有两条鱼（文件名为 `fisch-….json`）。

- **第一次启动时**，会随机选其中一条。
- **之后**，游的总是最近一次从俱乐部转到 U 盘上的那条鱼。
- **如果没有新的鱼，**就保持原来的那条。

程序会把这个记录在 U 盘上的 `zuhause.json` 文件里，除此之外不会往里面写任何东西。在家里鱼不会繁殖，这只会在俱乐部发生。

## 7. 按键

| 按键 | |
|---|---|
| `D` | 用演示音乐代替麦克风 |
| `F` | 全屏 |
| `G` | 开/关发光效果（节省运算资源） |
| `H` | 帮助 |

## 8. 遇到问题时

| 提示信息 | 解决办法 |
|---|---|
| `command not found: python3` | 看第 3 步。在 Windows 上，试试用 `py` 代替 `python3`。 |
| `Ordner nicht gefunden`（找不到文件夹） | U 盘插好了吗？检查路径（第 5 步）。 |
| `Port 8010 ist belegt`（8010 端口被占用） | 鱼礁是不是已经在另一个窗口里运行了？如果不是，在命令后面加上 `--port 8020`。 |
| “U 盘里还没有鱼” | 去俱乐部用捞网捞一条鱼。 |
| 鱼不跳舞 | 在浏览器里允许使用麦克风，或者按 `D` 键。 |

问题和错误反馈：[GitHub 上的 Issues](https://github.com/lohbrandt/love-bln-world/issues)。
