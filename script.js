/**
 * ========================================
 * موقع رفع ومشاركة الملفات — Application Logic
 * ========================================
 */

// === التهيئة الأولية — Initialization ===
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavbar();
  initUpload();
  initGeolocation();
  initScrollAnimations();
  checkForDownloadPage();
});

// === إدارة قاعدة البيانات المحلية — Local Storage DB ===
const DB = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

// === نظام الإشعارات — Toast Notification System ===
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  // أيقونات لكل نوع
  const icons = {
    success: '✅',
    error: '❌',
    info: 'ℹ️',
    warning: '⚠️'
  };

  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);

  // إزالة الإشعار بعد المدة المحددة
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// === الوضع الداكن — Dark Mode Toggle ===
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const savedTheme = DB.get('theme') || 'light';

  // تطبيق الثيم المحفوظ
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', next);
    DB.set('theme', next);
    updateThemeIcon(next);
    showToast(
      next === 'dark' ? 'تم تفعيل الوضع الداكن 🌙' : 'تم تفعيل الوضع الفاتح ☀️',
      'info'
    );
  });
}

function updateThemeIcon(theme) {
  const toggle = document.getElementById('theme-toggle');
  toggle.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// === شريط التنقل — Navbar Scroll Effect ===
function initNavbar() {
  const navbar = document.querySelector('.navbar');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

// === نظام رفع الملفات — File Upload System ===
let selectedFile = null;

function initUpload() {
  const uploadArea = document.getElementById('upload-area');
  const fileInput = document.getElementById('file-input');
  const browseBtn = document.getElementById('browse-btn');
  const uploadBtn = document.getElementById('upload-btn');
  const removeBtn = document.getElementById('remove-file');

  if (!uploadArea || !fileInput || !browseBtn || !uploadBtn || !removeBtn) return;

  // النقر على زر الاختيار
  browseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  // النقر على منطقة الرفع
  uploadArea.addEventListener('click', () => {
    fileInput.click();
  });

  // اختيار ملف
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  });

  // السحب والإفلات — Drag & Drop
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  });

  // إزالة الملف
  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearFileSelection();
  });

  // بدء الرفع
  uploadBtn.addEventListener('click', () => {
    if (selectedFile) {
      startUpload();
    }
  });
}

function handleFileSelect(file) {
  selectedFile = file;

  // عرض معلومات الملف
  const fileInfo = document.getElementById('file-info');
  const fileName = document.getElementById('file-name');
  const fileSize = document.getElementById('file-size');
  const uploadBtnContainer = document.getElementById('upload-btn-container');

  fileName.textContent = file.name;
  fileSize.textContent = formatFileSize(file.size);
  fileInfo.classList.add('visible');
  uploadBtnContainer.classList.add('visible');

  // إخفاء النتيجة السابقة
  const uploadResult = document.getElementById('upload-result');
  if (uploadResult) uploadResult.classList.remove('visible');

  showToast(`تم اختيار: ${file.name}`, 'info');
}

function clearFileSelection() {
  selectedFile = null;
  document.getElementById('file-input').value = '';
  document.getElementById('file-info').classList.remove('visible');
  document.getElementById('upload-btn-container').classList.remove('visible');
  document.getElementById('upload-result').classList.remove('visible');
  resetProgress();
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 بايت';
  const units = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
}

// === الرفع الفعلي للملفات — Real Upload System ===
function startUpload() {
  const progressContainer = document.getElementById('progress-container');
  const progressFill = document.getElementById('progress-fill');
  const progressPercent = document.getElementById('progress-percent');
  const progressStatus = document.getElementById('progress-status');
  const uploadBtn = document.getElementById('upload-btn');

  // تعطيل زر الرفع
  uploadBtn.disabled = true;
  uploadBtn.innerHTML = '<span class="spinner"></span> جاري الرفع...';

  // إظهار شريط التقدم
  progressContainer.classList.add('visible');
  progressFill.style.width = '0%';
  progressPercent.textContent = '0%';
  progressStatus.textContent = 'جاري الاتصال بالخادم...';
  progressFill.style.backgroundColor = 'var(--gradient-primary)';

  // استخدام خدمة tmpfiles.org المجانية للرفع الحقيقي
  const formData = new FormData();
  formData.append('file', selectedFile);

  const xhr = new XMLHttpRequest();

  xhr.upload.addEventListener('progress', (e) => {
    if (e.lengthComputable) {
      const percent = Math.round((e.loaded / e.total) * 100);
      progressFill.style.width = percent + '%';
      progressPercent.textContent = percent + '%';
      
      if (percent < 100) {
        progressStatus.textContent = 'جاري الرفع الفعلي السحابي...';
      } else {
        progressStatus.textContent = 'جاري تجهيز الرابط...';
      }
    }
  });

  xhr.addEventListener('load', () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      try {
        const response = JSON.parse(xhr.responseText);
        progressStatus.textContent = 'تم الرفع بنجاح!';
        
        // استخراج الرابط المباشر من استجابة الخادم
        // TmpFiles: https://tmpfiles.org/12345/x.png -> https://tmpfiles.org/dl/12345/x.png
        const originalUrl = response.data.url;
        const directUrl = originalUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
        
        onUploadComplete(directUrl);
      } catch (err) {
        showUploadError('حدث خطأ في قراءة رد الخادم');
      }
    } else {
      showUploadError('فشل الرفع، الخادم غير متاح حالياً');
    }
  });

  xhr.addEventListener('error', () => {
    showUploadError('حدث خطأ في الاتصال بشبكة الإنترنت');
  });

  // فتح الاتصال وبدء الرفع
  xhr.open('POST', 'https://tmpfiles.org/api/v1/upload', true);
  xhr.send(formData);
}

