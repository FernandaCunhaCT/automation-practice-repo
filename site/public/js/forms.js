// Forms Playground page logic: live helpers (strength meter, counters), validation and submit.
(async function () {
  await App.initLayout();

  const form = document.getElementById('registration-form');
  const summary = document.querySelector('[data-testid="form-error-summary"]');
  const resultPanel = document.querySelector('[data-testid="result-panel"]');
  const fileInfo = document.querySelector('[data-testid="file-info"]');
  const strengthValue = document.querySelector('[data-testid="password-strength-value"]');
  const bioCounter = document.querySelector('[data-testid="bio-counter"]');
  const experienceValue = document.querySelector('[data-testid="experience-value"]');

  // Fields that can show an inline error. key = input id, value = label used in the summary.
  const ERROR_FIELDS = {
    fullName: 'Full name',
    email: 'Email',
    password: 'Password',
    phone: 'Phone',
    age: 'Age',
    dateOfBirth: 'Date of birth',
    country: 'Country',
    terms: 'Terms',
  };

  // Labels for the result table, in display order.
  const RESULT_LABELS = {
    fullName: 'Full name',
    email: 'Email',
    passwordStrength: 'Password strength',
    phone: 'Phone',
    age: 'Age',
    dateOfBirth: 'Date of birth',
    country: 'Country',
    interests: 'Interests',
    contactMethod: 'Favorite contact method',
    skills: 'Skills',
    experience: 'Experience level',
    bio: 'Bio',
    profilePicture: 'Profile picture',
    referralCode: 'Referral code',
    formSource: 'Form source (hidden field)',
    terms: 'Accepted terms',
  };

  function toKebab(text) {
    return text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  }

  // ---------- Live helpers ----------
  // weak: under 8 characters. medium: 8+ characters. strong: 8+ characters with
  // upper case, lower case, a number and a symbol.
  function passwordStrength(password) {
    if (!password) return '';
    if (password.length < 8) return 'weak';
    const mixed = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].every((rule) => rule.test(password));
    return mixed ? 'strong' : 'medium';
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function updateHelpers() {
    const strength = passwordStrength(form.password.value);
    strengthValue.textContent = strength || '–';
    strengthValue.className = strength ? `strength-${strength}` : '';
    bioCounter.textContent = `${form.bio.value.length} / 200`;
    experienceValue.textContent = form.experience.value;
    const file = form.profilePicture.files[0];
    fileInfo.textContent = file ? `${file.name} (${formatSize(file.size)})` : 'No file selected';
  }

  form.password.addEventListener('input', updateHelpers);
  form.bio.addEventListener('input', updateHelpers);
  form.experience.addEventListener('input', updateHelpers);
  form.profilePicture.addEventListener('change', updateHelpers);

  // ---------- Errors ----------
  function setFieldError(id, message) {
    const input = document.getElementById(id);
    const errorBox = document.getElementById(`${id}-error`);
    if (!input || !errorBox) return;
    errorBox.textContent = message || '';
    input.closest('.field')?.classList.toggle('invalid', Boolean(message));
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-errormessage', `${id}-error`);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
    }
  }

  function clearErrors() {
    Object.keys(ERROR_FIELDS).forEach((id) => setFieldError(id, ''));
    summary.textContent = '';
    summary.classList.add('hidden');
  }

  function showErrors(errors, headline) {
    Object.entries(errors).forEach(([id, message]) => setFieldError(id, message));
    const names = Object.keys(errors).map((id) => ERROR_FIELDS[id] || id);
    summary.textContent = names.length ? `${headline} (${names.join(', ')})` : headline;
    summary.classList.remove('hidden');
    const first = document.getElementById(Object.keys(errors)[0]);
    if (first) first.focus();
  }

  // ---------- Validation ----------
  function validateOptional(errors) {
    const { password, phone, age, dateOfBirth } = form;
    if (password.value && password.value.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (phone.value && !new RegExp(`^(?:${phone.pattern})$`).test(phone.value)) {
      errors.phone = 'Phone may only contain digits, spaces, ( ) - and a leading +.';
    }
    if (age.value) {
      const value = Number(age.value);
      if (!Number.isInteger(value) || value < 18 || value > 120) {
        errors.age = 'Age must be a whole number between 18 and 120.';
      }
    }
    if (dateOfBirth.value && dateOfBirth.value > new Date().toISOString().slice(0, 10)) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.';
    }
  }

  function validate() {
    const errors = {};
    if (!form.fullName.value.trim()) errors.fullName = 'Full name is required.';
    const email = form.email.value.trim();
    if (!email) errors.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
    validateOptional(errors);
    if (!form.terms.checked) errors.terms = 'You must accept the terms.';
    return errors;
  }

  // ---------- Submit ----------
  function collectData() {
    const checkedValues = (selector) => [...form.querySelectorAll(selector)].map((element) => element.value);
    const file = form.profilePicture.files[0];
    return {
      fullName: form.fullName.value.trim(),
      email: form.email.value.trim(),
      passwordStrength: passwordStrength(form.password.value),
      phone: form.phone.value.trim(),
      age: form.age.value === '' ? '' : Number(form.age.value),
      dateOfBirth: form.dateOfBirth.value,
      country: form.country.value,
      interests: [...form.interests.selectedOptions].map((option) => option.value),
      contactMethod: form.querySelector('input[name="contactMethod"]:checked')?.value || '',
      skills: checkedValues('input[name="skills"]:checked'),
      experience: Number(form.experience.value),
      bio: form.bio.value,
      profilePicture: file ? file.name : '', // only the file name is sent, never the file itself
      referralCode: form.referralCode.value,
      formSource: form.formSource.value,
      terms: form.terms.checked,
    };
  }

  function displayValue(value) {
    if (Array.isArray(value)) return value.length ? value.join(', ') : '(none)';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (value === '' || value === null || value === undefined) return '(empty)';
    return String(value);
  }

  function showResult(submissionId, data) {
    document.querySelector('[data-testid="submission-id"]').textContent = submissionId;
    const rows = Object.entries(RESULT_LABELS).map(
      ([key, label]) => `<tr data-testid="result-row-${toKebab(key)}">
        <th scope="row">${App.escapeHtml(label)}</th>
        <td data-testid="result-${toKebab(key)}">${App.escapeHtml(displayValue(data[key]))}</td>
      </tr>`,
    );
    resultPanel.querySelector('tbody').innerHTML = rows.join('');
    form.classList.add('hidden');
    resultPanel.classList.remove('hidden');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearErrors();
    const errors = validate();
    if (Object.keys(errors).length) {
      showErrors(errors, 'Please fix the highlighted fields.');
      App.toast('The form has errors.', 'error');
      return;
    }
    const button = form.querySelector('[data-testid="submit-button"]');
    button.disabled = true;
    try {
      const result = await App.api('POST', '/api/forms', collectData());
      showResult(result.submissionId, result.data);
      App.toast(`Submission ${result.submissionId} received.`);
    } catch (error) {
      showErrors(error.details?.errors || {}, error.message);
      App.toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  form.addEventListener('submit', handleSubmit);

  // The 'reset' event fires before the values are cleared, so update the helpers right after.
  form.addEventListener('reset', () => {
    clearErrors();
    setTimeout(() => {
      updateHelpers();
      App.toast('Form was reset.');
    }, 0);
  });

  document.querySelector('[data-testid="fill-again-button"]').addEventListener('click', () => {
    form.reset();
    resultPanel.classList.add('hidden');
    form.classList.remove('hidden');
    form.fullName.focus();
  });

  updateHelpers();
})();
