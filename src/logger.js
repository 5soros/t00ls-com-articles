import fs from "node:fs";
import path from "node:path";
import chalk from "chalk";
import config from "../config.js";

class Logger {

    constructor() {

        this.logDir = config.output.logs;

        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }

        const now = new Date();

        this.logFile = path.join(
            this.logDir,
            `${this.formatDate(now)}.log`
        );
    }

    formatDate(date) {

        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");

        return `${y}${m}${d}`;

    }

    formatTime(date = new Date()) {

        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");

        const hh = String(date.getHours()).padStart(2, "0");
        const mm = String(date.getMinutes()).padStart(2, "0");
        const ss = String(date.getSeconds()).padStart(2, "0");

        return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;

    }

    write(level, message, color) {

        const line =
            `[${this.formatTime()}] [${level}] ${message}`;

        console.log(color(line));

        fs.appendFileSync(
            this.logFile,
            line + "\n",
            "utf8"
        );

    }

    info(message) {

        this.write(
            "INFO",
            message,
            chalk.cyan
        );

    }

    warn(message) {

        this.write(
            "WARN",
            message,
            chalk.yellow
        );

    }

    error(message) {

        if (message instanceof Error) {

            message = message.stack || message.message;

        }

        this.write(
            "ERROR",
            message,
            chalk.red
        );

    }

    success(message) {

        this.write(
            "SUCCESS",
            message,
            chalk.green
        );

    }

    debug(message) {

        if (!config.debug) {

            return;

        }

        this.write(
            "DEBUG",
            message,
            chalk.gray
        );

    }

}

export default new Logger();