function showUploadError(message) {
  showToast(message, 'error');
  const uploadBtn = document.getElementById('upload-btn');
  const progressStatus = document.getElementById('progress-status');
  const progressFill = document.getElementById('progress-fill');
  
  uploadBtn.disabled = false;
  uploadBtn.innerHTML = '📤 إعادة المحاولة';
  progressStatus.textContent = message;
  
  // تغيير لون شريط التقدم للأحمر
  progressFill.style.background = 'var(--error)';
}

function onUploadComplete(directUrl) {
  const uploadBtn = document.getElementById('upload-btn');
  uploadBtn.disabled = false;
  uploadBtn.innerHTML = '📤 رفع الملف';

  // إنشاء رابط يحتوي على بيانات الملف مشفرة
  // (هذا يسمح للرابط بالعمل على أي جهاز دون الحاجة لقاعدة بيانات خلفية)
  const currentUrl = window.location.href;
  const baseUrl = currentUrl.substring(0, currentUrl.lastIndexOf('/') + 1);
  
  // تشفير المعلومات الأساسية لتمريرها في الرابط
  const NameParam = encodeURIComponent(selectedFile.name);
  const SizeParam = selectedFile.size;
  // استخدام btoa لتشفير الرابط الفعلي (Base64)
  const UrlParam = btoa(directUrl);
  
  const downloadLink = `${baseUrl}download.html?n=${NameParam}&s=${SizeParam}&url=${UrlParam}`;

  // عرض النتيجة
  const uploadResult = document.getElementById('upload-result');
  const linkInput = document.getElementById('download-link');
  linkInput.value = downloadLink;
  uploadResult.classList.add('visible');

  // حفظ في حساب المستخدم إن كان مسجلاً للدخول
  saveFileToUserHistory(selectedFile.name, selectedFile.size, downloadLink);

  showToast('تم الرفع للخدمة السحابية بنجاح! 🎉', 'success');
}

function resetProgress() {
  const progressContainer = document.getElementById('progress-container');
  if (!progressContainer) return;
  
  progressContainer.classList.remove('visible');
  const progressFill = document.getElementById('progress-fill');
  progressFill.style.width = '0%';
  progressFill.style.background = 'var(--gradient-primary)';
  document.getElementById('progress-percent').textContent = '0%';
  document.getElementById('progress-status').textContent = '';
}

// === نسخ الرابط — Copy Link ===
function copyLink() {
  const linkInput = document.getElementById('download-link');
  if (!linkInput) return;

  linkInput.select();
  linkInput.setSelectionRange(0, 99999);

  navigator.clipboard.writeText(linkInput.value).then(() => {
    showToast('تم نسخ الرابط بنجاح! 📋', 'success');
    const btn = document.querySelector('.copy-btn');
    const original = btn.textContent;
    btn.textContent = '✓ تم النسخ';
    setTimeout(() => btn.textContent = original, 2000);
  }).catch(() => {
    // Fallback
    document.execCommand('copy');
    showToast('تم نسخ الرابط! 📋', 'success');
  });
}

