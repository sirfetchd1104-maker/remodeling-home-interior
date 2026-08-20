document.addEventListener('DOMContentLoaded', () => {
    // ── EmailJS 설정 (가입 후 아래 값을 교체하세요) ──
    const EMAILJS_PUBLIC_KEY  = 'YOUR_PUBLIC_KEY';   // EmailJS > Account > Public Key
    const EMAILJS_SERVICE_ID  = 'YOUR_SERVICE_ID';   // EmailJS > Email Services > Service ID
    const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';  // EmailJS > Email Templates > Template ID

    if (typeof emailjs !== 'undefined') {
        emailjs.init(EMAILJS_PUBLIC_KEY);
    }

    const form = document.getElementById('quote-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const name    = document.getElementById('name').value.trim();
        const phone   = document.getElementById('phone').value.trim();
        const address = document.getElementById('address').value.trim();
        const details = document.getElementById('details').value.trim();

        if (!name || !phone || !address) {
            alert('성함, 연락처, 지역을 모두 입력해 주세요.');
            return;
        }

        // 체크박스 (시공 범위)
        const services = [...form.querySelectorAll('input[name="service"]:checked')]
            .map(el => el.value).join(', ') || '미선택';

        // 라디오 (거주 상태)
        const living = form.querySelector('input[name="living"]:checked')?.value || '';

        // 제출 버튼 비활성화
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = '전송 중...';

        const templateParams = {
            from_name: name,
            phone: phone,
            address: address,
            services: services,
            living: living,
            details: details || '없음',
        };

        // EmailJS 설정이 안 된 경우 SMS 폴백
        if (EMAILJS_PUBLIC_KEY === 'YOUR_PUBLIC_KEY' || typeof emailjs === 'undefined') {
            const smsBody = `[견적문의] ${name} / ${phone} / ${address} / ${services} / ${living} / ${details}`;
            window.location.href = `sms:010-6232-4900?body=${encodeURIComponent(smsBody)}`;
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
            return;
        }

        emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams)
            .then(() => {
                showSuccess();
            })
            .catch((err) => {
                console.error('EmailJS error:', err);
                alert('전송 중 오류가 발생했습니다. 전화 또는 문자로 문의해 주세요.');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            });
    });

    function showSuccess() {
        const formSection = form.closest('.contact-form-section');
        if (!formSection) return;
        const container = formSection.querySelector('.container');
        if (!container) return;
        container.innerHTML = `
            <div class="form-success">
                <div class="success-icon">✅</div>
                <h2>상담 신청이 완료되었습니다!</h2>
                <p>입력하신 연락처로 빠른 시일 내에 연락드리겠습니다.<br>급한 문의는 아래로 직접 연락 주세요.</p>
                <div class="success-actions">
                    <a href="tel:010-6232-4900" class="btn-primary">📞 010-6232-4900 전화하기</a>
                    <a href="/" class="btn-outline">홈으로 돌아가기</a>
                </div>
            </div>
        `;
    }
});
