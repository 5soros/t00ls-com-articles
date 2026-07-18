import axios from "axios";

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

import config from "../config.js";
import logger from "./logger.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Request {

    constructor() {

        this.controller = new AbortController();

        this.lastRequestTime = 0;

        this.client = axios.create({

            timeout: config.timeout,

            headers: {

                "User-Agent": config.userAgent,

                "Referer": config.site

            },

            signal: this.controller.signal

        });

    }

    /**
     * 全局请求节流
     * 保证任意两次实际发出的请求之间，
     * 至少间隔 config.requestInterval 毫秒
     */
    async throttle() {

        const now = Date.now();

        const elapsed = now - this.lastRequestTime;

        const wait = config.requestInterval - elapsed;

        if (wait > 0) {

            await sleep(wait);

        }

        this.lastRequestTime = Date.now();

    }

    /**
     * 计算本次重试应等待的时间
     * 优先读取服务器返回的 Retry-After，
     * 否则按 config.retryDelay 做指数退避（带随机抖动）
     */
    getRetryDelay(err, attempt) {

        const retryAfter = err?.response?.headers?.["retry-after"];

        if (retryAfter) {

            const seconds = Number(retryAfter);

            if (!Number.isNaN(seconds)) {

                return seconds * 1000;

            }

        }

        const base = config.retryDelay * 2 ** (attempt - 1);

        const jitter = Math.random() * 500;

        return Math.min(base + jitter, 30000);

    }

    /**
     * GET
     */
    async get(url, options = {}) {

        const retry = options.retry ?? config.retry;

        for (let i = 1; i <= retry; i++) {

            await this.throttle();

            try {

                const response = await this.client.get(

                    url,

                    {

                        params: options.params

                    }

                );

                return response.data;

            }
            catch (err) {

                const status = err?.response?.status;

                const delay = this.getRetryDelay(err, i);

                logger.warn(

                    `GET Retry ${i}/${retry} (status ${status ?? "?"}, wait ${Math.round(delay)}ms): ${url}`

                );

                if (i === retry) {

                    throw err;

                }

                await sleep(delay);

            }

        }

    }

    /**
     * POST
     */
    async post(url, data = {}, options = {}) {

        const retry = options.retry ?? config.retry;

        for (let i = 1; i <= retry; i++) {

            await this.throttle();

            try {

                const response = await this.client.post(

                    url,

                    data

                );

                return response.data;

            }
            catch (err) {

                const status = err?.response?.status;

                const delay = this.getRetryDelay(err, i);

                logger.warn(

                    `POST Retry ${i}/${retry} (status ${status ?? "?"}, wait ${Math.round(delay)}ms): ${url}`

                );

                if (i === retry) {

                    throw err;

                }

                await sleep(delay);

            }

        }

    }

    /**
     * 下载文件
     */
    async download(url, file) {

        await this.throttle();

        try {

            await fsp.mkdir(

                path.dirname(file),

                {

                    recursive: true

                }

            );

            const response = await this.client.get(

                url,

                {

                    responseType: "stream"

                }

            );

            await pipeline(

                response.data,

                fs.createWriteStream(file)

            );

            return file;

        }
        catch (err) {

            logger.error(

                `Download failed: ${url}`

            );

            throw err;

        }

    }

    /**
     * 中止全部请求
     */
    abort() {

        logger.warn("Abort all requests.");

        this.controller.abort();

    }

}

export default new Request();