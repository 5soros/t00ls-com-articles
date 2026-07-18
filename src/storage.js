import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

import { createObjectCsvWriter } from "csv-writer";

import config from "../config.js";
import logger from "./logger.js";

class Storage {

    constructor() {

        this.root = config.output.root;

        this.jsonlPath = path.join(
            this.root,
            "articles.jsonl"
        );

        this.jsonPath = path.join(
            this.root,
            "articles.json"
        );

        this.csvPath = path.join(
            this.root,
            "articles.csv"
        );

        this.stream = null;

    }

    /**
     * 初始化
     */
    async init() {

        await fsp.mkdir(this.root, {
            recursive: true
        });

        this.stream = fs.createWriteStream(
            this.jsonlPath,
            {
                flags: "a",
                encoding: "utf8"
            }
        );

        logger.info("Storage initialized.");

    }

    /**
     * 保存一篇文章（JSONL）
     */
    async append(article) {

        if (!this.stream) {

            throw new Error(
                "Storage not initialized."
            );

        }

        return new Promise((resolve, reject) => {

            const ok = this.stream.write(
                JSON.stringify(article) + "\n",
                err => {

                    if (err) {

                        reject(err);

                        return;

                    }

                    resolve();

                }
            );

            // 背压（Backpressure）
            if (!ok) {

                this.stream.once(
                    "drain",
                    resolve
                );

            }

        });

    }

    /**
     * 关闭文件
     */
    async close() {

        if (!this.stream) {

            return;

        }

        await new Promise(resolve => {

            this.stream.end(resolve);

        });

        logger.info("Storage closed.");

    }

    /**
     * 读取JSONL
     */
    async load() {

        try {

            const txt = await fsp.readFile(
                this.jsonlPath,
                "utf8"
            );

            return txt

                .split("\n")

                .filter(Boolean)

                .map(line => JSON.parse(line));

        }
        catch {

            return [];

        }

    }

    /**
     * 导出JSON
     */
    async exportJson() {

        const articles = await this.load();

        await fsp.writeFile(

            this.jsonPath,

            JSON.stringify(
                articles,
                null,
                2
            ),

            "utf8"

        );

        logger.success(
            "articles.json exported."
        );

    }

    /**
     * 导出CSV
     */
    async exportCsv() {

        const articles = await this.load();

        const writer = createObjectCsvWriter({

            path: this.csvPath,

            header: [

                {
                    id: "tid",
                    title: "TID"
                },

                {
                    id: "subject",
                    title: "Subject"
                },

                {
                    id: "author",
                    title: "Author"
                },

                {
                    id: "date",
                    title: "Date"
                },

                {
                    id: "views",
                    title: "Views"
                },

                {
                    id: "replies",
                    title: "Replies"
                }

            ]

        });

        const rows = articles.map(article => ({

            tid: article.tid,

            subject:
                article.parsed?.title ??
                article.subject,

            author:
                article.parsed?.author ??
                article.author,

            date:
                article.parsed?.date ??
                article.dateline,

            views:
                article.parsed?.views ??
                article.views,

            replies:
                article.parsed?.replies ??
                article.replies

        }));

        await writer.writeRecords(rows);

        logger.success(
            "articles.csv exported."
        );

    }

    /**
     * 导出全部
     */
    async exportAll() {

        await this.exportJson();

        await this.exportCsv();

    }

}

export default new Storage();