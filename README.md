# आवक-जावक व्यवस्थापन प्रणाली — React Frontend

## चालविणे
1. Node.js 20+ स्थापित करा.
2. `npm install`
3. `.env.example` ची प्रत `.env` म्हणून तयार करा.
4. `npm run dev` — http://localhost:5173
5. Production build: `npm run build`

## वैशिष्ट्ये
- मराठी-first responsive dashboard आणि navigation
- आवक / जावक नोंदणी फॉर्म
- कार्यासन व्यवस्थापन सूची with API-backed approve/forward actions
- पत्राचा संपूर्ण इतिहास आणि प्रत्येक कार्यासनाचा ACTIVE / READ_ONLY प्रवेश इतिहास
- शिल्लक प्रस्ताव, प्रलंबित व स्मरणपत्र अहवाल
- A4 landscape print stylesheet, repeated table headers, row-break protection
- API client Spring Boot backend शी जोडण्यासाठी तयार

## ISM / मराठी टायपिंग
फॉर्ममधील मजकूर NFC Unicode normalization करतो. ISM मध्ये Unicode output mode निवडा. Legacy non-Unicode font-encoded मजकूर database मध्ये साठवू नका. मशीनवर Noto Sans Devanagari किंवा शासनाने मंजूर केलेला Unicode Devanagari font उपलब्ध ठेवा. Browser मधील प्रत्यक्ष ISM compatibility वापरल्या जाणाऱ्या ISM आवृत्ती व keyboard mode वर अवलंबून तपासावी.

## कार्यासन इतिहास
- कार्यासन बदलल्यावर मागील कार्यासन `READ_ONLY` आणि नवीन कार्यासन `ACTIVE` होते.
- इतिहास पॅनेलमध्ये कार्यासन प्रवेश व कालानुक्रमिक कार्यवाही पाहता येते.
- API endpoints: `/letters/{id}/history` आणि `/letters/{id}/access-history`.

## महत्त्वाचे
डॅशबोर्ड/कार्यासन नमुना डेटा हा UI prototype साठी आहे. प्रत्यक्ष वापरापूर्वी authentication, role permissions, API integration, backup, logging, security review आणि UAT आवश्यक आहे. Frontend मधील form POST backend API शी जोडलेला आहे.
