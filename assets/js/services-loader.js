/*!
 * PV INCONS - Trang Dịch vụ (services.html)
 * Nạp dữ liệu từ bảng posts_services trong website.db và dựng các khối động:
 *   category = pricing  -> Đơn giá dịch vụ (cột trái)
 *   category = documents-> Biểu mẫu & tài liệu (cột phải)
 *   category = promo    -> Slide ưu đãi / khuyến mãi / quảng cáo (cột phải; nếu chưa có thì dùng slide mặc định trong HTML)
 *        categoryLabel = nhãn nhỏ | title = tiêu đề | summary = mô tả | link = đường dẫn nút
 *        code = chữ trên nút (mặc định "Xem chi tiết") | eyelink = đường dẫn ảnh nền (không bắt buộc)
 *   category = review   -> Đánh giá khách hàng (cột phải)
 *        title = tên khách hàng | summary = nội dung đánh giá | code = số sao 1-5 (mặc định 5)
 *        categoryLabel = dịch vụ đã sử dụng | date = ngày (dd/mm/yyyy)
 */
let servicesData = {
    pricing: [],
    documents: [],
    promo: [],
    review: []
};
let filteredDocuments = [];

const SVC_FALLBACK_LINK = '/storage/wait.html';

function svcEsc(v) {
    return String(v == null ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function svcClean(v) {
    // Dữ liệu cũ có thể lưu chuỗi 'None' cho trường trống
    return (v == null || v === 'None') ? '' : v;
}

function svcIsExternal(href) {
    try { return new URL(href, location.href).origin !== location.origin; } catch (e) { return false; }
}

document.addEventListener('DOMContentLoaded', () => {
    // Slider chạy ngay với nội dung mặc định trong HTML, không phụ thuộc việc nạp dữ liệu
    document.querySelectorAll('.svc-slider').forEach(root => {
        root._svcSlider = createSlider(root, { interval: root.dataset.interval });
    });

    // Nút "Tải báo giá" ở bảng đơn giá (dùng ủy quyền sự kiện, không nhúng tiêu đề vào onclick)
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-svc-quote]');
        if (btn && typeof openRequestModal === 'function') {
            openRequestModal(btn.dataset.svcQuote, 'Nhận báo giá');
        }
    });

    if (!window.PVDB) {
        console.error('Lỗi nạp dữ liệu services: chưa có pv-sqlite.js');
        return;
    }

    PVDB.getPosts('services')
        .then(posts => {
            // Sắp xếp bài viết theo id tăng dần
            posts.sort((a, b) => a.id - b.id);
            initServicesData(posts);
        })
        .catch(error => console.error('Lỗi nạp dữ liệu services:', error));
});

function initServicesData(posts) {
    servicesData = {
        pricing: [],
        documents: [],
        promo: [],
        review: []
    };

    // Phân loại data vào Object
    posts.forEach(post => {
        if (servicesData[post.category] !== undefined) {
            servicesData[post.category].push(post);
        }
    });

    filteredDocuments = [...servicesData.documents];

    renderPricingSection();
    renderPromoSlides();
    renderReviews();

    // Bộ lọc + tìm kiếm tài liệu
    setupDocumentCategoryFilters();
    setupDocumentEventListeners();
    renderDocumentsSection();
}

/* ==========================================================
 * SLIDER DÙNG CHUNG (slide ưu đãi, đánh giá khách hàng)
 * Cấu trúc: .svc-slider > [data-slider-track] > các slide; tuỳ chọn [data-slider-dots], [data-slider-prev], [data-slider-next]
 * ========================================================== */
