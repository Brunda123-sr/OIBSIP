// Express 5 sends errors from async handlers here
const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    const status = error.status || 500;

    if (status >= 500) {
        console.error(error);
    }

    res.status(status).json({
        message: status >= 500 ? "Something went wrong. Please try again." : error.message,
        code: error.code
    });
};

module.exports = errorHandler;
