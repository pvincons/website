// ==========================================
// CẤU HÌNH CỔNG GỬI MAIL FORMSPREE
// ==========================================
const FORMSPREE_URL = "https://formspree.io/f/xzdnldga";

// Hiệu ứng pháo hoa (fireworks)
const fw = document.createElement('script');
fw.src = '/assets/js/fireworks.js';
document.head.appendChild(fw);

// Hiệu ứng tuyết (snow)
const snow = document.createElement('script');
snow.src = '/assets/js/snow.js';
document.head.appendChild(snow);

// ==========================================
// TIỆN ÍCH COOKIE + ĐỒNG Ý COOKIE (COOKIE CONSENT)
// ==========================================
// Cookie ghi nhớ lựa chọn: pv_cookie_consent = 'accepted' | 'necessary' (sống 180 ngày)
//  - 'necessary': chỉ dùng cookie cần thiết (vd: googtrans ghi nhớ ngôn ngữ)
//  - 'accepted' : cho phép thêm cookie không bắt buộc (thống kê, quảng cáo...)
// Khi sau này thêm Google Analytics/Pixel: chỉ nạp script khi PVCookie.allowsOptional() === true
// hoặc lắng nghe sự kiện 'pv:cookie-consent' (xem ví dụ ở cuối khối này).
const PVCookie = (function () {
    const CONSENT_NAME = 'pv_cookie_consent';
    const CONSENT_DAYS = 180;

    function set(name, value, opts) {
        opts = opts || {};
        let c = name + '=' + (opts.raw ? value : encodeURIComponent(value)) + '; path=/; SameSite=Lax';
        if (typeof opts.days === 'number') c += '; max-age=' + Math.round(opts.days * 86400);
        if (opts.domain) c += '; domain=' + opts.domain;
        if (location.protocol === 'https:') c += '; Secure';
        document.cookie = c;
    }

    function get(name) {
        const prefix = name + '=';
        const part = document.cookie.split('; ').find(function (row) { return row.indexOf(prefix) === 0; });
        if (!part) return null;
        const raw = part.slice(prefix.length);
        try { return decodeURIComponent(raw); } catch (e) { return raw; }
    }

    function remove(name, domain) {
        document.cookie = name + '=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT' +
            (domain ? '; domain=' + domain : '');
    }

    function getConsent() {
        const v = get(CONSENT_NAME);
        return (v === 'accepted' || v === 'necessary') ? v : null;
    }

    function setConsent(status) {
        set(CONSENT_NAME, status, { days: CONSENT_DAYS });
        document.dispatchEvent(new CustomEvent('pv:cookie-consent', { detail: { status: status } }));
    }

    function allowsOptional() {
        return getConsent() === 'accepted';
    }

    return { set: set, get: get, remove: remove, getConsent: getConsent, setConsent: setConsent, allowsOptional: allowsOptional };
})();
window.PVCookie = PVCookie;

/* Ví dụ nạp Google Analytics SAU KHI người dùng đồng ý (bỏ comment và thay ID khi cần):
function loadAnalytics() {
    if (window._gaLoaded) return;
    window._gaLoaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX';
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', 'G-XXXXXXXXXX');
}
if (PVCookie.allowsOptional()) loadAnalytics();
document.addEventListener('pv:cookie-consent', function (e) {
    if (e.detail.status === 'accepted') loadAnalytics();
});
*/

// ==========================================
// CHỨC NĂNG ĐỔI NGÔN NGỮ (GLOBAL LANGUAGE SWITCHER)
// ==========================================
// Trang đang ở chế độ dịch sang tiếng Anh? (cookie googtrans do Google Translate đọc)
function isTranslatedToEn() {
    return /(?:^|;\s*)googtrans=\/[\w-]+\/en(?:;|$)/.test(document.cookie);
}

window.toggleLanguage = function () {
    const host = location.hostname;
    const rootDomain = host.replace(/^www\./, '');

    // localhost hoặc IP thì không gán domain trong cookie
    const isLocal = host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
    const domains = isLocal ? [null] : [null, '.' + rootDomain];

    if (isTranslatedToEn()) {
        domains.forEach(function (d) { PVCookie.remove('googtrans', d); });
    } else {
        // googtrans là cookie chức năng (người dùng chủ động bấm đổi ngôn ngữ) nên không cần chờ đồng ý.
        // Giữ nguyên giá trị thô "/vi/en" để Google Translate đọc được.
        domains.forEach(function (d) { PVCookie.set('googtrans', '/vi/en', { raw: true, domain: d }); });
    }
    location.reload();
};

window.googleTranslateElementInit = function () {
    if (typeof google !== 'undefined' && google.translate) {
        new google.translate.TranslateElement({
            pageLanguage: 'vi',
            includedLanguages: 'en,vi',
            layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false
        }, 'google_translate_element');
    }
};

// ==========================================
// CẬP NHẬT TRẠNG THÁI TAB ACTIVE TRÊN MENU
// ==========================================
function updateActiveTab(pageId) {
    const normalizedPageId = (!pageId || pageId === 'index') ? 'index' : pageId;
    const allTabs = document.querySelectorAll('[data-tab]');

    allTabs.forEach(el => {
        if (el.classList.contains('nav-tab-btn')) {
            el.classList.remove('border-brand-blue', 'text-brand-blue');
            el.classList.add('border-transparent', 'text-slate-600');
        }
        if (el.classList.contains('mobile-tab-btn')) {
            el.classList.remove('text-brand-blue', 'bg-blue-50');
            el.classList.add('text-slate-700');
        }
    });

    const activeTabs = document.querySelectorAll(`[data-tab="${normalizedPageId}"]`);
    activeTabs.forEach(el => {
        if (el.classList.contains('nav-tab-btn')) {
            el.classList.add('border-brand-blue', 'text-brand-blue');
            el.classList.remove('border-transparent', 'text-slate-600');
        }
        if (el.classList.contains('mobile-tab-btn')) {
            el.classList.add('text-brand-blue', 'bg-blue-50');
            el.classList.remove('text-slate-700');
        }
    });
}

