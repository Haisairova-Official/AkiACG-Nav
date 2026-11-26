# AkiACG导航 · www.akiacg.com

AkiACG导航：全屏随机二次元 / 本机自定义模糊壁纸（IndexedDB 本地存储，不上传服务器）+ 实时时钟 + 毛玻璃搜索框 + 12 组分类小图标文件夹 + 星标收藏 / 最近使用 / 最常访问（Cookie 本地记录）。纯静态实现，零框架依赖，所有 82 枚内置站点原版官方图标随仓库本地托管。

## 投稿收录或反馈失效链接

两种方式都可以（不收录商业推广、广告、云厂商返利或带推广参数的链接）：

1. **论坛发帖**：前往 [AkiACG 论坛](https://forum.akiacg.com/) 发帖，贴上站名、网址并说明用途；报错请带上原链接。
2. **GitHub PR**：把图标放到 `assets/icons/`，并编辑 [`data/links.json`](data/links.json) 提交 Pull Request。

### `data/links.json` 维护约定

```json
{
  "id": "unique-slug",
  "code": "16",
  "name": "正式站名",
  "shortName": "图标短名",
  "url": "https://example.com/",
  "desc": "说明这个站用来做什么。",
  "icon": "assets/icons/unique-slug.svg",
  "tags": ["别名", "简称", "关键词"]
}
```

1. **改名或换域名时保留原 `id` 和 `code`**：访客的手动固定按 `id` 关联，本地访问频次 Cookie（`aki_freq_v4`）按永久短码 `code`（base36）记录，改动会导致已有记录失效。
2. **名称与图标**：`name` 写正式站名、`shortName` 控制在 4～6 字以内方便图标下方单行显示，别名与简称放进 `tags` 供搜索匹配；图标优先使用清晰本地 SVG 或 128×128 PNG，避免外链防盗链裂图。

## 域名与部署

- 本项目通过 **Cloudflare Pages** 部署到 **`www.akiacg.com`**（纯静态，无需构建命令，输出目录 `/`）。
- 根域名 **`akiacg.com`** 继续部署现有主页，两者保持独立。
- 首次上线后请分别访问 `https://akiacg.com/` 和 `https://www.akiacg.com/`，确认各自显示对应内容，且未发生相互重定向。

## 本地预览

因页面需通过 HTTP 读取 `data/links.json`，请在根目录启动任意静态服务器查看：

```bash
python3 -m http.server 18593
```
