import logger from "./logger.js";
import request from "./request.js";
import config from "../config.js";

class Crawler {

    /**
     * 获取某个分类的某一页
     */
    async fetchPage(type, page) {

        const url = config.api.replace("{type}", type);

        const json = await request.get(url, {
            params: {
                page
            }
        });

        if (
            !json ||
            json.status !== "success" ||
            !Array.isArray(json.articleslist)
        ) {
            return [];
        }

        logger.info(
            `[${type}] Page ${page} : ${json.articleslist.length} articles`
        );

        return json.articleslist;

    }

    /**
     * 流式获取文章
     * 按 config.types 里的每个分类分别翻页抓取，
     * 用全局 Set 去重，避免同一篇文章在多个分类下重复出现
     */
    async *crawl() {

        const ids = new Set();

        const types =
            config.types && config.types.length
                ? config.types
                : ["All"];

        let total = 0;

        for (const type of types) {

            let page = 1;

            while (true) {

                const list = await this.fetchPage(type, page);

                if (list.length === 0) {

                    logger.success(
                        `[${type}] finished. ${page - 1} pages fetched.`
                    );

                    break;

                }

                for (const article of list) {

                    if (ids.has(article.tid)) {
                        continue;
                    }

                    ids.add(article.tid);

                    total++;

                    yield article;

                }

                page++;

            }

        }

        logger.success(
            `Crawler finished. Total ${total} articles across ${types.length} type(s).`
        );

    }

}

export default new Crawler();