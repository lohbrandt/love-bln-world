# 目录原型：带三个见证方的签名日志

**Sprachen / Languages:** [Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [Русский](README.ru.md)

*如有疑义，以德文版本为准。*

这是向 Chaos Computer Club（CCC）提出的建议，以其同意为前提；尚未决定，也未与其商定。[RFC 0001 第 3.2 节](../docs/rfc/0001-love-bln-world.zh.md)要求为鱼建立一个共同的、经过签名的目录，形式由 CCC 决定。本原型只在自己的电脑上运行，没有真实的俱乐部和鱼。它面向所有想检验和攻击这项建议的人。

## 结构

```mermaid
flowchart TB
    subgraph S1["俱乐部"]
        C1["签名报告：出生、签到、签退、信任已撤回"]
    end
    subgraph S2["接口"]
        A1["检查规则并追加条目"]
    end
    subgraph S3["运营方的日志"]
        L1["只能追加，带签名的检查点"]
    end
    subgraph S4["三个见证方（建议：俱乐部，自愿）"]
        W1["确认日志只增不改后会签，3 个中有 2 个即可"]
    end
    subgraph S5["检查程序"]
        P1["读取日志，检查会签，报告重复"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

条目不含任何个人信息，时间只精确到日。只有出生条目写明俱乐部和国家。

## 启动

需要带 Compose 的 Docker、`openssl` 和 `curl`；只有构建时需要联网。

```sh
cd verzeichnis
bash schluessel.sh
docker compose build
FISCHE=$(docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py)
docker compose up -d --wait
```

`startbestand.py` 把最初两条没有父母的鱼写入空日志，因为出生需要两个父母。然后 `club-a` 为两条鱼签到，并报告一次出生：

```sh
sende() {
  SIGNATUR=$(printf %s "$2" | openssl dgst -sha256 -hmac "$(cat secrets/club-a)" | awk '{print $NF}')
  curl -s -H "X-Club: club-a" -H "X-Signatur: $SIGNATUR" --data-binary "$2" "http://127.0.0.1:8470/eintrag/$1"; echo
}
TAG=$(date -u +%F)
A=$(echo "$FISCHE" | sed -n 1p)
B=$(echo "$FISCHE" | sed -n 2p)
sende schwimmt "{\"fisch\":\"$A\",\"tag\":\"$TAG\"}"
sende schwimmt "{\"fisch\":\"$B\",\"tag\":\"$TAG\"}"
sende geboren "{\"fisch\":\"$(openssl rand -hex 32)\",\"eltern\":[\"$A\",\"$B\"],\"land\":\"DE\",\"tag\":\"$TAG\"}"
```

每个回答都给出在日志中的位置，例如 `{"index": 2}`。`openssl` 会让密钥短暂出现在进程列表中：仅供试用。先检查，再全部删除：

```sh
docker compose run --rm --build pruefer
docker compose down -v
```

检查程序（`pruefer`）的退出码：0 正常；1 重复、缺少会签**或**条目被改动（具体是哪一种，见输出）；2 日志无法读取或无法完整读取。它不判断检查点的新旧；`nach_pruefpunkt` 统计最新检查点尚未覆盖的条目。

## 测试表明什么

- 已经在游的鱼，第二次签到会被拒绝。如果俱乐部事后补报，检查程序会报告重复。
- 一个见证方失效，照常运行。两个失效，日志仍接受条目，但不会有新的检查点。
- 如果运营方改写日志，见证方不会会签。如果它改动已会签的条目，检查程序会报告。
- “信任已撤回”会封禁一条鱼 1 年。

## 局限

- **封禁可以规避：** 它针对的是鱼，而不是人。换一条新鱼就绕过了。
- **滥用不会被发现：** 封禁条目不写明俱乐部。谁无理封禁，在目录中看不出来。
- **固定标识：** 日志显示一条鱼在哪些日子游过。谁在多个俱乐部读取它的标识，就能看到它的行踪。
- **时刻：** 会签带有精确到秒的时间。它透露日志何时增长，但不透露因谁增长。对策（尚未实现）：每天只发布一次检查点。
- **确认信息丢失：** 极少数情况下，条目已在日志中，但回答是 503 或没有到达。这时请再发送一次；接口会拒绝重复的签到、签退和出生，重复的封禁则没有害处。
- **没有父母的鱼：** 运营方随时可以把它们直接写入日志。检查程序不会报告。
- **检查程序在运营方处运行：** 它使用运营方保存的见证方密钥副本。只有使用自己的副本，它才是独立的。
- **只在装有 OrbStack 的 Mac 上试过。** 总上限（1000）和国家（只有 DE）都是占位值。

## 向 CCC 提出的未决问题

1. 目录应采用什么形式：这个日志、区块链，还是别的？
2. 最初的鱼由谁发放？
3. 鱼每次发放时是否应获得新的标识？
4. 哪些俱乐部参与，谁运营日志，谁来见证？
