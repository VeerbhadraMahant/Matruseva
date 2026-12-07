import { SupportedLanguage } from "@/lib/whatsapp";
import { isDuplicateRequest } from "@/lib/idempotency";

export interface BotProcessResult {
  success: boolean;
  replyText: string;
  actionTaken: "confirmed_visit" | "reschedule_requested" | "info_provided" | "menu_sent" | "fallback";
  patientId: string;
  patientName: string;
  outcomeLogged?: string;
  error?: string;
}

export interface BotPromptOptions {
  patientId: string;
  patientName: string;
  careEventName?: string;
  reason: "overdue" | "due_soon" | "at_risk" | "lost";
  lang?: SupportedLanguage;
  clinicName?: string;
}

/** Formats an interactive automated WhatsApp reminder with 1/2/3 quick reply prompts */
export function buildAutomatedReminderMessage(opts: BotPromptOptions): string {
  const lang = opts.lang || "en";
  const clinic = opts.clinicName || "MatruSetu Clinic";
  const item = opts.careEventName || (lang === "mr" ? "नियमित तपासणी" : lang === "hi" ? "नियमित जांच" : "ANC checkup");
  const name = opts.patientName;

  if (lang === "mr") {
    return (
      `🏥 *${clinic} - माता व बाल आरोग्य*\n\n` +
      `नमस्कार *${name}* ताई, आपली *${item}* तपासणीची वेळ जवळ आली आहे. वेळेवर तपासणी माता आणि बाळाच्या निरोगी वाढीसाठी अत्यंत आवश्यक आहे.\n\n` +
      `कृपया खालील पर्यायांपैकी क्रमांक टाईप करून उत्तर द्या:\n` +
      `1️⃣ - मी या आठवड्यात क्लिनिकला भेट देईन (पुष्टी करा)\n` +
      `2️⃣ - मला नवीन तारीख हवी आहे (क्लिनिकमधून कॉल हवा)\n` +
      `3️⃣ - तपासणीची पूर्वतयारी व माहिती हवी आहे\n\n` +
      `_आपण थेट संदेश पाठवूनही संपर्क साधू शकता._`
    );
  }

  if (lang === "hi") {
    return (
      `🏥 *${clinic} - मातृ एवं शिशु स्वास्थ्य*\n\n` +
      `नमस्ते *${name}* जी, आपकी *${item}* की जांच का समय नजदीक है। समय पर जांच आपके और शिशु के सुरक्षित स्वास्थ्य के लिए आवश्यक है।\n\n` +
      `कृपया नीचे दिए गए विकल्पों में से नंबर लिखकर उत्तर दें:\n` +
      `1️⃣ - मैं इस सप्ताह क्लिनिक आऊंगी (पुष्टि करें)\n` +
      `2️⃣ - मुझे नई तारीख चाहिए (क्लिनिक से कॉल प्राप्त करें)\n` +
      `3️⃣ - जांच की तैयारी व जानकारी चाहिए\n\n` +
      `_आप सीधे संदेश लिखकर भी संपर्क कर सकती हैं।_`
    );
  }

  // English (default)
  return (
    `🏥 *${clinic} - Maternal Health Companion*\n\n` +
    `Hello *${name}*, your scheduled *${item}* is due soon. Regular antenatal visits protect you and your baby's healthy development.\n\n` +
    `Please reply with a number:\n` +
    `1️⃣ - I will visit this week (Confirm)\n` +
    `2️⃣ - Request a callback to reschedule\n` +
    `3️⃣ - Get scan instructions & preparation\n\n` +
    `_Or reply in your preferred language._`
  );
}

/**
 * Detects user intent from incoming text in EN/HI/MR. Exact menu digits or whole-word keywords only.
 * Negations and reschedule words win over confirm; anything unclear falls back to the menu.
 */