// === صفحة التحميل — Download Page ===
function checkForDownloadPage() {
  // التحقق من أننا في صفحة التحميل
  const downloadSection = document.getElementById('download-section');
  if (!downloadSection) return;

  const urlParams = new URLSearchParams(window.location.search);
  const encodedUrl = urlParams.get('url');

  if (encodedUrl) {
    try {
      // فك تشفير البيانات من الرابط
      const fileName = decodeURIComponent(urlParams.get('n') || 'ملف_مجهول');
      const fileSize = parseInt(urlParams.get('s') || '0');
      const directUrl = atob(encodedUrl);
      
      showDownloadPage(fileName, fileSize, directUrl);
    } catch (e) {
      showErrorPage(downloadSection, 'رابط التحميل تالف أو غير صالح للاستخدام.');
    }
  } else {
    // لم يتم تحديد ملف
    showErrorPage(downloadSection, 'الرجاء توفير رابط تحميل صحيح.');
  }
}

function showErrorPage(section, message) {
  section.innerHTML = `
    <div class="download-card">
      <div class="download-file-icon">❌</div>
      <h2>خطأ في الرابط</h2>
      <p style="color:var(--text-secondary); margin: 16px 0 28px;">
        ${message}
      </p>
      <div style="margin-top: 16px; display: flex; gap: 12px; justify-content: center;">
        <a href="index.html" class="btn btn-primary">🏠 الرئيسية</a>
      </div>
    </div>
  `;
}

function showDownloadPage(name, size, url) {
  // عرض صفحة التحميل
  document.getElementById('dl-file-name').textContent = name;
  document.getElementById('dl-file-size').textContent = formatFileSize(size);
  document.getElementById('dl-file-date').textContent = new Date().toLocaleDateString('ar');
  document.getElementById('dl-download-count').textContent = 'جاهز للتحميل';

  // تحديث عنوان الصفحة
  document.title = `تحميل: ${name} — موقع رفع الملفات`;
  
  // حفظ الرابط الفعلي في المتصفح لاستخدامه عند الضغط على زر التحميل
  window.currentDownloadUrl = url;
}

function downloadFile() {
  if (window.currentDownloadUrl) {
    showToast('جاري توجيهك للملف للتحميل... 📥', 'info');

    // فتح الرابط الفعلي السحابي
    setTimeout(() => {
      window.location.href = window.currentDownloadUrl;
      showToast('تم الفتح بنجاح! ✅', 'success');
    }, 800);
  } else {
    showToast('تعذر العثور على مسار الملف', 'error');
  }
}

// === الموقع الجغرافي — Geolocation ===
function initGeolocation() {
  const geoSection = document.getElementById('geo-section');
  if (geoSection) {
    geoSection.classList.remove('hidden');
  }
}

function requestLocation() {
  if (!navigator.geolocation) {
    showToast('متصفحك لا يدعم خدمة تحديد الموقع', 'error');
    return;
  }

  showToast('جاري تحديد موقعك... 📍', 'info');

  navigator.geolocation.getCurrentPosition(
    (position) => onLocationSuccess(position),
    (error) => onLocationError(error),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
  );
}

