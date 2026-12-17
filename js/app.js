(function () {
  'use strict';

  const localImages = {
    'hero-bg.jpg': 'hero-bg.jpg',
    '1-AMG-S63-2024-review.jpg': '1-AMG-S63-2024-review.jpg',
    'defender-wedding-v2.jpg': 'defender-wedding-v2.jpg',
    'chrysler-300c-wedding.jpg': 'chrysler-300c-wedding.jpg',
    'logo.jpg': 'logo.jpg'
  };
  const state = {
    content: null,
    vehicle: null,
    duration: null,
    decor: null,
    days: 2,
    fleetFilter: 'all',
    galleryFilter: 'all',
    pickerFilter: 'all',
    slide: 0
  };
  const money = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 0 });
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function imageUrl(value, fallback) {
    if (!value) return fallback || localImages['hero-bg.jpg'];
    const filename = String(value).split(/[/?#]/).filter(Boolean).pop();
    if (localImages[filename]) return localImages[filename];
    if (/^https?:\/\//i.test(value)) return value;
    return fallback || localImages['hero-bg.jpg'];
  }

  function imageTag(url, alt, className) {
    return '<img class="' + escapeHtml(className || '') + '" src="' + escapeHtml(url) +
      '" alt="' + escapeHtml(alt) + '" loading="lazy" onerror="this.onerror=null;this.src=\'hero-bg.jpg\'">';
  }

  function getVehicles() {
    return state.content && state.content.fleet && Array.isArray(state.content.fleet.vehicles)
      ? state.content.fleet.vehicles : [];
  }

  function vehicleDescription(vehicle) {
    const description = String(vehicle.description || '').trim();
    return !description || description === '1'
      ? 'Luxury wedding transport with a professional chauffeur.'
      : description;
  }

  function vehiclePriceUnit(vehicle) {
    const unit = String(vehicle.priceUnit || '').trim();
    return !unit || unit === '1' ? '' : ' / ' + unit;
  }

  function renderHero() {
    const hero = state.content.hero || {};
    const images = Array.isArray(hero.slider) && hero.slider.length ? hero.slider : ['hero-bg.jpg'];
    const wrapper = $('#heroSliderWrapper');
    wrapper.innerHTML = images.map(function (url, index) {
      return '<div class="hero-slide' + (index === 0 ? ' active' : '') +
        '" style="background-image:url(&quot;' + escapeHtml(imageUrl(url)) + '&quot;)"></div>';
    }).join('');
    $('#sliderDots').innerHTML = images.map(function (_, index) {
      return '<button class="slider-dot' + (index === 0 ? ' active' : '') +
        '" type="button" aria-label="Show slide ' + (index + 1) + '" data-slide="' + index + '"></button>';
    }).join('');
    if (hero.subtitle) $('#heroBadgeSubtitle').textContent = hero.subtitle.replace(/\s*\.\s*/g, ' • ');
    if (hero.description) $('#heroDescriptionText').textContent = hero.description;

    const slides = $$('.hero-slide');
    function showSlide(index) {
      state.slide = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) { slide.classList.toggle('active', i === state.slide); });
      $$('.slider-dot').forEach(function (dot, i) { dot.classList.toggle('active', i === state.slide); });
    }
    $('#sliderPrev').addEventListener('click', function () { showSlide(state.slide - 1); });
    $('#sliderNext').addEventListener('click', function () { showSlide(state.slide + 1); });
    $('#sliderDots').addEventListener('click', function (event) {
      const dot = event.target.closest('[data-slide]');
      if (dot) showSlide(Number(dot.dataset.slide));
    });
    if (slides.length > 1) window.setInterval(function () { showSlide(state.slide + 1); }, 6000);
  }

  function vehicleCard(vehicle) {
    const id = escapeHtml(vehicle.id);
    const price = Number(String(vehicle.price || 0).replace(/[^\d.]/g, '')) || 0;
    return '<article class="fleet-card" data-category="' + escapeHtml(vehicle.category || '') + '">' +
      '<div class="fleet-card-image">' + imageTag(imageUrl(vehicle.image), vehicle.name) +
      (vehicle.badge ? '<span class="fleet-badge">' + escapeHtml(vehicle.badge) + '</span>' : '') + '</div>' +
      '<div class="fleet-card-body"><h3>' + escapeHtml(vehicle.name) + '</h3>' +
      '<p>' + escapeHtml(vehicleDescription(vehicle)) + '</p>' +
      '<div class="fleet-meta"><span>' + escapeHtml(vehicle.category || 'Luxury vehicle') + '</span>' +
      '<strong>LKR ' + money.format(price) + '</strong></div>' +
      '<div class="fleet-actions"><button class="btn btn-secondary" type="button" data-details="' + id + '">View details</button>' +
      '<button class="btn btn-primary" type="button" data-book="' + id + '">Select package</button></div></div></article>';
  }

  function renderFleet() {
    const vehicles = getVehicles();
    const visible = vehicles.filter(function (vehicle) {
      return state.fleetFilter === 'all' || vehicle.category === state.fleetFilter;
    });
    $('#fleetGrid').innerHTML = visible.length
      ? visible.map(vehicleCard).join('')
      : '<p class="empty-state">No vehicles are listed in this category yet.</p>';
  }

  function renderGallery() {
    const gallery = Array.isArray(state.content.gallery) ? state.content.gallery : [];
    const filtered = gallery.filter(function (item) {
      return state.galleryFilter === 'all' || item.category === state.galleryFilter;
    });
    $('#mainGalleryGrid').innerHTML = filtered.length ? filtered.map(function (item) {
      return '<button class="gallery-item" type="button" data-lightbox="' + escapeHtml(imageUrl(item.image)) +
        '" data-caption="' + escapeHtml(item.title || '') + '">' + imageTag(imageUrl(item.image), item.title) +
        '<span class="gallery-caption">' + escapeHtml(item.title || 'Wedding moment') + '</span></button>';
    }).join('') : '<p class="empty-state">No gallery photos are available in this category.</p>';
  }

  function renderTestimonials() {
    const reviews = (Array.isArray(state.content.testimonials) ? state.content.testimonials : [])
      .filter(function (item) {
        return item.status !== 'pending' && item.names && item.text &&
          !/^e+$/i.test(item.names.trim()) && !/^e+$/i.test(item.text.trim());
      });
    $('#testimonialsGrid').innerHTML = reviews.length ? reviews.map(function (review) {
      const rating = Math.max(1, Math.min(5, Number(review.rating) || 5));
      return '<article class="testimonial-card"><div class="testimonial-stars" aria-label="' + rating +
        ' out of 5">' + '★'.repeat(rating) + '☆'.repeat(5 - rating) + '</div><blockquote>“' +
        escapeHtml(review.text) + '”</blockquote><div class="testimonial-person">' +
        escapeHtml(review.names) + '</div><div class="testimonial-meta">' +
        escapeHtml([review.car, review.venue, review.date].filter(Boolean).join(' • ')) +
        '</div></article>';
    }).join('') : '<p class="empty-state">Wedding stories will appear here soon.</p>';
  }

  function renderCalculator() {
    const rates = state.content.calculatorRates || {};
    const durations = Array.isArray(rates.durations) ? rates.durations : [];
    const decorThemes = Array.isArray(rates.decorThemes) ? rates.decorThemes : [];
    const addons = Array.isArray(rates.addons) ? rates.addons : [];
    if (!state.vehicle) state.vehicle = getVehicles()[0] || null;
    if (!state.duration) state.duration = durations.find(function (item) { return item.id === '8h'; }) || durations[0] || null;
    if (!state.decor) state.decor = decorThemes[0] || null;
    $('#calcDurationOptions').innerHTML = durations.map(function (item, index) {
      return '<label class="calc-option"><input type="radio" name="calcDuration" value="' + escapeHtml(item.id) +
        '" ' + (item.id === (state.duration && state.duration.id) ? 'checked' : '') + '>' +
        '<span>' + escapeHtml(item.label) + '</span></label>';
    }).join('') + '<label class="calc-option"><input type="radio" name="calcDuration" value="custom" ' +
      (state.duration && state.duration.id === 'custom' ? 'checked' : '') + '><span>Multi-day custom package</span></label>';
    $('#calcDecorOptions').innerHTML = decorThemes.map(function (item, index) {
      return '<label class="calc-option"><input type="radio" name="calcDecor" value="' + escapeHtml(item.id) +
        '" ' + (item.id === (state.decor && state.decor.id) ? 'checked' : '') + '><span>' +
        escapeHtml(item.label) + (Number(item.price) ? ' (+ LKR ' + money.format(item.price) + ')' : '') +
        '</span></label>';
    }).join('');
    $('#calcAddonsOptions').innerHTML = addons.map(function (item) {
      return '<label class="calc-option"><input type="checkbox" name="calcAddon" value="' + escapeHtml(item.id) +
        '"><span>' + escapeHtml(item.label) + '</span></label>';
    }).join('');
    updateCalculator();
  }

  function updateCalculator() {
    const vehicle = state.vehicle;
    if (!vehicle) {
      $('#calcActiveVehicleDisplay').innerHTML = '<p class="empty-state">Add vehicles to content.json to use the calculator.</p>';
      return;
    }
    const basePrice = Number(String(vehicle.price || 0).replace(/[^\d.]/g, '')) || 0;
    $('#calcActiveVehicleDisplay').innerHTML = imageTag(imageUrl(vehicle.image), vehicle.name) +
      '<div><h4>' + escapeHtml(vehicle.name) + '</h4><p>LKR ' + money.format(basePrice) +
      escapeHtml(vehiclePriceUnit(vehicle)) + '</p></div>';

    const selectedDuration = $('input[name="calcDuration"]:checked');
    const isCustom = selectedDuration && selectedDuration.value === 'custom';
    $('#customDaysPanel').style.display = isCustom ? 'block' : 'none';
    const duration = state.content.calculatorRates.durations.find(function (item) {
      return selectedDuration && item.id === selectedDuration.value;
    }) || state.duration;
    state.duration = isCustom ? { id: 'custom', label: state.days + ' Days', multiplier: 2.1 * state.days } : duration;
    const decorChoice = $('input[name="calcDecor"]:checked');
    state.decor = state.content.calculatorRates.decorThemes.find(function (item) {
      return decorChoice && item.id === decorChoice.value;
    }) || state.decor;
    const chosenAddons = $$('.calc-checkbox-grid input:checked').map(function (input) {
      return state.content.calculatorRates.addons.find(function (item) { return item.id === input.value; });
    }).filter(Boolean);
    const multiplier = Number(state.duration && state.duration.multiplier) || 1;
    const total = Math.round(basePrice * multiplier + Number(state.decor && state.decor.price || 0) +
      chosenAddons.reduce(function (sum, item) { return sum + (Number(item.price) || 0); }, 0));
    $('#customDaysDisplay').textContent = state.days + (state.days === 1 ? ' Day' : ' Days');
    $$('.day-chip-btn').forEach(function (button) {
      button.classList.toggle('active', Number(button.id.replace('chip_', '').replace('d', '')) === state.days);
    });
    $('#summaryVehicle').textContent = vehicle.name;
    $('#summaryDuration').textContent = state.duration ? state.duration.label : 'Select duration';
    $('#summaryDecor').textContent = state.decor ? state.decor.label : 'No decor selected';
    $('#summaryAddons').textContent = chosenAddons.length ? chosenAddons.map(function (item) { return item.label.split(' (+')[0]; }).join(', ') : 'None';
    $('#summaryTotal').textContent = money.format(total);
  }

  function setOpen(element, open) {
    element.classList.toggle('is-open', open);
    document.body.classList.toggle('modal-open', Boolean($('.modal-overlay.is-open, .lightbox-modal.is-open')));
  }

  function openVehiclePickerModal() {
    renderPicker();
    setOpen($('#vehiclePickerModal'), true);
  }

  function renderPicker() {
    const vehicles = getVehicles().filter(function (vehicle) {
      return state.pickerFilter === 'all' || vehicle.category === state.pickerFilter;
    });
    $('#pickerModalGrid').innerHTML = vehicles.length ? vehicles.map(function (vehicle) {
      return '<button type="button" class="picker-card" data-pick="' + escapeHtml(vehicle.id) + '">' +
        imageTag(imageUrl(vehicle.image), vehicle.name) + '<h4>' + escapeHtml(vehicle.name) +
        '</h4><p>LKR ' + money.format(Number(String(vehicle.price || 0).replace(/[^\d.]/g, '')) || 0) +
        '</p></button>';
    }).join('') : '<p class="empty-state">No vehicles available.</p>';
    $$('.calc-cat-btn').forEach(function (button) {
      button.classList.toggle('active', button.dataset.cat === state.pickerFilter);
    });
  }

  function showVehicleDetails(id) {
    const vehicle = getVehicles().find(function (item) { return String(item.id) === String(id); });
    if (!vehicle) return;
    const features = Array.isArray(vehicle.features) ? vehicle.features : [];
    $('#vehicleModalBody').innerHTML = '<span class="section-tag">' + escapeHtml(vehicle.badge || vehicle.category || 'Luxury fleet') +
      '</span><h2 class="section-title">' + escapeHtml(vehicle.name) + '</h2>' +
      imageTag(imageUrl(vehicle.image), vehicle.name, 'vehicle-modal-image') +
      '<p>' + escapeHtml(vehicleDescription(vehicle)) + '</p>' +
      (features.length ? '<ul>' + features.map(function (feature) { return '<li>' + escapeHtml(feature) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="gold-gradient-text"><strong>LKR ' + money.format(Number(String(vehicle.price || 0).replace(/[^\d.]/g, '')) || 0) +
      escapeHtml(vehiclePriceUnit(vehicle)) + '</strong></p>' +
      '<button class="btn btn-primary" type="button" data-book="' + escapeHtml(vehicle.id) + '">Use in calculator</button>';
    setOpen($('#vehicleModal'), true);
  }

  function openLightbox(url, caption) {
    $('#lightboxImg').src = url;
    $('#lightboxCaption').textContent = caption;
    setOpen($('#photoLightboxModal'), true);
  }

  function closeLightbox(event) {
    if (!event || event.target === $('#photoLightboxModal') || event.target.closest('.lightbox-close')) {
      setOpen($('#photoLightboxModal'), false);
    }
  }

  function openReviewModal() { setOpen($('#reviewModalOverlay'), true); }
  function closeReviewModal() { setOpen($('#reviewModalOverlay'), false); }
  function closeVehicleModal() { setOpen($('#vehicleModal'), false); }
  function closeVehiclePickerModal() { setOpen($('#vehiclePickerModal'), false); }
  function closeSuccessModal() { setOpen($('#inquirySuccessModal'), false); }

  function setCustomDays(days) {
    state.days = Math.max(2, Math.min(30, Number(days) || 2));
    const custom = $('input[name="calcDuration"][value="custom"]');
    if (custom) custom.checked = true;
    updateCalculator();
  }

  function adjustCustomDays(amount) { setCustomDays(state.days + amount); }

  function bookVehicle(vehicle) {
    state.vehicle = vehicle;
    closeVehicleModal();
    closeVehiclePickerModal();
    updateCalculator();
    $('#calculator').scrollIntoView({ behavior: 'smooth' });
  }

  function bindPageEvents() {
    $$('.fleet-filter-bar [data-filter]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.fleetFilter = button.dataset.filter;
        $$('.fleet-filter-bar [data-filter]').forEach(function (item) { item.classList.toggle('active', item === button); });
        renderFleet();
      });
    });
    $$('.gallery-filter-bar [data-filter]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.galleryFilter = button.dataset.filter;
        $$('.gallery-filter-bar [data-filter]').forEach(function (item) { item.classList.toggle('active', item === button); });
        renderGallery();
      });
    });
    $('#fleetGrid').addEventListener('click', function (event) {
      const detailButton = event.target.closest('[data-details]');
      const bookButton = event.target.closest('[data-book]');
      if (detailButton) showVehicleDetails(detailButton.dataset.details);
      if (bookButton) {
        const vehicle = getVehicles().find(function (item) { return String(item.id) === bookButton.dataset.book; });
        if (vehicle) bookVehicle(vehicle);
      }
    });
    $('#vehicleModalBody').addEventListener('click', function (event) {
      const button = event.target.closest('[data-book]');
      if (button) {
        const vehicle = getVehicles().find(function (item) { return String(item.id) === button.dataset.book; });
        if (vehicle) bookVehicle(vehicle);
      }
    });
    $('#calcDurationOptions').addEventListener('change', updateCalculator);
    $('#calcDecorOptions').addEventListener('change', updateCalculator);
    $('#calcAddonsOptions').addEventListener('change', updateCalculator);
    $('#modalCatFilter').addEventListener('click', function (event) {
      const button = event.target.closest('[data-cat]');
      if (!button) return;
      state.pickerFilter = button.dataset.cat;
      renderPicker();
    });
    $('#pickerModalGrid').addEventListener('click', function (event) {
      const button = event.target.closest('[data-pick]');
      if (!button) return;
      const vehicle = getVehicles().find(function (item) { return String(item.id) === button.dataset.pick; });
      if (vehicle) bookVehicle(vehicle);
    });
    $('#mainGalleryGrid').addEventListener('click', function (event) {
      const item = event.target.closest('[data-lightbox]');
      if (item) openLightbox(item.dataset.lightbox, item.dataset.caption);
    });
    $('#mobileToggle').addEventListener('click', function () {
      const drawer = $('#mobileNavDrawer');
      drawer.classList.toggle('is-open');
      $('#mobileToggle').setAttribute('aria-expanded', drawer.classList.contains('is-open') ? 'true' : 'false');
    });
    $$('.mobile-nav-drawer a').forEach(function (link) {
      link.addEventListener('click', function () {
        $('#mobileNavDrawer').classList.remove('is-open');
        $('#mobileToggle').setAttribute('aria-expanded', 'false');
      });
    });
    $$('.faq-question').forEach(function (question) {
      question.addEventListener('click', function () {
        question.parentElement.classList.toggle('active');
      });
    });
    $('#conciergeTrigger').addEventListener('click', function () {
      $('#conciergePopup').classList.toggle('is-open');
    });
    $$('.quick-opt-btn').forEach(function (button) {
      button.addEventListener('click', function () {
        const messages = {
          'check-date': 'Hello Lucifer Weddings! I would like to check wedding date availability.',
          'squad-convoy': 'Hello Lucifer Weddings! I would like a quote for a VIP squad convoy.',
          'custom-quote': 'Hello Lucifer Weddings! Please send me your luxury wedding fleet information.'
        };
        window.open('https://wa.me/' + whatsappNumber() + '?text=' + encodeURIComponent(messages[button.dataset.query]), '_blank', 'noopener');
      });
    });
    $('#btnBookCalc').addEventListener('click', function () {
      const addOns = $$('.calc-checkbox-grid input:checked').map(function (input) {
        return input.closest('label').innerText.trim();
      });
      const message = 'Hello Lucifer Weddings! I would like to inquire about this package:\nVehicle: ' +
        $('#summaryVehicle').textContent + '\nDuration: ' + $('#summaryDuration').textContent +
        '\nDecor: ' + $('#summaryDecor').textContent + '\nAdd-ons: ' +
        (addOns.join(', ') || 'None') + '\nEstimated total: LKR ' + $('#summaryTotal').textContent;
      window.open('https://wa.me/' + whatsappNumber() + '?text=' + encodeURIComponent(message), '_blank', 'noopener');
    });
    $('#starRatingContainer').addEventListener('click', function (event) {
      const star = event.target.closest('[data-rating]');
      if (!star) return;
      const rating = Number(star.dataset.rating);
      $('#reviewRatingInput').value = String(rating);
      $$('.star-item').forEach(function (item) { item.classList.toggle('active', Number(item.dataset.rating) <= rating); });
      $('#ratingTextLabel').textContent = rating + '.0 / 5.0';
    });
    $('#reviewPhotoInput').addEventListener('change', handleReviewPhotoSelect);
    $('#weddingReviewForm').addEventListener('submit', handleReviewSubmit);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        $$('.modal-overlay.is-open, .lightbox-modal.is-open').forEach(function (modal) { setOpen(modal, false); });
        $('#conciergePopup').classList.remove('is-open');
      }
    });
  }

  function whatsappNumber() {
    const direct = state.content && state.content.contact && state.content.contact.whatsappDirect;
    return String(direct || '94700000000').replace(/\D/g, '');
  }

  function prepareQaWidget() {
    const widget = $('#liveQaWidget');
    const trigger = document.createElement('button');
    trigger.id = 'qaWidgetTrigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'liveQaWidget');
    trigger.setAttribute('aria-label', 'Ask a question');
    trigger.innerHTML = '<i class="fa-solid fa-comments"></i><span>Ask a question</span>';
    widget.hidden = true;
    document.body.appendChild(trigger);
    trigger.addEventListener('click', function () {
      widget.hidden = false;
      trigger.hidden = true;
      trigger.setAttribute('aria-expanded', 'true');
      $('#qaName').focus();
    });

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'qa-widget-close';
    close.setAttribute('aria-label', 'Close question form');
    close.textContent = '×';
    widget.insertBefore(close, widget.firstChild);
    close.addEventListener('click', function () {
      widget.hidden = true;
      trigger.hidden = false;
      trigger.setAttribute('aria-expanded', 'false');
    });
  }

  function handleReviewPhotoSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      event.target.value = '';
      window.alert('Please select an image file.');
      return;
    }
    $('#reviewPhotoPreview').src = URL.createObjectURL(file);
    $('#reviewPhotoFileName').textContent = file.name;
    $('#reviewPhotoPrompt').style.display = 'none';
    $('#reviewPhotoPreviewContainer').style.display = 'flex';
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    const button = $('#submitReviewBtn');
    const photoInput = $('#reviewPhotoInput');
    const review = {
      names: $('#reviewCoupleNames').value.trim(),
      date: $('#reviewDate').value.trim(),
      venue: $('#reviewVenue').value.trim(),
      car: $('#reviewCarSelect').value,
      text: $('#reviewTextMessage').value.trim(),
      rating: Number($('#reviewRatingInput').value)
    };
    button.disabled = true;
    try {
      if (!window.luciferSupabase) throw new Error('Review service is unavailable. Please contact the concierge.');
      await window.luciferSupabase.submitTestimonial(review, photoInput.files[0] || null);
      window.alert('Thank you. Your review has been submitted for approval.');
      $('#weddingReviewForm').reset();
      photoInput.value = '';
      $('#reviewPhotoPreviewContainer').style.display = 'none';
      $('#reviewPhotoPrompt').style.display = 'block';
      closeReviewModal();
    } catch (error) {
      console.error('Review submission failed:', error);
      window.alert('Could not submit your review. Please try again later or contact the concierge.');
    } finally {
      button.disabled = false;
    }
  }

  async function renderPublicQuestions() {
    const target = $('#publicQaList');
    try {
      const questions = await window.luciferFirebase.loadPublicQuestions();
      target.innerHTML = questions.length ? questions.map(function (item) {
        return '<article><h3>' + escapeHtml(item.question) + '</h3><p>' + escapeHtml(item.answer) + '</p></article>';
      }).join('') : '<p style="color:#888">No public questions have been answered yet.</p>';
    } catch (error) {
      console.error('Could not load public Q&A:', error);
      target.innerHTML = '<p style="color:#888">Public Q&amp;A is temporarily unavailable.</p>';
    }
  }

  async function startAnalytics() {
    try {
      const total = await window.luciferFirebase.incrementPageViews();
      $('#liveTotalViews').textContent = money.format(total);
    } catch (error) {
      console.warn('Page view counter is unavailable:', error);
      $('#liveTotalViews').textContent = '—';
    }
    const visitors = Math.floor(Math.random() * 5) + 1;
    $('#liveWatchingCount').textContent = String(visitors);
  }

  async function start() {
    try {
      const response = await fetch('content.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
      state.content = await response.json();
    } catch (error) {
      console.error('Website content could not be loaded:', error);
      $('#fleetGrid').innerHTML = '<p class="empty-state">Could not load website content. Run the website through run-website.bat and check content.json.</p>';
      $('#mainGalleryGrid').innerHTML = '';
      $('#testimonialsGrid').innerHTML = '';
      return;
    }

    try {
      if (window.luciferFirebase) {
        window.luciferFirebase.initialize(state.content.settings && state.content.settings.firebaseConfig);
        renderPublicQuestions();
        startAnalytics();
      }
    } catch (error) {
      console.error('Firebase setup failed:', error);
      $('#publicQaList').innerHTML = '<p style="color:#888">Live Q&amp;A is not connected.</p>';
    }
    try {
      if (window.luciferSupabase) {
        window.luciferSupabase.initialize(state.content.settings && state.content.settings.supabase);
      }
    } catch (error) {
      console.error('Supabase setup failed:', error);
    }

    renderHero();
    renderFleet();
    renderGallery();
    renderTestimonials();
    renderCalculator();
    prepareQaWidget();
    bindPageEvents();
  }

  window.openVehiclePickerModal = openVehiclePickerModal;
  window.closeVehiclePickerModal = closeVehiclePickerModal;
  window.closeVehicleModal = closeVehicleModal;
  window.openReviewModal = openReviewModal;
  window.closeReviewModal = closeReviewModal;
  window.closeSuccessModal = closeSuccessModal;
  window.closeLightbox = closeLightbox;
  window.setCustomDays = setCustomDays;
  window.adjustCustomDays = adjustCustomDays;
  window.handleReviewPhotoSelect = handleReviewPhotoSelect;
  window.handleReviewSubmit = handleReviewSubmit;
  window.addEventListener('DOMContentLoaded', start);
}());
