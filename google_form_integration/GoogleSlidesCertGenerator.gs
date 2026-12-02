/**
 * ====================================================================================
 * संकल्प 1 लाख वृक्षारोपण महाभियान (Sankalp 100K Plantation Drive)
 * Google Slides Zero-Server 24x7 365-Day Native Certificate Automation
 * ====================================================================================
 * 
 * विशेषताएँ (Features):
 * 1. 100% Zero-Server: आपका लैपटॉप या सर्वर बंद रहने पर भी 24x7 सक्रिय रहता है।
 * 2. तुरंत सर्टिफिकेट निर्माण: 5 सेकंड में Google Slide से PDF/PNG सर्टिफिकेट बनता है।
 * 3. स्वतः ईमेल डिलीवरी: स्वयंसेवक को ईमेल पर आकर्षक बधाई पत्र व सर्टिफिकेट तुरंत मिलता है।
 * 4. Google Drive में सुरक्षित: सभी जारी किए गए सर्टिफिकेट आपके ड्राइव फोल्डर में सुरक्षित रहते हैं।
 * 5. Google Sheet में ट्रैकिंग: हर पंक्ति में Plant ID और सर्टिफिकेट डाउनलोड लिंक स्वतः दर्ज होता है।
 */

// ==================== कॉन्फ़िगरेशन (CONFIGURATION) ====================
const CONFIG = {
  // चरण 1 में बनाए गए Google Slide टेम्पलेट की ID यहां डालें:
  TEMPLATE_SLIDE_ID: "YOUR_GOOGLE_SLIDE_ID_HERE",
  
  // ड्राइव में सर्टिफिकेट सेव करने के लिए फोल्डर का नाम (स्वतः बन जाएगा):
  FOLDER_NAME: "Sankalp Certificates",
  
  // अभियान का नाम:
  ORGANIZATION_NAME: "संकल्प 1 लाख वृक्षारोपण महाभियान",

  // वैकल्पिक: जब आपका Flask सर्वर ऑन हो तो सिंक करने के लिए Tailscale URL:
  FLASK_SYNC_URL: "https://anotherearth.taila10c0b.ts.net/api/google-form-submission"
};

/**
 * जब भी कोई स्वयंसेवक Google Form सबमिट करता है, यह फंक्शन स्वतः निष्पादित होता है
 */