async function onLocationSuccess(position) {
  const { latitude, longitude } = position.coords;

  try {
    // الحصول على اسم المدينة عبر Nominatim API
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=ar`
    );
    const data = await response.json();

    const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state || 'موقعك';
    const country = data.address?.country || '';

    // تحديث واجهة الموقع الجغرافي
    const geoCard = document.querySelector('.geo-card');
    if (geoCard) {
      geoCard.innerHTML = `
        <div class="geo-welcome">
          <h3>📍 أهلاً بك من ${city}!</h3>
          <p>سعداء بزيارتك من ${country}</p>
        </div>
        <div class="geo-details">
          <span class="geo-chip">🏙️ ${city}</span>
          <span class="geo-chip">🌍 ${country}</span>
          <span class="geo-chip">📐 ${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span>
        </div>
        <div id="geo-map"></div>
      `;
    }

    // تهيئة الخريطة بـ Leaflet.js
    initMap(latitude, longitude, city);

    showToast(`مرحباً بك من ${city}! 🎉`, 'success');

  } catch (err) {
    // في حال فشل Nominatim، نعرض الإحداثيات فقط
    const geoCard = document.querySelector('.geo-card');
    if (geoCard) {
      geoCard.innerHTML = `
        <div class="geo-welcome">
          <h3>📍 تم تحديد موقعك!</h3>
          <p>الإحداثيات: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}</p>
        </div>
        <div class="geo-details">
          <span class="geo-chip">📐 ${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span>
        </div>
        <div id="geo-map"></div>
      `;
    }

    initMap(latitude, longitude, 'موقعك');
  }
}

function initMap(lat, lng, label) {
  const mapElement = document.getElementById('geo-map');
  if (!mapElement) return;

  const map = L.map('geo-map').setView([lat, lng], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  L.marker([lat, lng])
    .addTo(map)
    .bindPopup(`<b>${label}</b>`)
    .openPopup();
}

function onLocationError(error) {
  const messages = {
    1: 'تم رفض إذن الوصول للموقع',
    2: 'لا يمكن تحديد الموقع حالياً',
    3: 'انتهت مهلة تحديد الموقع'
  };

  showToast(messages[error.code] || 'حدث خطأ في تحديد الموقع', 'error');
}

// === حركات التمرير — Scroll Animations ===
function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
  );

  document.querySelectorAll('.animate-on-scroll').forEach((el) => {
    observer.observe(el);
  });
}

// === التنقل السلس — Smooth Scroll ===
function scrollToUpload() {
  const uploadSection = document.getElementById('upload-section');
  if (uploadSection) {
    uploadSection.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  } else {
    window.location.href = 'upload.html';
  }
}

// ==========================================
// أنظمة الحسابات ولوحة التحكم (Auth & Dashboard)
// ==========================================

// --- التهيئة الإضافية للحسابات ---
function initAuthSystem() {
  const currentUser = DB.get('currentUser');
  updateAuthNavbar(currentUser);

  // إذا كنا في صفحة الدخول
  if (window.location.pathname.includes('login.html')) {
    if (currentUser) {
      window.location.href = 'dashboard.html'; // مسجل دخول مسبقا
      return;
    }
    initAuthPages();
  }

  // إذا كنا في لوحة التحكم
  if (window.location.pathname.includes('dashboard.html')) {
    if (!currentUser) {
      window.location.href = 'login.html'; // غير مسجل
      return;
    }
    initDashboard(currentUser);
  }
}

// تحديث شريط التنقل بناءً على حالة تسجيل الدخول
function updateAuthNavbar(user) {
  const authBtns = document.getElementById('auth-nav-btns');
  const userMenu = document.getElementById('user-nav-menu');
  const userNameEl = document.getElementById('nav-user-name');

  if (authBtns && userMenu) {
    if (user) {
      authBtns.style.display = 'none';
      userMenu.style.display = 'flex';
      if (userNameEl) userNameEl.textContent = user.name.split(' ')[0]; // الاسم الأول فقط
      
      const profileBtn = document.getElementById('nav-profile-btn');
      if (profileBtn) profileBtn.style.display = 'flex';
    } else {
      authBtns.style.display = 'flex';
      userMenu.style.display = 'none';
    }
  }
}

// تسجيل الخروج
window.logoutUser = function() {
  DB.set('currentUser', null);
  showToast('تم تسجيل الخروج بنجاح 👋', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
};

// --- صفحة الدخول والتسجيل ---
function initAuthPages() {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const loginView = document.getElementById('login-view');
  const registerView = document.getElementById('register-view');
  
  const showRegisterBtns = document.querySelectorAll('#show-register');
  const showLoginBtns = document.querySelectorAll('#show-login');

  // التبديل بين الدخول والتسجيل
  showRegisterBtns.forEach(btn => btn.addEventListener('click', () => {
    loginView.classList.add('hidden-view');
    registerView.classList.remove('hidden-view');
  }));

  showLoginBtns.forEach(btn => btn.addEventListener('click', () => {
    registerView.classList.add('hidden-view');
    loginView.classList.remove('hidden-view');
  }));

  // معالجة الدخول
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      
      const users = DB.get('users') || {};
      const user = users[email];

      if (user && user.password === password) {
        showToast(`مرحباً بك مجدداً يا ${user.name}! 🎉`, 'success');
        DB.set('currentUser', { email: user.email, name: user.name });
        
        const btn = document.getElementById('login-btn');
        btn.innerHTML = '<span class="spinner"></span> جاري الدخول...';
        btn.disabled = true;

        setTimeout(() => window.location.href = 'dashboard.html', 1000);
      } else {
        showToast('البريد الإلكتروني أو كلمة المرور غير صحيحة ❌', 'error');
      }
    });
  }

  // معالجة التسجيل
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;

      const users = DB.get('users') || {};

      if (users[email]) {
        showToast('البريد الإلكتروني مسجل مسبقاً! ⚠️', 'warning');
        return;
      }

      // إنشاء المستخدم
      users[email] = { name, email, password, files: [] };
      DB.set('users', users);
      DB.set('currentUser', { email, name });

      showToast('تم إنشاء الحساب بنجاح! 🚀', 'success');
      
      const btn = document.getElementById('register-btn');
      btn.innerHTML = '<span class="spinner"></span> جاري التحويل...';
      btn.disabled = true;

      setTimeout(() => window.location.href = 'dashboard.html', 1000);
    });
  }
}

// --- لوحة التحكم ---
function initDashboard(user) {
  // تحديث بيانات الترحيب
  const welcomeEl = document.getElementById('dash-welcome');
  const avatarEl = document.getElementById('dash-avatar');
  if (welcomeEl) welcomeEl.textContent = `أهلاً، ${user.name}`;
  if (avatarEl) avatarEl.textContent = user.name.charAt(0);

  // تحديث عنوان الصفحة
  document.title = `لوحة التحكم | ${user.name}`;

  loadDashboardFiles(user.email);
}

function loadDashboardFiles(email) {
  const users = DB.get('users') || {};
  const userRecord = users[email];
  if (!userRecord) return;

  const files = userRecord.files || [];
  const contentEl = document.getElementById('dashboard-files-content');
  const countEl = document.getElementById('stat-files-count');
  const storageEl = document.getElementById('stat-storage-used');

  if (countEl) countEl.textContent = files.length;
  
  if (files.length === 0) {
    if (contentEl) {
      contentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📭</div>
          <h3>لا توجد ملفات بعد</h3>
          <p>قم برفع ملفك الأول لتبدأ في مشاركته مع الآخرين.</p>
        </div>
      `;
    }
    if (storageEl) storageEl.textContent = '0 MB';
    return;
  }

  // حساب المساحة المستخدمة
  const totalBytes = files.reduce((acc, file) => acc + (file.size || 0), 0);
  if (storageEl) storageEl.textContent = formatFileSize(totalBytes);

  // عرض الملفات
  if (contentEl) {
    let html = '<ul class="files-list">';
    
    // ترتيب من الأحدث للأقدم
    [...files].reverse().forEach((file, index) => {
      // index معكوس بسبب الـ reverse للتعرف على الـ ID الدقيق لاحقاً للحذف
      const actualIndex = files.length - 1 - index;
      const fileDate = new Date(file.date).toLocaleDateString('ar');
      
      html += `
        <li class="file-item">
          <div class="file-item-icon">📄</div>
          <div class="file-item-info">
            <span class="file-item-name" title="${file.name}">${file.name}</span>
            <div class="file-item-meta">
              <span>📦 ${formatFileSize(file.size)}</span>
              <span>📅 ${fileDate}</span>
            </div>
          </div>
          <div class="file-item-actions">
            <button class="action-btn" title="نسخ الرابط" onclick="copyFileLink('${file.downloadLink}')">
              🔗
            </button>
            <button class="action-btn delete" title="حذف من السجل" onclick="deleteHistoryFile('${email}', ${actualIndex})">
              🗑️
            </button>
          </div>
        </li>
      `;
    });
    
    html += '</ul>';
    contentEl.innerHTML = html;
  }
}

