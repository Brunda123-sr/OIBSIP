const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

let loading;

const loadCheckout = () => {
    loading ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = CHECKOUT_SCRIPT;
        script.onload = resolve;
        script.onerror = () => {
            loading = undefined;
            script.remove();
            reject(new Error("The Razorpay window could not be loaded. Check your internet connection."));
        };
        document.body.append(script);
    });

    return loading;
};

// Opens Razorpay Checkout. Resolves with the signed payment details,
// or with null when the user closes the window without paying.
export const openRazorpay = async (checkout) => {
    await loadCheckout();

    return new Promise((resolve) => {
        new window.Razorpay({
            key: checkout.keyId,
            order_id: checkout.gatewayOrderId,
            amount: checkout.amount,
            currency: checkout.currency,
            name: "Slicebox",
            description: "Pizza order",
            prefill: {
                name: checkout.customer.name,
                email: checkout.customer.email,
                contact: checkout.customer.phone
            },
            theme: { color: "#1f5130" },
            handler: resolve,
            modal: { ondismiss: () => resolve(null) }
        }).open();
    });
};