// ==========================================
// CHỨC NĂNG CUỘN TRANG MƯỢT MÀ VỚI LIÊN KẾT NỘI TRANG (#)
// ==========================================
function initSmoothScroll() {
    if (window._smoothScrollInitialized) return;
    window._smoothScrollInitialized = true;

    document.addEventListener('click', function (e) {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;

        const href = anchor.getAttribute('href');
        if (!href) return;

        const navContainer = anchor.closest('nav');
        if (navContainer) {
            const navLinks = navContainer.querySelectorAll('a[href^="#"]');
            navLinks.forEach(link => {
                link.classList.remove('text-brand-orange');
                link.classList.add('text-slate-600');
            });
            anchor.classList.add('text-brand-orange');
            anchor.classList.remove('text-slate-600');
        }

        if (href === '#') {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (href.startsWith('#') && href.length > 1) {
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        }
    });
}

// ==========================================
// NẠP HEADER / FOOTER DỰ ÁN
// ==========================================
async function loadLayout(pageId) {
    try {
        if (!document.querySelector('header')) {
            const [headerRes, footerRes] = await Promise.all([
                fetch('/header.html'),
                fetch('/footer.html')
            ]);

            // Kiểm tra nếu file không tồn tại (lỗi 404)
            if (!headerRes.ok || !footerRes.ok) {
                throw new Error(`Không thể tải layout (Header: ${headerRes.status}, Footer: ${footerRes.status})`);
            }

            const headerHtml = await headerRes.text();
            const footerHtml = await footerRes.text();

            const headerPlaceholder = document.getElementById('header-placeholder');
            if (headerPlaceholder) headerPlaceholder.outerHTML = headerHtml;

            const footerPlaceholder = document.getElementById('footer-placeholder');
            if (footerPlaceholder) footerPlaceholder.outerHTML = footerHtml; // Thống nhất dùng outerHTML
        }

        initMobileMenu();
        updateActiveTab(pageId);
        initVisitorCounter();
        PVReveal.init();   // footer/header được nạp bằng fetch sau DOMContentLoaded nên cần bắt thêm các khối [data-reveal] mới chèn

    } catch (error) {
        console.error('Lỗi khi nạp Header/Footer:', error);
    }
}

// Chiều cao menu mobile = từ đáy header đến đáy màn hình
function updateMobileMenuHeight() {
    const mobileMenu = document.getElementById('mobileMenu');
    if (!mobileMenu || mobileMenu.classList.contains('hidden')) return;
    const header = mobileMenu.closest('header');
    if (!header) return;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    mobileMenu.style.height = Math.max(vh - header.getBoundingClientRect().bottom, 0) + 'px';
}

function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenuBtn && mobileMenu && !mobileMenuBtn._hasListener) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
            updateMobileMenuHeight();
        });
        window.addEventListener('resize', updateMobileMenuHeight);
        window.addEventListener('scroll', updateMobileMenuHeight, { passive: true });

        // Chạm vào phần nền bị đẩy sang trái (hoặc bất kỳ chỗ nào ngoài menu) -> đóng menu
        document.addEventListener('click', (e) => {
            if (mobileMenu.classList.contains('hidden')) return;
            if (mobileMenu.contains(e.target) || mobileMenuBtn.contains(e.target)) return;
            mobileMenu.classList.add('hidden');
            // Chạm vào nền (main/footer) chỉ để đóng menu, không kích hoạt link/nút bên dưới
            if (e.target.closest('main, footer')) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, true);
        mobileMenuBtn._hasListener = true;
    }
}

function closeMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
        mobileMenu.classList.add('hidden');
    }
}

// ==========================================
// FORM POPUP CHUẨN FORMSPREE
// ==========================================
function getMasterModalHtml() {
    return `
    <div id="contactModal" class="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
        <div class="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 my-auto">
            <button type="button" onclick="closeContactModal()" class="absolute top-5 right-5 text-slate-400 hover:text-slate-600 text-xl font-bold p-2 focus:outline-none cursor-pointer">
                <i class="fa-solid fa-xmark"></i>
            </button>

            <h3 class="text-2xl font-bold text-slate-900 mb-6 tracking-tight">Thông Tin Liên Hệ</h3>

            <form id="contactForm" action="${FORMSPREE_URL}" method="POST" onsubmit="submitContactForm(event)" class="space-y-4">
                <div>
                    <input type="text" name="Họ_và_tên" required placeholder="Họ và Tên *" 
                        class="w-full px-4 py-3.5 text-slate-800 bg-[#edf3fc] border border-transparent rounded-xl focus:outline-none focus:border-brand-blue focus:bg-white transition text-sm placeholder-slate-500 font-normal">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <input type="tel" name="Số_điện_thoại" required placeholder="Số Điện Thoại *" 
                            class="w-full px-4 py-3.5 text-slate-800 bg-[#edf3fc] border border-transparent rounded-xl focus:outline-none focus:border-brand-blue focus:bg-white transition text-sm placeholder-slate-500 font-normal">
                    </div>
                    <div>
                        <input type="text" name="Địa_điểm_công_trình" placeholder="Địa Điểm Công Trình" 
                            class="w-full px-4 py-3.5 text-slate-800 bg-[#edf3fc] border border-transparent rounded-xl focus:outline-none focus:border-brand-blue focus:bg-white transition text-sm placeholder-slate-500 font-normal">
                    </div>
                </div>

                <div>
                    <textarea name="Nội_dung_yêu_cầu" rows="5" placeholder="Nội dung yêu cầu..." 
                        class="w-full px-4 py-3.5 text-slate-800 bg-[#edf3fc] border border-transparent rounded-xl focus:outline-none focus:border-brand-blue focus:bg-white transition text-sm resize-none placeholder-slate-500 font-normal"></textarea>
                </div>

                <button type="submit" 
                    class="w-full bg-[#1e6091] hover:bg-[#184e77] text-white font-bold py-3.5 px-6 rounded-xl transition duration-200 text-center shadow-md cursor-pointer text-base mt-2">
                    Gửi Thông Tin
                </button>
            </form>
        </div>
    </div>`;
}

