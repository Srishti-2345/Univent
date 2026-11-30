import assert from "node:assert/strict";
import test, { afterEach, mock } from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { hasEventCheckInAccess, requireRole, verifyToken } from "../middleware/auth.js";
import { assignOperator, getMyOperatorEvents, removeOperator } from "../controllers/operatorController.js";
import Event from "../models/Event.js";
import EventOperator from "../models/EventOperator.js";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";

const makeRes = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(payload) { this.body = payload; return this; },
});

afterEach(() => {
  mock.restoreAll();
});

test("verifyToken rejects missing, invalid, or expired JWTs with 401", async () => {
  const prevSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";
  try {
    const resMissing = makeRes();
    await verifyToken({ headers: {} }, resMissing, () => assert.fail("should not call next"));
    assert.equal(resMissing.statusCode, 401);

    const resInvalid = makeRes();
    await verifyToken({ headers: { authorization: "Bearer bad.token.here" } }, resInvalid, () => assert.fail("should not call next"));
    assert.equal(resInvalid.statusCode, 401);

    const expired = jwt.sign({ id: new mongoose.Types.ObjectId(), role: "student" }, process.env.JWT_SECRET, { expiresIn: -10 });
    const resExpired = makeRes();
    await verifyToken({ headers: { authorization: `Bearer ${expired}` } }, resExpired, () => assert.fail("should not call next"));
    assert.equal(resExpired.statusCode, 401);
  } finally {
    process.env.JWT_SECRET = prevSecret;
  }
});

test("requireRole blocks student from club_admin routes with 403", () => {
  const res = makeRes();
  let called = false;
  requireRole("club_admin", "super_admin")({ user: { id: "u1", role: "student" } }, res, () => { called = true; });
  assert.equal(called, false);
  assert.equal(res.statusCode, 403);
});

test("hasEventCheckInAccess scopes club_admin to own club and operators to assigned events", async () => {
  const clubA = new mongoose.Types.ObjectId();
  const clubB = new mongoose.Types.ObjectId();
  const eventA = { _id: new mongoose.Types.ObjectId(), clubId: clubA };
  const eventB = { _id: new mongoose.Types.ObjectId(), clubId: clubB };

  mock.method(EventOperator, "exists", async ({ eventId, userId }) => (
    String(eventId) === String(eventA._id) && userId === "op1" ? { _id: "op-rec" } : null
  ));

  assert.equal(await hasEventCheckInAccess({ id: "s1", role: "super_admin", clubId: null }, eventB), true);
  assert.equal(await hasEventCheckInAccess({ id: "c1", role: "club_admin", clubId: String(clubA) }, eventA), true);
  assert.equal(await hasEventCheckInAccess({ id: "c1", role: "club_admin", clubId: String(clubA) }, eventB), false);

  assert.equal(await hasEventCheckInAccess({ id: "op1", role: "student", clubId: null }, eventA), true);
  assert.equal(await hasEventCheckInAccess({ id: "op1", role: "student", clubId: null }, eventB), false);
  assert.equal(await hasEventCheckInAccess({ id: "other", role: "student", clubId: null }, eventA), false);
});

test("assignOperator enforces club ownership and rejects duplicate assignments", async () => {
  const clubA = new mongoose.Types.ObjectId();
  const clubB = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: clubB }));
  const wrongClubRes = makeRes();
  await assignOperator(
    { params: { eventId: String(eventId) }, body: { userId: String(userId) }, user: { id: "adminA", role: "club_admin", clubId: String(clubA) } },
    wrongClubRes
  );
  assert.equal(wrongClubRes.statusCode, 403);

  mock.restoreAll();
  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: clubA }));
  mock.method(User, "findById", async () => ({ _id: userId, isActive: true }));
  mock.method(EventOperator, "create", async () => {
    const err = new Error("dup");
    err.code = 11000;
    throw err;
  });

  const dupRes = makeRes();
  await assignOperator(
    { params: { eventId: String(eventId) }, body: { userId: String(userId) }, user: { id: "adminA", role: "club_admin", clubId: String(clubA) } },
    dupRes
  );
  assert.equal(dupRes.statusCode, 409);
});

test("removeOperator deletes assignment and writes audit log", async () => {
  const clubA = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: clubA }));
  mock.method(EventOperator, "findOneAndDelete", async () => ({ _id: "deleted" }));
  const auditMock = mock.method(AuditLog, "create", async () => ({}));

  const res = makeRes();
  await removeOperator(
    { params: { eventId: String(eventId), userId: String(userId) }, user: { id: "adminA", role: "club_admin", clubId: String(clubA) } },
    res
  );
  assert.equal(res.statusCode, 200);
  assert.equal(auditMock.mock.callCount(), 1);
});

test("getMyOperatorEvents returns only assigned events", async () => {
  const eventId = new mongoose.Types.ObjectId();
  mock.method(EventOperator, "find", () => ({
    select: () => ({
      lean: async () => [{ eventId }],
    }),
  }));
  mock.method(Event, "find", () => ({
    sort: async () => [{ _id: eventId, title: "Assigned Event" }],
  }));

  const res = makeRes();
  await getMyOperatorEvents({ user: { id: "op1" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 1);
  assert.equal(res.body.data[0].title, "Assigned Event");
});
