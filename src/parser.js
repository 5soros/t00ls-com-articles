import * as cheerio from "cheerio";
import config from "../config.js";
import logger from "./logger.js";

class Parser {

    /**
     * 解析文章页面
     * @param {string} html
     * @returns {Object}
     */
    parse(html) {

        const $ = cheerio.load(html);

        // ==========================
        // 权限检测
        // ==========================

        if ($(".page_404").length > 0) {

            return {

                ok: false,

                reason: "Permission Denied"

            };

        }

        // ==========================
        // 标题
        // ==========================

        const title = $(".entry_title")
            .first()
            .text()
            .trim();

        // ==========================
        // 作者
        // ==========================

        const author = $(".meta_author")
            .first()
            .text()
            .trim();

        // ==========================
        // 发布时间
        // ==========================

        const date = $(".meta_date")
            .first()
            .text()
            .trim();

        // ==========================
        // 浏览量
        // ==========================

        const views = parseInt(

            $(".meta_eyes")
                .first()
                .text()
                .trim()

        ) || 0;

        // ==========================
        // 评论数
        // ==========================

        const replies = parseInt(

            $(".meta_comments")
                .first()
                .text()
                .trim()

        ) || 0;

        // ==========================
        // 正文
        // ==========================

        const contentNode = $(".shortcode-content")
            .first();

        if (!contentNode.length) {

            logger.warn("Content not found.");

            return {

                ok: false,

                reason: "content_not_found"

            };

        }

        // 删除一些没意义的元素（以后可以继续补充）

        contentNode.find("script").remove();
        contentNode.find("style").remove();

        // HTML正文

        const content = contentNode.html();

        // ==========================
        // 图片
        // ==========================

        const images = [];

        contentNode.find("img").each((i, img) => {

            let src = $(img).attr("src");

            if (!src) {

                return;

            }

            if (src.startsWith("/")) {

                src = config.site + src;

            }

            images.push(src);

        });

        return {

            ok: true,

            title,

            author,

            date,

            views,

            replies,

            content,

            images

        };

    }

}

export default new Parser();