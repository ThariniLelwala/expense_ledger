/**
 * Centralized production-grade error handling middleware
 */
module.exports = function errorHandler(err, req, res, next) {
    const isProduction = process.env.NODE_ENV === 'production';
    
    // Log the full error stack on the server console for diagnostics
    console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err);

    // Resolve status code and customer-facing error message
    const statusCode = err.statusCode || err.status || 500;
    
    // If it's a 500 database/server error in production, hide the internal message
    let clientMessage = err.message || 'An unexpected error occurred';
    if (isProduction && statusCode === 500) {
        clientMessage = 'Internal Server Error. Please contact support or check server logs.';
    }

    res.status(statusCode).json({
        error: clientMessage,
        ...(isProduction ? {} : { stack: err.stack })
    });
};
