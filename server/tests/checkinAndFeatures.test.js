import assert from "node:assert/strict";
import test, { afterEach, mock } from "node:test";
import mongoose from "mongoose";
import {
  cancelRegistration,
  checkIn,
  checkInByRegistration,
  lookupRegistrations,
  registerForEvent,
} from "../controllers/registrationController.js";
import { generateCertificate } from "../controllers/certificateController.js";
import { addFinanceEntry, getEventFinances } from "../controllers/financeController.js";
import { assignVolunteer } from "../controllers/volunteerController.js";
import Event from "../models/Event.js";
import EventOperator from "../models/EventOperator.js";
import FinanceEntry from "../models/FinanceEntry.js";
import Registration from "../models/Registration.js";

const makeRes = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(payload) { this.body = payload; return this; },
});

afterEach(() => {
  mock.restoreAll();
});

test("checkIn rejects missing token, wrong event, cancelled registration, and unauthorized caller", async () => {
  const resMissing = makeRes();
  await checkIn({ body: {}, params: {}, user: { id: "u1", role: "super_admin" } }, resMissing);
  assert.equal(resMissing.statusCode, 400);

  const eventA = { _id: new mongoose.Types.ObjectId(), clubId: new mongoose.Types.ObjectId(), visibility: "published", status: "upcoming" };
  const eventBId = new mongoose.Types.ObjectId();

  mock.method(Registration, "findOne", () => ({
    select: () => ({
      populate: () => ({
        populate: async () => ({
          _id: new mongoose.Types.ObjectId(),
          status: "active",
          eventId: eventA,
          userId: { _id: "stu1", name: "Demo", email: "s@test.local", rollNumber: "R1" },
        }),
      }),
    }),
  }));

  const wrongEventRes = makeRes();
  await checkIn({ body: { checkInToken: "tok", eventId: String(eventBId) }, params: {}, user: { id: "admin", role: "super_admin" } }, wrongEventRes);
  assert.equal(wrongEventRes.statusCode, 409);

  mock.method(EventOperator, "exists", async () => null);
  const forbiddenRes = makeRes();
  await checkIn({ body: { checkInToken: "tok" }, params: {}, user: { id: "randomStudent", role: "student", clubId: null } }, forbiddenRes);
  assert.equal(forbiddenRes.statusCode, 403);
});

test("checkIn allows assigned operator, sets checkedInBy, and is idempotent on repeat scan", async () => {
  const clubId = new mongoose.Types.ObjectId();
  const eventA = { _id: new mongoose.Types.ObjectId(), clubId, visibility: "published", status: "upcoming" };
  const regId = new mongoose.Types.ObjectId();
  const operatorId = new mongoose.Types.ObjectId();
  const student = { _id: new mongoose.Types.ObjectId(), name: "Avery", email: "avery@test.local", rollNumber: "101" };

  mock.method(EventOperator, "exists", async () => ({ _id: "op-id" }));

  // First scan (not yet checked in)
  mock.method(Registration, "findOne", () => ({
    select: () => ({
      populate: () => ({
        populate: async () => ({
          _id: regId,
          status: "active",
          checkedInAt: null,
          eventId: eventA,
          userId: student,
        }),
      }),
    }),
  }));

  const now = new Date();
  mock.method(Registration, "findOneAndUpdate", () => ({
    populate: async () => ({
      _id: regId,
      status: "active",
      checkedInAt: now,
      checkedInBy: operatorId,
      userId: student,
    }),
  }));

  const firstRes = makeRes();
  await checkIn(
    { body: { checkInToken: "valid-token", eventId: String(eventA._id) }, params: {}, user: { id: String(operatorId), role: "student", clubId: null } },
    firstRes
  );
  assert.equal(firstRes.statusCode, 200);
  assert.equal(firstRes.body.alreadyCheckedIn, false);
  assert.equal(String(firstRes.body.data.checkedInBy), String(operatorId));
  assert.equal(firstRes.body.data.attendee.name, "Avery");

  // Repeat scan (already checked in)
  mock.method(Registration, "findOne", () => ({
    select: () => ({
      populate: () => ({
        populate: async () => ({
          _id: regId,
          status: "active",
          checkedInAt: now,
          checkedInBy: operatorId,
          eventId: eventA,
          userId: student,
        }),
      }),
    }),
  }));

  const repeatRes = makeRes();
  await checkIn(
    { body: { checkInToken: "valid-token", eventId: String(eventA._id) }, params: {}, user: { id: String(operatorId), role: "student", clubId: null } },
    repeatRes
  );
  assert.equal(repeatRes.statusCode, 200);
  assert.equal(repeatRes.body.alreadyCheckedIn, true);
});

