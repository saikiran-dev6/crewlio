const portals = {
  student: { label: "Student", seed: "student1@crewlio.in" },
  developer: { label: "Developer", seed: "developer1@crewlio.in" },
  client: { label: "Client", seed: "client1@crewlio.in" },
  partner: { label: "Partner", seed: "partner1@crewlio.in" },
  admin: { label: "Admin", seed: "admin@crewlio.in" }
};

function accountPath(role, page) {
  return `/${role.toLowerCase()}/${page}`;
}

function accountRoute() {
  const match = location.pathname.match(/^\/(student|developer|client|partner|admin)\/(login|register|dashboard|forgot|reset)\/?$/);
  return match ? { role: match[1], page: match[2] } : null;
}

function authHeader(role) {
  return `
    <header class="auth-header">
      <a class="brand auth-brand" href="${accountPath(role, "login")}"><span class="brand-mark" aria-hidden="true">C</span>Crewlio</a>
    </header>`;
}

function passwordField(name, label, autocomplete, example, createPassword = false) {
  const confirm = name === "confirmPassword";
  const subject = confirm ? "confirmation password" : "password";

  return `
    <div class="password-field">
      <label for="account-${name}">${label}</label>
      <div class="password-control">
        <input id="account-${name}" name="${name}" type="password" autocomplete="${autocomplete}"
          placeholder="${example}" ${createPassword ? 'minlength="8" maxlength="72" aria-describedby="password-hint"' : ""}
          ${confirm ? 'aria-describedby="password-match"' : ""} required />
        <button type="button" class="password-toggle" data-password-toggle="${name}" data-password-subject="${subject}"
          aria-controls="account-${name}" aria-label="Show ${subject}" title="Show ${subject}">
          <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/>
            <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/>
            <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/>
            <path d="m2 2 20 20"/>
          </svg>
        </button>
      </div>
      ${createPassword ? '<span class="field-hint" id="password-hint">Use at least 8 characters. Choose your own password.</span>' : ""}
      ${confirm ? '<span class="field-hint password-match" id="password-match" role="status"></span>' : ""}
    </div>`;
}

function registrationFields(role) {
  const fields = {
    student: `
      <label>College<input name="collegeName" type="text" placeholder="e.g. Riverview Institute" minlength="2" required /></label>
      <label>Branch<input name="branch" type="text" placeholder="e.g. Computer Science" minlength="2" required /></label>
      <label>B.Tech year
        <select name="btechYear" required>
          <option value="">Select year</option>
          <option value="FIRST_YEAR">First year</option>
          <option value="SECOND_YEAR">Second year</option>
          <option value="THIRD_YEAR">Third year</option>
          <option value="FOURTH_YEAR">Fourth year</option>
        </select>
      </label>
      <label>State<input name="locationState" type="text" placeholder="e.g. Telangana" minlength="2" required /></label>`,
    developer: `
      <label>Brand name<input name="brandName" type="text" placeholder="e.g. Northstar Studio" minlength="2" required /></label>
      <label>Services (optional, comma separated)<input name="services" type="text" placeholder="e.g. Web design, SEO" /></label>`,
    client: `
      <label>Business name<input name="businessName" type="text" placeholder="e.g. Green Street Foods" minlength="2" required /></label>`,
    partner: `
      <label>Business name<input name="businessName" type="text" placeholder="e.g. Green Street Cafe" minlength="2" required /></label>
      <label>Business owner<input name="ownerName" type="text" placeholder="e.g. Ananya Rao" minlength="2" required /></label>
      <label>Location<input name="location" type="text" placeholder="e.g. ECIL, Hyderabad" minlength="2" required /></label>
      <label>Category<input name="category" type="text" placeholder="e.g. Restaurant" minlength="2" required /></label>`
  };
  return fields[role] ? `<fieldset class="account-profile"><legend>${portals[role].label} details</legend>${fields[role]}</fieldset>` : "";
}