function onFormSubmit(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const rowIdx = e ? e.range.getRow() : sheet.getLastRow();
    const rowValues = sheet.getRange(rowIdx, 1, 1, sheet.getLastColumn()).getValues()[0];

    // कॉलम हेडर मैप
    const dataMap = {};
    for (let i = 0; i < headers.length; i++) {
      dataMap[headers[i].toString().trim().toLowerCase()] = rowValues[i];
    }

    // डेटा निकालें
    const planterName = findValue(dataMap, ["नाम", "name", "planter", "पौधा लगाने वाले का नाम", "स्वयंसेवक"]) || "सम्मानित वृक्ष मित्र";
    const email = (findValue(dataMap, ["email", "ईमेल", "ई-मेल", "email address", "ईमेल आईडी"]) || "").toString().trim();
    const mobile = (findValue(dataMap, ["mobile", "phone", "मोबाइल", "फ़ोन", "whatsapp"]) || "").toString().trim();
    const plantName = findValue(dataMap, ["plant", "पौधा", "पौधे का नाम", "वृक्ष का नाम", "species"]) || "सदाबहार वृक्ष";
    const category = findValue(dataMap, ["category", "श्रेणी", "पौधे की श्रेणी", "type"]) || "सदाबहार / छायादार";
    const place = findValue(dataMap, ["place", "स्थान", "पता", "location", "address", "रोपण स्थल"]) || "उत्तराखंड";
    const dateVal = findValue(dataMap, ["date", "दिनांक", "तारीख", "वृक्षारोपण तिथि", "timestamp"]) || new Date();
    const photoUrl = (findValue(dataMap, ["photo", "फोटो", "तस्वीर", "upload", "छवि"]) || "").toString().trim();

    const dateStr = formatDate(dateVal);

    // 6 अंकों का यूनिक रैंडम टैग आईडी बनाएं
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const plantId = "SNK-2026-STK-" + randomNum;
    const shortTag = "" + randomNum;

    Logger.log("नया वृक्षारोपण सबमिशन: " + planterName + " | ID: " + plantId);

    // 1. Google Drive में सर्टिफिकेट फोल्डर प्राप्त करें या बनाएं
    const certFolder = getOrCreateFolder(CONFIG.FOLDER_NAME);

    // 2. Google Slide टेम्पलेट से नया सर्टिफिकेट बनाएं (PDF व PNG दोनों)
    const certResult = createCertificateFromSlide(
      CONFIG.TEMPLATE_SLIDE_ID,
      certFolder,
      plantId,
      shortTag,
      planterName,
      dateStr,
      cleanPlaceString(place)
    );

    if (!certResult) {
      Logger.log("सर्टिफिकेट निर्माण विफल रहा। कृपया TEMPLATE_SLIDE_ID जांचें।");
      return;
    }

    Logger.log("सर्टिफिकेट सफलतापूर्वक तैयार: " + certResult.pdfUrl);

    // 3. Google Sheet में Plant ID और Certificate लिंक दर्ज करें
    saveCertToSheet(sheet, rowIdx, headers, certResult.pdfUrl, plantId);

    // 4. स्वयंसेवक को तुरंत ईमेल भेजें (यदि ईमेल दिया गया है)
    if (email && email.includes("@")) {
      sendEmailToVolunteer(email, planterName, plantName, place, dateStr, plantId, certResult.pdfBlob, certResult.pdfUrl);
    }

    // 5. पृष्ठभूमि में Flask सर्वर को डेटा भेजने का प्रयास करें (यदि सर्वर ऑन है तो सिंक हो जाएगा)
    trySyncWithFlask(plantId, planterName, email, mobile, plantName, category, place, dateStr, photoUrl);

  } catch (err) {
    Logger.log("त्रुटि onFormSubmit में: " + err.toString());
  }
}

/**
 * Google Slide टेम्पलेट की कॉपी बनाकर टेक्स्ट बदलकर PDF सर्टिफिकेट बनाना
 */
function createCertificateFromSlide(templateId, targetFolder, plantId, shortTag, planterName, dateStr, cleanPlace) {
  try {
    const templateFile = DriveApp.getFileById(templateId);
    const copyFile = templateFile.makeCopy("Sankalp_Cert_" + plantId, targetFolder);
    const copyId = copyFile.getId();

    const slideDeck = SlidesApp.openById(copyId);
    const slide = slideDeck.getSlides()[0];

    // टेक्स्ट प्लेसहोल्डर बदलें
    slide.replaceAllText("{{NAME}}", planterName);
    slide.replaceAllText("{{DATE}}", dateStr);
    slide.replaceAllText("{{PLACE}}", cleanPlace);
    slide.replaceAllText("{{TAG_ID}}", shortTag);
    slideDeck.saveAndClose();

    // उच्च गुणवत्ता PDF सर्टिफिकेट एक्सपोर्ट करें
    const pdfBlob = copyFile.getAs(MimeType.PDF).setName("Sankalp_Prashasti_Patra_" + plantId + ".pdf");
    const savedPdfFile = targetFolder.createFile(pdfBlob);
    savedPdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    // अस्थायी स्लाइड फाइल को रीसायकल बिन में डालें (क्लीनअप)
    copyFile.setTrashed(true);

    return {
      pdfBlob: pdfBlob,
      pdfUrl: savedPdfFile.getUrl(),
      fileId: savedPdfFile.getId()
    };
  } catch (e) {
    Logger.log("Google Slide सर्टिफिकेट निर्माण में त्रुटि: " + e.toString());
    return null;
  }
}

/**
 * स्वयंसेवक को सुंदर कृतज्ञता ईमेल व सर्टिफिकेट भेजना
 */
