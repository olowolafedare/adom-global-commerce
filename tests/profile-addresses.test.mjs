import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";

// ---------------------------------------------------------------------------
// Runs the real app/lib/account.ts and the real profile save route against an
// in-memory database. Like Postgres, it rejects a customer_addresses row whose
// customer_id is not a customers.id, and an update that sets a column twice.
// ---------------------------------------------------------------------------

const state = { user: null, users: [], customers: [], addresses: [], writes: [], clock: 0 };
globalThis.__profileTest = { state, query: runQuery };

const stub = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const dbStub = stub(`
  export const query = (text, values) => globalThis.__profileTest.query(text, values);
  export const db = () => ({ query, close: async () => {} });
`);
const authStub = stub(`
  export const requireUser = async () => globalThis.__profileTest.state.user;
`);
const fromRoot = (path) => new URL(`../${path}`, import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./db" || specifier === "@/lib/db") return { url: dbStub, shortCircuit: true };
    if (specifier === "@/lib/auth") return { url: authStub, shortCircuit: true };
    if (specifier === "@/lib/account") return nextResolve(fromRoot("app/lib/account.ts"), context);
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    return nextResolve(specifier, context);
  },
});

const { getCustomerAddresses, getCustomerProfile, upsertCustomerAddress, deleteCustomerAddress } =
  await import("../app/lib/account.ts");
const { POST } = await import("../app/api/account/profile/route.ts");

function addressesOf(customerId) {
  return state.addresses
    .filter((row) => row.customer_id === customerId)
    .sort((a, b) => Number(b.is_default) - Number(a.is_default) || b.updated_at - a.updated_at);
}

function addAddress(row) {
  if (!state.customers.some((customer) => customer.id === row.customer_id)) {
    throw new Error("violates foreign key constraint customer_addresses_customer_id_customers_id_fk");
  }
  state.clock += 1;
  const saved = { id: `address-${state.clock}`, updated_at: state.clock, ...row };
  state.addresses.push(saved);
  return saved;
}

async function runQuery(text, values = []) {
  const sql = text.replace(/\s+/g, " ").trim().toLowerCase();
  if (!sql.startsWith("select")) state.writes.push(sql);

  if (sql.startsWith("select c.id from users u join customers c on c.auth_subject = u.auth_subject")) {
    const user = state.users.find((row) => row.id === values[0]);
    const customer = user && state.customers.find((row) => row.auth_subject === user.auth_subject);
    return customer ? [{ id: customer.id }] : [];
  }

  if (sql.startsWith("select c.id, c.name, c.email, c.phone")) {
    const customer = state.customers.find((row) => row.id === values[0]);
    if (!customer) return [];
    const address = addressesOf(customer.id)[0];
    return [
      {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        recipient: address?.recipient ?? null,
        address_phone: address?.phone ?? null,
        address: address?.address ?? null,
        city: address?.city ?? null,
        region: address?.region ?? null,
        country_code: address?.country_code ?? null,
      },
    ];
  }

  if (sql.startsWith("select id, label, recipient")) return addressesOf(values[0]);

  if (sql.startsWith("update customers set")) {
    const columns = sql
      .slice("update customers set ".length, sql.indexOf(" where "))
      .split(", ")
      .map((part) => part.split(" = "));
    const names = columns.map(([name]) => name);
    if (new Set(names).size !== names.length) {
      throw new Error("multiple assignments to same column");
    }
    const customer = state.customers.find((row) => row.id === values.at(-1));
    for (const [name, value] of columns) {
      if (customer && value.startsWith("$")) customer[name] = values[Number(value.slice(1)) - 1];
    }
    return [];
  }

  const [customerId, recipient, phone, address, city, region, country_code] = values;
  const fields = { recipient, phone, address, city, region, country_code, is_default: true };

  if (sql.startsWith("update customer_addresses")) {
    const row = addressesOf(customerId)[0];
    if (!row) return [];
    state.clock += 1;
    Object.assign(row, fields, { updated_at: state.clock });
    return [{ id: row.id }];
  }

  if (sql.startsWith("insert into customer_addresses")) {
    return [{ id: addAddress({ customer_id: customerId, ...fields }).id }];
  }

  if (sql.startsWith("delete from customer_addresses")) {
    const [id, owner] = values;
    state.addresses = state.addresses.filter((row) => row.id !== id || row.customer_id !== owner);
    return [];
  }

  throw new Error(`Unhandled SQL in the in-memory database: ${sql}`);
}

function save(fields) {
  return POST(
    new Request("https://adom.example/api/account/profile", {
      method: "POST",
      body: new URLSearchParams(fields),
    }),
  );
}