function openContactModal() {
    closeContactModal();
    document.body.insertAdjacentHTML('beforeend', getMasterModalHtml());
}

function closeContactModal() {
    const modal = document.getElementById('contactModal');
    if (modal) modal.remove();
}

function showThankYouModal() {
    let thankYouModal = document.getElementById('thankYouModal');
    if (!thankYouModal) {
        const modalHtml = `
        <div id="thankYouModal" class="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div class="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl text-center border border-slate-100">
                <div class="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                    <i class="fa-solid fa-check"></i>
                </div>
                <h3 class="text-xl font-bold text-slate-800 mb-2">Gửi thông tin thành công!</h3>
                <p class="text-slate-600 text-sm mb-6">Cảm ơn Quý khách đã liên hệ với PV INCONS. Chúng tôi sẽ xử lý thông tin và liên hệ với Quý khách trong thời gian sớm nhất.</p>
                <button type="button" onclick="closeModal()" class="w-full bg-brand-blue hover:bg-brand-darkblue text-white font-semibold py-3 rounded-xl transition cursor-pointer text-sm">
                    Đóng
                </button>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    } else {
        thankYouModal.classList.remove('hidden');
        thankYouModal.classList.add('flex');
    }
}

// ==========================================
// ĐÓNG TẤT CẢ CÁC POPUP MODAL (FIX LỖI KẸT MODAL)
// ==========================================
function closeModal() {
    closeContactModal();

    if (typeof closeRequestModal === 'function') {
        closeRequestModal();
    } else {
        const reqModal = document.getElementById('requestModal');
        if (reqModal) {
            reqModal.classList.add('hidden');
            reqModal.classList.remove('flex');
        }
    }

    const thankYouModal = document.getElementById('thankYouModal');
    if (thankYouModal) {
        thankYouModal.classList.add('hidden');
        thankYouModal.classList.remove('flex');
    }
}

// ==========================================
// HÀM GỬI DỮ LIỆU TỚI FORMSPREE (AJAX)
// ==========================================
async function submitContactForm(e) {
    e.preventDefault();

    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.innerText : 'Gửi Thông Tin';

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Đang gửi...';
    }

    try {
        const actionUrl = form.action && form.action.includes('formspree.io') ? form.action : FORMSPREE_URL;
        const response = await fetch(actionUrl, {
            method: 'POST',
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
            form.reset();
            closeContactModal();
            showThankYouModal();
        } else {
            alert('Có lỗi xảy ra khi gửi dữ liệu. Vui lòng kiểm tra lại kết nối!');
        }
    } catch (error) {
        console.error('Lỗi kết nối Formspree:', error);
        alert('Không thể kết nối máy chủ. Vui lòng kiểm tra lại mạng internet!');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = originalBtnText;
        }
    }
}

// ==========================================
// THỐNG KÊ LƯỢT TRUY CẬP (GIẢ LẬP LOCAL)
// ==========================================
function initVisitorCounter() {
    const totalVisitsEl = document.getElementById('totalVisits');
    const onlineVisitorsEl = document.getElementById('onlineVisitors');

    // Nếu cả 2 đều không có trong DOM thì mới thoát
    if (!totalVisitsEl && !onlineVisitorsEl) return;

    const BASE_VISITS = 12450;
    let addedVisits = parseInt(localStorage.getItem('pv_simulated_visits') || '0', 10);

    if (!sessionStorage.getItem('pv_counted_session')) {
        addedVisits += 1;
        localStorage.setItem('pv_simulated_visits', addedVisits.toString());
        sessionStorage.setItem('pv_counted_session', 'true');
    }

    const finalTotal = BASE_VISITS + addedVisits;

    if (totalVisitsEl) {
        totalVisitsEl.innerText = finalTotal.toLocaleString('vi-VN');
    }

    if (onlineVisitorsEl) {
        const getRandomOnline = () => Math.floor(Math.random() * 8) + 3;
        onlineVisitorsEl.innerText = getRandomOnline();

        setInterval(() => {
            onlineVisitorsEl.innerText = getRandomOnline();
        }, 8000);
    }
}

// ==========================================
// BANNER ĐỒNG Ý COOKIE
// ==========================================
function injectCookieStyles() {
    if (document.getElementById('pvCookieStyles')) return;
    // CSS tự chứa: style.css là bản Tailwind đã biên dịch nên không có sẵn các class mới.
    const css = `
    #pvCookieBanner{position:fixed;left:16px;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:99990;
        max-width:920px;margin:0 auto;box-sizing:border-box;background:#fff;color:#334155;
        border:1px solid #e2e8f0;border-radius:20px;box-shadow:0 12px 40px rgba(15,23,42,.22);
        padding:16px 20px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px;
        font-size:14px;line-height:1.55;opacity:0;transform:translateY(16px);
        transition:opacity .25s ease,transform .25s ease}
    #pvCookieBanner.pvck-visible{opacity:1;transform:none}
    #pvCookieBanner .pvck-text{flex:1 1 360px;min-width:0}
    #pvCookieBanner .pvck-title{display:block;color:#0f172a;font-weight:700;margin-bottom:2px}
    #pvCookieBanner .pvck-text p{margin:0}
    #pvCookieBanner .pvck-text a{color:var(--brand-blue,#1e68a8);text-decoration:underline;text-underline-offset:2px}
    #pvCookieBanner .pvck-status{display:block;margin-top:4px;font-size:12px;color:#64748b}
    #pvCookieBanner .pvck-actions{display:flex;flex:0 0 auto;gap:8px}
    #pvCookieBanner .pvck-btn{font:inherit;font-weight:600;line-height:1.2;cursor:pointer;border-radius:12px;
        padding:11px 18px;border:1px solid transparent;white-space:nowrap;transition:background-color .15s,border-color .15s}
    #pvCookieBanner .pvck-btn:focus-visible,#pvCookieBanner .pvck-text a:focus-visible{outline:2px solid var(--brand-blue,#1e68a8);outline-offset:2px}
    #pvCookieBanner .pvck-btn-ghost{background:#fff;color:#334155;border-color:#cbd5e1}
    #pvCookieBanner .pvck-btn-ghost:hover{background:#f1f5f9}
    #pvCookieBanner .pvck-btn-primary{background:var(--brand-blue,#1e68a8);color:#fff}
    #pvCookieBanner .pvck-btn-primary:hover{background:var(--brand-darkblue,#0d3d6b)}
    @media (max-width:640px){
        #pvCookieBanner{left:10px;right:10px;padding:14px 16px;border-radius:16px}
        #pvCookieBanner .pvck-actions{width:100%}
        #pvCookieBanner .pvck-btn{flex:1 1 0;white-space:normal;padding:11px 10px}
    }
    @media (prefers-reduced-motion:reduce){#pvCookieBanner{transition:none;transform:none}}`;
    const style = document.createElement('style');
    style.id = 'pvCookieStyles';
    style.textContent = css;
    document.head.appendChild(style);
}

