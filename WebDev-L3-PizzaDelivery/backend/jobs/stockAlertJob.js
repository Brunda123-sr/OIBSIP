const cron = require("node-cron");
const { checkLowStock } = require("../services/stockService");

const startStockAlertJob = () => {
    const schedule = process.env.STOCK_CHECK_CRON || "*/5 * * * *";

    cron.schedule(
        schedule,
        async () => {
            try {
                const items = await checkLowStock();

                if (items.length > 0) {
                    console.log(`Low-stock alert sent for ${items.length} item(s)`);
                }
            } catch (error) {
                console.error("Low-stock check failed:", error.message);
            }
        },
        { noOverlap: true }
    );

    console.log(`Low-stock check scheduled: ${schedule}`);
};

module.exports = startStockAlertJob;
