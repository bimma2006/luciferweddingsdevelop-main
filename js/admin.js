(function () {
  'use strict';

  const ADMIN_EMAIL = 'luciferweddingsdevelop@gmail.com';
  const state = { app: null, auth: null, db: null, content: null, inquiryFilter: 'all' };
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function notify(message, error) {
    const container = $('#toastContainer');
    const toast = document.createElement('div');
    toast.className = 'admin-toast' + (error ? ' error' : '');
    toast.textContent = message;
    container.appendChild(toast);
    window.setTimeout(function () { toast.remove(); }, 6000);
  }

  function setLoginMessage(message) {
    const status = $('#adminLoginStatus');
    status.textContent = message || '';
  }

  function getErrorMessage(error) {
    const code = error && error.code;
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Email or password is incorrect.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Add this Netlify domain under Firebase Authentication > Settings > Authorized domains.';
    }
    if (code === 'permission-denied') {
      return 'Firestore denied this action. Confirm this admin account is verified and firestore.rules is published.';
    }
    return (error && error.message) || 'An unexpected error occurred.';
  }

  async function loadContent() {
    const response = await fetch('content.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
    state.content = await response.json();
  }

  function initFirebase() {
    const config = state.content && state.content.settings && state.content.settings.firebaseConfig;
    if (!window.firebase || !config || !config.projectId) {
      throw new Error('Firebase SDK or configuration is missing.');
    }
    state.app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(config);
    state.auth = window.firebase.auth(state.app);
    state.db = window.firebase.firestore(state.app);
    state.auth.onAuthStateChanged(function (user) {
      if (!user) return showLogin();
      if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
        state.auth.signOut().catch(function (error) {
          console.error('Could not sign out an unauthorized admin session:', error);
        });
        showLogin();
        setLoginMessage('Use the verified authorized admin account to sign in.');
        return;
      }
      showAdmin();
    }, function (error) {
      console.error('Admin authentication state failed:', error);
      setLoginMessage(getErrorMessage(error));
    });
  }

  function showLogin() {
    $('#loginOverlay').classList.remove('is-hidden');
    $('.admin-app').classList.remove('is-authenticated');
  }

  function showAdmin() {
    $('#loginOverlay').classList.add('is-hidden');
    $('.admin-app').classList.add('is-authenticated');
    $('#saveIndicator').querySelector('span:last-child').textContent = 'Verified admin';
    fillContentFields();
    updateDashboard();
  }

  function fillContentFields() {
    const content = state.content || {};
    const values = {
      heroSubtitleInput: content.hero && content.hero.subtitle,
      heroVisitorProofInput: content.company && content.company.visitorProof,
      heroTitleInput: content.hero && content.hero.title,
      heroDescInput: content.hero && content.hero.description,
      contactPhoneInput: content.contact && content.contact.phone,
      contactWaInput: content.contact && content.contact.whatsapp,
      contactWaDirectInput: content.contact && content.contact.whatsappDirect,
      contactEmailInput: content.contact && content.contact.email,
      contactHoursInput: content.contact && content.contact.hours,
      contactLocationInput: content.contact && content.contact.location,
      socialFbInput: content.socials && content.socials.facebook,
      socialTiktokInput: content.socials && content.socials.tiktok,
      socialInstaInput: content.socials && content.socials.instagram,
      socialWaInput: content.socials && content.socials.whatsapp,
      compNameInput: content.company && content.company.name,
      compLegalInput: content.company && content.company.legalName,
      compRegInput: content.company && content.company.regNo,
      compEstInput: content.company && content.company.established,
      compTaglineInput: content.company && content.company.tagline
    };
    Object.keys(values).forEach(function (id) {
      const input = document.getElementById(id);
      if (input) input.value = values[id] || '';
    });
    if ($('#logoPreviewImg') && content.logo) $('#logoPreviewImg').src = content.logo;
    renderHeroImages();
    renderGalleryImages();
    renderFleet();
    renderTestimonials();
    renderServices();
  }

  function updateDashboard() {
    const content = state.content || {};
    $('#dashFleetCount').textContent = String((content.fleet && content.fleet.vehicles || []).length);
    $('#dashGalleryCount').textContent = String((content.gallery || []).length);
    $('#dashSliderCount').textContent = String((content.hero && content.hero.slider || []).length);
    $('#dashInquiriesCount').textContent = '—';
    loadInquiries(true);
  }

  function imageSource(value) {
    if (!value) return 'hero-bg.jpg';
    const filename = String(value).split(/[/?#]/).filter(Boolean).pop();
    const knownImages = ['hero-bg.jpg', '1-AMG-S63-2024-review.jpg', 'chrysler-300c-wedding.jpg', 'defender-wedding-v2.jpg', 'logo.jpg'];
    if (knownImages.indexOf(filename) !== -1) return filename;
    return /^https?:\/\//i.test(value) ? value : 'hero-bg.jpg';
  }

  function renderImageCards(items, targetId, type) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = items.length ? items.map(function (item, index) {
      const source = type === 'hero' ? item : item.image;
      const label = type === 'hero' ? 'Hero slide ' + (index + 1) : item.title || 'Gallery image';
      return '<article class="admin-image-card"><img src="' + escapeHtml(imageSource(source)) +
        '" alt="' + escapeHtml(label) + '" onerror="this.onerror=null;this.src=\'hero-bg.jpg\'">' +
        '<div class="admin-image-card-body"><strong>' + escapeHtml(label) +
        '</strong><span class="qa-admin-meta">' + escapeHtml(type === 'gallery' ? item.category || '' : '') +
        '</span></div></article>';
    }).join('') : '<p class="qa-admin-meta">No images are listed.</p>';
  }

  function renderHeroImages() {
    renderImageCards(state.content.hero && state.content.hero.slider || [], 'heroSliderGrid', 'hero');
  }

  function renderGalleryImages() {
    renderImageCards(state.content.gallery || [], 'adminGalleryGrid', 'gallery');
  }

  function renderFleet() {
    const target = $('#adminFleetList');
    const vehicles = state.content.fleet && state.content.fleet.vehicles || [];
    target.innerHTML = vehicles.length ? '<div class="table-responsive"><table class="admin-table"><thead><tr><th>Vehicle</th><th>Type</th><th>Price</th><th>Photo</th></tr></thead><tbody>' +
      vehicles.map(function (vehicle) {
        return '<tr><td>' + escapeHtml(vehicle.name) + '</td><td>' + escapeHtml(vehicle.category || '') +
          '</td><td>LKR ' + escapeHtml(vehicle.price || '') + '</td><td><img width="72" height="46" style="object-fit:cover;border-radius:5px" src="' +
          escapeHtml(imageSource(vehicle.image)) + '" alt=""></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="qa-admin-meta">No vehicles are listed.</p>';
  }

  function renderTestimonials() {
    const target = $('#adminTestimonialsList');
    const reviews = state.content.testimonials || [];
    target.innerHTML = reviews.length ? '<div class="table-responsive"><table class="admin-table"><thead><tr><th>Couple</th><th>Vehicle</th><th>Rating</th><th>Review</th></tr></thead><tbody>' +
      reviews.map(function (review) {
        return '<tr><td>' + escapeHtml(review.names || '') + '</td><td>' + escapeHtml(review.car || '') +
          '</td><td>' + escapeHtml(review.rating || '') + '</td><td>' + escapeHtml(review.text || '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="qa-admin-meta">No reviews are listed.</p>';
  }

  function renderServices() {
    const target = $('#adminServicesList');
    const services = state.content.services || [];
    target.innerHTML = services.length ? services.map(function (service) {
      return '<div class="qa-admin-card"><strong>' + escapeHtml(service.title) + '</strong><p>' +
        escapeHtml(service.description) + '</p></div>';
    }).join('') : '<p class="qa-admin-meta">No services are listed.</p>';
  }

  function setTab(name) {
    const pane = document.getElementById('tab-' + name);
    if (!pane) return;
    $$('.sidebar-item[data-tab]').forEach(function (item) {
      item.classList.toggle('active', item.dataset.tab === name);
    });
    $$('.tab-pane').forEach(function (item) { item.classList.toggle('active', item === pane); });
    $('#currentPageTitle').textContent = $('.sidebar-item[data-tab="' + name + '"] span').textContent.trim();
    $('#adminSidebar').classList.remove('is-open');
    if (name === 'inquiries') loadInquiries();
    if (name === 'live-qa') loadAdminQuestions();
  }

  async function handleLogin(event) {
    event.preventDefault();
    const button = $('#loginForm button[type="submit"]');
    button.disabled = true;
    setLoginMessage('Signing in...');
    try {
      await state.auth.signInWithEmailAndPassword($('#adminEmail').value.trim(), $('#adminPassword').value);
      setLoginMessage('');
    } catch (error) {
      console.error('Admin sign-in failed:', error);
      setLoginMessage(getErrorMessage(error));
    } finally {
      button.disabled = false;
    }
  }

  async function loadInquiries(silent) {
    const tbody = $('#inquiriesTableBody');
    if (!state.db || !state.auth.currentUser) {
      if (!silent) tbody.innerHTML = '<tr><td colspan="7">Sign in to load inquiries.</td></tr>';
      return;
    }
    try {
      const snapshot = await state.db.collection('wedding_inquiries').get();
      const rows = snapshot.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); })
        .filter(function (item) { return state.inquiryFilter === 'all' || item.status === state.inquiryFilter; })
        .sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      $('#dashInquiriesCount').textContent = String(snapshot.size);
      tbody.innerHTML = rows.length ? rows.map(function (item, index) {
        return '<tr><td>' + (index + 1) + '</td><td><strong>' + escapeHtml(item.name) +
          '</strong><br>' + escapeHtml(item.phone) + '</td><td>' + escapeHtml(item.carName) +
          '</td><td>' + escapeHtml(item.date) + '<br>' + escapeHtml(item.location) +
          '</td><td><select class="inquiry-status" data-inquiry-status="' + escapeHtml(item.id) + '">' +
          ['pending', 'contacted', 'confirmed'].map(function (status) {
            return '<option value="' + status + '"' + (item.status === status ? ' selected' : '') + '>' + status + '</option>';
          }).join('') + '</select></td><td>' + escapeHtml(item.createdAt || '') +
          '</td><td><button class="btn btn-secondary" type="button" data-delete-inquiry="' +
          escapeHtml(item.id) + '">Delete</button></td></tr>';
      }).join('') : '<tr><td colspan="7">No inquiries found.</td></tr>';
    } catch (error) {
      console.error('Could not load inquiries:', error);
      tbody.innerHTML = '<tr><td colspan="7">' + escapeHtml(getErrorMessage(error)) + '</td></tr>';
    }
  }

  async function updateInquiryStatus(id, status) {
    try {
      await state.db.collection('wedding_inquiries').doc(id).update({ status: status });
      notify('Inquiry status updated.');
    } catch (error) {
      console.error('Could not update inquiry:', error);
      notify(getErrorMessage(error), true);
      loadInquiries();
    }
  }

  async function deleteInquiry(id) {
    if (!window.confirm('Delete this inquiry? This cannot be undone.')) return;
    try {
      await state.db.collection('wedding_inquiries').doc(id).delete();
      notify('Inquiry deleted.');
      loadInquiries();
    } catch (error) {
      console.error('Could not delete inquiry:', error);
      notify(getErrorMessage(error), true);
    }
  }

  function filterInquiries(filter) {
    state.inquiryFilter = filter;
    loadInquiries();
  }

  async function loadAdminQuestions() {
    const list = $('#adminQaList');
    const status = $('#adminQaStatus');
    if (!state.db || !state.auth.currentUser) {
      status.textContent = 'Sign in with the verified admin account to view questions.';
      return;
    }
    status.textContent = 'Loading questions...';
    try {
      const snapshot = await state.db.collection('live_chats').get();
      const docs = snapshot.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); })
        .sort(function (a, b) {
          const aTime = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
          const bTime = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
          return bTime - aTime;
        });
      status.textContent = docs.length ? docs.length + ' visitor question(s).' : 'No visitor questions yet.';
      list.innerHTML = docs.map(function (item) {
        return '<article class="qa-admin-card"><div class="qa-admin-meta">' +
          escapeHtml(item.name) + (item.phone ? ' • ' + escapeHtml(item.phone) : '') +
          ' • ' + escapeHtml(item.status || 'pending') + '</div><p>' + escapeHtml(item.message) + '</p>' +
          (item.status === 'answered' ? '<p><strong>Reply:</strong> ' + escapeHtml(item.reply) + '</p>' :
            '<label class="form-label" for="reply-' + escapeHtml(item.id) + '">Reply</label><textarea class="form-control" id="reply-' +
            escapeHtml(item.id) + '" maxlength="2000"></textarea><button type="button" class="btn btn-primary" data-answer="' +
            escapeHtml(item.id) + '">Send reply</button>') + '</article>';
      }).join('');
    } catch (error) {
      console.error('Could not load live questions:', error);
      status.textContent = getErrorMessage(error);
    }
  }

  async function answerQuestion(id) {
    const reply = $('#reply-' + CSS.escape(id)).value.trim();
    if (!reply) return notify('Enter a reply first.', true);
    try {
      await state.db.collection('live_chats').doc(id).update({
        reply: reply,
        status: 'answered',
        answeredAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      notify('Reply sent.');
      loadAdminQuestions();
    } catch (error) {
      console.error('Could not answer live question:', error);
      notify(getErrorMessage(error), true);
    }
  }

  function exportInquiriesCSV() {
    const rows = $$('#inquiriesTableBody tr').filter(function (row) { return row.querySelector('[data-inquiry-status]'); });
    if (!rows.length) return notify('There are no inquiries to export.', true);
    const csv = [['Name', 'Phone', 'Car', 'Date', 'Location', 'Status']].concat(rows.map(function (row) {
      const cells = row.querySelectorAll('td');
      return [cells[1].innerText.replace(/\n/g, ' '), cells[2].innerText, cells[3].innerText.replace(/\n/g, ' '), cells[4].querySelector('select').value];
    })).map(function (row) {
      return row.map(function (value) { return '"' + String(value).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    downloadFile('lucifer-inquiries.csv', csv, 'text/csv');
  }

  function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type: type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadContentBackup() {
    if (!state.content) return notify('Website content is not loaded.', true);
    downloadFile('content-backup.json', JSON.stringify(state.content, null, 2), 'application/json');
  }

  async function restoreContentFromFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !parsed.hero || !parsed.fleet) {
        throw new Error('The selected JSON does not look like a website content backup.');
      }
      state.content = parsed;
      fillContentFields();
      updateDashboard();
      notify('Backup loaded in this browser only. Download it and redeploy content.json to publish changes.');
    } catch (error) {
      console.error('Could not restore content backup:', error);
      notify(error.message || 'Could not read the backup file.', true);
    } finally {
      event.target.value = '';
    }
  }

  function contentNotConnected() {
    notify('Content publishing is not connected yet. Changes here will not update the live website; use content.json and redeploy.', true);
  }

  function openVehicleModal() {
    $('#vehicleForm').reset();
    $('#vehicleModalTitle').textContent = 'Add Luxury Vehicle';
    $('#modalVehicleImgPreview').src = '1-AMG-S63-2024-review.jpg';
    $('#vehicleModal').classList.add('is-open');
  }

  function closeVehicleModal() { $('#vehicleModal').classList.remove('is-open'); }

  function handleVehicleModalImgChange(file) {
    if (file && file.type.startsWith('image/')) {
      $('#modalVehicleImgPreview').src = URL.createObjectURL(file);
      notify('Preview only. Image upload and publishing are not connected in this admin build.', true);
    }
  }

  function saveVehicleFromModal(event) {
    event.preventDefault();
    contentNotConnected();
  }

  async function changeAdminPassword() {
    const currentPassword = $('#currentAdminPass').value;
    const newPassword = $('#newAdminPass').value;
    const confirmPassword = $('#confirmAdminPass').value;
    const user = state.auth && state.auth.currentUser;
    if (!user || !user.email) return notify('Sign in before changing the password.', true);
    if (newPassword.length < 6) return notify('New password must contain at least 6 characters.', true);
    if (newPassword !== confirmPassword) return notify('New password and confirmation do not match.', true);
    try {
      const credential = window.firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
      await user.reauthenticateWithCredential(credential);
      await user.updatePassword(newPassword);
      $('#currentAdminPass').value = '';
      $('#newAdminPass').value = '';
      $('#confirmAdminPass').value = '';
      notify('Firebase password updated.');
    } catch (error) {
      console.error('Could not change admin password:', error);
      notify(getErrorMessage(error), true);
    }
  }

  function bindEvents() {
    $('#loginForm').addEventListener('submit', handleLogin);
    $('#loginForm').insertAdjacentHTML('beforeend', '<p id="adminLoginStatus" role="status" aria-live="polite"></p>');
    $$('.sidebar-item[data-tab]').forEach(function (item) {
      item.addEventListener('click', function () { setTab(item.dataset.tab); });
    });
    $('#adminMobileToggle').addEventListener('click', function () {
      $('#adminSidebar').classList.toggle('is-open');
    });
    $('#logoutBtn').addEventListener('click', function () {
      state.auth.signOut().catch(function (error) {
        console.error('Admin logout failed:', error);
        notify(getErrorMessage(error), true);
      });
    });
    $('#inquiriesTableBody').addEventListener('change', function (event) {
      const select = event.target.closest('[data-inquiry-status]');
      if (select) updateInquiryStatus(select.dataset.inquiryStatus, select.value);
    });
    $('#inquiriesTableBody').addEventListener('click', function (event) {
      const button = event.target.closest('[data-delete-inquiry]');
      if (button) deleteInquiry(button.dataset.deleteInquiry);
    });
    $('#adminQaList').addEventListener('click', function (event) {
      const button = event.target.closest('[data-answer]');
      if (button) answerQuestion(button.dataset.answer);
    });
    $('#btnModalCancel').addEventListener('click', closeConfirm);
    $('#vehicleModal').addEventListener('click', function (event) {
      if (event.target === $('#vehicleModal')) closeVehicleModal();
    });
    $('#adminSidebar').addEventListener('click', function (event) {
      if (event.target.closest('.sidebar-footer a')) $('#adminSidebar').classList.remove('is-open');
    });
  }

  function closeConfirm() { $('#customConfirmModal').classList.remove('is-open'); }

  function unavailableFeature() { contentNotConnected(); }

  window.saveHeroTexts = unavailableFeature;
  window.saveContactSettings = unavailableFeature;
  window.saveCompanyInfo = unavailableFeature;
  window.saveCalculatorRates = unavailableFeature;
  window.addNewService = unavailableFeature;
  window.addNewTestimonial = unavailableFeature;
  window.saveSupabaseSettings = unavailableFeature;
  window.testSupabaseConnection = unavailableFeature;
  window.syncAllToSupabase = unavailableFeature;
  window.openVehicleModal = openVehicleModal;
  window.closeVehicleModal = closeVehicleModal;
  window.handleVehicleModalImgChange = handleVehicleModalImgChange;
  window.saveVehicleFromModal = saveVehicleFromModal;
  window.loadInquiries = loadInquiries;
  window.filterInquiries = filterInquiries;
  window.exportInquiriesCSV = exportInquiriesCSV;
  window.downloadContentBackup = downloadContentBackup;
  window.restoreContentFromFile = restoreContentFromFile;
  window.changeAdminPassword = changeAdminPassword;

  async function start() {
    bindEvents();
    try {
      await loadContent();
      initFirebase();
    } catch (error) {
      console.error('Admin portal setup failed:', error);
      setLoginMessage(error.message || 'Admin portal could not be initialized.');
    }
  }

  window.addEventListener('DOMContentLoaded', start);
}());
