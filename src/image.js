import fs from "node:fs";
import path from "node:path";

import config from "../config.js";
import logger from "./logger.js";
import request from "./request.js";

class ImageDownloader {

    constructor() {

        this.imageRoot = config.output.images;

    }

    /**
     * URL -> 本地路径
     */
    getLocalPath(url) {

        const u = new URL(url);

        let file = decodeURIComponent(u.pathname);

        // 去掉开头 /
        file = file.replace(/^\/+/, "");

        return path.join(
            this.imageRoot,
            file
        );

    }

    /**
     * 下载一张图片
     */
    async download(url) {

        try {

            const file = this.getLocalPath(url);

            // 已存在

            if (
                !config.overwrite &&
                fs.existsSync(file)
            ) {

                logger.debug(`Image exists: ${file}`);

                return file;

            }

            await request.download(url, file);

            logger.info(`Image saved: ${file}`);

            return file;

        }
        catch (err) {

            logger.error(err);

            return null;

        }

    }

    /**
     * 下载多张图片
     */
    async downloadAll(images = []) {

        if (!images.length) {

            return [];

        }

        const result = [];

        for (const url of images) {

            const file = await this.download(url);

            result.push({

                url,

                file

            });

        }

        return result;

    }

}

export default new ImageDownloader();