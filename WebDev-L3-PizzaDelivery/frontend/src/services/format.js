export const formatPrice = (rupees) => `₹${rupees.toLocaleString("en-IN")}`;

export const formatTime = (date) =>
    new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export const orderNumber = (order) => `#${order._id.slice(-6).toUpperCase()}`;

export const describePizza = (item) =>
    [item.base, `${item.sauce} sauce`, item.cheese, ...item.vegetables].join(", ");