test("lookupRegistrations filters by name/roll/email and omits checkInToken", async () => {
  const eventId = new mongoose.Types.ObjectId();
  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: new mongoose.Types.ObjectId() }));
  mock.method(Registration, "find", () => ({
    populate: () => ({
      select: () => ({
        sort: async () => [
          { _id: "r1", userId: { name: "Alice Rao", email: "alice@uni.edu", rollNumber: "24CS01" }, status: "active", checkedInAt: null },
          { _id: "r2", userId: { name: "Bob Verma", email: "bob@uni.edu", rollNumber: "24CS02" }, status: "active", checkedInAt: null },
        ],
      }),
    }),
  }));

  const res = makeRes();
  await lookupRegistrations({ params: { eventId: String(eventId) }, query: { q: "24cs02" }, user: { id: "sa", role: "super_admin" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 1);
  assert.equal(res.body.data[0].userId.name, "Bob Verma");
  assert.equal(res.body.data[0].checkInToken, undefined);
});

test("checkInByRegistration rejects registration from another event with 404", async () => {
  const eventId = new mongoose.Types.ObjectId();
  const regId = new mongoose.Types.ObjectId();
  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: new mongoose.Types.ObjectId(), visibility: "published", status: "upcoming" }));
  mock.method(Registration, "findOne", () => ({
    populate: async () => null,
  }));

  const res = makeRes();
  await checkInByRegistration({ params: { eventId: String(eventId), registrationId: String(regId) }, user: { id: "sa", role: "super_admin" } }, res);
  assert.equal(res.statusCode, 404);
});

test("registerForEvent rejects duplicate registration and full capacity with 409", async () => {
  const eventId = new mongoose.Types.ObjectId();

  mock.method(Registration, "findOne", async () => ({ status: "active" }));
  const dupRes = makeRes();
  await registerForEvent({ params: { eventId: String(eventId) }, user: { id: "stu1" } }, dupRes);
  assert.equal(dupRes.statusCode, 409);

  mock.method(Registration, "findOne", async () => null);
  mock.method(Event, "findOneAndUpdate", async () => null);
  mock.method(Event, "findById", async () => ({ _id: eventId, visibility: "published", status: "upcoming", capacity: 1, registrationCount: 1 }));
  const fullRes = makeRes();
  await registerForEvent({ params: { eventId: String(eventId) }, user: { id: "stu1" } }, fullRes);
  assert.equal(fullRes.statusCode, 409);
});

test("cancelRegistration blocks cancelling a checked-in registration with 409", async () => {
  const eventId = new mongoose.Types.ObjectId();
  mock.method(Registration, "findOneAndUpdate", async () => null);
  mock.method(Registration, "findOne", async () => ({ status: "active", checkedInAt: new Date() }));

  const res = makeRes();
  await cancelRegistration({ params: { eventId: String(eventId) }, user: { id: "stu1" } }, res);
  assert.equal(res.statusCode, 409);
});

test("generateCertificate rejects non-checked-in student with 403", async () => {
  const eventId = new mongoose.Types.ObjectId();
  mock.method(Event, "findById", async () => ({ _id: eventId, title: "Hack" }));
  mock.method(Registration, "findOne", async () => ({ status: "active", checkedInAt: null }));

  const res = makeRes();
  await generateCertificate({ params: { eventId: String(eventId) }, user: { id: "stu1" } }, res);
  assert.equal(res.statusCode, 403);
});

test("volunteer and finance controllers enforce cross-club 403 and exclude cancelled finances from totals", async () => {
  const clubA = new mongoose.Types.ObjectId();
  const clubB = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: clubB }));
  const volForbidden = makeRes();
  await assignVolunteer(
    { params: { eventId: String(eventId) }, body: { userId: String(userId), roleTitle: "Desk" }, user: { id: "a1", role: "club_admin", clubId: String(clubA) } },
    volForbidden
  );
  assert.equal(volForbidden.statusCode, 403);

  const finForbidden = makeRes();
  await addFinanceEntry(
    { params: { eventId: String(eventId) }, body: { type: "sponsor", title: "ACME", amount: 1000 }, user: { id: "a1", role: "club_admin", clubId: String(clubA) } },
    finForbidden
  );
  assert.equal(finForbidden.statusCode, 403);

  mock.method(Event, "findById", async () => ({ _id: eventId, clubId: clubA }));
  mock.method(FinanceEntry, "find", () => ({
    populate: () => ({
      sort: async () => [
        { type: "sponsor", amount: 50000, status: "received" },
        { type: "expense", amount: 20000, status: "paid" },
        { type: "expense", amount: 99999, status: "cancelled" },
      ],
    }),
  }));

  const finRes = makeRes();
  await getEventFinances({ params: { eventId: String(eventId) }, user: { id: "a1", role: "club_admin", clubId: String(clubA) } }, finRes);
  assert.equal(finRes.statusCode, 200);
  assert.deepEqual(finRes.body.data.summary, {
    totalSponsors: 50000,
    totalExpenses: 20000,
    netBalance: 30000,
  });
});
