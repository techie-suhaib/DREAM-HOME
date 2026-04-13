// ============================================================
//  public/js/feedback.js  —  Student Query / Feedback Form
// ============================================================

(function () {
    const form = document.getElementById('feedbackForm');
    if (!form) return;

    const btn = document.getElementById('feedbackBtn');
    const alertBox = document.getElementById('feedbackAlert');

    function showAlert(msg, type) {
        const isSuccess = type === 'success';
        alertBox.innerHTML = `
            <div style="
                padding: 0.75rem 1rem;
                border-radius: 8px;
                font-size: 0.85rem;
                font-weight: 500;
                display: flex;
                align-items: center;
                gap: 0.5rem;
                animation: fadeIn 0.3s ease;
                background: ${isSuccess ? '#f0fdf4' : '#fef2f2'};
                color:       ${isSuccess ? '#166534' : '#991b1b'};
                border:      1px solid ${isSuccess ? '#bbf7d0' : '#fecaca'};
            ">
                ${isSuccess ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-xmark"></i>'} ${msg}
            </div>`;
        setTimeout(() => { alertBox.innerHTML = ''; }, 6000);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name       = document.getElementById('fbName').value.trim();
        const department = document.getElementById('fbDept').value.trim();
        const email      = document.getElementById('fbEmail').value.trim();
        const phone      = document.getElementById('fbPhone').value.trim();
        const query      = document.getElementById('fbMessage').value.trim();

        if (!name || !department || !email || !phone || !query) {
            showAlert('Please fill in all required fields.', 'error');
            return;
        }

        // Basic phone validation
        if (!/^\d{10}$/.test(phone)) {
            showAlert('Please enter a valid 10-digit phone number.', 'error');
            return;
        }

        btn.disabled = true;
        btn.textContent = ' Submitting…';

        try {
            const res  = await fetch('/api/student/feedback', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ name, department, email, phone, query })
            });
            const data = await res.json();

            if (data.success) {
                showAlert('Your query has been submitted successfully! We will get back to you soon.', 'success');
                form.reset();
            } else {
                showAlert(data.message || 'Submission failed. Please try again.', 'error');
            }
        } catch (err) {
            showAlert('Network error. Please check your connection and try again.', 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> &nbsp;Submit Query';
        }
    });
})();
