const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, request, createAccount, emails } = require("./helpers");
const User = require("../models/User");

before(start);
after(stop);

const account = { name: "Asha", email: "asha@example.com", password: "password123" };
const login = (password) =>
    request("POST", "/auth/login", { body: { email: account.email, password } });

test("a new user must verify their email before logging in", async () => {
    const registered = await request("POST", "/auth/register", { body: { ...account, role: "admin" } });
    assert.equal(registered.status, 201);
    assert.equal(registered.body.token, undefined);
    assert.equal((await User.findOne({ email: account.email })).role, "user");

    const early = await login(account.password);
    assert.equal(early.status, 403);
    assert.equal(early.body.code, "EMAIL_NOT_VERIFIED");

    const { token } = emails.at(-1);
    assert.equal((await request("POST", "/auth/verify-email", { body: { token: "wrong" } })).status, 400);
    assert.equal((await request("POST", "/auth/verify-email", { body: { token } })).status, 200);
    assert.equal((await request("POST", "/auth/verify-email", { body: { token } })).status, 400);

    assert.equal((await login(account.password)).status, 200);
});

test("bad registrations are refused", async () => {
    const register = (changes) => request("POST", "/auth/register", { body: { ...account, ...changes } });

    assert.equal((await register({})).status, 409);
    assert.equal((await register({ email: "b@example.com", password: "short12" })).status, 400);
    assert.equal((await register({ email: "not-an-email" })).status, 400);
    assert.equal((await register({ email: { $gt: "" } })).status, 400);
});

test("an expired verification link is refused and can be resent", async () => {
    const email = "late@example.com";
    await request("POST", "/auth/register", { body: { ...account, email } });
    const { token } = emails.at(-1);
    await User.updateOne({ email }, { verifyTokenExpires: new Date(Date.now() - 1000) });
    assert.equal((await request("POST", "/auth/verify-email", { body: { token } })).status, 400);

    await request("POST", "/auth/resend-verification", { body: { email } });
    assert.notEqual(emails.at(-1).token, token);
    assert.equal((await request("POST", "/auth/verify-email", { body: { token: emails.at(-1).token } })).status, 200);
});

test("password reset works once and logs out old sessions", async () => {
    const oldLogin = await login(account.password);
    const forgot = await request("POST", "/auth/forgot-password", { body: { email: account.email } });
    const unknown = await request("POST", "/auth/forgot-password", { body: { email: "nobody@example.com" } });
    assert.deepEqual(forgot, unknown);

    const reset = emails.at(-1);
    assert.equal(reset.to, account.email);

    const change = () =>
        request("POST", "/auth/reset-password", { body: { token: reset.token, password: "new-password-1" } });
    assert.equal((await change()).status, 200);
    assert.equal((await change()).status, 400);

    assert.equal((await login(account.password)).status, 401);
    assert.equal((await login("new-password-1")).status, 200);
    assert.equal((await request("GET", "/auth/profile", { token: oldLogin.body.token })).status, 401);
});

test("user and admin logins are separate", async () => {
    const adminToken = await createAccount("boss@example.com", "admin");
    const userToken = await createAccount("user@example.com");
    const body = (email) => ({ body: { email, password: "password123" } });

    assert.equal((await request("POST", "/auth/login", body("boss@example.com"))).status, 401);
    assert.equal((await request("POST", "/admin/login", body("user@example.com"))).status, 401);

    assert.equal((await request("GET", "/admin/orders", { token: adminToken })).status, 200);
    assert.equal((await request("GET", "/admin/orders", { token: userToken })).status, 403);
    assert.equal((await request("GET", "/admin/inventory")).status, 401);
});
