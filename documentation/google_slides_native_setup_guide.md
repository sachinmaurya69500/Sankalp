# 🌿 Google Slides Zero-Server 24x7 365-Day Native Certificate Setup Guide

इस पद्धति में किसी भी लोकल कंप्यूटर, फ्लास्क सर्वर या टेलस्केल की आवश्यकता नहीं होती। यह प्रणाली **100% Google Cloud** पर चलती है — यानी जब आपका लैपटॉप बंद हो, तब भी स्वयंसेवकों को फॉर्म भरते ही **5 सेकंड के भीतर** उनके ईमेल पर सटीक डिजिटल प्रशस्ति पत्र प्राप्त होता रहेगा।

---

## 🛠️ सेटअप के 3 सरल चरण (कुल समय: 5 मिनट)

---

### चरण १: Google Slide में सर्टिफिकेट टेम्पलेट बनाएं (२ मिनट)

1. [slides.google.com](https://slides.google.com) पर जाएं और **Blank presentation** (खाली प्रस्तुति) बनाएं।
2. इसका नाम रखें: **`Sankalp Certificate Master Template`**
3. स्लाइड का आकार सेट करें:
   * **`File`** -> **`Page setup`** (पेज सेटअप) पर क्लिक करें।
   * ड्रॉपडाउन से **`Custom`** चुनें -> यूनिट में **`Pixels`** चुनें -> **`1024 x 571`** (या 16:9 Widescreen) दर्ज करके **Apply** करें।
4. सर्टिफिकेट बैकग्राउंड लगाएं:
   * ऊपर टूलबार में **`Background`** पर क्लिक करें।
   * **`Choose image`** दबाएं और हमारी प्रोजेक्ट फाइल [certificate_template.jpg](file:///home/aman-/sankalp_app_source/public/icons/certificate_template.jpg) अपलोड करें।
   * **Done** दबाएं।
5. अब स्लाइड पर **४ साधारण टेक्स्ट बॉक्स** (Text Boxes) बनाएं:

| टेक्स्ट बॉक्स | कहाँ रखें (Position) | बॉक्स में क्या लिखें | स्टाइल (Style) |
| :--- | :--- | :--- | :--- |
| **१. नाम (Name)** | 'यह प्रमाणित किया जाता है कि' के नीचे बिंदीदार रेखा पर ठीक बीच में | `{{NAME}}` | Font: **Noto Serif Devanagari** या **Georgia**, Size: **24pt**, Color: गहरा हरा (`#14532d`), Alignment: Center |
| **२. वृक्षारोपण तिथि** | 'वृक्षारोपण तिथि:' के आगे बिंदीदार रेखा पर | `{{DATE}}` | Font: **13pt**, Color: काला/गहरा स्लेटी, Alignment: Left |
| **३. स्थान (Place)** | 'स्थान:' के आगे बिंदीदार रेखा पर | `{{PLACE}}` | Font: **13pt**, Color: काला/गहरा स्लेटी, Alignment: Left |
| **४. प्लांट आईडी** | बाईं ओर के सफेद QR कार्ड में `#HG98765` के ठीक ऊपर | `#HG{{TAG_ID}}` | **महत्वपूर्ण:** इस टेक्स्ट बॉक्स का **Fill Color = White (सफेद)** रखें ताकि नीचे का पुराना `#HG98765` पूरी तरह ढक जाए! Font: **13pt Bold Monospace**, Alignment: Center |

6. अपनी इस Google Slide का **Slide ID** कॉपी करें:
   * ब्राउज़र के एड्रेस बार से URL देखें:
     `https://docs.google.com/presentation/d/`**`1a2B3c4D5e6F7g8H9_YOUR_SLIDE_ID`**`/edit`
   * केवल बीच का आईडी हिस्सा (अक्षरों और अंकों का कोड) कॉपी कर लें।

---

### चरण २: Google Sheet में Apps Script कोड पेस्ट करें (१ मिनट)

1. अपने Google Form से जुड़ी Google Sheet खोलें।
2. मेन्यू बार से **`Extensions`** -> **`Apps Script`** पर क्लिक करें।
3. एडिटर में जो कुछ पहले से हो, उसे मिटा दें (Ctrl+A -> Delete)।
4. नीचे दी गई फाइल का पूरा कोड कॉपी करके वहां पेस्ट करें:
   👉 **स्क्रिप्ट फाइल:** [GoogleSlidesCertGenerator.gs](file:///home/aman-/sankalp_app_source/google_form_integration/GoogleSlidesCertGenerator.gs)
5. कोड की लाइन 18 पर अपना Slide ID पेस्ट करें:
   ```javascript
   const CONFIG = {
     TEMPLATE_SLIDE_ID: "यहां_अपनी_स्लाइड_की_ID_पेस्ट_करें",
     FOLDER_NAME: "Sankalp Certificates",
     ...
   ```
6. ऊपर **💾 Save** (सेव) आइकन पर क्लिक करें।

---

### चरण ३: 24x7 ऑटो-ट्रिगर सक्रिय करें (१ मिनट)

1. Apps Script विंडो में बाईं ओर घड़ी के आइकन **`Triggers`** (⏰) पर क्लिक करें।
2. नीचे दाईं ओर **`+ Add Trigger`** नीले बटन पर क्लिक करें।
3. सेटिंग्स चुनें:
   * **Choose which function to run:** `onFormSubmit`
   * **Choose which deployment should run:** `Head`
   * **Select event source:** `From spreadsheet`
   * **Select event type:** `On form submit`
4. **Save** दबाएं।
5. गूगल अकाउंट परमिशन पूछेगा:
   * अपना जीमेल खाता चुनें -> **Advanced** -> **Go to Sankalp (unsafe)** -> **Allow** पर क्लिक करें।

---

## 🌟 परिणाम (Live Execution):

अब जब भी कोई स्वयंसेवक Google Form भरेगा:
1. **Zero Server:** आपका कंप्यूटर बंद हो, वाई-फाई बंद हो, या आप यात्रा में हों — गूगल का क्लाउड अपने-आप स्लाइड कॉपी करके 5 सेकंड में PDF सर्टिफिकेट बना देगा।
2. **Instant Email:** स्वयंसेवक को तुरंत आधिकारिक प्रशस्ति पत्र (PDF) अटैचमेंट के साथ ईमेल प्राप्त हो जाएगा।
3. **Drive Storage:** आपके गूगल ड्राइव में "Sankalp Certificates" फोल्डर में सभी सर्टिफिकेट हमेशा सुरक्षित रहेंगे।
4. **Sheet Tracking:** आपकी गूगल शीट में `Plant ID` (उदा. `SNK-2026-STK-392170`) और सर्टिफिकेट का परमानेंट डाउनलोड लिंक अपने-आप दर्ज हो जाएगा।
5. **Auto Sync:** जब भी आपका लोकल कंप्यूटर/Flask ऑन होगा, यह बैकग्राउंड में आपके लोकल ट्रैकर और 1 लाख काउंटर में भी जुड़ जाएगा।
