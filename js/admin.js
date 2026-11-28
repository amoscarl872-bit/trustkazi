const loginSection = document.getElementById("login-section");
const adminSection = document.getElementById("admin-section");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");
const loginButton = document.getElementById("login-button");
const loginStatus = document.getElementById("login-status");
const logoutButton = document.getElementById("logout-button");
const refreshButton = document.getElementById("refresh-button");
const statusFilter = document.getElementById("status-filter");
const listEl = document.getElementById("report-list");
const countEl = document.getElementById("admin-count");

const TYPE_LABEL = {
  "advance-fee": "Asks for money first",
  "fake-job": "Fake job",
  "phishing": "Steals logins or details",
  "fake-scholarship": "Fake scholarship or grant",
  "impersonation": "Pretends to be a real company",
  "other": "Other"
};

function setLoginStatus(message) {
  loginStatus.textContent = message;
}

function showLogin() {
  adminSection.hidden = true;
  loginSection.hidden = false;
  listEl.replaceChildren();
}

async function isAdmin() {
  // RLS lets a user see only their own row in "admins".
  // This is only for the screen. The real enforcement is in the database.
  const { data, error } = await db.from("admins").select("user_id").maybeSingle();
  return !error && data !== null;
}

async function enterAdminMode() {
  if (!(await isAdmin())) {
    await db.auth.signOut();
    showLogin();
    setLoginStatus("This account is not authorised to moderate reports.");
    return;
  }
  loginSection.hidden = true;
  adminSection.hidden = false;
  setLoginStatus("");
  await loadReports();
}

async function signIn() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  if (email === "" || password === "") {
    setLoginStatus("Enter your email and password.");
    return;
  }

  loginButton.disabled = true;
  const { error } = await db.auth.signInWithPassword({ email: email, password: password });
  loginButton.disabled = false;
  passwordInput.value = "";

  if (error) {
    console.error(error);
    // One generic message: never reveal whether the email exists.
    setLoginStatus("Sign-in failed. Check your email and password.");
    return;
  }
  await enterAdminMode();
}

async function signOut() {
  await db.auth.signOut();
  showLogin();
  setLoginStatus("You have been signed out.");
}

async function loadReports() {
  countEl.textContent = "Loading...";
  const { data, error } = await db
    .from("reports")
    .select("id, created_at, report_type, offer_text, contact_hint, client_score, status")
    .eq("status", statusFilter.value)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    countEl.textContent = "Could not load reports.";
    return;
  }

  countEl.textContent = data.length + " report" + (data.length === 1 ? "" : "s") + " shown";
  listEl.replaceChildren(...data.map(createReportCard));
}

function createReportCard(r) {
  const card = el("article", null, "admin-report");

  card.appendChild(el("h3", "#" + r.id + " · " + (TYPE_LABEL[r.report_type] || r.report_type)));
  card.appendChild(el("p", new Date(r.created_at).toLocaleString() +
    " · reporter's checker score: " + (r.client_score === null ? "n/a" : r.client_score) +
    " (unverified)", "meta"));
  if (r.contact_hint) {
    // Shown as plain text on purpose: never make attacker-supplied text clickable.
    card.appendChild(el("p", "Sender: " + r.contact_hint, "meta"));
  }
  card.appendChild(el("p", r.offer_text, "offer-text"));

  const actions = el("div", null, "actions");
  if (r.status === "pending") {
    actions.appendChild(actionButton("Confirm as scam", () => review(r.id, "confirmed")));
    actions.appendChild(actionButton("Reject", () => review(r.id, "rejected"), true));
  } else {
    actions.appendChild(actionButton("Move back to pending", () => review(r.id, "pending"), true));
  }
  card.appendChild(actions);
  return card;
}

function actionButton(label, handler, secondary) {
  const b = el("button", label, secondary ? "button secondary" : "button");
  b.type = "button";
  b.addEventListener("click", handler);
  return b;
}

async function review(id, newStatus) {
  const { data: sessionData } = await db.auth.getSession();
  if (!sessionData.session) {
    showLogin();
    setLoginStatus("Your session ended. Please sign in again.");
    return;
  }

  const changes = newStatus === "pending"
    ? { status: "pending", reviewed_by: null, reviewed_at: null }
    : {
        status: newStatus,
        reviewed_by: sessionData.session.user.id,
        reviewed_at: new Date().toISOString()
      };

  const { error } = await db.from("reports").update(changes).eq("id", id);
  if (error) {
    console.error(error);
    countEl.textContent = "Could not update that report.";
    return;
  }
  await loadReports();
}

loginButton.addEventListener("click", signIn);
logoutButton.addEventListener("click", signOut);
refreshButton.addEventListener("click", loadReports);
statusFilter.addEventListener("change", loadReports);

async function init() {
  const { data } = await db.auth.getSession();
  if (data.session) {
    await enterAdminMode();
  } else {
    showLogin();
  }
}

init();