export function detectIntent(text: string): "confirm" | "reschedule" | "info" | "fallback" {
  const t = text.trim().toLowerCase().replace(/’/g, "'");
  if (t === "1" || t === "१") return "confirm";
  if (t === "2" || t === "२") return "reschedule";
  if (t === "3" || t === "३") return "info";

  // Split on non-word characters; \p{M} keeps Devanagari vowel signs attached to their letters.
  const words = new Set(t.split(/[^\p{L}\p{M}\p{N}']+/u).filter(Boolean));
  const has = (...w: string[]) => w.some((x) => words.has(x));

  if (
    has("reschedule", "call", "help", "change", "not", "cant", "can't", "cannot", "won't", "wont", "nahi", "nahin", "no") ||
    has("मदत", "मदद", "कॉल", "तारीख", "बदला", "फोन", "नहीं", "नही", "नाही", "नको")
  ) {
    return "reschedule";
  }
  if (
    has("confirm", "yes", "haan", "han", "hanji", "visit", "ok", "okay") ||
    has("हो", "हां", "हाँ", "होय", "येणार", "येतो", "आएंगे", "आऊंगी", "आऊंगा")
  ) {
    return "confirm";
  }
  if (
    has("scan", "test", "info", "prep", "instructions") ||
    has("सोनोग्राफी", "तपासणी", "जांच", "तयारी")
  ) {
    return "info";
  }
  return "fallback";
}

/** Auto-detects language from input string */
export function detectLanguage(text: string, fallback: SupportedLanguage = "en"): SupportedLanguage {
  // Check Devanagari Unicode block
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  if (hasDevanagari) {
    // Check Marathi specific words/characters: ळ, ताई, येणार, नमस्कार, आहेत
    if (/[\u0933]|ताई|येणार|आहेत|नमस्कार|करा|तपासणी/.test(text)) {
      return "mr";
    }
    return "hi";
  }
  return fallback;
}

/**
 * Handles incoming WhatsApp messages from either live webhook or test simulator.
 * Identifies patient, updates contact_log in Supabase, and returns automated reply.
 */
export async function handleIncomingWhatsAppMessage({
  phone,
  patientId,
  messageText,
  preferredLang,
  clientRequestId,
}: {
  phone?: string;
  patientId?: string;
  messageText: string;
  preferredLang?: SupportedLanguage;
  /** Deterministic id per incoming message so a Meta redelivery cannot log twice. */
  clientRequestId?: string;
}): Promise<BotProcessResult> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();

  const unknownSender = (error: string): BotProcessResult => ({
    success: false,
    replyText: "Patient record not found in MatruSetu directory.",
    actionTaken: "fallback",
    patientId: "",
    patientName: "",
    error,
  });

  // Find patient by ID or by phone
  let patientQuery = admin.from("patients").select("id, name, clinic_id, person_id, phone, status");
  if (patientId) {
    patientQuery = patientQuery.eq("id", patientId);
  } else if (phone) {
    // phone_digits is the last 10 digits of patients.phone, so formatting ("+91-98765 43210") does not matter.
    const last10 = phone.replace(/\D/g, "").slice(-10);
    if (last10.length < 10) return unknownSender("Invalid phone number");
    patientQuery = patientQuery.eq("phone_digits", last10);
  } else {
    return {
      success: false,
      replyText: "Error: No patient identified.",
      actionTaken: "fallback",
      patientId: "",
      patientName: "",
      error: "Missing patient identifier",
    };
  }

  const { data: patients, error: patientErr } = await patientQuery.order("created_at", { ascending: false }).limit(10);
  if (patientErr || !patients || patients.length === 0) {
    return unknownSender(patientErr?.message || "Patient not found");
  }
  if (new Set(patients.map((p) => p.clinic_id)).size > 1) {
    // Same number in several clinics: never guess.
    console.warn("[whatsappBot] sender phone matched patients in different clinics; ignoring message");
    return unknownSender("Patient not found");
  }

  if (new Set(patients.map((p) => p.person_id)).size > 1) {
    // Different women share this number (sisters, a husband's phone): never guess whose reply it is.
    console.warn("[whatsappBot] sender phone matched different people in one clinic; ignoring message");
    return unknownSender("Patient not found");
  }

  // A mother with several pregnancies has several rows: newest active one, else newest.
  const patient = patients.find((p) => p.status === "active") ?? patients[0];
  const lang = preferredLang || detectLanguage(messageText, "en");
  const intent = detectIntent(messageText);

  /** Null when saved; an empty-reply result when it was a redelivery (already logged) or failed. */
  const logFailure = (err: { code?: string; message?: string; details?: string | null } | null): BotProcessResult | null => {
    if (!err) return null;
    const duplicate = isDuplicateRequest(err, clientRequestId);
    if (!duplicate) console.error("[whatsappBot] contact_log insert failed:", err.message);
    return {
      success: duplicate,
      replyText: "",
      actionTaken: "fallback",
      patientId: patient.id,
      patientName: patient.name,
      ...(duplicate ? {} : { error: "Could not record the reply" }),
    };
  };

  // Get clinic info for context
  const { data: clinic } = await admin.from("clinics").select("name, phone").eq("id", patient.clinic_id).single();
  const clinicName = clinic?.name || "MatruSetu Clinic";

  if (intent === "confirm") {
    // Patient confirmed visit -> update contact_log with will_visit
    const { error: logErr } = await admin.from("contact_log").insert({
      patient_id: patient.id,
      clinic_id: patient.clinic_id,
      channel: "whatsapp",
      outcome: "will_visit",
      notes: `Automated WhatsApp Bot: Patient replied "${messageText.trim()}". Confirmed upcoming visit.`,
      client_request_id: clientRequestId,
    });
    const failed = logFailure(logErr);
    if (failed) return failed;

    let reply = "";
    if (lang === "mr") {
      reply =
        `✅ *धन्यवाद ${patient.name} ताई!* आपल्या तपासणीची नोंद करण्यात आली आहे.\n\n` +
        `🏥 *क्लिनिक वेळ:* सोमवार ते शनिवार, सकाळी 9:00 ते संध्याकाळी 6:00.\n\n` +
        `⚠️ *महत्त्वाची सूचना:* तीव्र डोकेदुखी, अंधुक दिसणे, रक्तस्राव किंवा बाळाची हालचाल कमी जाणवल्यास वाट पाहू नका — त्वरित क्लिनिक किंवा 24x7 प्रसूती कक्षाला भेट द्या.`;
    } else if (lang === "hi") {
      reply =
        `✅ *धन्यवाद ${patient.name} जी!* आपकी नियमित जांच की पुष्टि दर्ज कर ली गई है।\n\n` +
        `🏥 *क्लिनिक समय:* सोमवार से शनिवार, सुबह 9:00 से शाम 6:00 बजे तक।\n\n` +
        `⚠️ *आवश्यक सूचना:* यदि तेज सिरदर्द, धुंधला दिखना, रक्तस्राव या शिशु की हलचल कम लगे, तो प्रतीक्षा न करें — तुरंत क्लिनिक या 24x7 लेबर रूम में पधारें।`;
    } else {
      reply =
        `✅ *Thank you, ${patient.name}!* Your ANC visit confirmation has been recorded.\n\n` +
        `🏥 *Clinic Hours:* Monday to Saturday, 9:00 AM – 6:00 PM.\n\n` +
        `⚠️ *Danger Signs:* If you experience severe headache, blurring of vision, bleeding, or reduced fetal movements, do not wait — visit our 24x7 emergency labor room immediately.`;
    }

    return {
      success: true,
      replyText: reply,
      actionTaken: "confirmed_visit",
      patientId: patient.id,
      patientName: patient.name,
      outcomeLogged: "will_visit",
    };
  }

  if (intent === "reschedule") {
    // Patient requested callback / reschedule -> update contact_log with reached
    const { error: logErr } = await admin.from("contact_log").insert({
      patient_id: patient.id,
      clinic_id: patient.clinic_id,
      channel: "whatsapp",
      outcome: "reached",
      notes: `Automated WhatsApp Bot: Patient replied "${messageText.trim()}". Requested callback to reschedule.`,
      client_request_id: clientRequestId,
    });
    const failed = logFailure(logErr);
    if (failed) return failed;

    let reply = "";
    if (lang === "mr") {
      reply =
        `📞 *समजले ${patient.name} ताई.* आमची क्लिनिक सिस्टर आपल्याला सोयीची नवीन तारीख ठरवण्यासाठी लवकरच कॉल करेल.\n\n` +
        `कोणत्याही तातडीच्या प्रसंगी आमच्या 24x7 आपत्कालीन क्रमांकावर किंवा 108 वर संपर्क साधा.`;
    } else if (lang === "hi") {
      reply =
        `📞 *समझ गए ${patient.name} जी।* हमारी क्लिनिक स्टाफ/सिस्टर आपको कॉल करके आपकी सुविधानुसार नई तारीख तय करेंगी।\n\n` +
        `किसी भी आपातकालीन स्थिति में तुरंत हमारी हेल्पलाइन या 108 पर संपर्क करें।`;
    } else {
      reply =
        `📞 *Understood, ${patient.name}.* Our clinic nurse will call you shortly during OPD hours to help reschedule your appointment.\n\n` +
        `For medical emergencies, please reach our 24x7 maternity desk or dial 108.`;
    }

    return {
      success: true,
      replyText: reply,
      actionTaken: "reschedule_requested",
      patientId: patient.id,
      patientName: patient.name,
      outcomeLogged: "reached",
    };
  }

  if (intent === "info") {
    // Look up upcoming care event
    const { data: upcomingEvents } = await admin
      .from("care_events")
      .select("name, due_from, due_to")
      .eq("patient_id", patient.id)
      .is("completed_at", null)
      .is("skipped_reason", null)
      .order("due_from", { ascending: true })
      .limit(1);

    const eventName = upcomingEvents?.[0]?.name || "Upcoming ANC Scan";

    let reply = "";
    if (lang === "mr") {
      reply =
        `📋 *${eventName} - पूर्वतयारी माहिती:*\n\n` +
        `• *सोनोग्राफी स्कॅन:* स्कॅनच्या 1 तास आधी 3-4 ग्लास पाणी प्यावे (मूत्राशय भरलेले असल्यास स्पष्ट तपासणी होते).\n` +
        `• *रक्त तपासणी / OGTT:* ग्लुकोज चाचणीसाठी उपाशीपोटी येण्याची गरज नाही.\n` +
        `• *कागदपत्रे:* आपले मातृसेतु कार्ड, मागील सर्व स्कॅन रिपोर्ट्स व औषध चिठ्ठी सोबत आणा.\n\n` +
        `पुष्टी करण्यासाठी *1* दाबा, किंवा कॉल हवा असल्यास *2* दाबा.`;
    } else if (lang === "hi") {
      reply =
        `📋 *${eventName} - तैयारी निर्देश:*\n\n` +
        `• *सोनोग्राफी जांच:* जांच से 1 घंटा पहले 3-4 गिलास पानी पिएं (मूत्राशय भरा होने से स्पष्ट इमेज मिलती है)।\n` +
        `• *रक्त जांच / OGTT:* ग्लूकोज जांच के लिए भूखे पेट आने की आवश्यकता नहीं है।\n` +
        `• *दस्तावेज:* अपना मातृसेतु कार्ड, पिछली सभी सोनोग्राफी और ब्लड रिपोर्ट्स साथ लाएं।\n\n` +
        `पुष्टि के लिए *1* लिखें, या कॉल सहायता के लिए *2* लिखें।`;
    } else {
      reply =
        `📋 *${eventName} - Preparation Guidelines:*\n\n` +
        `• *Ultrasound Scans:* Drink 3-4 glasses of water 1 hour prior to scan (moderately full bladder helps soundwave penetration).\n` +
        `• *Glucose Test (OGTT/DIPSI):* Fasting is NOT mandatory for single-step DIPSI.\n` +
        `• *Documents:* Please bring your MatruSetu ANC card, previous ultrasound films, and current medication.\n\n` +
        `Reply *1* to confirm visit, or *2* to request callback.`;
    }

    return {
      success: true,
      replyText: reply,
      actionTaken: "info_provided",
      patientId: patient.id,
      patientName: patient.name,
    };
  }

  // Fallback: Send Interactive Menu
  let fallbackReply = "";
  if (lang === "mr") {
    fallbackReply =
      `नमस्कार ${patient.name} ताई, *${clinicName}* स्वयंचलित WhatsApp सहाय्यक!\n\n` +
      `कृपया खालील पर्यायांपैकी एक निवडा:\n` +
      `1️⃣ - भेटीची पुष्टी करण्यासाठी\n` +
      `2️⃣ - नवीन तारीख ठरवण्यासाठी कॉल मागवण्यासाठी\n` +
      `3️⃣ - पुढील तपासणी व स्कॅन पूर्वतयारी माहितीसाठी`;
  } else if (lang === "hi") {
    fallbackReply =
      `नमस्ते ${patient.name} जी, *${clinicName}* स्वचालित WhatsApp सहायक!\n\n` +
      `कृपया निम्न में से एक विकल्प चुनें:\n` +
      `1️⃣ - जांच की पुष्टि करने के लिए\n` +
      `2️⃣ - नई तारीख के लिए क्लिनिक से कॉल पाने हेतु\n` +
      `3️⃣ - अगली जांच व सोनोग्राफी तैयारी की जानकारी हेतु`;
  } else {
    fallbackReply =
      `Hello ${patient.name}, *${clinicName}* automated WhatsApp companion!\n\n` +
      `Please reply with:\n` +
      `1️⃣ - Confirm upcoming visit\n` +
      `2️⃣ - Request a callback to reschedule\n` +
      `3️⃣ - Get scan instructions & preparation tips`;
  }

  return {
    success: true,
    replyText: fallbackReply,
    actionTaken: "menu_sent",
    patientId: patient.id,
    patientName: patient.name,
  };
}