function closeCookieBanner() {
    const el = document.getElementById('pvCookieBanner');
    if (!el) return;
    document.removeEventListener('keydown', closeCookieBanner._onKey);
    el.classList.remove('pvck-visible');
    setTimeout(function () { el.remove(); }, 250);
}

// fromUser = true khi người dùng chủ động mở lại từ liên kết "Cài đặt cookie" ở footer
function initCookieBanner(fromUser) {
    const current = PVCookie.getConsent();
    if (current && !fromUser) return;
    if (document.getElementById('pvCookieBanner')) return;

    injectCookieStyles();

    const statusText = current === 'accepted' ? 'Lựa chọn hiện tại: Chấp nhận tất cả'
        : current === 'necessary' ? 'Lựa chọn hiện tại: Bỏ qua tất cả' : '';

    const el = document.createElement('div');
    el.id = 'pvCookieBanner';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'pvckTitle');
    el.setAttribute('aria-describedby', 'pvckDesc');
    el.innerHTML = `
        <div class="pvck-text">
            <strong class="pvck-title" id="pvckTitle">Website sử dụng cookie</strong>
            <p id="pvckDesc">> để đảm bảo trải nghiệm tốt nhất. Xem thêm <a href="/content/policy/chinh_sach_bao_mat.html">Chính sách quyền riêng tư</a>.</p>
            ${statusText ? '<span class="pvck-status">' + statusText + '</span>' : ''}
        </div>
        <div class="pvck-actions">
            <button type="button" class="pvck-btn pvck-btn-ghost" data-pvck="necessary">Bỏ qua tất cả</button>
            <button type="button" class="pvck-btn pvck-btn-primary" data-pvck="accepted">Chấp nhận tất cả</button>
        </div>`;

    el.querySelectorAll('[data-pvck]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            PVCookie.setConsent(btn.getAttribute('data-pvck'));
            closeCookieBanner();
        });
    });

    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('pvck-visible'); });

    if (fromUser) {
        // Mở lại theo yêu cầu: đưa focus vào banner và cho phép đóng bằng phím Esc
        const primary = el.querySelector('.pvck-btn-primary');
        if (primary) primary.focus();
        closeCookieBanner._onKey = function (e) { if (e.key === 'Escape') closeCookieBanner(); };
        document.addEventListener('keydown', closeCookieBanner._onKey);
    }
}

// Gọi từ footer: <button onclick="openCookieSettings()">Cài đặt cookie</button>
window.openCookieSettings = function () { initCookieBanner(true); };