function createSlider(root, opts) {
    opts = opts || {};
    const interval = parseInt(opts.interval, 10) || 5000;
    const viewport = root.querySelector('.svc-slider-viewport') || root;
    const track = root.querySelector('[data-slider-track]');
    const dotsBox = root.querySelector('[data-slider-dots]');
    const prevBtn = root.querySelector('[data-slider-prev]');
    const nextBtn = root.querySelector('[data-slider-next]');
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    let slides = [];
    let dots = [];
    let index = 0;
    let timer = null;
    let hovering = false;

    function stop() {
        clearInterval(timer);
        timer = null;
    }

    function start() {
        stop();
        // Người dùng chọn giảm chuyển động thì không tự chạy
        if (reduced || slides.length < 2 || hovering || document.hidden) return;
        timer = setInterval(() => go(index + 1), interval);
    }

    function go(i) {
        if (!slides.length) return;
        index = (i + slides.length) % slides.length;
        track.style.transform = 'translateX(' + (-index * 100) + '%)';
        slides.forEach((s, n) => {
            s.setAttribute('aria-hidden', n === index ? 'false' : 'true');
            s.toggleAttribute('inert', n !== index);   // link trong slide đang ẩn không nhận focus bằng phím Tab
        });
        dots.forEach((d, n) => {
            d.classList.toggle('is-active', n === index);
            d.setAttribute('aria-current', n === index ? 'true' : 'false');
        });
    }

    function refresh() {
        slides = Array.prototype.slice.call(track.children);
        if (dotsBox) {
            dotsBox.innerHTML = slides.length > 1
                ? slides.map((_, n) => '<button type="button" class="svc-dot" aria-label="Chuyển tới slide ' + (n + 1) + '"></button>').join('')
                : '';
            dots = Array.prototype.slice.call(dotsBox.children);
            dots.forEach((d, n) => d.addEventListener('click', () => { go(n); start(); }));
        }
        const multi = slides.length > 1;
        if (prevBtn) prevBtn.hidden = !multi;
        if (nextBtn) nextBtn.hidden = !multi;
        go(0);
        start();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { go(index - 1); start(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { go(index + 1); start(); });

    // Tạm dừng khi rê chuột / đang focus; tiếp tục khi rời đi
    root.addEventListener('mouseenter', () => { hovering = true; stop(); });
    root.addEventListener('mouseleave', () => { hovering = false; start(); });
    root.addEventListener('focusin', () => { hovering = true; stop(); });
    root.addEventListener('focusout', () => { hovering = false; start(); });
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });

    // Vuốt ngang trên màn hình cảm ứng
    let startX = null;
    viewport.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
    viewport.addEventListener('pointerup', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); start(); }
    });
    viewport.addEventListener('pointercancel', () => { startX = null; });

    refresh();
    return { refresh: refresh, go: go };
}

/* ==========================================================
 * SLIDE ƯU ĐÃI / KHUYẾN MÃI / QUẢNG CÁO
 * ========================================================== */
function promoSlideHTML(p) {
    const image = svcClean(p.eyelink);
    const href = svcClean(p.link) || '#bang-gia-dich-vu';
    const label = svcClean(p.code) || 'Xem chi tiết';
    const external = /^https?:/i.test(href) && svcIsExternal(href);
    return `
        <article class="svc-slide${image ? '' : ' svc-slide--plain'}" role="group" aria-roledescription="slide">
            ${image ? `<img src="${svcEsc(image)}" alt="" loading="lazy" decoding="async">` : ''}
            <div class="svc-slide-body">
                ${p.categoryLabel ? `<span class="svc-slide-tag">${svcEsc(p.categoryLabel)}</span>` : ''}
                <h3>${svcEsc(p.title)}</h3>
                ${p.summary ? `<p>${svcEsc(p.summary)}</p>` : ''}
                <a class="svc-slide-btn" href="${svcEsc(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${svcEsc(label)}</a>
            </div>
        </article>`;
}

function renderPromoSlides() {
    const root = document.getElementById('svcPromo');
    if (!root || servicesData.promo.length === 0) return;   // chưa có dữ liệu -> giữ slide mặc định trong HTML

    root.querySelector('[data-slider-track]').innerHTML = servicesData.promo.map(promoSlideHTML).join('');
    if (root._svcSlider) root._svcSlider.refresh();
}

/* ==========================================================
 * ĐÁNH GIÁ KHÁCH HÀNG
 * ========================================================== */
function ratingOf(post) {
    const n = parseInt(post.code, 10);
    return n >= 1 && n <= 5 ? n : 5;
}

function starsHTML(n) {
    // Dùng ký tự ★ (không phụ thuộc Font Awesome): sao đủ màu vàng, sao thiếu màu xám
    const full = Math.max(0, Math.min(5, Math.round(n)));
    return '<span>' + '★'.repeat(full) + '</span><span class="is-off">' + '★'.repeat(5 - full) + '</span>';
}

function reviewSlideHTML(post) {
    const meta = [post.categoryLabel, post.date].filter(Boolean).map(svcEsc).join(' · ');
    return `
        <figure class="svc-review" role="group" aria-roledescription="slide">
            <div class="svc-stars" aria-label="${ratingOf(post)} trên 5 sao">${starsHTML(ratingOf(post))}</div>
            <blockquote>${svcEsc(post.summary)}</blockquote>
            <figcaption><b>${svcEsc(post.title)}</b>${meta ? `<small>${meta}</small>` : ''}</figcaption>
        </figure>`;
}

