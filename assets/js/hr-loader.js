document.addEventListener('DOMContentLoaded', async () => {
    const list = document.getElementById('hr-jobs-list');
    if (!list) return;

    const form = document.getElementById('hr-search');
    const keyword = document.getElementById('hr-keyword');
    const typeSelect = document.getElementById('hr-type');
    const locationSelect = document.getElementById('hr-location');
    const EMAIL = 'workspace.pvi@gmail.com';
    let jobs = [];

    const note = (text) => list.innerHTML = `<tr><td colspan="4">${text}</td></tr>`;

    const renderRow = (job, i) => {
        const link = job.applyLink && job.applyLink !== '#'
            ? job.applyLink
            : `mailto:${EMAIL}?subject=${encodeURIComponent('Ứng tuyển: ' + job.title)}`;
        const details = [['Hạn nộp', job.deadline], ['Mức lương', job.salary], ['Số lượng', job.quantity], ['Yêu cầu', job.requirement]]
            .filter(([, value]) => value)
            .map(([label, value]) => `<div><strong>${label}:</strong> ${value}</div>`)
            .join('');

        return `
            <tr class="hr-item">
                <td class="hr-no">${i + 1}</td>
                <td><button type="button" class="hr-pos" aria-expanded="false">${job.title}</button></td>
                <td>${job.type || ''}</td>
                <td>${job.location || ''}</td>
            </tr>
            <tr class="hr-detail" hidden>
                <td colspan="4">${details}<a href="${link}" class="hr-btn">Ứng tuyển ngay</a></td>
            </tr>`;
    };

    // Tìm không phân biệt hoa thường và dấu tiếng Việt
    const plain = (text) => String(text || '').toLowerCase().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

    const render = () => {
        const shown = jobs.filter(job =>
            plain(job.title).includes(plain(keyword.value.trim())) &&
            (!typeSelect.value || job.type === typeSelect.value) &&
            (!locationSelect.value || job.location === locationSelect.value));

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
        fillOptions(typeSelect, 'type');
        fillOptions(locationSelect, 'location');
        render();
    } catch (error) {
        console.error('Lỗi quá trình xử lý hr-loader.js:', error);
        note('Chưa tải được danh sách vị trí. Bạn hãy tải lại trang.');
    }
});