const FORM = {
  name: "Ada",
  phone: "0800",
  recipient: "Ada Recipient",
  addressPhone: "0811",
  address: "12 Marina Road",
  city: "Accra",
  region: "Greater Accra",
  countryCode: "GH",
};

beforeEach(() => {
  state.users = [
    { id: "user-ada", auth_subject: "sub-ada" },
    { id: "user-bob", auth_subject: "sub-bob" },
    { id: "user-unlinked", auth_subject: "sub-unlinked" },
  ];
  state.customers = [
    { id: "customer-ada", auth_subject: "sub-ada", name: "Ada", email: "ada@example.test", phone: "0800" },
    { id: "customer-bob", auth_subject: "sub-bob", name: "Bob", email: "bob@example.test", phone: "0900" },
  ];
  state.addresses = [];
  state.user = { id: "user-ada" };
  state.clock = 0;
  addAddress({
    customer_id: "customer-bob",
    recipient: "Bob Recipient",
    phone: "0933",
    address: "99 Bob Street",
    city: "Nairobi",
    region: null,
    country_code: "KE",
    is_default: true,
  });
  state.writes = [];
});

test("profile shows the customer_addresses row reached through users.id", async () => {
  const profile = await getCustomerProfile("user-bob");
  assert.equal(profile.id, "customer-bob");
  assert.equal(profile.address, "99 Bob Street");
  assert.equal(profile.city, "Nairobi");
  assert.equal(profile.country_code, "KE");
  assert.equal(profile.phone, "0900");
  assert.equal(profile.address_phone, "0933", "the address phone is not the account phone");
});

test("profile falls back to the latest address when none is marked default", async () => {
  const base = { customer_id: "customer-ada", city: "Lagos", country_code: "NG", is_default: false };
  addAddress({ ...base, address: "1 Older Street" });
  addAddress({ ...base, address: "2 Newer Street" });
  assert.equal((await getCustomerProfile("user-ada")).address, "2 Newer Street");
});

test("saving keeps the account name separate from the recipient", async () => {
  const response = await save(FORM);
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://adom.example/account?saved=1");

  const profile = await getCustomerProfile("user-ada");
  assert.equal(profile.name, "Ada");
  assert.equal(profile.recipient, "Ada Recipient");
  assert.equal(profile.address, "12 Marina Road");
  assert.equal(profile.country_code, "GH");
  assert.equal(state.addresses.at(-1).customer_id, "customer-ada");
});

test("saving again updates the same address instead of adding another", async () => {
  await save(FORM);
  const [first] = await getCustomerAddresses("user-ada");
  await save({ ...FORM, address: "5 Allen Avenue", city: "Ikeja" });
  const addresses = await getCustomerAddresses("user-ada");
  assert.equal(addresses.length, 1);
  assert.equal(addresses[0].id, first.id);
  assert.equal(addresses[0].address, "5 Allen Avenue");
});

test("a user without a customer record gets no id, no rows and no writes", async () => {
  state.user = { id: "user-unlinked" };
  assert.equal(await getCustomerProfile("user-unlinked"), null);
  assert.deepEqual(await getCustomerAddresses("user-unlinked"), []);
  assert.equal(await upsertCustomerAddress("user-unlinked", { address: "1 A", city: "B" }), null);
  await deleteCustomerAddress(state.addresses[0].id, "user-unlinked");

  const response = await save(FORM);
  assert.equal(response.status, 404);
  assert.deepEqual(state.writes, []);
  assert.equal(state.customers.length, 2);
  assert.equal(state.addresses.length, 1);
});

test("a customers.id is not accepted in place of a users.id", async () => {
  assert.equal(await getCustomerProfile("customer-bob"), null);
  assert.deepEqual(await getCustomerAddresses("customer-bob"), []);
});

test("one user cannot change or delete another user's address", async () => {
  const bobs = { ...state.addresses[0] };
  await save(FORM);
  await deleteCustomerAddress(bobs.id, "user-ada");
  assert.deepEqual(state.addresses.find((row) => row.id === bobs.id), bobs);
});

test("an incomplete address is rejected before anything is written", async () => {
  const response = await save({ ...FORM, city: " " });
  assert.equal(response.status, 400);
  assert.deepEqual(state.writes, []);
});

test("name and phone can be saved without an address", async () => {
  const response = await save({ name: "Ada B", phone: "0801", countryCode: "NG", address: "", city: "" });
  assert.equal(response.status, 307);
  const profile = await getCustomerProfile("user-ada");
  assert.equal(profile.name, "Ada B");
  assert.equal(profile.phone, "0801");
  assert.deepEqual(await getCustomerAddresses("user-ada"), []);
});
