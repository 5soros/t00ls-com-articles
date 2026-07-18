import fs from "node:fs/promises";
import path from "node:path";

import config from "../config.js";
import logger from "./logger.js";

class HtmlGenerator {

    constructor() {

        this.root = config.output.root;

        this.articleDir = path.join(
            this.root,
            "articles"
        );

    }

    /**
     * 初始化
     */
    async init() {

        await fs.mkdir(
            this.articleDir,
            {
                recursive: true
            }
        );

    }

    /**
     * HTML转义
     */
    escape(text = "") {

        return String(text)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;");

    }

    /**
     * 生成单篇文章
     */
    async article(article) {

        if (!article.parsed?.ok) {

            return;

        }

        const html = `<!DOCTYPE html>
<html lang="zh-CN">

<head>

<meta charset="utf-8">

<title>${this.escape(article.parsed.title || article.subject)}</title>

<style>

body{

    max-width:960px;

    margin:40px auto;

    font-family:Arial,sans-serif;

    line-height:1.8;

}

img{

    max-width:100%;

}

pre{

    overflow:auto;

}

code{

    background:#f5f5f5;

    padding:2px 5px;

}

.meta{

    color:#666;

    margin-bottom:20px;

}

hr{

    margin:20px 0;

}

</style>

</head>

<body>

<p>

<a href="../index.html">← 返回首页</a>

</p>

<h1>${this.escape(article.parsed.title || article.subject)}</h1>

<div class="meta">

作者：${this.escape(article.parsed.author || article.author)}

<br>

发布时间：${this.escape(article.parsed.date || article.dateline)}

<br>

浏览：${article.parsed.views ?? article.views}

&nbsp;&nbsp;

评论：${article.parsed.replies ?? article.replies}

</div>

<hr>

${article.parsed.content ?? "<p>无正文</p>"}

</body>

</html>`;

        await fs.writeFile(

            path.join(
                this.articleDir,
                `${article.tid}.html`
            ),

            html,

            "utf8"

        );

    }

    /**
     * 生成首页
     * 只展示成功解析（parsed.ok === true）的文章，
     * 没权限 / 解析失败的文章不会出现在首页表格里，
     * 避免点进去是死链接
     */
    async index(articles) {

        const usable = articles.filter(

            article => article.parsed?.ok === true

        );

        const skipped = articles.length - usable.length;

        const rows = usable.map(article => {

            const title = this.escape(
                article.parsed?.title || article.subject
            );

            return `
<tr>

<td>${article.tid}</td>

<td>

<a href="./articles/${article.tid}.html">

${title}

</a>

</td>

<td>${this.escape(article.author)}</td>

<td>${this.escape(article.dateline)}</td>

</tr>`;

        }).join("");

        const html = `<!DOCTYPE html>

<html lang="zh-CN">

<head>

<meta charset="utf-8">

<title>T00ls Archive</title>

<style>

body{

    max-width:1200px;

    margin:40px auto;

    font-family:Arial,sans-serif;

}

table{

    border-collapse:collapse;

    width:100%;

}

th,td{

    border:1px solid #ddd;

    padding:8px;

}

tr:nth-child(even){

    background:#f8f8f8;

}

.note{

    color:#999;

}

</style>

</head>

<body>

<h1>T00ls Archive</h1>

<p>Total Articles : ${usable.length}${skipped > 0 ? ` <span class="note">(${skipped} skipped: no permission / parse failed)</span>` : ""}</p>

<table>

<tr>

<th>TID</th>

<th>Title</th>

<th>Author</th>

<th>Date</th>

</tr>

${rows}

</table>

</body>

</html>`;

        await fs.writeFile(

            path.join(
                this.root,
                "index.html"
            ),

            html,

            "utf8"

        );

        logger.success(
            `index.html generated. ${usable.length} shown, ${skipped} skipped.`
        );

    }

    /**
     * 一键生成：初始化目录 + 逐篇生成详情页 + 生成首页索引
     * index.js 里调用的就是这个方法
     */
    async generate(articles = []) {

        await this.init();

        for (const article of articles) {

            try {

                await this.article(article);

            }
            catch (err) {

                logger.error(
                    `HTML generate failed for ${article.tid}: ${err?.message ?? err}`
                );

            }

        }

        await this.index(articles);

    }

}

export default new HtmlGenerator();