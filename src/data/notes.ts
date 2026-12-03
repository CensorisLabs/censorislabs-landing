export type NoteTranslation = {
  title: string
  summary: string
  body: string[]
}

export type Note = {
  slug: string
  title: string
  date: string
  summary: string
  body: string[]
  hi?: NoteTranslation
}

export const NOTES: Note[] = [
  {
    slug: 'why-free',
    title: 'Why every feature became free',
    date: '2026-11-28',
    summary: 'A Pro tier made the pricing page look serious. It also made the product worse.',
    body: [
      'We tried the usual shape: a free tier that proves the concept, then a Pro tier that unlocks the parts people actually need. It looked like a business. It felt like a hostage negotiation.',
      'The worst part was not the revenue. It was the design pressure. Every feature had to answer a question that had nothing to do with whether it helped the user: which side of the paywall does this belong on?',
      'So we removed the wall. Every feature is free, there is no upgrade button, and the apps do not ask for a card. The trade is simple: we build fewer things, and we do not pretend a subscription is the only way to keep a tool alive.',
    ],
    hi: {
      title: 'हर सुविधा मुफ़्त क्यों हो गई',
      summary: 'Pro टियर से प्राइसिंग पेज गंभीर लगता था। उससे प्रोडक्ट और खराब हुआ।',
      body: [
        'हमने वही आम ढाँचा आज़माया: एक मुफ़्त टियर जो आइडिया साबित करे, फिर Pro टियर जो वे हिस्से खोले जिनकी लोगों को सचमुच ज़रूरत है। यह कारोबार जैसा दिखता था। महसूस बंधक-मोलतोल जैसा होता था।',
        'सबसे बुरा हिस्सा कमाई नहीं थी। दबाव डिज़ाइन पर था। हर सुविधा को ऐसा सवाल जवाब करना पड़ता जिसका उपयोगकर्ता की मदद से कोई लेना-देना नहीं था: यह पेवॉल की किस तरफ़ रहेगी?',
        'इसलिए हमने दीवार हटा दी। हर सुविधा मुफ़्त है, कोई अपग्रेड बटन नहीं, और ऐप्स कार्ड नहीं माँगते। सौदा सीधा है: हम कम चीज़ें बनाते हैं, और यह नहीं दिखाते कि किसी औज़ार को ज़िंदा रखने का एकमात्र तरीका सदस्यता है।',
      ],
    },
  },
  {
    slug: 'what-local-first-means',
    title: 'What “local-first” actually means here',
    date: '2026-11-18',
    summary: 'Not “we have an offline mode.” The network is optional by architecture, not by feature flag.',
    body: [
      'Local-first is often used to mean “syncs eventually.” That is not the claim here. The claim is that the primary copy of your data lives on your device, and the app’s core loop never needs a server.',
      'That changes small things. A search runs against a local index. A chart is computed from a local database. A backup is a file you can copy. It also changes hard things: collaboration, multi-device sync, and recovery are your responsibility unless you choose a sync layer.',
      'We think that trade is worth it for money, health, reading and notes. We also think it is dishonest to hide the cost. That is why the comparison pages name where cloud apps are genuinely better.',
    ],
    hi: {
      title: 'यहाँ “लोकल-फ़र्स्ट” का असली मतलब',
      summary: '“हमारा ऑफ़लाइन मोड है” नहीं। नेटवर्क वास्तुकला से वैकल्पिक है, किसी फ़ीचर फ़्लैग से नहीं।',
      body: [
        'लोकल-फ़र्स्ट का मतलब अक्सर “आख़िर में सिंक हो जाता है” लिया जाता है। यहाँ दावा वह नहीं है। दावा यह है कि आपके डेटा की मुख्य प्रति आपके डिवाइस पर रहती है, और ऐप के मुख्य काम के लिए सर्वर कभी ज़रूरी नहीं।',
        'इससे छोटी चीज़ें बदलती हैं। खोज स्थानीय इंडेक्स पर चलती है। चार्ट स्थानीय डेटाबेस से बनता है। बैकअप एक फ़ाइल है जिसे आप कॉपी कर सकते हैं। कठिन चीज़ें भी बदलती हैं: सहयोग, कई डिवाइस पर सिंक और रिकवरी आपकी ज़िम्मेदारी है, जब तक आप कोई सिंक लेयर न चुनें।',
        'हमारा मानना है कि पैसे, सेहत, पढ़ाई और नोट्स के लिए यह सौदा इसके लायक है। हम यह भी मानते हैं कि इसकी कीमत छिपाना बेईमानी है। इसीलिए तुलना पेज बताते हैं कि क्लाउड ऐप्स कहाँ सचमुच बेहतर हैं।',
      ],
    },
  },
  {
    slug: 'installers-without-a-store',
    title: 'Shipping installers without an app store',
    date: '2026-11-06',
    summary: 'Direct downloads trigger scary warnings. The answer is verifiable files, not a bigger banner.',
    body: [
      'Windows SmartScreen and Android Play Protect warn about installers they have not seen before. For a new publisher, every direct download starts with a yellow or blue warning screen.',
      'We could hide that behind “coming soon,” or we could explain it. The app pages now explain exactly which warning appears, why it appears, and how to continue. The release pipeline publishes versioned assets, and the download page only shows files that exist.',
      'The next step is checksums and release notes on every version, so “unknown publisher” can be checked against a file hash instead of trusted on faith. That work is in progress.',
    ],
    hi: {
      title: 'ऐप स्टोर के बिना इंस्टॉलर भेजना',
      summary: 'सीधे डाउनलोड डरावनी चेतावनियाँ दिखाते हैं। जवाब बड़ा बैनर नहीं, सत्यापन-योग्य फ़ाइलें हैं।',
      body: [
        'Windows SmartScreen और Android Play Protect उन इंस्टॉलरों के बारे में चेतावनी देते हैं जिन्हें उन्होंने पहले नहीं देखा। नए प्रकाशक के लिए हर सीधा डाउनलोड पीली या नीली चेतावनी स्क्रीन से शुरू होता है।',
        'हम इसे “जल्द आ रहा है” के पीछे छिपा सकते थे, या समझा सकते थे। ऐप पेज अब बताते हैं कि कौन-सी चेतावनी आती है, क्यों आती है, और आगे कैसे बढ़ना है। रिलीज़ पाइपलाइन संस्करण वाली फ़ाइलें प्रकाशित करती है, और डाउनलोड पेज सिर्फ़ मौजूद फ़ाइलें दिखाता है।',
        'अगला कदम हर संस्करण पर चेकसम और रिलीज़ नोट्स हैं, ताकि “अज्ञात प्रकाशक” को भरोसे पर नहीं, फ़ाइल हैश से जाँचा जा सके। वह काम चल रहा है।',
      ],
    },
  },
]