// ==========================================
// SIDEBAR "THÔNG BÁO MỚI NHẤT" + "TIN MỚI NHẤT" (DÙNG CHUNG CHO MỌI TRANG)
// ==========================================
// Cách dùng: đặt thẻ rỗng sau vào cột phải của trang, layout.js sẽ tự dựng 2 khối và nạp dữ liệu:
//     <aside class="vnx-sidebar-col w-full space-y-8" data-latest-sidebar></aside>
//   - Thông báo mới nhất : bảng posts_investment (website.db) - 3 văn bản mới nhất theo ngày
//   - Tin mới nhất       : bảng posts_news       (website.db) - 5 bài mới nhất theo ngày
// Tuỳ chỉnh số lượng: data-docs-limit="3" data-news-limit="5". Cần assets/js/pv-sqlite.js (tự nạp nếu trang chưa có)
// và style.css (class .pv-sb-skel cho khung chờ).
const PVSidebar = (function () {
    const FALLBACK_LINK = '/storage/wait.html';          // bài chưa có link -> trang "đang cập nhật" (giống dữ liệu trong DB)
    const SQLITE_SRC = '/assets/js/pv-sqlite.js';

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function isExternal(href) {
        try { return new URL(href, location.href).origin !== location.origin; } catch (e) { return false; }
    }

    function linkAttrs(href, forceBlank) {
        return (forceBlank || isExternal(href)) ? ' target="_blank" rel="noopener noreferrer"' : '';
    }

    function dateHtml(date) {
        if (!date) return '';
        return `<span class="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400"><i class="fa-regular fa-calendar text-[10px]"></i><span>${esc(date)}</span></span>`;
    }

    const THUMB_PLACEHOLDER = '<span class="w-16 h-12 rounded bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-brand-blue text-xs"><i class="fa-regular fa-newspaper"></i></span>';

    function skeletonDocs(n) {
        let out = '';
        for (let i = 0; i < n; i++) {
            out += '<li class="py-2.5 first:pt-0 last:pb-0" aria-hidden="true"><span class="pv-sb-skel" style="height:12px;width:92%"></span><span class="pv-sb-skel" style="height:10px;width:30%;margin-top:8px"></span></li>';
        }
        return out;
    }

    function skeletonNews(n) {
        let out = '';
        for (let i = 0; i < n; i++) {
            out += '<div class="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0" aria-hidden="true"><span class="pv-sb-skel shrink-0" style="width:64px;height:48px"></span><div class="flex-1 min-w-0"><span class="pv-sb-skel" style="height:12px;width:95%"></span><span class="pv-sb-skel" style="height:12px;width:60%;margin-top:6px"></span></div></div>';
        }
        return out;
    }

    function shellHtml(docsLimit, newsLimit) {
        return `
        <!-- Khối Thông báo mới nhất -->
        <div class="w-full bg-white border border-slate-200 rounded shadow-sm p-4">
            <h3 class="text-sm font-bold text-slate-900 uppercase tracking-wide pb-2.5 mb-3 border-b border-slate-200">
                Thông báo mới nhất
            </h3>
            <ul id="sidebarLatestDocs" class="divide-y divide-slate-200 text-xs" aria-live="polite">${skeletonDocs(docsLimit)}</ul>
        </div>

        <!-- Khối Tin mới nhất -->
        <div class="w-full bg-white border border-slate-200 rounded shadow-sm p-4">
            <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200">
                <h3 class="text-sm font-bold text-slate-900 uppercase tracking-wide">Tin mới nhất</h3>
                <a href="/news.html" class="text-[11px] font-semibold text-brand-blue hover:text-brand-orange transition-colors">Xem tất cả</a>
            </div>
            <div id="sidebarLatestNews" class="divide-y divide-slate-200" aria-live="polite">${skeletonNews(newsLimit)}</div>
        </div>`;
    }

    function docItemHtml(doc) {
        const href = doc.link || FALLBACK_LINK;
        return `
        <li class="py-2.5 first:pt-0 last:pb-0">
            <a href="${esc(href)}"${linkAttrs(href, true)} class="group block" title="${esc(doc.title)}">
                <span class="block text-slate-700 group-hover:text-brand-orange font-medium leading-snug line-clamp-2 transition-colors">${esc(doc.title)}</span>
                ${dateHtml(doc.date)}
            </a>
        </li>`;
    }

    function newsItemHtml(post) {
        const href = post.link || FALLBACK_LINK;
        const thumb = post.image
            ? `<img src="${esc(post.image)}" alt="" width="64" height="48" loading="lazy" decoding="async" data-pv-thumb class="w-16 h-12 rounded object-cover border border-slate-200 shrink-0">`
            : THUMB_PLACEHOLDER;
        return `
        <a href="${esc(href)}"${linkAttrs(href, false)} class="group flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            ${thumb}
            <div class="min-w-0 flex-1">
                <h4 class="text-xs font-medium text-slate-800 group-hover:text-brand-orange leading-snug line-clamp-2 transition-colors">${esc(post.title)}</h4>
                ${dateHtml(post.date)}
            </div>
        </a>`;
    }

    // Đảm bảo PVDB sẵn sàng: dùng bản đã nạp, nếu trang chưa có thì tự nạp pv-sqlite.js
    function ensurePVDB() {
        if (window.PVDB) return Promise.resolve(window.PVDB);
        if (ensurePVDB._p) return ensurePVDB._p;
        ensurePVDB._p = new Promise(function (resolve, reject) {
            const s = document.createElement('script');
            s.src = SQLITE_SRC;
            s.async = true;
            s.onload = function () { window.PVDB ? resolve(window.PVDB) : reject(new Error('pv-sqlite.js không khai báo PVDB')); };
            s.onerror = function () { reject(new Error('Không tải được ' + SQLITE_SRC)); };
            document.head.appendChild(s);
        });
        ensurePVDB._p.catch(function () { ensurePVDB._p = null; });
        return ensurePVDB._p;
    }

    async function fillDocs(el, PVDB, limit) {
        try {
            // Chỉ lấy văn bản có tiêu đề + đường dẫn, mới nhất trước
            const docs = await PVDB.getLatest('investment', limit, function (d) { return d && d.title && d.link; });
            el.innerHTML = docs.length
                ? docs.map(docItemHtml).join('')
                : '<li class="py-2 text-slate-400">Chưa có thông báo mới.</li>';
        } catch (e) {
            console.error('Sidebar - lỗi nạp Thông báo mới nhất:', e);
            el.innerHTML = '<li class="py-2 text-slate-400">Không thể tải thông báo mới nhất.</li>';
        }
    }

    async function fillNews(el, PVDB, limit) {
        try {
            const posts = await PVDB.getLatest('news', limit, function (p) { return p && p.title; });
            el.innerHTML = posts.length
                ? posts.map(newsItemHtml).join('')
                : '<p class="text-xs text-slate-400 py-2">Chưa có tin tức mới.</p>';
        } catch (e) {
            console.error('Sidebar - lỗi nạp Tin mới nhất:', e);
            el.innerHTML = '<p class="text-xs text-slate-400 py-2">Không thể tải tin mới nhất.</p>';
        }
    }

    async function render(aside) {
        if (!aside || aside.dataset.pvReady === 'true') return;
        aside.dataset.pvReady = 'true';

        const docsLimit = parseInt(aside.dataset.docsLimit, 10) || 3;
        const newsLimit = parseInt(aside.dataset.newsLimit, 10) || 5;

        aside.innerHTML = shellHtml(docsLimit, newsLimit);

        const docsEl = aside.querySelector('#sidebarLatestDocs');
        const newsEl = aside.querySelector('#sidebarLatestNews');

        // Ảnh bìa lỗi (link hỏng / bị chặn) -> thay bằng biểu tượng. Sự kiện error không nổi bọt nên bắt ở pha capture.
        newsEl.addEventListener('error', function (e) {
            const img = e.target;
            if (img && img.tagName === 'IMG' && img.hasAttribute('data-pv-thumb')) {
                img.outerHTML = THUMB_PLACEHOLDER;
            }
        }, true);

        let PVDB;
        try {
            PVDB = await ensurePVDB();
        } catch (e) {
            console.error('Sidebar - không nạp được dữ liệu:', e);
            docsEl.innerHTML = '<li class="py-2 text-slate-400">Không thể tải thông báo mới nhất.</li>';
            newsEl.innerHTML = '<p class="text-xs text-slate-400 py-2">Không thể tải tin mới nhất.</p>';
            return;
        }

        await Promise.all([fillDocs(docsEl, PVDB, docsLimit), fillNews(newsEl, PVDB, newsLimit)]);
    }

    function init() {
        document.querySelectorAll('[data-latest-sidebar]').forEach(render);
    }

    return { init: init, render: render };
})();
window.PVSidebar = PVSidebar;