function renderAccountPage(route, notice) {
  const { role, page } = route;
  const { label } = portals[role];
  const admin = role === "admin";
  const register = page === "register";
  if (page === "forgot" || page === "reset") return renderPasswordRecovery(route);
  const title = register ? `${label} registration` : `${label} sign in`;
  document.title = `Crewlio | ${title}`;

  return `
    ${authHeader(role)}
    <main class="account-main" data-portal="${role}">
      <h1>${title}</h1>
      ${admin && !register ? '<p class="muted">For Crewlio administrators.</p>' : ""}
      ${!admin ? `<nav class="account-tabs" aria-label="${label} account">
        <a href="${accountPath(role, "login")}" ${register ? "" : 'aria-current="page"'}>Sign in</a>
        <a href="${accountPath(role, "register")}" ${register ? 'aria-current="page"' : ""}>Register</a>
      </nav>` : ""}
      ${notice ? `<p class="notice" role="status">${escapeHtml(notice)}</p>` : ""}
      <form class="form-grid account-form" data-auth-form="${page}" data-role="${role}">
          ${register ? '<label>Full name<input name="fullName" type="text" autocomplete="name" placeholder="e.g. Ananya Rao" minlength="2" required /></label>' : ""}
          <label>Email<input name="email" type="email" autocomplete="${register ? "email" : "username"}" placeholder="e.g. ananya@example.com" required /></label>
          ${register ? '<label>Phone number<input name="phone" type="tel" autocomplete="tel" placeholder="e.g. +91 90000 00000" minlength="8" required /></label>' : ""}
          ${passwordField("password", "Password", register ? "new-password" : "current-password", register ? "e.g. River!Trail84" : "Enter your account password", register)}
          ${register ? `${passwordField("confirmPassword", "Confirm password", "new-password", "Re-enter the same password")}${registrationFields(role)}` : ""}
          ${register && (role === "developer" || role === "partner") ? '<p class="muted approval-note">An admin will review your registration before you can sign in.</p>' : ""}
          <p class="notice error account-error" data-auth-error role="alert" hidden></p>
          <button class="primary-button" type="submit">${register ? "Create account" : "Sign in"}</button>
      </form>
      ${!register ? `<p><a class="auth-link" href="${accountPath(role, "forgot")}">Forgot password?</a></p>` : ""}
      ${!register && isLocalDemo ? `
        <div class="account-demo">
          <button class="ghost-button" type="button" data-demo-login="${role}">Preview ${label} dashboard</button>
        </div>` : ""}
      ${admin && register ? '<p><a class="auth-link" href="/admin/dashboard">Back to admin dashboard</a></p>' : ""}
    </main>`;
}

function renderPasswordRecovery({ role, page }) {
  const reset = page === "reset";
  const title = reset ? "Set a new password" : "Reset your password";
  document.title = `Crewlio | ${title}`;
  return `${authHeader(role)}<main class="account-main" data-portal="${role}">
    <h1>${title}</h1>
    <form class="form-grid account-form" data-auth-form="${page}" data-role="${role}">
      ${reset ? passwordField("password", "New password", "new-password", "Choose a new password", true) +
        passwordField("confirmPassword", "Confirm password", "new-password", "Re-enter the same password")
        : '<label>Email<input name="email" type="email" autocomplete="email" placeholder="e.g. ananya@example.com" required /></label>'}
      <p class="notice error account-error" data-auth-error role="alert" hidden></p>
      <p class="notice account-error" data-auth-notice role="status" hidden></p>
      <button class="primary-button" type="submit">${reset ? "Change password" : "Send reset link"}</button>
    </form>
    <p><a class="auth-link" href="${accountPath(role, "login")}">Back to sign in</a></p>
  </main>`;
}

function toggleAccountPassword(button) {
  const input = button.form.elements.namedItem(button.dataset.passwordToggle);
  const reveal = input.type === "password";
  const label = `${reveal ? "Hide" : "Show"} ${button.dataset.passwordSubject}`;
  input.type = reveal ? "text" : "password";
  button.toggleAttribute("data-password-visible", reveal);
  button.setAttribute("aria-label", label);
  button.title = label;
}