function renderReviews() {
    const box = document.getElementById('svcReviewSlider');
    if (!box) return;

    let list = servicesData.review.filter(p => p.title && p.summary);
    if (list.length === 0) return;   // chưa có đánh giá -> giữ trạng thái "Chưa có đánh giá"

    list = (window.PVDB && PVDB.sortByDateDesc) ? PVDB.sortByDateDesc(list) : list.sort((a, b) => b.id - a.id);

    box.querySelector('[data-slider-track]').innerHTML = list.map(reviewSlideHTML).join('');
    box.hidden = false;

    const empty = document.getElementById('svcReviewEmpty');
    if (empty) empty.hidden = true;

    const avg = list.reduce((sum, p) => sum + ratingOf(p), 0) / list.length;
    const avgEl = document.getElementById('svcRatingAvg');
    const starsEl = document.getElementById('svcRatingStars');
    const countEl = document.getElementById('svcRatingCount');
    if (avgEl) avgEl.textContent = avg.toFixed(1);
    if (starsEl) starsEl.innerHTML = starsHTML(avg);
    if (countEl) countEl.textContent = list.length + ' đánh giá';

    if (box._svcSlider) box._svcSlider.refresh();
}

/* ==========================================================
 * ĐƠN GIÁ DỊCH VỤ
 * ========================================================== */
function renderPricingSection() {
    const container = document.querySelector('[data-category="pricing"]');
    if (!container || servicesData.pricing.length === 0) return;

    container.innerHTML = servicesData.pricing.map(post => {
        const detail = svcClean(post.eyelink);
        return `
        <div class="svc-price">
            <div class="svc-price-info">
                <h3>${svcEsc(post.title)}</h3>
                <p><i class="fa-solid ${svcEsc(post.icon || 'fa-tag')}"></i>${svcEsc(post.summary)}</p>
            </div>
            <div class="svc-price-actions">
                <button type="button" class="svc-btn" data-svc-quote="${svcEsc(post.title)}"><i class="fa-solid fa-download"></i> Tải báo giá</button>
                ${detail ? `<a class="svc-btn" href="${svcEsc(detail)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-eye"></i> Xem chi tiết</a>` : ''}
            </div>
        </div>`;
    }).join('');
}

/* ==========================================================
 * BIỂU MẪU & TÀI LIỆU (cột phải)
 * ========================================================== */
function setupDocumentCategoryFilters() {
    const filterSelect = document.getElementById('filter-documents');
    if (!filterSelect) return;

    const labels = new Set();
    servicesData.documents.forEach(post => {
        if (post.categoryLabel) {
            labels.add(post.categoryLabel);
        }
    });

    filterSelect.innerHTML = '<option value="ALL">Tất cả danh mục</option>';

    labels.forEach(label => {
        const option = document.createElement('option');
        option.value = label;
        option.textContent = label;
        filterSelect.appendChild(option);
    });
}

function setupDocumentEventListeners() {
    const searchInput = document.getElementById('search-documents');
    const filterSelect = document.getElementById('filter-documents');

    const handleFilter = () => {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const selectedCategory = filterSelect ? filterSelect.value : 'ALL';

        filteredDocuments = servicesData.documents.filter(post => {
            const matchesSearch = !query ||
                (post.title && post.title.toLowerCase().includes(query)) ||
                (post.summary && post.summary.toLowerCase().includes(query));
            const matchesCategory = selectedCategory === 'ALL' || post.categoryLabel === selectedCategory;
            return matchesSearch && matchesCategory;
        });

        renderDocumentsSection();
    };

    if (searchInput) searchInput.addEventListener('input', handleFilter);
    if (filterSelect) filterSelect.addEventListener('change', handleFilter);
}

function renderDocumentsSection() {
    const container = document.querySelector('[data-category="documents"]');
    if (!container) return;

    if (filteredDocuments.length === 0) {
        container.innerHTML = '<p class="svc-empty">Không tìm thấy tài liệu phù hợp.</p>';
        return;
    }

    container.innerHTML = filteredDocuments.map(post => createDocumentPostHTML(post)).join('');
}

function createDocumentPostHTML(post) {
    const href = svcClean(post.link) || SVC_FALLBACK_LINK;
    return `
        <a class="svc-doc" href="${svcEsc(href)}" target="_blank" rel="noopener noreferrer">
            <span class="svc-doc-icon"><i class="fa-solid ${svcEsc(post.icon || 'fa-file-lines')}"></i></span>
            <span class="svc-doc-text">
                <b>${svcEsc(post.title)}</b>
                ${post.summary ? `<small>${svcEsc(post.summary)}</small>` : ''}
                ${post.categoryLabel ? `<span class="svc-doc-tag">${svcEsc(post.categoryLabel)}</span>` : ''}
            </span>
            <i class="fa-solid fa-arrow-up-right-from-square svc-doc-go" aria-hidden="true"></i>
        </a>`;
}