// ==========================================
// HIỆU ỨNG THẺ TRƯỢT VÀO KHI CUỘN (DÙNG CHUNG)
// ==========================================
// Cách dùng: thêm thuộc tính data-reveal-cards vào khung lưới chứa các thẻ (thẻ là con trực tiếp của khung):
//     <div class="grid grid-cols-1 md:grid-cols-3 gap-6" data-reveal-cards></div>
// Danh sách dọc (không phải lưới 3 cột): data-reveal-cards="up" (hoặc "left" / "right") cho mọi thẻ cùng một hướng.
// Thẻ do JS nạp sau (projects-loader.js, news-loader.js...) cũng được tự bắt nhờ MutationObserver.
// Desktop (>=768px, lưới 3 cột): thẻ cột 1 trượt từ trái, cột 3 từ phải, cột 2 trượt lên; mobile: trượt lên.
// Khối riêng lẻ: data-reveal="left|right|up" [data-reveal-delay="0.12" (giây)] [data-reveal-xs] - vd: <div data-reveal="left">.
// Mặc định trên điện thoại (<768px) mọi khối trượt lên; thêm data-reveal-xs để giữ hướng trái/phải (vùng chứa cần overflow-x-clip).
// data-reveal-distance="140" đổi quãng trượt ngang (px) trên màn hình từ 768px trở lên; data-reveal-duration="1.5" đổi thời lượng (giây).
// CSS ở style.css mục 22. Vùng chứa phần tử trượt nên có overflow-x-clip (hoặc <body> có overflow-x-hidden)
// để không sinh thanh cuộn ngang trong lúc trượt.
const PVReveal = (function () {
    const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let io = null;

    function getObserver() {
        if (io || !('IntersectionObserver' in window)) return io;
        io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                io.unobserve(el);
                el.classList.add('pv-rv-go', 'is-in');   // bật chuyển động rồi mới hiện (trạng thái ẩn ban đầu không có chuyển động)
                // Xong hiệu ứng (trễ + thời lượng) thì gỡ class để thẻ trở lại đúng style/hover gốc của nó
                const wait = (parseFloat(el.style.getPropertyValue('--pv-rv-delay')) || 0) + (parseFloat(el.style.getPropertyValue('--pv-rv-dur')) || 0.7);
                setTimeout(function () {
                    el.classList.remove('pv-rv', 'pv-rv-go', 'pv-rv--left', 'pv-rv--right', 'pv-rv--up', 'pv-rv--xs', 'is-in');
                    el.style.removeProperty('--pv-rv-delay');
                    el.style.removeProperty('--pv-rv-dx');
                    el.style.removeProperty('--pv-rv-dur');
                }, wait * 1000 + 600);
            });
        }, { threshold: 0.12 });   // không đặt rootMargin âm: khối sát đáy trang (vd thanh bản quyền footer) sẽ không bao giờ lọt vào vùng quan sát
        return io;
    }

    function arm(card, index, delay) {
        if (!card || card.nodeType !== 1 || card.dataset.pvRv) return;
        card.dataset.pvRv = '1';
        const observer = getObserver();
        if (!observer || REDUCED) return;   // trình duyệt cũ / chọn giảm chuyển động: hiện thẻ ngay, không hiệu ứng
        card.style.setProperty('--pv-rv-delay', (delay != null ? delay : (index % 3) * 0.12) + 's');
        // Áp dụng trạng thái ẩn ngay (không chuyển động, kể cả khi thẻ có transition riêng như .philosophy-card) để không bị nháy
        card.style.transition = 'none';
        card.classList.add('pv-rv');
        void card.offsetWidth;                       // chốt trạng thái ẩn
        card.style.removeProperty('transition');
        observer.observe(card);
    }

    function watch(container) {
        if (!container || container.dataset.pvRvWatch) return;
        container.dataset.pvRvWatch = '1';
        const dir = container.dataset.revealCards;   // rỗng = theo cột (lưới 3 cột) | left | right | up = cả danh sách một hướng
        function armChild(node, index) {
            if (node.nodeType === 1 && !node.dataset.pvRv && (dir === 'left' || dir === 'right' || dir === 'up')) {
                node.classList.add('pv-rv--' + dir);
            }
            arm(node, index);
        }
        Array.prototype.forEach.call(container.children, armChild);
        new MutationObserver(function (mutations) {
            mutations.forEach(function (m) {
                m.addedNodes.forEach(function (node) {
                    if (node.nodeType === 1) armChild(node, Array.prototype.indexOf.call(container.children, node));
                });
            });
        }).observe(container, { childList: true });
    }

    // Khối riêng lẻ có data-reveal="left|right|up"
    function initSingles() {
        document.querySelectorAll('[data-reveal]').forEach(function (el) {
            if (el.dataset.pvRv) return;
            const dir = el.dataset.reveal;
            if (dir === 'left' || dir === 'right' || dir === 'up') el.classList.add('pv-rv--' + dir);
            if (el.hasAttribute('data-reveal-xs')) el.classList.add('pv-rv--xs');   // giữ hướng ngang cả trên điện thoại
            const dist = parseFloat(el.dataset.revealDistance);                      // quãng trượt ngang (px), mặc định 70
            if (dist > 0) el.style.setProperty('--pv-rv-dx', dist + 'px');
            const dur = parseFloat(el.dataset.revealDuration);                       // thời lượng trượt (giây), mặc định 0.7
            if (dur > 0) el.style.setProperty('--pv-rv-dur', dur + 's');
            arm(el, 0, parseFloat(el.dataset.revealDelay) || 0);
        });
    }

    function init() {
        document.querySelectorAll('[data-reveal-cards]').forEach(watch);
        initSingles();
    }

    return { init: init, watch: watch };
})();
window.PVReveal = PVReveal;