function updatePasswordMatch(form) {
  const password = form.elements.namedItem("password");
  const confirm = form.elements.namedItem("confirmPassword");
  const status = form.querySelector("#password-match");
  const hasConfirmation = confirm.value.length > 0;
  const matches = hasConfirmation && password.value === confirm.value;
  const message = hasConfirmation ? (matches ? "Passwords match." : "Passwords do not match.") : "";
  if (status.textContent !== message) status.textContent = message;
  status.classList.toggle("password-mismatch", hasConfirmation && !matches);
  confirm.setAttribute("aria-invalid", String(hasConfirmation && !matches));
  return matches;
}

function registrationBody(role, fields) {
  const { fullName, email, phone, password } = fields;
  const account = { fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password };
  if (role === "admin") return account;

  const profile = {
    student: () => ({
      collegeName: fields.collegeName.trim(),
      branch: fields.branch.trim(),
      btechYear: fields.btechYear,
      locationState: fields.locationState.trim()
    }),
    developer: () => ({
      brandName: fields.brandName.trim(),
      services: [...new Set(fields.services.split(",").map((value) => value.trim()).filter(Boolean))]
    }),
    client: () => ({ businessName: fields.businessName.trim(), ownerName: account.fullName, contactPhone: account.phone }),
    partner: () => ({
      businessName: fields.businessName.trim(),
      ownerName: fields.ownerName.trim(),
      location: fields.location.trim(),
      category: fields.category.trim()
    })
  };
  return { ...account, role: role.toUpperCase(), [role]: profile[role]() };
}

async function handleAccountForm(form) {
  const role = form.dataset.role;
  const page = form.dataset.authForm;
  const register = page === "register";
  const admin = role === "admin";
  const errorBox = form.querySelector("[data-auth-error]");
  const button = form.querySelector("button[type='submit']");
  if (button.disabled) return;
  if ((register || page === "reset") && !updatePasswordMatch(form)) {
    form.elements.namedItem("confirmPassword").focus();
    return;
  }
  const fields = Object.fromEntries(new FormData(form));
  const buttonLabel = button.textContent;
  button.disabled = true;
  button.textContent = { register: "Creating account...", forgot: "Sending link...", reset: "Changing password..." }[page] ?? "Signing in...";
  errorBox.hidden = true;

  try {
    if (page === "forgot" || page === "reset") {
      const body = page === "forgot" ? { email: fields.email } : {
        token: new URLSearchParams(location.hash.slice(1)).get("token"), password: fields.password
      };
      await request(`/auth/password/${page}`, { method: "POST", body: { ...body, role: role.toUpperCase() }, authenticated: false });
      if (!form.isConnected) return;
      if (page === "reset") {
        clearSession();
        openAccountPage(role, "login", "Password changed. Sign in with your new password.");
      } else {
        const status = form.querySelector("[data-auth-notice]");
        status.textContent = "If that account exists, a reset link will be sent.";
        status.hidden = false;
      }
      return;
    }
    const endpoint = `/auth${admin ? "/admin" : ""}/${register ? "register" : "login"}`;
    const body = register ? registrationBody(role, fields) : {
      email: fields.email.trim(),
      password: fields.password,
      ...(admin ? {} : { role: role.toUpperCase() })
    };
    const result = await request(endpoint, {
      method: "POST",
      body,
      authenticated: admin && register
    });

    if (!form.isConnected) return;

    if (register && admin) {
      if (result?.role !== "ADMIN") throw new Error("Crewlio could not confirm the new admin account.");
      form.reset();
      state.notice = "Admin account created.";
      render();
      return;
    }
    if (result?.user?.role !== role.toUpperCase()) {
      throw new Error("This account belongs to a different portal.");
    }
    if (register && result.user.status === "PENDING") {
      openAccountPage(role, "login", "Registration received. Sign in after an admin approves your account.");
    } else {
      if (!result.token) throw new Error("Crewlio could not start your session. Please try again.");
      enterDashboard(result);
    }
  } catch (error) {
    errorBox.textContent = error instanceof TypeError
      ? "Crewlio is temporarily unavailable. Please try again."
      : error.message;
    errorBox.hidden = false;
    errorBox.scrollIntoView({ block: "nearest" });
  } finally {
    button.disabled = false;
    button.textContent = buttonLabel;
  }
}
