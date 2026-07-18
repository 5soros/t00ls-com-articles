import pLimit from "p-limit";

import config from "./config.js";

import logger from "./src/logger.js";

import crawler from "./src/crawler.js";
import downloader from "./src/downloader.js";
import storage from "./src/storage.js";
import html from "./src/html.js";

// ========================================
// 每下载完成 N 篇文章，就增量更新一次 HTML
// 优先读取 config.html.updateInterval，
// 没配置的话用下面这个默认值兜底
// ========================================
// const HTML_UPDATE_INTERVAL = config.html?.updateInterval ?? 20;
const HTML_UPDATE_INTERVAL =  5;

async function main() {

    logger.info("========================================");
    logger.info("T00ls Downloader");
    logger.info("========================================");
    logger.info(`HTML update interval: every ${HTML_UPDATE_INTERVAL} articles`);

    await storage.init();

    const limit = pLimit(config.concurrency);

    const running = new Set();

    let total = 0;
    let failed = 0;

    // 串行链，避免多个 HTML 生成任务并发读写同一批文件
    let htmlUpdateChain = Promise.resolve();

    function scheduleHtmlUpdate(reason) {

        htmlUpdateChain = htmlUpdateChain.then(async () => {

            try {

                await storage.exportAll();

                const articles = await storage.load();

                await html.generate(articles);

                logger.info(
                    `HTML updated (${reason}), total ${total} articles so far.`
                );

            }
            catch (err) {

                logger.error(
                    `HTML update failed: ${err?.message ?? err}`
                );

            }

        });

        return htmlUpdateChain;

    }

    for await (const article of crawler.crawl()) {

        const task = limit(async () => {

            try {

                const full = await downloader.download(article);

                await storage.append(full);

                total++;

                const title =
                    full.parsed?.title ??
                    full.subject;

                logger.success(
                    `[${total}] ${full.tid} ${title}`
                );

                if (total % HTML_UPDATE_INTERVAL === 0) {

                    scheduleHtmlUpdate(`every ${HTML_UPDATE_INTERVAL}`);

                }

            }
            catch (err) {

                failed++;

                logger.error(
                    `Article ${article.tid} failed: ${err?.message ?? err}`
                );

            }

        });

        running.add(task);

        task.finally(() => {

            running.delete(task);

        });

        if (running.size >= config.concurrency) {

            await Promise.race(running);

        }

    }

    await Promise.all(running);

    // 等所有增量更新任务都跑完，避免和最终导出打架
    await htmlUpdateChain;

    await storage.close();

    logger.info("Exporting...");

    await storage.exportAll();

    const articles = await storage.load();

    await html.generate(articles);

    logger.success("========================================");
    logger.success(`Finished. Success: ${total}, Failed: ${failed}`);
    logger.success("========================================");

}

process.on("SIGINT", async () => {

    logger.warn("Interrupted.");

    try {

        await storage.close();

    }
    catch {

    }

    process.exit();

});

main().catch(async err => {

    logger.error(err);

    try {

        await storage.close();

    }
    catch {

    }

    process.exit(1);

});