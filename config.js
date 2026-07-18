import os from "node:os";
import path from "node:path";

const config = {

    /*************************************************
     * 网站配置
     *************************************************/
    debug: false,
    site: "https://www.t00ls.com",

    // {type} 会被替换成 types 数组里的每一项，例如 Tech-articles.json
    api: "https://www.t00ls.com/{type}-articles.json",

    // 只爬这些分类，按需增删。
    // 可选值：People、Love、
    //         Tech、Penetration、Web、Code、CTF、Wireless、Reverse、Social、OSINT、 (不爬All、Official、HR、News、Vuls)
    types: ["People", "Love", "Tech", "Penetration", "Web", "Code", "CTF", "Wireless", "Reverse", "Social", "OSINT"],

    articlePrefix: "https://www.t00ls.com/",


    /*************************************************
     * 网络配置
     *************************************************/

    timeout: 15000,

    retry: 3,

    retryDelay: 5000,

    requestInterval: 5000,

    concurrency: 2,

    userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36",


    /*************************************************
     * 下载配置
     *************************************************/

    downloadArticle: true,

    downloadImages: true,

    overwrite: false,

    resume: true,


    /*************************************************
     * 输出目录
     *************************************************/

    output: {

        root: "./output",

        json: "./output/articles.json",

        csv: "./output/articles.csv",

        sqlite: "./output/articles.db",

        html: "./output/html",

        images: "./output/images",

        logs: "./output/logs"

    },


    /*************************************************
     * HTML
     *************************************************/

    html: {

        title: "T00ls Offline",

        pageSize: 50,

        updateInterval: 20

    },


    /*************************************************
     * SQLite
     *************************************************/

    database: {

        wal: true

    },


    /*************************************************
     * HTTP Header
     *************************************************/

    headers: {

        "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36",

        "Accept":
            "application/json,text/html,application/xhtml+xml,*/*",

        "Accept-Language":
            "zh-CN,zh;q=0.9,en;q=0.8",

        "Connection":
            "keep-alive"

    },


    /*************************************************
     * 系统
     *************************************************/

    system: {

        cpu: os.cpus().length,

        platform: os.platform(),

        temp: os.tmpdir()

    }

};

export default config;