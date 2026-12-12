import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Expense from "../src/models/Expense.js";
import Budget from "../src/models/Budget.js";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret-long-enough";
let mongo;
let userA;
let userB;
let tokenA;
let tokenB;
const expense = (token) =>
  request(app).post("/api/expenses").set("Authorization", `Bearer ${token}`);

beforeAll(async () => {
  if (process.env.MONGO_URI) await mongoose.connect(process.env.MONGO_URI);
  else {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  }
});
afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Expense.deleteMany({}),
    Budget.deleteMany({}),
  ]);
  userA = await User.create({
    name: "A",
    email: "a@example.com",
    password: "password-a",
  });
  userB = await User.create({
    name: "B",
    email: "b@example.com",
    password: "password-b",
  });
  tokenA = jwt.sign({ id: userA.id }, process.env.JWT_SECRET);
  tokenB = jwt.sign({ id: userB.id }, process.env.JWT_SECRET);
});

describe("auth", () => {
  it("registers and logs in, setting an httpOnly cookie", async () => {
    const registered = await request(app)
      .post("/api/auth/register")
      .send({ name: "C", email: "c@example.com", password: "password-c" })
      .expect(201);
    expect(registered.headers["set-cookie"][0]).toContain("HttpOnly");
    await request(app)
      .post("/api/auth/login")
      .send({ email: "c@example.com", password: "password-c" })
      .expect(200);
  });
});

describe("expenses", () => {
  it("creates, paginates, searches and summarizes a transaction", async () => {
    await expense(tokenA)
      .send({ title: "Lunch", amount: 50, category: "Food", type: "expense" })
      .expect(201);
    await expense(tokenA)
      .send({ title: "Salary", amount: 500, category: "Other", type: "income" })
      .expect(201);
    const list = await request(app)
      .get("/api/expenses?page=1&limit=1&search=Lunch")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(list.body.pagination).toMatchObject({
      page: 1,
      limit: 1,
      total: 1,
      totalPages: 1,
    });
    expect(list.body.data[0].title).toBe("Lunch");
    const summary = await request(app)
      .get("/api/expenses/summary")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(summary.body).toMatchObject({
      totalIncome: 500,
      totalExpense: 50,
      balance: 450,
    });
    const csv = await request(app)
      .get("/api/expenses/export?type=expense")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(csv.text).toContain("Lunch");
    await request(app)
      .get("/api/expenses/not-an-id")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(400);
  });

  it("rejects invalid input and ignores ownership mass assignment", async () => {
    await expense(tokenA)
      .send({ title: "", amount: -1, category: "Food" })
      .expect(400);
    const created = await expense(tokenA)
      .send({ title: "Owned", amount: 25, category: "Food", user: userB.id })
      .expect(201);
    const id = created.body.expense._id;
    const updated = await request(app)
      .put(`/api/expenses/${id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Safe", user: userB.id, createdAt: "2000-01-01" })
      .expect(200);
    expect(String(updated.body.expense.user)).toBe(userA.id);
    await request(app)
      .get(`/api/expenses/${id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(404);
    await request(app)
      .put(`/api/expenses/${id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ title: "Hijack" })
      .expect(404);
    await request(app)
      .delete(`/api/expenses/${id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(404);
  });
});

describe("budgets", () => {
  it("reports category budget status", async () => {
    await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ category: "Food", monthlyLimit: 100 })
      .expect(201);
    await expense(tokenA)
      .send({ title: "Lunch", amount: 25, category: "Food", type: "expense" })
      .expect(201);
    const status = await request(app)
      .get("/api/budgets/status?month=2026-12")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(status.body[0]).toMatchObject({
      category: "Food",
      limit: 100,
      spent: 25,
      percentage: 25,
    });
  });
});
