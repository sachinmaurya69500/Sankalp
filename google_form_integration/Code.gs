/**
 * =========================================================================
 * संकल्प 1 लाख वृक्षारोपण महाभियान (Sankalp 100K Plantation Drive)
 * Google Forms & Automated Certificate Generator (Google Apps Script)
 * =========================================================================
 * 
 * निर्देश (Instructions):
 * 1. अपने Google Form से जुड़े Google Sheet को खोलें।
 * 2. मेन्यू बार में Extensions -> Apps Script पर क्लिक करें।
 * 3. इस पूरे कोड को वहां पेस्ट कर दें (Ctrl+A -> Ctrl+V)।
 * 4. 'BACKEND_URL' को अपने Tailscale यूआरएल से सत्यापित करें।
 * 5. ऊपर दिए गए 'Triggers' (घड़ी के आइकन) पर जाएं:
 *    - Add Trigger पर क्लिक करें।
 *    - Function: onFormSubmit
 *    - Event Source: From spreadsheet
 *    - Event Type: On form submit
 *    - Save करें और अनुमति (Permissions) प्रदान करें।
 */

const CONFIG = {
  BACKEND_URL: "https://anotherearth.taila10c0b.ts.net/api/google-form-submission",
  ORGANIZATION_NAME: "संकल्प 1 लाख वृक्षारोपण महाभियान",
  DEFAULT_GUARDIAN: "संयोजक, संकल्प",
  ADMIN_EMAIL: "" // यदि एडमिन को भी कॉपी चाहिए तो यहां अपना ईमेल डालें (वैकल्पिक)
};

/**
 * फॉर्म सबमिट होने पर यह फंक्शन स्वतः निष्पादित होता है
 */
function onFormSubmit(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const rowIdx = e ? e.range.getRow() : sheet.getLastRow();
    const rowValues = sheet.getRange(rowIdx, 1, 1, sheet.getLastColumn()).getValues()[0];

    // कॉलम हेडर के आधार पर डेटा निकालें
    const dataMap = {};
    for (let i = 0; i < headers.length; i++) {
      dataMap[headers[i].toString().trim().toLowerCase()] = rowValues[i];
    }

    // फील्ड्स को मैप करें (विभिन्न संभावित शीर्षकों के लिए अनुकूलित)
    const planterName = findValue(dataMap, ["नाम", "name", "planter", "पौधा लगाने वाले का नाम", "स्वयंसेवक का नाम"]) || "सम्मानित वृक्ष मित्र";
    const email = findValue(dataMap, ["email", "ईमेल", "ई-मेल", "email address", "ईमेल आईडी"]) || "";
    const mobile = findValue(dataMap, ["mobile", "phone", "मोबाइल", "फ़ोन", "whatsapp", "contact"]) || "";
    const plantName = findValue(dataMap, ["plant", "पौधा", "पौधे का नाम", "वृक्ष का नाम", "species"]) || "नीम (Azadirachta indica)";
    const category = findValue(dataMap, ["category", "श्रेणी", "पौधे की श्रेणी", "type"]) || "सदाबहार / छायादार";
    const place = findValue(dataMap, ["place", "स्थान", "पता", "location", "address", "रोपण स्थल"]) || "हरिद्वार, उत्तराखंड";
    const dateVal = findValue(dataMap, ["date", "दिनांक", "तारीख", "वृक्षारोपण तिथि", "timestamp"]) || new Date();
    const photoUrl = findValue(dataMap, ["photo", "फोटो", "तस्वीर", "upload", "छवि"]) || "";

    const dateStr = formatDate(dateVal);

    Logger.log("नया फॉर्म सबमिशन प्राप्त: " + planterName + " (" + email + ")");

    // 1. Python Flask बैकएंड API पर डेटा भेजें
    const payload = {
      planter_name: planterName,
      email: email,
      mobile: mobile ? mobile.toString() : "",
      plant_name: plantName,
      category: category,
      place: place,
      date: dateStr,
      photo_url: photoUrl ? photoUrl.toString() : "",
      guardian: CONFIG.DEFAULT_GUARDIAN
    };

    const options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    const response = UrlFetchApp.fetch(CONFIG.BACKEND_URL, options);
    const resCode = response.getResponseCode();
    const resText = response.getContentText();

    if (resCode !== 200) {
      Logger.log("API त्रुटि (" + resCode + "): " + resText);
      return;
    }

    const resJson = JSON.parse(resText);
    const plantId = resJson.id || "SNK-UNKNOWN";
    const certUrl = resJson.cert_url || "";
    const downloadUrl = resJson.download_url || "";

    Logger.log("प्रशस्ति पत्र तैयार: " + plantId + " -> " + certUrl);

    // 2. Google Sheet में सर्टिफिकेट लिंक सेव करें
    saveCertToSheet(sheet, rowIdx, headers, certUrl, plantId);

    // 3. यदि स्वयंसेवक ने ईमेल दिया है, तो स्वतः ईमेल भेजें
    if (email && email.toString().includes("@")) {
      sendCertificateEmail(email.toString().trim(), planterName, plantName, place, dateStr, plantId, certUrl, downloadUrl);
    }

  } catch (err) {
    Logger.log("त्रुटि onFormSubmit में: " + err.toString());
  }
}

