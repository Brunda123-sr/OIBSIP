const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { io } = require("socket.io-client");
const { start, stop, request, createAccount, emails, gateway, getBaseUrl } = require("./helpers");
const InventoryItem = require("../models/InventoryItem");
const { checkLowStock } = require("../services/stockService");

let user;
let otherUser;
let admin;
let menu;

before(async () => {
    await start();
    user = await createAccount("user@example.com");
    otherUser = await createAccount("other@example.com");
    admin = await createAccount("admin@example.com", "admin");
    menu = (await request("GET", "/menu", { token: user })).body;
});
after(stop);

const line = (changes = {}) => ({
    base: menu.ingredients.bases[0].id,
    sauce: menu.ingredients.sauces[0].id,
    cheese: menu.ingredients.cheeses[0].id,
    vegetables: menu.ingredients.vegetables.slice(0, 2).map((item) => item.id),
    quantity: 2,
    ...changes
});

const createOrder = (items = [line()], changes = {}) =>
    request("POST", "/orders", {
        token: user,
        body: { items, phone: "9876543210", address: "12 Test Street, Testville", ...changes }
    });

const sign = (orderId, paymentId) =>
    crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");

const pay = (order, token = user) =>
    request("POST", `/orders/${order._id}/verify`, {
        token,
        body: {
            razorpay_payment_id: "pay_1",
            razorpay_signature: sign(order.gatewayOrderId, "pay_1")
        }
    });

const stockOf = async (id) => (await InventoryItem.findById(id)).stock;

const nextEvent = (socket, name) =>
    new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`No ${name} event`)), 3000);
        socket.once(name, (data) => {
            clearTimeout(timer);
            resolve(data);
        });
    });

test("the menu has the required choices", () => {
    assert.equal(menu.ingredients.bases.length, 5);
    assert.equal(menu.ingredients.sauces.length, 5);
    assert.ok(menu.ingredients.cheeses.length > 1);
    assert.ok(menu.ingredients.vegetables.length > 1);
    assert.ok(menu.pizzas.length > 0);
});

test("the server sets the price and refuses bad orders", async () => {
    const { ingredients } = menu;
    const parts = [ingredients.bases[0], ingredients.sauces[0], ingredients.cheeses[0], ...ingredients.vegetables.slice(0, 2)];
    const expected = 2 * parts.reduce((sum, item) => sum + item.price, 0);

    const created = await createOrder([line({ unitPrice: 1, price: 1 })]);
    assert.equal(created.status, 201);
    assert.equal(created.body.order.total, expected);
    assert.equal(gateway.lastAmount, expected);
    assert.equal(created.body.checkout.amount, expected * 100);

    for (const bad of [
        [],
        [null],
        [line({ quantity: 0 })],
        [line({ quantity: 1.5 })],
        [line({ quantity: -2 })],
        [line({ base: ingredients.sauces[0].id })],
        [line({ cheese: undefined })],
        [line({ vegetables: "x" })]
    ]) {
        assert.equal((await createOrder(bad)).status, 400);
    }

    assert.equal((await createOrder([line()], { phone: "123" })).status, 400);
    assert.equal((await createOrder([line()], { address: "x" })).status, 400);
});

test("payment confirms the order and takes stock exactly once", async () => {
    const { order } = (await createOrder()).body;
    const before = await stockOf(line().base);

    // Unpaid orders are hidden from the kitchen and take no stock
    const hidden = await request("GET", "/admin/orders", { token: admin });
    assert.ok(!hidden.body.orders.some((item) => item._id === order._id));

    const forged = await request("POST", `/orders/${order._id}/verify`, {
        token: user,
        body: { razorpay_payment_id: "pay_1", razorpay_signature: sign("another_order", "pay_1") }
    });
    assert.equal(forged.status, 400);
    assert.equal((await pay(order, otherUser)).status, 404);
    assert.equal(await stockOf(line().base), before);

    const results = await Promise.all([pay(order), pay(order), pay(order)]);
    assert.ok(results.every((result) => result.status === 200));
    assert.equal(results[0].body.order.status, "Order Received");
    assert.equal(await stockOf(line().base), before - 2);

    const visible = await request("GET", "/admin/orders", { token: admin });
    assert.ok(visible.body.orders.some((item) => item._id === order._id));
});

