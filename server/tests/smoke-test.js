import dotenv from "dotenv";

dotenv.config();

const BASE_URL = process.env.API_BASE_URL || "http://localhost:3000/api";

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

const runSmokeTests = async () => {
  console.log(`\n${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}           UNIVENT API SMOKE TEST RUNNER (F1 - F9)            ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  const test = async (name, fn) => {
    totalTests++;
    try {
      await fn();
      passedTests++;
      console.log(` ${colors.green}✔ PASS${colors.reset}  ${name}`);
    } catch (err) {
      failedTests++;
      console.error(` ${colors.red}✖ FAIL${colors.reset}  ${name}`);
      console.error(`        ${colors.yellow}Reason:${colors.reset} ${err.message}`);
    }
  };

  // State to pass across tests
  let superAdminToken = "";
  let clubAdminToken = "";
  let studentToken = "";
  let eventId = "";

  // 1. Health check
  await test("1. Server Root / Health Check (GET /)", async () => {
    const res = await fetch("http://localhost:3000/");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  });

  // 2. Authentication: Super Admin Login
  await test("2. Super Admin Login (POST /api/auth/login)", async () => {
    const email = (process.env.SUPER_ADMIN_EMAIL || "superadmin@univent.local").toLowerCase().trim();
    const password = process.env.SUPER_ADMIN_PASSWORD || "Hugalala123";
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok || !json.data?.token) throw new Error(json.message || "Failed to retrieve super admin token");
    superAdminToken = json.data.token;
  });

  // 3. Authentication: Club Admin Login
  await test("3. Club Admin Login (POST /api/auth/login)", async () => {
    const email = (process.env.DEMO_CLUB_ADMIN_EMAIL || "admin.osc@univent.local").toLowerCase().trim();
    const password = process.env.CLUB_ADMIN_PASS || "OSCadmin123";
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok || !json.data?.token) throw new Error(json.message || "Failed to retrieve club admin token");
    clubAdminToken = json.data.token;
  });

  // 4. Authentication: Student Login
  await test("4. Demo Student Login (POST /api/auth/login)", async () => {
    const email = (process.env.DEMO_STUDENT_EMAIL || "demostudent@univent.local").toLowerCase().trim();
    const password = process.env.DEMO_STUDENT_PASSWORD || "Student123";
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok || !json.data?.token) throw new Error(json.message || "Failed to retrieve student token");
    studentToken = json.data.token;
  });

  // 5. Club Listing (F2)
  await test("5. List Active Clubs (GET /api/clubs)", async () => {
    const res = await fetch(`${BASE_URL}/clubs`);
    const json = await res.json();
    if (!res.ok || !Array.isArray(json.data)) throw new Error(json.message || "Failed to list clubs");
    if (json.data.length === 0) throw new Error("No active clubs found in database");
  });

  // 6. Events Listing (F3)
  await test("6. List Published Events (GET /api/events)", async () => {
    const res = await fetch(`${BASE_URL}/events`);
    const json = await res.json();
    if (!res.ok || !Array.isArray(json.data)) throw new Error(json.message || "Failed to list events");
    if (json.data.length === 0) throw new Error("No published events found");
    eventId = json.data[0]._id;
  });

  // 7. Attendance Check (F6)
  await test("7. Get Attendance Metrics (GET /api/events/:id/attendance)", async () => {
    const res = await fetch(`${BASE_URL}/events/${eventId}/attendance`, {
      headers: { Authorization: `Bearer ${clubAdminToken}` },
    });
    const json = await res.json();
    if (!res.ok || json.data?.checkedIn === undefined) throw new Error(json.message || "Failed to fetch attendance");
  });

  // 8. Volunteer Management (F7)
  await test("8a. List Event Volunteers (GET /api/volunteers/events/:id)", async () => {
    const res = await fetch(`${BASE_URL}/volunteers/events/${eventId}`, {
      headers: { Authorization: `Bearer ${clubAdminToken}` },
    });
    const json = await res.json();
    if (!res.ok || !Array.isArray(json.data)) throw new Error(json.message || "Failed to list volunteers");
  });

  await test("8b. Student Views Volunteer Duties (GET /api/volunteers/my-duties)", async () => {
    const res = await fetch(`${BASE_URL}/volunteers/my-duties`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const json = await res.json();
    if (!res.ok || !Array.isArray(json.data)) throw new Error(json.message || "Failed to fetch student duties");
  });

  // 9. Certificate Generation (F8)
  await test("9. Download PDF Certificate for Checked-in Student (GET /api/events/:id/certificate)", async () => {
    const res = await fetch(`${BASE_URL}/events/${eventId}/certificate`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Status ${res.status}`);
    }
    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/pdf")) {
      throw new Error(`Expected PDF content-type, got: ${contentType}`);
    }
    await res.arrayBuffer();
  });

  // 10. Sponsor & Budget Management (F9)
  await test("10. Event Budget & Sponsor Summary (GET /api/finances/events/:id)", async () => {
    const res = await fetch(`${BASE_URL}/finances/events/${eventId}`, {
      headers: { Authorization: `Bearer ${clubAdminToken}` },
    });
    const json = await res.json();
    if (!res.ok || !json.data?.summary) throw new Error(json.message || "Failed to fetch finance summary");
    const { totalSponsors, totalExpenses, netBalance } = json.data.summary;
    if (typeof totalSponsors !== "number" || typeof totalExpenses !== "number" || typeof netBalance !== "number") {
      throw new Error("Invalid finance summary calculation structure");
    }
  });

  console.log(`\n${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}SUMMARY:${colors.reset} Total: ${totalTests} | Passed: ${colors.green}${passedTests}${colors.reset} | Failed: ${failedTests > 0 ? colors.red : colors.reset}${failedTests}`);
  console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runSmokeTests().catch((err) => {
  console.error("Smoke test suite failed unexpectedly:", err);
  process.exit(1);
});