/**
 * प्रशस्ति पत्र ईमेल भेजने का फंक्शन
 */
function sendCertificateEmail(toEmail, planterName, plantName, place, dateStr, plantId, certUrl, downloadUrl) {
  try {
    // सर्टिफिकेट इमेज डाउनलोड करें
    const certImageBlob = UrlFetchApp.fetch(certUrl).getBlob().setName("Sankalp_Prashasti_Patra_" + plantId + ".png");

    const subject = "🌿 आपका संकल्प डिजिटल प्रशस्ति पत्र | Sankalp 100K Plantation Certificate (" + plantId + ")";

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
        <!-- हेडर -->
        <div style="background: linear-gradient(135deg, #14532d 0%, #166534 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0 0 8px 0; font-size: 26px; font-weight: 800; letter-spacing: 0.5px;">संकल्प 1 लाख वृक्षारोपण महाभियान</h1>
          <p style="margin: 0; font-size: 15px; color: #bbf7d0; font-weight: 500;">"इनसे प्राणों के रिश्ते हैं, पेड़ नहीं फरिश्ते हैं"</p>
        </div>

        <!-- मुख्य सामग्री -->
        <div style="padding: 32px 28px; color: #1e293b;">
          <p style="font-size: 18px; font-weight: 700; color: #14532d; margin-top: 0;">सादर प्रणाम ${planterName} जी,</p>
          
          <p style="font-size: 15px; line-height: 1.7; color: #334155;">
            धरती को हरा-भरा बनाने और भावी पीढ़ियों के सुरक्षित भविष्य के पुनीत संकल्प में आपके अमूल्य योगदान के लिए <strong>संकल्प परिवार</strong> आपका हार्दिक अभिनंदन एवं कृतज्ञता व्यक्त करता है।
          </p>

          <!-- रोपण विवरण बॉक्स -->
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <h3 style="margin: 0 0 14px 0; font-size: 16px; color: #166534; font-weight: 700; border-bottom: 1px solid #dcfce7; padding-bottom: 8px;">
              🌱 आपके वृक्षारोपण का आधिकारिक विवरण:
            </h3>
            <table style="width: 100%; font-size: 14px; color: #1e293b; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; font-weight: 600; width: 40%; color: #475569;">पौधा / प्रजाति:</td>
                <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">${plantName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #475569;">रोपण स्थल:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${place}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #475569;">रोपण तिथि:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #475569;">डिजिटल प्लांट टैग ID:</td>
                <td style="padding: 6px 0; font-weight: 800; color: #15803d; font-family: monospace;">${plantId}</td>
              </tr>
            </table>
          </div>

          <p style="font-size: 15px; line-height: 1.7; color: #334155;">
            आपका <strong>डिजिटल प्रशस्ति पत्र (Certificate)</strong> इस ईमेल के साथ संलग्न है। आप नीचे दिए गए बटन पर क्लिक करके भी इसे सीधे उच्च गुणवत्ता में डाउनलोड कर सकते हैं:
          </p>

          <!-- डाउनलोड बटन -->
          <div style="text-align: center; margin: 30px 0;">
            <a href="${downloadUrl}" style="background: #15803d; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 9999px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 14px rgba(21, 128, 61, 0.35);">
              📜 डिजिटल प्रशस्ति पत्र डाउनलोड करें
            </a>
          </div>

          <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
            यह प्रशस्ति पत्र संकल्प डिजिटल प्लांट रजिस्ट्री द्वारा स्वतः सत्यापित एवं सुरक्षित है। पर्यावरण संरक्षण के इस पावन अभियान को अपने मित्रों व परिवारजनों के साथ साझा करें।
          </p>
        </div>

        <!-- फुटर -->
        <div style="background: #f8fafc; padding: 18px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
          संकल्प 1 लाख वृक्षारोपण महाभियान • शांति, सद्भाव एवं पर्यावरण संवर्धन
        </div>
      </div>
    `;

    MailApp.sendEmail({
      to: toEmail,
      subject: subject,
      htmlBody: htmlBody,
      attachments: [certImageBlob]
    });

    Logger.log("सफलतापूर्वक ईमेल भेजा गया: " + toEmail);
  } catch (err) {
    Logger.log("ईमेल भेजने में त्रुटि: " + err.toString());
  }
}

/**
 * शीट में सर्टिफिकेट कॉलम ढूंढकर अथवा बनाकर लिंक सुरक्षित करें
 */
function saveCertToSheet(sheet, rowIdx, headers, certUrl, plantId) {
  try {
    let certColIdx = -1;
    let idColIdx = -1;

    for (let i = 0; i < headers.length; i++) {
      const h = headers[i].toString().toLowerCase();
      if (h.includes("certificate") || h.includes("प्रमाणपत्र") || h.includes("प्रशस्ति")) {
        certColIdx = i + 1;
      }
      if (h.includes("plant id") || h.includes("टैग id") || h.includes("tag id")) {
        idColIdx = i + 1;
      }
    }

    // यदि कॉलम मौजूद नहीं हैं, तो अंत में नए कॉलम बनाएं
    if (idColIdx === -1) {
      idColIdx = headers.length + 1;
      sheet.getRange(1, idColIdx).setValue("Plant ID").setFontWeight("bold").setBackground("#dcfce7");
    }
    if (certColIdx === -1) {
      certColIdx = headers.length + 2;
      sheet.getRange(1, certColIdx).setValue("Certificate URL").setFontWeight("bold").setBackground("#dcfce7");
    }

    sheet.getRange(rowIdx, idColIdx).setValue(plantId);
    sheet.getRange(rowIdx, certColIdx).setValue(certUrl);
  } catch (e) {
    Logger.log("शीट में लिंक लिखने में त्रुटि: " + e.toString());
  }
}

/**
 * सहायक फलन: ऑब्जेक्ट से किसी भी मिलान वाले कीवर्ड का मान निकालें
 */
function findValue(map, keywords) {
  for (const k in map) {
    for (let i = 0; i < keywords.length; i++) {
      if (k.includes(keywords[i])) {
        return map[k];
      }
    }
  }
  return "";
}

/**
 * तारीख को DD/MM/YYYY प्रारूप में बदलें
 */
function formatDate(d) {
  if (!d) return Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy");
  if (typeof d === "string") return d;
  try {
    return Utilities.formatDate(new Date(d), "Asia/Kolkata", "dd/MM/yyyy");
  } catch (e) {
    return new Date().toLocaleDateString("en-IN");
  }
}
