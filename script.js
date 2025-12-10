document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('prediction-form');
    const resultContainer = document.getElementById('result-container');
    const submitButton = form.querySelector('button[type="submit"]');

    const featureNames = {
        'gender': 'الجنس',
        'age': 'العمر',
        'hypertension': 'ارتفاع ضغط الدم',
        'heart_disease': 'أمراض القلب',
        'smoking_history': 'التدخين',
        'bmi': 'مؤشر كتلة الجسم',
        'HbA1c_level': 'السكر التراكمي (HbA1c)',
        'blood_glucose_level': 'السكر الصائم',
        'is_high_hba1c': 'تجاوز حد التراكمي',
        'is_high_glucose': 'تجاوز حد السكر',
        'is_obese': 'السمنة'
    };

    if (form) form.addEventListener('submit', handleSubmit);

    // --- دالة التحقق من المدخلات ---
    function validateNumber(value, min, max, fieldName) {
        if (isNaN(value)) {
            throw new Error(`الرجاء إدخال قيمة رقمية في حقل: ${fieldName}`);
        }
        if (value < min || value > max) {
            throw new Error(`قيمة "${fieldName}" غير منطقية. يجب أن تكون بين ${min} و ${max}.`);
        }
        return value;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        
        // إخفاء أي نتائج سابقة
        resultContainer.classList.add('hidden');
        resultContainer.innerHTML = '';

        try {
            // --- 1. جمع البيانات والتحقق منها ---
            const rawAge = document.getElementById('age').value;
            const rawWeight = document.getElementById('weight').value;
            const rawHeight = document.getElementById('height').value;
            const rawHba1c = document.getElementById('hba1c').value;
            const rawGlucose = document.getElementById('glucose').value;

            // التحقق الصارم من المجالات (Ranges)
            const age = validateNumber(parseFloat(rawAge), 1, 120, "العمر");
            const weight = validateNumber(parseFloat(rawWeight), 20, 300, "الوزن");
            const height = validateNumber(parseFloat(rawHeight), 50, 250, "الطول");
            const hba1c = validateNumber(parseFloat(rawHba1c), 3.0, 20.0, "HbA1c"); // أقل من 3 أو أكثر من 20 مستحيل طبياً
            const glucose = validateNumber(parseFloat(rawGlucose), 40, 600, "السكر الصائم"); // أقل من 40 غيبوبة، أكثر من 600 حالة طارئة

            // حساب BMI
            const bmi = (weight / ((height / 100) ** 2)).toFixed(2);

            const formData = {
                gender: document.getElementById('gender').value,
                age: age,
                hypertension: parseInt(document.querySelector('input[name="hypertension"]:checked').value),
                heart_disease: parseInt(document.querySelector('input[name="heart_disease"]:checked').value),
                smoking_history: document.getElementById('smoking').value,
                bmi: parseFloat(bmi),
                HbA1c_level: hba1c,
                blood_glucose_level: glucose
            };

            // --- 2. إرسال البيانات فقط إذا كانت صحيحة ---
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري التحليل...';

            const response = await fetch('http://127.0.0.1:5000/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const result = await response.json();
            
            // التعامل مع أخطاء السيرفر (مثل التحقق الإضافي هناك)
            if (!response.ok) {
                throw new Error(result.error || "حدث خطأ في الاتصال بالسيرفر");
            }

            displayResult(result.risk_probability, bmi, result.shapData);

        } catch (error) {
            // عرض رسالة الخطأ بشكل واضح للمستخدم
            resultContainer.innerHTML = `
                <div class="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-sm mb-4">
                    <div class="flex items-center">
                        <i class="fa-solid fa-circle-exclamation text-red-600 text-xl ml-3"></i>
                        <div>
                            <h3 class="font-bold text-red-800">خطأ في المدخلات</h3>
                            <p class="text-red-700 text-sm mt-1">${error.message}</p>
                        </div>
                    </div>
                </div>
            `;
            resultContainer.classList.remove('hidden');
            resultContainer.scrollIntoView({ behavior: 'smooth' });
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = 'تحليل البيانات الآن';
        }
    }

    function displayResult(probability, bmi, shapData) {
        const percent = (probability * 100).toFixed(1);
        let color, icon, title, advice;

        if (probability >= 0.60) {
            color = 'red';
            icon = 'fa-triangle-exclamation';
            title = `احتمالية مرتفعة جداً (${percent}%)`;
            advice = "النتائج تشير إلى مؤشرات سكري واضحة. يرجى مراجعة الطبيب فوراً.";
        } else if (probability >= 0.35) {
            color = 'orange';
            icon = 'fa-circle-exclamation';
            title = `احتمالية متوسطة (${percent}%)`;
            advice = "أنت في مرحلة خطر (مقدمات سكري). يجب تحسين نمط الحياة.";
        } else {
            color = 'green';
            icon = 'fa-shield-heart';
            title = `احتمالية منخفضة (${percent}%)`;
            advice = "مؤشراتك سليمة حالياً. حافظ على صحتك.";
        }

        let html = `
            <div class="bg-${color}-50 border-l-4 border-${color}-500 p-6 rounded-lg mb-6 shadow-sm">
                <div class="flex items-center gap-4">
                    <i class="fa-solid ${icon} text-4xl text-${color}-600"></i>
                    <div>
                        <h2 class="text-2xl font-bold text-${color}-800">${title}</h2>
                        <p class="text-${color}-700 mt-1 font-medium">مؤشر كتلة الجسم: ${bmi}</p>
                        <p class="text-gray-600 mt-2 text-sm">${advice}</p>
                    </div>
                </div>
            </div>
        `;

        if (shapData) {
            let features = Object.entries(shapData)
                .map(([k, v]) => ({ name: featureNames[k] || k, val: v }))
                .filter(x => Math.abs(x.val) > 0.05); 

            features.sort((a, b) => Math.abs(b.val) - Math.abs(a.value));

            let positive = features.filter(x => x.val > 0);
            let negative = features.filter(x => x.val < 0);

            html += `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-white p-4 rounded-lg border border-red-100 shadow-sm">
                        <h3 class="font-bold text-red-600 mb-3 border-b pb-2">
                            <i class="fa-solid fa-arrow-trend-up"></i> عوامل زادت الخطر
                        </h3>
                        <ul class="space-y-2">
                            ${positive.length ? positive.map(f => 
                                `<li class="flex justify-between text-gray-700">
                                    <span>${f.name}</span>
                                    <span class="text-red-500 font-bold">+</span>
                                </li>`
                            ).join('') : '<li class="text-gray-400 text-sm">لا توجد عوامل خطر رئيسية</li>'}
                        </ul>
                    </div>

                    <div class="bg-white p-4 rounded-lg border border-green-100 shadow-sm">
                        <h3 class="font-bold text-green-600 mb-3 border-b pb-2">
                            <i class="fa-solid fa-arrow-trend-down"></i> عوامل قللت الخطر
                        </h3>
                        <ul class="space-y-2">
                            ${negative.length ? negative.map(f => 
                                `<li class="flex justify-between text-gray-700">
                                    <span>${f.name}</span>
                                    <span class="text-green-500 font-bold">-</span>
                                </li>`
                            ).join('') : '<li class="text-gray-400 text-sm">لا توجد عوامل حماية رئيسية</li>'}
                        </ul>
                    </div>
                </div>
            `;
        }

        resultContainer.innerHTML = html;
        resultContainer.classList.remove('hidden');
        resultContainer.scrollIntoView({ behavior: 'smooth' });
    }
});