// ==========================================
// KHỞI TẠO TỰ ĐỘNG KHI TẢI TRANG
// ==========================================
document.addEventListener('DOMContentLoaded', function () {
    // Chỉ nạp Google Translate khi trang đang ở chế độ dịch (cookie googtrans).
    // Khách xem tiếng Việt sẽ không phải tải script của bên thứ ba.
    if (isTranslatedToEn() && !document.getElementById('google_translate_element')) {
        const translateDiv = document.createElement('div');
        translateDiv.id = 'google_translate_element';
        translateDiv.style.display = 'none';
        document.body.appendChild(translateDiv);

        const translateScript = document.createElement('script');
        translateScript.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        document.body.appendChild(translateScript);
    }

    initSmoothScroll();
    initCookieBanner();
    PVSidebar.init();   // dựng sidebar Thông báo mới nhất + Tin mới nhất (nếu trang có [data-latest-sidebar])
    PVReveal.init();    // thẻ/khối trượt vào khi cuộn (nếu trang có [data-reveal-cards] hoặc [data-reveal])
});

/* =====================================================================
   core-values.js  -  Carousel "Xây dựng những giá trị cốt lõi" (about.html)

   Cấu hình (đặt ngay trên thẻ HTML, không cần sửa file này):
     <section id="gia-tri-cot-loi" data-interval="4000">   thời gian giữa 2 lần tự lướt (ms)
     <article class="cv-slide" data-img="..." data-tone="gold|orange|blue">  ảnh nền + tông dự phòng

   Cấu trúc file:
     1. Khởi tạo, nhân bản slide đầu/cuối để lặp vô hạn, tải sẵn ảnh
     2. Vị trí & hiển thị  (offset, render, go)
     3. Điều khiển tay      (mũi tên, thanh vị trí, phím, vuốt)
     4. Tự động lướt        (tạm dừng khi rê chuột / focus / kéo / ẩn tab / ngoài màn hình)
   ===================================================================== */
