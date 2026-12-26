// Comprehensive visual and interaction review, using disposable fixture accounts.
process.env.PRODUCT_REVIEW='1';
await Promise.all([import('./check-account.mjs'),import('./check-editorial.mjs')]);
