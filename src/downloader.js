import config from "../config.js";

import logger from "./logger.js";
import request from "./request.js";
import parser from "./parser.js";
import image from "./image.js";

class Downloader {

    /**
     * 下载一篇文章
     */
    async download(article) {

        const url = new URL(
            article.links,
            config.articlePrefix
        ).toString();

        logger.info(`Article ${article.tid}`);

        const html = await request.get(url);

        const parsed = parser.parse(html);

        // 权限不足

        if (!parsed.ok) {

            logger.warn(
                `${article.tid} : ${parsed.reason}`
            );

            return {

                ...article,

                parsed

            };

        }

        let images = [];

        if (
            config.downloadImages &&
            parsed.images.length
        ) {

            images = await image.downloadAll(
                parsed.images
            );

        }

        logger.success(
            `${article.tid} OK`
        );

        return {

            ...article,

            parsed,

            images

        };

    }

    /**
     * 下载多篇文章
     */
    async downloadAll(articles = []) {

        const result = [];

        for (const article of articles) {

            try {

                const full = await this.download(article);

                result.push(full);

            }
            catch (err) {

                logger.error(err);

            }

        }

        return result;

    }

}

export default new Downloader();