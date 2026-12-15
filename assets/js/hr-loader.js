document.addEventListener('DOMContentLoaded', async () => {
    const list = document.getElementById('hr-jobs-list');
    if (!list) return;

    const form = document.getElementById('hr-search');
    const keyword = document.getElementById('hr-keyword');
    const typeSelect = document.getElementById('hr-type');
    const locationSelect = document.getElementById('hr-location');
    const EMAIL = 'workspace.pvi@gmail.com';
    let jobs = [];

    // 34 tỉnh, thành phố sau sáp nhập (Nghị quyết 202/2025/QH15, hiệu lực 12/6/2025)
    const PROVINCES = [
        // 6 thành phố trực thuộc Trung ương
        'Hà Nội', 'Huế', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Hồ Chí Minh',
        // 28 tỉnh
        'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
        'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
        'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
        'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
        'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long'
    ];
    const PROVINCE_LABEL = { 'Hồ Chí Minh': 'TP. Hồ Chí Minh' };

    const note = (text) => list.innerHTML = `<tr><td colspan="4">${text}</td></tr>`;

    const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        .replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const renderRow = (job, i) => {
        const link = job.applyLink && job.applyLink !== '#'
            ? job.applyLink
            : `mailto:${EMAIL}?subject=${encodeURIComponent('Ứng tuyển: ' + job.title)}`;
        // Mô tả công việc: link PDF trong storage, đường dẫn lưu ở cột jobDesc của posts_hr (website.db)
        const jobDesc = job.jobDesc && job.jobDesc.trim()
            ? `<a href="${esc(job.jobDesc.trim())}" class="hr-jd-link" style="color:#0b66c3;text-decoration:underline" target="_blank" rel="noopener">Xem tại đây</a>`
            : 'Đang cập nhật';
        const state = deadlineState(job.deadline);
        // Quá hạn -> tự đổi thành "Hết hạn nhận hồ sơ"; bỏ tiền tố "Hạn nộp:" có sẵn trong dữ liệu để khỏi lặp nhãn
        const deadline = state === 'expired'
            ? 'Hết hạn nhận hồ sơ'
            : String(job.deadline || '').replace(/^\s*hạn nộp\s*:\s*/i, '');
        const details = [['Hạn nộp', deadline], ['Mức lương', job.salary], ['Số lượng', job.quantity], ['Mô tả công việc', jobDesc]]
            .filter(([, value]) => value)
            .map(([label, value]) => `<div><strong>${label}:</strong> ${value}</div>`)
            .join('');

        const badge = state === 'open' ? ' <span class="hr-new">NEW</span>' : '';

        return `
            <tr class="hr-item">
                <td class="hr-no">${i + 1}</td>
                <td><button type="button" class="hr-pos" aria-expanded="false">${job.title}${badge}</button></td>
                <td>${job.categoryLabel || ''}</td>
                <td>${job.location || ''}</td>
            </tr>
            <tr class="hr-detail" hidden>
                <td colspan="4">${details}<a href="${link}" class="hr-btn">Ứng tuyển ngay</a></td>
            </tr>`;
    };

    // Tìm không phân biệt hoa thường và dấu tiếng Việt
    const plain = (text) => String(text || '').toLowerCase().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

    // Trạng thái hạn nộp hồ sơ, tính theo ngày hiện tại của người xem trang:
    //   'open'    : có ngày dd/mm/yyyy chưa qua (tính hết ngày đó) hoặc ghi "Liên tục"
    //   'expired' : ngày đã qua hoặc ghi "Hết hạn"
    //   ''        : để trống / không nhận diện được
    const deadlineState = (deadline) => {
        const text = plain(deadline);
        if (!text) return '';
        if (text.includes('het han')) return 'expired';
        const m = String(deadline).match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
        if (m) return new Date(+m[3], +m[2] - 1, +m[1], 23, 59, 59) >= new Date() ? 'open' : 'expired';
        return text.includes('lien tuc') ? 'open' : '';
    };

    const render = () => {
        const shown = jobs.filter(job =>
            plain(job.title).includes(plain(keyword.value.trim())) &&
            (!typeSelect.value || job.categoryLabel === typeSelect.value) &&
            (!locationSelect.value || plain(job.location).includes(plain(locationSelect.value))));

        if (shown.length) list.innerHTML = shown.map(renderRow).join('');
        else note(jobs.length
            ? 'Không có vị trí phù hợp. Bạn hãy chọn lại bộ lọc.'
            : 'Hiện chưa có vị trí đang tuyển. Bạn vẫn có thể gửi CV qua email.');
    };

    const fillOptions = (select, key) => {
        [...new Set(jobs.map(job => job[key]).filter(Boolean))].sort()
            .forEach(value => select.add(new Option(value, value)));
    };

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        render();
    });

    list.addEventListener('click', (e) => {
        const button = e.target.closest('.hr-pos');
        if (!button) return;
        const row = button.closest('tr');
        const open = row.classList.toggle('open');
        row.nextElementSibling.hidden = !open;
        button.setAttribute('aria-expanded', open);
    });

    try {
        // Dữ liệu nạp từ SQLite: content/website.db (bảng posts_hr)
        const data = await PVDB.getPosts('hr');
        jobs = data.filter(job => job.category === 'tuyen-dung');
        fillOptions(typeSelect, 'categoryLabel');   // Lĩnh vực = cột categoryLabel
        PROVINCES.slice().sort((x, y) => x.localeCompare(y, 'vi'))
            .forEach(name => locationSelect.add(new Option(PROVINCE_LABEL[name] || name, name)));
        render();
    } catch (error) {
        console.error('Lỗi quá trình xử lý hr-loader.js:', error);
        note('Chưa tải được danh sách vị trí. Bạn hãy tải lại trang.');
    }
});