function sendEmailToVolunteer(toEmail, planterName, plantName, place, dateStr, plantId, pdfBlob, downloadUrl) {
  try {
    const subject = "🌿 आपका संकल्प डिजिटल प्रशस्ति पत्र | Sankalp 100K Plantation Certificate (" + plantId + ")";

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
        <!-- हेडर -->
        <div style="background: linear-gradient(135deg, #14532d 0%, #166534 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0 0 8px 0; font-size: 26px; font-weight: 800; letter-spacing: 0.5px;">संकल्प 1 लाख वृक्षारोपण महाभियान</h1>
          <p style="margin: 0; font-size: 15px; color: #bbf7d0; font-weight: 500;">"इनसे प्राणों के रिश्ते हैं, पेड़ नहीं फरिश्ते हैं"</p>
        </div>

        <!-- मुख्य भाग -->
        <div style="padding: 32px 28px; color: #1e293b;">
          <p style="font-size: 18px; font-weight: 700; color: #14532d; margin-top: 0;">सादर प्रणाम ${planterName} जी,</p>
          
          <p style="font-size: 15px; line-height: 1.7; color: #334155;">
            धरती माता को हरा-भरा व समृद्ध बनाने के पुनीत कार्य में आपके अमूल्य योगदान के लिए <strong>संकल्प परिवार</strong> आपका हार्दिक अभिनंदन करता है।
          </p>

          <!-- विवरण बॉक्स -->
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
            आपका आधिकारिक <strong>डिजिटल प्रशस्ति पत्र (Certificate)</strong> इस ईमेल के साथ संलग्न है। आप नीचे दिए गए बटन पर क्लिक करके भी इसे कभी भी डाउनलोड कर सकते हैं:
          </p>

          <!-- डाउनलोड बटन -->
          <div style="text-align: center; margin: 30px 0;">
            <a href="${downloadUrl}" style="background: #15803d; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 9999px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 14px rgba(21, 128, 61, 0.35);">
              📜 डिजिटल प्रशस्ति पत्र डाउनलोड करें (PDF)
            </a>
          </div>

          <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
            यह प्रमाणपत्र संकल्प डिजिटल रजिस्ट्री द्वारा प्रमाणित है। पर्यावरण संरक्षण के इस महाभियान को अपने मित्रों और परिजनों के साथ साझा करें।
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
      attachments: [pdfBlob]
    });

    Logger.log("सफलतापूर्वक ईमेल भेजा गया: " + toEmail);
  } catch (e) {
    Logger.log("ईमेल भेजने में त्रुटि: " + e.toString());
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
 * जब Flask सर्वर ऑनलाइन हो, तो डेटा सिंक करने की कोशिश करना
 */
function trySyncWithFlask(plantId, planterName, email, mobile, plantName, category, place, dateStr, photoUrl) {
  try {
    const payload = {
      id: plantId,
      planter_name: planterName,
      email: email,
      mobile: mobile,
      plant_name: plantName,
      category: category,
      place: place,
      date: dateStr,
      photo_url: photoUrl
    };

    UrlFetchApp.fetch(CONFIG.FLASK_SYNC_URL, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
  } catch (e) {
    // सर्वर ऑफलाइन होने पर शांति से छोड़ दें
    Logger.log("Flask सर्वर वर्तमान में ऑफलाइन है (कोई समस्या नहीं, सर्टिफिकेट ईमेल हो चुका है)");
  }
}

/**
 * Google Drive में नाम से फोल्डर प्राप्त करें या नया बनाएं
 */
function getOrCreateFolder(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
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
 * स्थान नाम को साफ करें (GPS शब्द हटाना)
 */
function cleanPlaceString(place) {
  let p = (place || "").toString().replace(/GPS\s*(फील्ड\s*क्षेत्र|Field\s*Zone)?/gi, "").trim();
  p = p.replace(/^[,\s]+|[,\s]+$/g, "");
  if (p.length > 25) {
    p = p.substring(0, 23) + "...";
  }
  return p || "उत्तराखंड";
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