test("a payment the browser missed is found when the user returns", async () => {
    const { order } = (await createOrder()).body;

    const unpaid = await request("POST", `/orders/${order._id}/pay`, { token: user });
    assert.equal(unpaid.body.checkout.gatewayOrderId, order.gatewayOrderId);

    gateway.completedPayment = "pay_found";
    const paid = await request("POST", `/orders/${order._id}/pay`, { token: user });
    gateway.completedPayment = null;
    assert.equal(paid.body.order.paymentStatus, "paid");
    assert.equal(paid.body.checkout, undefined);
});

test("the user sees status changes live", async () => {
    const { order } = (await createOrder()).body;
    const socket = io(getBaseUrl(), { auth: { token: user } });
    const stranger = io(getBaseUrl(), { auth: { token: otherUser } });
    let leaked = false;
    stranger.on("order:updated", () => { leaked = true; });

    try {
        await Promise.all([nextEvent(socket, "connect"), nextEvent(stranger, "connect")]);

        const received = nextEvent(socket, "order:updated");
        await pay(order);
        assert.equal((await received).status, "Order Received");

        for (const status of ["In Kitchen", "Sent to Delivery"]) {
            const update = nextEvent(socket, "order:updated");
            await request("PATCH", `/admin/orders/${order._id}/status`, { token: admin, body: { status } });
            assert.equal((await update).status, status);
        }

        assert.equal(leaked, false);
    } finally {
        socket.close();
        stranger.close();
    }

    const wrong = await request("PATCH", `/admin/orders/${order._id}/status`, { token: admin, body: { status: "Eaten" } });
    assert.equal(wrong.status, 400);
});

test("stock never goes below zero and shortages are flagged", async () => {
    const cheese = menu.ingredients.cheeses[3].id;
    await InventoryItem.updateOne({ _id: cheese }, { stock: 3 });

    const first = (await createOrder([line({ cheese })])).body.order;
    const second = (await createOrder([line({ cheese })])).body.order;
    assert.equal((await createOrder([line({ cheese, quantity: 4 })])).status, 409);

    await pay(first);
    const late = await pay(second);
    assert.equal(await stockOf(cheese), 0);
    assert.deepEqual(late.body.order.shortages, [menu.ingredients.cheeses[3].name]);

    const refreshed = (await request("GET", "/menu", { token: user })).body;
    assert.equal(refreshed.ingredients.cheeses.find((item) => item.id === cheese).available, false);
});

test("the admin can change stock and threshold", async () => {
    const id = menu.ingredients.bases[4].id;
    const update = (body) => request("PATCH", `/admin/inventory/${id}`, { token: admin, body });
    const current = await stockOf(id);

    const saved = await update({ stock: 75, threshold: 30, expectedStock: current });
    assert.equal(saved.body.item.stock, 75);
    assert.equal(saved.body.item.threshold, 30);
    assert.equal((await update({ stock: 10, threshold: 30, expectedStock: 74 })).status, 409);
    assert.equal((await update({ stock: -1, threshold: 30, expectedStock: 75 })).status, 400);
});

test("low stock is emailed once until the item is restocked", async () => {
    const id = menu.ingredients.bases[1].id;
    const { name } = menu.ingredients.bases[1];
    const setStock = (stock) => InventoryItem.updateOne({ _id: id }, { stock });

    await checkLowStock();
    emails.length = 0;

    await setStock(20);
    await checkLowStock();
    assert.equal(emails.length, 0, "stock equal to the threshold is not low");

    await setStock(19);
    await checkLowStock();
    await checkLowStock();
    assert.deepEqual(emails, [{ type: "stock", to: "admin@example.com", items: [name] }]);

    await setStock(50);
    await checkLowStock();
    await setStock(5);
    await checkLowStock();
    assert.equal(emails.length, 2);
});