(function () {
    var viewport = document.getElementById('cvViewport');
    var track = document.getElementById('cvTrack');
    var barsBox = document.getElementById('cvBars');
    var status = document.getElementById('cvStatus');
    if (!viewport || !track) return;

    var section = viewport.closest('.cv');
    var originals = Array.prototype.slice.call(track.children);

    // ---------- 1. Khởi tạo, nhân bản slide, tải sẵn ảnh ----------
    // Ảnh nền lấy từ data-img của từng slide; tải và giải mã sẵn để lúc trượt không bị khựng
    originals.forEach(function (s) {
        var src = s.getAttribute('data-img');
        if (!src) return;
        // đổi sang đường dẫn tuyệt đối theo trang HTML (nếu để tương đối, trình duyệt sẽ tính theo thư mục của file CSS)
        var abs = new URL(src, document.baseURI).href;
        s.style.setProperty('--cv-img', 'url("' + abs + '")');
        var im = new Image();
        im.decoding = 'async';
        im.src = abs;
        if (im.decode) im.decode().catch(function () { });
    });
    var n = originals.length;
    var names = originals.map(function (s) { return s.querySelector('.cv-title').textContent; });

    // Nhân bản slide đầu/cuối để lặp vô hạn
    function clone(el) {
        var c = el.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('role');
        c.removeAttribute('aria-label');
        return c;
    }
    track.insertBefore(clone(originals[n - 1]), originals[0]);
    track.appendChild(clone(originals[0]));

    var slides = Array.prototype.slice.call(track.children);
    var idx = 1;          // vị trí trong track (1..n là slide thật)
    var busy = false;

    // Thanh chọn vị trí
    var bars = names.map(function (name, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cv-bar';
        b.setAttribute('aria-label', name);
        b.addEventListener('click', function () { go(i + 1); });
        barsBox.appendChild(b);
        return b;
    });

    // ---------- 2. Vị trí & hiển thị (offset, render, go) ----------
    function offset() {
        var cs = getComputedStyle(viewport.closest('.cv'));
        var vw = viewport.clientWidth;
        var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        var peek = parseFloat(cs.getPropertyValue('--cv-peek'));
        var peekPx = cs.getPropertyValue('--cv-peek').indexOf('%') > -1 ? vw * peek / 100 : peek;
        var sw = slides[0].offsetWidth;
        return peekPx + gap - idx * (sw + gap);
    }

    function render(animate) {
        if (!animate) { section.classList.add('is-jumping'); track.classList.add('no-anim'); }
        track.style.transform = 'translate3d(' + offset() + 'px,0,0)';

        var real = ((idx - 1) % n + n) % n;
        slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
        bars.forEach(function (b, i) {
            if (i === real) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
        status.textContent = (real + 1) + ' trên ' + n + ': ' + names[real];

        if (!animate) {
            void track.offsetWidth; // áp dụng ngay trạng thái mới, không hiệu ứng
            track.classList.remove('no-anim');
            section.classList.remove('is-jumping');
        }
    }

    var go = function (target) {
        if (busy || target === idx) return;
        busy = true;
        idx = target;
        render(true);
        window.setTimeout(function () { busy = false; }, 960);
    };

    // Sau khi trượt tới bản nhân bản thì nhảy về slide thật (không hiệu ứng)
    track.addEventListener('transitionend', function (e) {
        if (e.target !== track || e.propertyName !== 'transform') return;
        if (idx === 0) { idx = n; render(false); }
        else if (idx === n + 1) { idx = 1; render(false); }
        busy = false;
    });

    // ---------- 3. Điều khiển tay (mũi tên, thanh vị trí, phím, vuốt) ----------
    document.getElementById('cvPrev').addEventListener('click', function () { go(idx - 1); });
    document.getElementById('cvNext').addEventListener('click', function () { go(idx + 1); });

    viewport.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    });

    // Vuốt / kéo
    var startX = null;
    viewport.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        startX = e.clientX;
        viewport.classList.add('is-dragging');
    });
    function endDrag(e) {
        if (startX === null) return;
        var dx = e.clientX - startX;
        startX = null;
        viewport.classList.remove('is-dragging');
        if (Math.abs(dx) > 50) go(dx < 0 ? idx + 1 : idx - 1);
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', function () { startX = null; viewport.classList.remove('is-dragging'); });
    viewport.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // ---------- 4. Tự động lướt ----------

    var INTERVAL = parseInt(section.getAttribute('data-interval'), 10) || 4000;
    section.style.setProperty('--cv-interval', INTERVAL + 'ms');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null, hovering = false, focused = false, dragging = false, inView = false;

    function canPlay() {
        return !reduce && inView && !hovering && !focused && !dragging && !document.hidden;
    }

    function restartFill() {
        var cur = barsBox.querySelector('[aria-current]');
        if (!cur) return;
        cur.removeAttribute('aria-current');
        void cur.offsetWidth;
        cur.setAttribute('aria-current', 'true');
    }

    function schedule() {
        window.clearTimeout(timer);
        var play = canPlay();
        section.classList.toggle('is-paused', !play);
        if (play) {
            timer = window.setTimeout(function () { go(idx + 1); }, INTERVAL);
        }
    }

    // Chuyển slide bằng tay (hoặc tự động) đều đặt lại đồng hồ
    var baseGo = go;
    go = function (t) { baseGo(t); schedule(); };

    var wrap = viewport.closest('.cv-wrap');
    wrap.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    wrap.addEventListener('mouseleave', function () { hovering = false; restartFill(); schedule(); });
    wrap.addEventListener('focusin', function (e) {
        if (e.target.matches && e.target.matches(':focus-visible')) { focused = true; schedule(); }
    });
    wrap.addEventListener('focusout', function () { focused = false; restartFill(); schedule(); });
    viewport.addEventListener('pointerdown', function () { dragging = true; schedule(); });
    viewport.addEventListener('pointerup', function () { dragging = false; schedule(); });
    viewport.addEventListener('pointercancel', function () { dragging = false; schedule(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) restartFill(); schedule(); });

    // Chỉ chạy khi phần này đang nằm trong màn hình
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            inView = entries[0].isIntersecting;
            if (inView) restartFill();
            schedule();
        }, { threshold: 0.35 }).observe(viewport);
    } else {
        inView = true;
    }

    // Tính lại vị trí khi khung đổi kích thước (kể cả lúc tab được hiện ra từ trạng thái ẩn)
    if ('ResizeObserver' in window) {
        new ResizeObserver(function () { render(false); }).observe(viewport);
    } else {
        window.addEventListener('resize', function () { render(false); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(false); });
    render(false);
})();