// دالة لدعم نسخ الرابط من لوحة التحكم
window.copyFileLink = function(link) {
  navigator.clipboard.writeText(link).then(() => {
    showToast('تم نسخ رابط الملف! 📋', 'success');
  }).catch(() => {
    showToast('فشل النسخ تلقائياً، حاول لاحقاً', 'error');
  });
};

// حذف ملف من السجل في لوحة التحكم
window.deleteHistoryFile = function(email, index) {
  if (!confirm('هل أنت متأكد من حذف هذا الملف من سجل حسابك؟ (لن يتم حذفه من السحابة الأساسية)')) return;

  const users = DB.get('users');
  if (users && users[email]) {
    users[email].files.splice(index, 1);
    DB.set('users', users);
    showToast('تم إزالة الملف من لوحة التحكم 🗑️', 'success');
    loadDashboardFiles(email); // تحديث العرض
  }
};

// إضافة ملف جديد لحساب المستخدم بعد الرفع بنجاح
function saveFileToUserHistory(fileName, fileSize, downloadLink) {
  const currentUser = DB.get('currentUser');
  if (!currentUser) return; // المستخدم زائر (غير مسجل)

  const users = DB.get('users');
  if (users && users[currentUser.email]) {
    if (!users[currentUser.email].files) {
      users[currentUser.email].files = [];
    }
    
    users[currentUser.email].files.push({
      name: fileName,
      size: fileSize,
      downloadLink: downloadLink,
      date: new Date().toISOString()
    });
    
    DB.set('users', users);
  }
}

// تسجيل التهيئة الإضافية في حدث التحميل
document.addEventListener('DOMContentLoaded', initAuthSystem);
