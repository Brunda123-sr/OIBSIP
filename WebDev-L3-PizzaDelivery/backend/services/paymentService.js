const crypto = require("crypto");
const Razorpay = require("razorpay");

const getPaymentMode = () =>
    process.env.PAYMENT_MODE === "mock" ? "mock" : "razorpay";

const getClient = () =>
    new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
    });

// Create the payment order. Razorpay takes the amount in paise.
const createGatewayOrder = async (rupees) => {
    if (getPaymentMode() === "mock") {
        return `mock_order_${crypto.randomBytes(10).toString("hex")}`;
    }

    const order = await getClient().orders.create({
        amount: Math.round(rupees * 100),
        currency: "INR"
    });

    return order.id;
};

// Razorpay signs "order_id|payment_id" with the key secret
const isSignatureValid = (gatewayOrderId, paymentId, signature) => {
    const expected = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${gatewayOrderId}|${paymentId}`)
        .digest();
    const received = Buffer.from(signature, "hex");

    return (
        received.length === expected.length &&
        crypto.timingSafeEqual(received, expected)
    );
};

// Finds a payment that went through although the browser never told us,
// for example because the tab was closed. Returns its id, or null.
const findCompletedPayment = async (gatewayOrderId) => {
    const { items } = await getClient().orders.fetchPayments(gatewayOrderId);
    const payment = items.find((item) => item.status === "captured");

    return payment ? payment.id : null;
};

module.exports = {
    getPaymentMode,
    createGatewayOrder,
    isSignatureValid,
    findCompletedPayment
};
