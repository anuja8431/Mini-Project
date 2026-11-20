import React, { createContext, useContext, useState, useEffect } from 'react';

export type SupportedLanguage = 'en' | 'hi' | 'mr' | 'gu' | 'te';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' }
];

export const TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    // Brand & Header
    'portal.title': 'Smart Anganwadi Food Distribution',
    'portal.subtitle': 'Govt of India / State Portal',
    'portal.scheme': 'ICDS • Poshan Abhiyaan',
    'portal.footer.title': 'Smart Anganwadi Food Distribution and Monitoring System',
    'portal.footer.subtitle': 'Integrated Child Development Services (ICDS) • PM POSHAN National Welfare Initiative',
    'portal.footer.verified': 'Cloud Firestore Verified',
    'portal.footer.rbac': 'Role-Based Access Control',
    'portal.footer.antidiversion': 'Anti-Diversion Protocol Active',

    // Roles
    'role.admin': 'Administrator',
    'role.teacher': 'Anganwadi Teacher',
    'role.parent': 'Parent / Community',
    'role.officer': 'Government Officer',
    'role.currentPersona': 'Current Persona:',
    'role.switchRole': 'Switch Role',
    'role.selectRole': 'Role-Based Views',

    // Navigation & General Actions
    'nav.helpCenter': 'Help Center',
    'nav.signIn': 'Sign In',
    'nav.signOut': 'Sign Out',
    'nav.google': 'Google',
    'nav.refresh': 'Refresh Data',
    'nav.selectCentre': 'Select Centre',
    'nav.viewingCentre': 'Viewing Anganwadi Centre:',
    'nav.backToDashboard': 'Return to Dashboard',

    // Common Buttons & Actions
    'action.recordStock': 'Record Stock Received',
    'action.logDistribution': 'Log Daily Distribution',
    'action.guidelines': 'Logging Guidelines',
    'action.parentGuide': 'Parent Guidelines & FAQs',
    'action.exportCSV': 'Export Master CSV',
    'action.exportIndent': 'Export Supply Indent',
    'action.dispatchStock': 'Dispatch Stock',
    'action.simulateSMS': 'Simulate Delivery SMS Alert',
    'action.simulateSuspicious': 'Simulate Suspicious Edit',
    'action.investigate': 'Investigate',
    'action.dismiss': 'Dismiss',
    'action.cancel': 'Cancel',
    'action.submit': 'Submit',
    'action.confirm': 'Confirm',
    'action.search': 'Search...',
    'action.all': 'All',
    'action.close': 'Close',

    // KPIs & Metrics
    'kpi.childrenEnrolled': 'Enrolled Children',
    'kpi.availableStock': 'Available Grain Stock',
    'kpi.totalReceived': 'Total Stock Received',
    'kpi.totalDistributed': 'Total Distributed',
    'kpi.mealsToday': "Today's Feeding",
    'kpi.stockAlerts': 'Stock Alerts',
    'kpi.operationalCentres': 'Operational Centres',
    'kpi.activeCentres': 'Active Centres',
    'kpi.beneficiaries': 'Beneficiaries',
    'kpi.inPantry': 'in pantry',

    // Parent Portal
    'parent.banner.tag': 'Public Transparency Portal • जन पोषण पारदर्शिता',
    'parent.banner.title': 'Anganwadi Child Food & Nutrition Tracker',
    'parent.banner.desc': 'Parents can freely inspect food supplies received, daily meals cooked, and current pantry stock at their local Anganwadi centre.',
    'parent.todaysMenu': "Today's Nutrition Menu",
    'parent.recentMeals': 'Recent Supplementary Meals Served',
    'parent.pantryStock': 'Current Food Grain Stocks in Storage',
    'parent.lastUpdated': 'Last updated live from centre records',
    'parent.mealPrepared': 'Meal Prepared & Served',
    'parent.mealPending': 'Awaiting Meal Preparation',
    'parent.childrenServed': 'Children Served',
    'parent.quantityUsed': 'Quantity Used',
    'parent.supervisor': 'Supervisor',
    'parent.helpdesk': 'Help Desk',
    'child.tracker.title': "Child's Weekly Nutrition & Growth Tracker",
    'child.tracker.subtitle': 'Track your child’s daily calorie, protein intake, and physical growth against WHO & ICDS standards.',
    'child.tab.nutrition': 'Weekly Nutritional Intake (Calories & Protein)',
    'child.tab.growth': 'Growth Trajectory (Weight & Height vs WHO)',
    'child.calories': 'Calories (kcal)',
    'child.protein': 'Protein (g)',
    'child.target': 'ICDS Target',
    'child.morningSnack': 'Morning Snack',
    'child.hotLunch': 'Hot Cooked Lunch',
    'child.homeSupplement': 'Home Food Intake',
    'child.dailyTargetKcal': '500 kcal/day Target',
    'child.dailyTargetProtein': '12g/day Target',
    'child.weight': 'Weight (kg)',
    'child.height': 'Height (cm)',
    'child.whoMedian': 'WHO Median Standard',
    'child.whoZone': 'WHO Growth Category',
    'child.normalGreen': 'Normal Growth (Green Zone)',
    'child.statusAdvice': 'Child is receiving optimal micronutrients and calories under the PM POSHAN schedule.',
    'child.alert.systemTitle': 'Automated WHO Growth Deviation Alert System',
    'child.alert.systemDesc': 'Real-time anthropometric monitoring that automatically notifies parents when weight-for-age or height-for-age drops below WHO Z-score thresholds (-2 SD / -3 SD).',
    'child.alert.simulateBtn': 'Log Measurement / Test WHO Alert',
    'child.alert.DoubleTHR': 'Request Double THR Ration',
    'child.alert.bookVisit': 'Book Worker / ANM Home Visit',

    // SMS Notifications
    'sms.title': 'Automated Parent SMS Delivery Notifications',
    'sms.gateway': 'mKisan / Poshan SMS Gateway',
    'sms.broadcast': 'Live Automated Broadcast',
    'sms.desc': 'Parents of enrolled children automatically receive official SMS alerts on their mobile phones the moment new food grain consignments are digitally logged at the Anganwadi centre.',
    'sms.recipients': 'Registered Parents Notified',
    'sms.deliveryRate': '100% Delivery Rate',
    'sms.mobileScreen': 'Simulated Parent Mobile Screen:',
    'sms.logTitle': 'Beneficiary Parent Broadcast Log',
    'sms.notice': 'Automated Parent Delivery SMS: Every recorded consignment triggers an official SMS broadcast to registered beneficiary mothers via the Poshan Gateway.',

    // Meal Types & Commodities
    'meal.morningSnack': 'Morning Snack',
    'meal.hotCookedMeal': 'Hot Cooked Meal (Lunch)',
    'meal.eveningSnack': 'Evening Snack',
    'meal.takeHomeRation': 'Take Home Ration (THR)',
    'food.rice': 'Fortified Rice',
    'food.dal': 'Arhar / Toor Dal',
    'food.oil': 'Fortified Soybean Oil',
    'food.balbhog': 'Nutritious Balbhog / Energy Mix',
    'food.eggs': 'Farm Fresh Eggs',

    // Statuses
    'status.active': 'Active',
    'status.inactive': 'Inactive',
    'status.delivered': 'DELIVERED',
    'status.sent': 'SENT',
    'status.pending': 'Pending',
    'status.lowStock': 'Low Stock',
    'status.critical': 'Critical Shortage',
    'status.depleted': 'Depleted'
  },
  hi: {
    // Brand & Header
    'portal.title': 'स्मार्ट आंगनवाड़ी खाद्य वितरण प्रणाली',
    'portal.subtitle': 'भारत सरकार / राज्य पोषण पोर्टल',
    'portal.scheme': 'आईसीडीएस • पोषण अभियान',
    'portal.footer.title': 'स्मार्ट आंगनवाड़ी खाद्य वितरण एवं पारदर्शी निगरानी प्रणाली',
    'portal.footer.subtitle': 'एकीकृत बाल विकास सेवाएं (ICDS) • पीएम पोषण राष्ट्रीय जन कल्याण पहल',
    'portal.footer.verified': 'क्लाउड फायरस्टोर द्वारा सत्यापित',
    'portal.footer.rbac': 'भूमिका आधारित सुरक्षा नियंत्रण',
    'portal.footer.antidiversion': 'अन्न सुरक्षा एवं डायवर्जन-रोधी प्रोटोकॉल सक्रिय',

    // Roles
    'role.admin': 'राज्य प्रशासक',
    'role.teacher': 'आंगनवाड़ी कार्यकर्ती / सेविका',
    'role.parent': 'अभिभावक एवं ग्राम समिति',
    'role.officer': 'बाल विकास परियोजना अधिकारी',
    'role.currentPersona': 'सक्रिय भूमिका:',
    'role.switchRole': 'भूमिका बदलें',
    'role.selectRole': 'भूमिका आधारित दृश्य',

    // Navigation & General Actions
    'nav.helpCenter': 'मार्गदर्शिका एवं सहायता केंद्र',
    'nav.signIn': 'लॉग इन करें',
    'nav.signOut': 'लॉग आउट',
    'nav.google': 'गूगल',
    'nav.refresh': 'डेटा रीफ्रेश',
    'nav.selectCentre': 'आंगनवाड़ी केंद्र चुनें',
    'nav.viewingCentre': 'चयनित आंगनवाड़ी केंद्र:',
    'nav.backToDashboard': 'डैशबोर्ड पर वापस जाएं',

    // Common Buttons & Actions
    'action.recordStock': 'खाद्य सामग्री आवक दर्ज करें',
    'action.logDistribution': 'दैनिक भोजन वितरण दर्ज करें',
    'action.guidelines': 'भोजन लॉगिंग नियम व मार्गदर्शिका',
    'action.parentGuide': 'अभिभावक मार्गदर्शिका एवं प्रश्नोत्तर',
    'action.exportCSV': 'मास्टर रिपोर्ट CSV डाउनलोड करें',
    'action.exportIndent': 'आपूर्ति मांग पत्र (Indent) डाउनलोड करें',
    'action.dispatchStock': 'अनाज आवंटित करें',
    'action.simulateSMS': 'डिलीवरी SMS अलर्ट सिमुलेट करें',
    'action.simulateSuspicious': 'संदिग्ध प्रविष्टि अलर्ट टेस्ट करें',
    'action.investigate': 'जांच करें',
    'action.dismiss': 'हटाएं',
    'action.cancel': 'रद्द करें',
    'action.submit': 'प्रस्तुत करें',
    'action.confirm': 'पुष्टि करें',
    'action.search': 'खोजें...',
    'action.all': 'सभी',
    'action.close': 'बंद करें',

    // KPIs & Metrics
    'kpi.childrenEnrolled': 'कुल पंजीकृत बच्चे',
    'kpi.availableStock': 'उपलब्ध अनाज भंडार',
    'kpi.totalReceived': 'प्राप्त कुल राशन',
    'kpi.totalDistributed': 'कुल वितरित आहार',
    'kpi.mealsToday': 'आज का पोषाहार वितरण',
    'kpi.stockAlerts': 'अनाज कमी चेतावनियां',
    'kpi.operationalCentres': 'सक्रिय पोषण केंद्र',
    'kpi.activeCentres': 'सक्रिय केंद्र',
    'kpi.beneficiaries': 'लाभार्थी बच्चे',
    'kpi.inPantry': 'भंडार में उपलब्ध',

    // Parent Portal
    'parent.banner.tag': 'जन पोषण पारदर्शिता पोर्टल • Public Transparency',
    'parent.banner.title': 'आंगनवाड़ी बाल पोषण एवं आहार ट्रैकर',
    'parent.banner.desc': 'अभिभावक अपने मोबाइल पर देख सकते हैं कि आज केंद्र में बच्चों के लिए क्या बना, कितना अनाज आया और भंडार में कितना राशन शेष है।',
    'parent.todaysMenu': 'आज का पोषण मेनू • Today Menu',
    'parent.recentMeals': 'हाल ही में परोसा गया पूरक पोषाहार',
    'parent.pantryStock': 'आंगनवाड़ी भंडार में उपलब्ध राशन की स्थिति',
    'parent.lastUpdated': 'केंद्र के डिजिटल रजिस्टर से तुरंत अपडेट',
    'parent.mealPrepared': 'भोजन तैयार और बच्चों को परोसा गया',
    'parent.mealPending': 'भोजन तैयार होने की प्रतीक्षा है',
    'parent.childrenServed': 'भोजन प्राप्त बच्चे',
    'parent.quantityUsed': 'प्रयुक्त राशन मात्रा',
    'parent.supervisor': 'पर्यवेक्षिका',
    'parent.helpdesk': 'हेल्प डेस्क फोन',
    'child.tracker.title': 'बच्चे का साप्ताहिक पोषण एवं शारीरिक विकास ट्रैकर',
    'child.tracker.subtitle': 'WHO एवं ICDS मानकों के अनुसार अपने बच्चे की दैनिक कैलोरी, प्रोटीन और वजन-लंबाई की वृद्धि देखें।',
    'child.tab.nutrition': 'साप्ताहिक पोषण सेवन (कैलोरी व प्रोटीन)',
    'child.tab.growth': 'शारीरिक विकास दर (वजन एवं लंबाई - WHO मानक)',
    'child.calories': 'कैलोरी (kcal)',
    'child.protein': 'प्रोटीन (ग्राम)',
    'child.target': 'ICDS दैनिक लक्ष्य',
    'child.morningSnack': 'प्रातःकालीन नाश्ता',
    'child.hotLunch': 'गर्म पका दोपहर का भोजन',
    'child.homeSupplement': 'घर का अतिरिक्त आहार',
    'child.dailyTargetKcal': '500 kcal/दैनिक लक्ष्य',
    'child.dailyTargetProtein': '12 ग्राम/दैनिक लक्ष्य',
    'child.weight': 'वजन (किग्रा)',
    'child.height': 'लंबाई (सेमी)',
    'child.whoMedian': 'WHO सामान्य विकास मानक',
    'child.whoZone': 'WHO पोषण श्रेणी',
    'child.normalGreen': 'सामान्य / स्वस्थ वृद्धि (ग्रीन जोन)',
    'child.statusAdvice': 'बच्चा पीएम पोषण योजना के तहत निर्धारित मानक के अनुसार पूर्ण पोषण प्राप्त कर रहा है।',

    // SMS Notifications
    'sms.title': 'अभिभावकों को स्वचालित राशन डिलीवरी SMS अलर्ट',
    'sms.gateway': 'एम-किसान / पोषण SMS गेटवे',
    'sms.broadcast': 'सजीव स्वचालित प्रसारण',
    'sms.desc': 'जैसे ही आंगनवाड़ी केंद्र में डिपो से नया राशन प्राप्त होता है, पंजीकृत माताओं के मोबाइल पर तत्काल आधिकारिक SMS संदेश पहुंच जाता है।',
    'sms.recipients': 'अभिभावकों को सफलतापूर्वक प्रेषित',
    'sms.deliveryRate': '100% डिलीवरी दर',
    'sms.mobileScreen': 'माता-पिता के मोबाइल पर प्रदर्शित SMS:',
    'sms.logTitle': 'ग्राम लाभार्थी अभिभावक प्रसारण लॉग',
    'sms.notice': 'स्वचालित SMS अलर्ट: नया राशन दर्ज करते ही गाँव की सभी पंजीकृत माताओं को मोबाइल पर SMS स्वतः भेजा जाता है।',

    // Meal Types & Commodities
    'meal.morningSnack': 'प्रातःकालीन नाश्ता (फल/चना/अंडा)',
    'meal.hotCookedMeal': 'दोपहर का गर्म ताजा भोजन (दाल-भात/खिचड़ी)',
    'meal.eveningSnack': 'सायंकालीन नाश्ता',
    'meal.takeHomeRation': 'टेक होम राशन (बालभोग पैकेट)',
    'food.rice': 'फोर्टिफाइड चावल (चावल)',
    'food.dal': 'अरहर / तूर दाल',
    'food.oil': 'फोर्टिफाइड सोयाबीन तेल',
    'food.balbhog': 'ऊर्जावर्धक बालभोग प्री-मिक्स',
    'food.eggs': 'उबले ताजे अंडे',

    // Statuses
    'status.active': 'सक्रिय',
    'status.inactive': 'निष्क्रिय',
    'status.delivered': 'सफलतापूर्वक प्राप्त (DELIVERED)',
    'status.sent': 'भेजा गया (SENT)',
    'status.pending': 'लंबित',
    'status.lowStock': 'कम स्टॉक',
    'status.critical': 'अति-गंभीर कमी',
    'status.depleted': 'समाप्त (0 शेष)'
  },
  mr: {
    // Brand & Header
    'portal.title': 'स्मार्ट अंगणवाडी अन्न वितरण प्रणाली',
    'portal.subtitle': 'महाराष्ट्र शासन / एकात्मिक बाल विकास सेवा',
    'portal.scheme': 'ICDS • पोषण अभियान',
    'portal.footer.title': 'स्मार्ट अंगणवाडी अन्न वितरण आणि पारदर्शक देखरेख प्रणाली',
    'portal.footer.subtitle': 'एकात्मिक बाल विकास सेवा योजना (ICDS) • पीएम पोषण राष्ट्रीय उपक्रम',
    'portal.footer.verified': 'क्लाउड फायरस्टोअर द्वारे सत्यापित',
    'portal.footer.rbac': 'भूमिका आधारित सुरक्षा नियंत्रण',
    'portal.footer.antidiversion': 'अन्न अपहार प्रतिबंधक यंत्रणा सक्रिय',

    // Roles
    'role.admin': 'राज्य प्रशासक',
    'role.teacher': 'अंगणवाडी सेविका / मदतनीस',
    'role.parent': 'पालक आणि ग्राम पोषण समिती',
    'role.officer': 'बाल विकास प्रकल्प अधिकारी (CDPO)',
    'role.currentPersona': 'सध्याची भूमिका:',
    'role.switchRole': 'भूमिका बदला',
    'role.selectRole': 'भूमिका आधारित दृश्य',

    // Navigation & General Actions
    'nav.helpCenter': 'मार्गदर्शिका व मदत केंद्र',
    'nav.signIn': 'साइन इन करा',
    'nav.signOut': 'साइन आउट',
    'nav.google': 'गुगल',
    'nav.refresh': 'माहिती रिफ्रेश करा',
    'nav.selectCentre': 'अंगणवाडी केंद्र निवडा',
    'nav.viewingCentre': 'निवडलेले अंगणवाडी केंद्र:',
    'nav.backToDashboard': 'डॅशबोर्डवर परत जा',

    // Common Buttons & Actions
    'action.recordStock': 'धान्य आवक नोंदवा',
    'action.logDistribution': 'दैनिक आहार वितरण नोंदवा',
    'action.guidelines': 'नोंदणी मार्गदर्शिका व नियम',
    'action.parentGuide': 'पालक मार्गदर्शिका व प्रश्नोत्तरे',
    'action.exportCSV': 'मास्टर रिपोर्ट CSV डाउनलोड करा',
    'action.exportIndent': 'पुरवठा मागणी पत्र (Indent) डाउनलोड',
    'action.dispatchStock': 'धान्य वाटप करा',
    'action.simulateSMS': 'डिलिव्हरी SMS अलर्ट तपासा',
    'action.simulateSuspicious': 'संशयास्पद नोंद अलर्ट चाचणी',
    'action.investigate': 'तपासा',
    'action.dismiss': 'काढून टाका',
    'action.cancel': 'रद्द करा',
    'action.submit': 'सादर करा',
    'action.confirm': 'खात्री करा',
    'action.search': 'शोधा...',
    'action.all': 'सर्व',
    'action.close': 'बंद करा',

    // KPIs & Metrics
    'kpi.childrenEnrolled': 'नोंदणीकृत मुले',
    'kpi.availableStock': 'उपलब्ध धान्य साठा',
    'kpi.totalReceived': 'एकूण मिळालेला साठा',
    'kpi.totalDistributed': 'एकूण वितरित आहार',
    'kpi.mealsToday': 'आजचा आहार वाटप',
    'kpi.stockAlerts': 'साठा टंचाई सूचना',
    'kpi.operationalCentres': 'कार्यरत अंगणवाडी केंद्रे',
    'kpi.activeCentres': 'सक्रिय केंद्रे',
    'kpi.beneficiaries': 'लाभार्थी मुले',
    'kpi.inPantry': 'गोदामात शिल्लक',

    // Parent Portal
    'parent.banner.tag': 'सार्वजनिक पोषण पारदर्शकता • Public Transparency',
    'parent.banner.title': 'अंगणवाडी बाल पोषण व आहार ट्रॅकर',
    'parent.banner.desc': 'पालक त्यांच्या मोबाईलवर पाहू शकतात की आज केंद्रात मुलांसाठी काय शिजवले, किती धान्य आले आणि गोदामात किती साठा शिल्लक आहे.',
    'parent.todaysMenu': 'आजचा पोषक आहार मेनू',
    'parent.recentMeals': 'अलीकडे दिलेला पूरक पोषण आहार',
    'parent.pantryStock': 'अंगणवाडी कोठारातील उपलब्ध अन्नधान्य साठा',
    'parent.lastUpdated': 'केंद्राच्या डिजिटल नोंदवहीतून थेट अद्ययावत',
    'parent.mealPrepared': 'गरम ताजा आहार तयार आणि मुलांना दिला गेला',
    'parent.mealPending': 'आहार तयार होण्याची प्रतीक्षा आहे',
    'parent.childrenServed': 'आहार घेतलेली मुले',
    'parent.quantityUsed': 'वापरलेले धान्य प्रमाण',
    'parent.supervisor': 'पर्यवेक्षिका (मुख्यसेविका)',
    'parent.helpdesk': 'मदत कक्ष फोन',

    // SMS Notifications
    'sms.title': 'पालकांसाठी स्वयंचलित अन्नधान्य पोहोच SMS संदेश',
    'sms.gateway': 'पोषण मोबाईल SMS गेटवे',
    'sms.broadcast': 'थेट स्वयंचलित प्रसारण',
    'sms.desc': 'अंगणवाडी केंद्रात शासकीय गोदामातून नवीन धान्य दाखल होताच, गावातील नोंदणीकृत पालकांच्या मोबाईलवर त्वरित SMS जातो.',
    'sms.recipients': 'पालकांना यशस्वीरित्या संदेश पाठवला',
    'sms.deliveryRate': '१००% पोहोच खात्री',
    'sms.mobileScreen': 'पालकांच्या मोबाईलवर दिसणारा SMS:',
    'sms.logTitle': 'गाव लाभार्थी पालक प्रसारण यादी',
    'sms.notice': 'स्वयंचलित SMS सूचना: धान्य आवक नोंदवताच गावातील सर्व नोंदणीकृत मातांच्या मोबाईलवर लगेच SMS पाठवला जातो.',

    // Meal Types & Commodities
    'meal.morningSnack': 'सकाळचा नाश्ता (उकडलेली अंडी / फळे / चणे)',
    'meal.hotCookedMeal': 'दुपारचे ताजे गरम जेवण (खिचडी / वरण-भात)',
    'meal.eveningSnack': 'संध्याकाळचा नाश्ता',
    'meal.takeHomeRation': 'घरपोच आहार (बालभोग / सुकडी पाकीट)',
    'food.rice': 'फोर्टिफाइड तांदूळ (तांदूळ)',
    'food.dal': 'तूर डाळ',
    'food.oil': 'फोर्टिफाइड सोयाबीन तेल',
    'food.balbhog': 'पौष्टिक बालभोग ऊर्जा मिश्रण',
    'food.eggs': 'ताजी उकडलेली अंडी',

    // Statuses
    'status.active': 'सक्रिय',
    'status.inactive': 'बंद / निष्क्रिय',
    'status.delivered': 'यशस्वी पोहोचले (DELIVERED)',
    'status.sent': 'पाठवले (SENT)',
    'status.pending': 'प्रलंबित',
    'status.lowStock': 'कमी साठा',
    'status.critical': 'अति-गंभीर टंचाई',
    'status.depleted': 'साठा संपला (0 शिल्लक)'
  },
  gu: {
    // Brand & Header
    'portal.title': 'સ્માર્ટ આંગણવાડી ખાદ્ય વિતરણ પ્રણાલી',
    'portal.subtitle': 'ગુજરાત સરકાર / આઈસીડીએસ પોષણ પોર્ટલ',
    'portal.scheme': 'ICDS • પોષણ અભિયાન',
    'portal.footer.title': 'સ્માર્ટ આંગણવાડી ખાદ્ય વિતરણ અને પારદર્શક મોનિટરિંગ સિસ્ટમ',
    'portal.footer.subtitle': 'સંકલિત બાળ વિકાસ સેવાઓ (ICDS) • પીએમ પોષણ યોજના',
    'portal.footer.verified': 'ક્લાઉડ ફાયરસ્ટોર દ્વારા પ્રમાણિત',
    'portal.footer.rbac': 'ભૂમિકા આધારિત ઍક્સેસ નિયંત્રણ',
    'portal.footer.antidiversion': 'અન્ન ગેરરીતિ નિવારણ પ્રોટોકોલ સક્રિય',

    // Roles
    'role.admin': 'રાજ્ય સંચાલક (Admin)',
    'role.teacher': 'આંગણવાડી કાર્યકર (બહેન)',
    'role.parent': 'વાલી અને ગામ પોષણ સમિતિ',
    'role.officer': 'બાળ વિકાસ પ્રોજેક્ટ અધિકારી (CDPO)',
    'role.currentPersona': 'વર્તમાન ભૂમિકા:',
    'role.switchRole': 'ભૂમિકા બદલો',
    'role.selectRole': 'ભૂમિકા આધારિત વ્યુ',

    // Navigation & General Actions
    'nav.helpCenter': 'માર્ગદર્શિકા અને સહાય કેન્દ્ર',
    'nav.signIn': 'સાઇન ઇન કરો',
    'nav.signOut': 'સાઇન આઉટ',
    'nav.google': 'ગુગલ',
    'nav.refresh': 'ડેટા તાજો કરો',
    'nav.selectCentre': 'આંગણવાડી કેન્દ્ર પસંદ કરો',
    'nav.viewingCentre': 'પસંદ કરેલ આંગણવાડી કેન્દ્ર:',
    'nav.backToDashboard': 'ડેશબોર્ડ પર પાછા જાઓ',

    // Common Buttons & Actions
    'action.recordStock': 'અનાજ આવક નોંધો',
    'action.logDistribution': 'દૈનિક આહાર વિતરણ નોંધો',
    'action.guidelines': 'લૉગિંગ માર્ગદર્શિકા અને નિયમો',
    'action.parentGuide': 'વાલી માર્ગદર્શિકા અને પ્રશ્નોત્તરી',
    'action.exportCSV': 'માસ્ટર રિપોર્ટ CSV ડાઉનલોડ',
    'action.exportIndent': 'પુરવઠા માંગણી પત્ર (Indent)',
    'action.dispatchStock': 'અનાજ ફાળવો',
    'action.simulateSMS': 'ડિલિવરી SMS ઍલર્ટ ચકાસો',
    'action.simulateSuspicious': 'શંકાસ્પદ નોંધ એલર્ટ ટેસ્ટ',
    'action.investigate': 'તપાસ કરો',
    'action.dismiss': 'દૂર કરો',
    'action.cancel': 'રદ કરો',
    'action.submit': 'સબમિટ કરો',
    'action.confirm': 'ખાતરી કરો',
    'action.search': 'શોધો...',
    'action.all': 'બધા',
    'action.close': 'બંધ કરો',

    // KPIs & Metrics
    'kpi.childrenEnrolled': 'નોંધાયેલા બાળકો',
    'kpi.availableStock': 'ઉપલબ્ધ અનાજ જથ્થો',
    'kpi.totalReceived': 'કુલ મળેલ જથ્થો',
    'kpi.totalDistributed': 'કુલ વિતરિત આહાર',
    'kpi.mealsToday': 'આજનો પોષક આહાર',
    'kpi.stockAlerts': 'અનાજ અછત ચેતવણી',
    'kpi.operationalCentres': 'કાર્યરત કેન્દ્રો',
    'kpi.activeCentres': 'સક્રિય કેન્દ્રો',
    'kpi.beneficiaries': 'લાભાર્થી બાળકો',
    'kpi.inPantry': 'સ્ટોરેજમાં ઉપલબ્ધ',

    // Parent Portal
    'parent.banner.tag': 'જાહેર પોષણ પારદર્શિતા • Public Transparency',
    'parent.banner.title': 'આંગણવાડી બાળ પોષણ અને આહાર ટ્રેકર',
    'parent.banner.desc': 'વાલીઓ તેમના મોબાઇલ પર ચકાસી શકે છે કે આજે કેન્દ્રમાં બાળકો માટે શું રાંધવામાં આવ્યું, કેટલો અનાજ આવ્યો અને કેટલો જથ્થો બાકી છે.',
    'parent.todaysMenu': 'આજનો પૌષ્ટિક આહાર મેનૂ',
    'parent.recentMeals': 'તાજેતરમાં પીરસવામાં આવેલ પૂરક આહાર',
    'parent.pantryStock': 'આંગણવાડી કોઠારમાં ઉપલબ્ધ ખાદ્યપદાર્થો',
    'parent.lastUpdated': 'કેન્દ્રના ડિજિટલ રજિસ્ટરમાંથી તાત્કાલિક અપડેટ',
    'parent.mealPrepared': 'ગરમ તાજો આહાર તૈયાર અને પીરસાયો',
    'parent.mealPending': 'આહાર તૈયાર થવાની રાહ છે',
    'parent.childrenServed': 'આહાર મેળવનાર બાળકો',
    'parent.quantityUsed': 'વપરાયેલ જથ્થો',
    'parent.supervisor': 'સુપરવાઇઝર',
    'parent.helpdesk': 'સહાય ડેસ્ક ફોન',

    // SMS Notifications
    'sms.title': 'વાલીઓ માટે સ્વચાલિત ડિલિવરી SMS ચેતવણી',
    'sms.gateway': 'પોષણ SMS ગેટવે',
    'sms.broadcast': 'લાઇવ સ્વચાલિત પ્રસારણ',
    'sms.desc': 'આંગણવાડી કેન્દ્રમાં સરકારી ડેપોમાંથી નવો અનાજ પહોંચતા જ વાલીઓના મોબાઇલ પર આપોઆપ SMS મોકલવામાં આવે છે.',
    'sms.recipients': 'વાલીઓને સફળતાપૂર્વક મોકલેલ',
    'sms.deliveryRate': '૧૦૦% ડિલિવરી દર',
    'sms.mobileScreen': 'વાલીના ફોન પર દેખાતો SMS:',
    'sms.logTitle': 'ગામ લાભાર્થી વાલી પ્રસારણ યાદી',
    'sms.notice': 'સ્વચાલિત SMS ચેતવણી: અનાજ આવક નોંધાતા જ ગામની તમામ નોંધાયેલ માતાઓને તરત જ SMS જાય છે.',

    // Meal Types & Commodities
    'meal.morningSnack': 'સવારનો નાસ્તો (ફળ / બાફેલા ચણા / ઈંડા)',
    'meal.hotCookedMeal': 'બપોરનું ગરમ તાજું ભોજન (ખીચડી / દાળ-ભાત)',
    'meal.eveningSnack': 'સાંજનો નાસ્તો',
    'meal.takeHomeRation': 'ટેક હોમ રાશન (બાલભોગ પેકેટ)',
    'food.rice': 'ફોર્ટિફાઇડ ચોખા',
    'food.dal': 'તુવેર દાળ',
    'food.oil': 'ફોર્ટિફાઇડ સોયાબીન તેલ',
    'food.balbhog': 'પૌષ્ટિક બાલભોગ ઊર્જા મિશ્રણ',
    'food.eggs': 'તાજા ઈંડા',

    // Statuses
    'status.active': 'સક્રિય',
    'status.inactive': 'નિષ્ક્રિય',
    'status.delivered': 'પહોંચી ગયું (DELIVERED)',
    'status.sent': 'મોકલાયેલ (SENT)',
    'status.pending': 'બાકી',
    'status.lowStock': 'ઓછો સ્ટોક',
    'status.critical': 'ગંભીર અછત',
    'status.depleted': 'સંપૂર્ણ ખાલી (0 બાકી)'
  },
  te: {
    // Brand & Header
    'portal.title': 'స్మార్ట్ అంగన్‌వాడీ ఆహార పంపిణీ వ్యవస్థ',
    'portal.subtitle': 'ప్రభుత్వ పోషణ పర్యవేక్షణ పోర్టల్',
    'portal.scheme': 'ICDS • పోషణ్ అభియాన్',
    'portal.footer.title': 'స్మార్ట్ అంగన్‌వాడీ ఆహార పంపిణీ మరియు పారదర్శక పర్యవేక్షణ వ్యవస్థ',
    'portal.footer.subtitle': 'సమగ్ర బాలల అభివృద్ధి సేవలు (ICDS) • పీఎం పోషణ్ జాతీయ సంక్షేమ పథకం',
    'portal.footer.verified': 'క్లౌడ్ ఫైర్‌స్టోర్ ద్వారా ధృవీకరించబడింది',
    'portal.footer.rbac': 'పాత్ర ఆధారిత భద్రతా నియంత్రణ',
    'portal.footer.antidiversion': 'ఆహార అక్రమ మళ్లింపు నిరోధక వ్యవస్థ క్రియాశీలం',

    // Roles
    'role.admin': 'రాష్ట్ర నిర్వాహకుడు',
    'role.teacher': 'అంగన్‌వాడీ కార్యకర్త / టీచర్',
    'role.parent': 'తల్లిదండ్రులు & గ్రామ కమిటీ',
    'role.officer': 'శిశు సంక్షేమ ప్రాజెక్ట్ అధికారి (CDPO)',
    'role.currentPersona': 'ప్రస్తుత పాత్ర:',
    'role.switchRole': 'పాత్రను మార్చండి',
    'role.selectRole': 'పాత్ర ఆధారిత వీక్షణలు',

    // Navigation & General Actions
    'nav.helpCenter': 'సహాయ కేంద్రం & మార్గదర్శకాలు',
    'nav.signIn': 'సైన్ ఇన్ చేయండి',
    'nav.signOut': 'సైన్ అవుట్',
    'nav.google': 'గూగుల్',
    'nav.refresh': 'డేటాను రిఫ్రెష్ చేయండి',
    'nav.selectCentre': 'అంగన్‌వాడీ కేంద్రాన్ని ఎంచుకోండి',
    'nav.viewingCentre': 'ఎంచుకున్న అంగన్‌వాడీ కేంద్రం:',
    'nav.backToDashboard': 'డ్యాష్‌బోర్డ్‌కు తిరిగి వెళ్లండి',

    // Common Buttons & Actions
    'action.recordStock': 'ధాన్యం రాకను నమోదు చేయండి',
    'action.logDistribution': 'రోజువారీ భోజన పంపిణీ నమోదు',
    'action.guidelines': 'ల్యాగింగ్ మార్గదర్శకాలు',
    'action.parentGuide': 'తల్లిదండ్రుల మార్గదర్శకాలు & తరచుగా అడిగే ప్రశ్నలు',
    'action.exportCSV': 'మాస్టర్ నివేదిక CSV డౌన్‌లోడ్',
    'action.exportIndent': 'సరఫరా డిమాండ్ పత్రం (Indent)',
    'action.dispatchStock': 'స్టాక్ కేటాయించండి',
    'action.simulateSMS': 'డెలివరీ SMS అలర్ట్ పరీక్షించండి',
    'action.simulateSuspicious': 'అనుమానాస్పద నమోదు అలర్ట్ పరీక్ష',
    'action.investigate': 'దర్యాప్తు చేయండి',
    'action.dismiss': 'తొలగించండి',
    'action.cancel': 'రద్దు చేయండి',
    'action.submit': 'సమర్పించండి',
    'action.confirm': 'ధృవీకరించండి',
    'action.search': 'వెతకండి...',
    'action.all': 'అన్నీ',
    'action.close': 'మూసివేయండి',

    // KPIs & Metrics
    'kpi.childrenEnrolled': 'నమోదైన పిల్లలు',
    'kpi.availableStock': 'అందుబాటులో ఉన్న నిల్వలు',
    'kpi.totalReceived': 'మొత్తం స్వీకరించిన ఆహారం',
    'kpi.totalDistributed': 'మొత్తం పంపిణీ చేసిన ఆహారం',
    'kpi.mealsToday': 'ఈరోజు భోజన పంపిణీ',
    'kpi.stockAlerts': 'స్టాక్ కొరత హెచ్చరికలు',
    'kpi.operationalCentres': 'క్రియాశీల కేంద్రాలు',
    'kpi.activeCentres': 'క్రియాశీల కేంద్రాలు',
    'kpi.beneficiaries': 'లబ్ధిదారులు',
    'kpi.inPantry': 'గిడ్డంగిలో నిల్వ',

    // Parent Portal
    'parent.banner.tag': 'ప్రజా పోషణ పారదర్శక పోర్టల్ • Public Transparency',
    'parent.banner.title': 'అంగన్‌వాడీ బాలల పోషకాహార ట్రాకర్',
    'parent.banner.desc': 'ఈరోజు కేంద్రంలో పిల్లలకు ఏం వండారు, ఎంత ఆహారం వచ్చింది మరియు నిల్వ ఎంత ఉందో తల్లిదండ్రులు వారి మొబైల్‌లో నేరుగా చూడవచ్చు.',
    'parent.todaysMenu': 'ఈరోజు పోషకాహార మెనూ',
    'parent.recentMeals': 'ఇటీవల అందించిన పౌష్టికాహారం',
    'parent.pantryStock': 'కేంద్రంలో అందుబాటులో ఉన్న ఆహార నిల్వలు',
    'parent.lastUpdated': 'కేంద్ర రికార్డుల నుండి తక్షణ నవీకరణ',
    'parent.mealPrepared': 'వేడి భోజనం తయారు చేసి పిల్లలకు అందించబడింది',
    'parent.mealPending': 'భోజన తయారీ వేచి ఉంది',
    'parent.childrenServed': 'భోజనం తిన్న పిల్లలు',
    'parent.quantityUsed': 'ఉపయోగించిన ధాన్యం',
    'parent.supervisor': 'సూపర్‌వైజర్',
    'parent.helpdesk': 'సహాయ కేంద్రం ఫోన్',

    // SMS Notifications
    'sms.title': 'తల్లిదండ్రులకు ఆటోమేటిక్ డెలివరీ SMS హెచ్చరికలు',
    'sms.gateway': 'పోషణ్ SMS గేట్‌వే',
    'sms.broadcast': 'ప్రత్యక్ష ఆటోమేటిక్ ప్రసారం',
    'sms.desc': 'అంగన్‌వాడీ కేంద్రానికి కొత్త ఆహార సరుకులు రాగానే నమోదైన తల్లిదండ్రుల మొబైల్స్‌కు తక్షణమే అధికారిక SMS సందేశం చేరుతుంది.',
    'sms.recipients': 'తల్లిదండ్రులకు విజయవంతంగా చేరింది',
    'sms.deliveryRate': '100% చేరిన రేటు',
    'sms.mobileScreen': 'తల్లిదండ్రుల మొబైల్‌లో కనిపించే SMS:',
    'sms.logTitle': 'గ్రామ లబ్ధిదారుల ప్రసార రికార్డు',
    'sms.notice': 'ఆటోమేటిక్ SMS హెచ్చరిక: సరుకులు నమోదు చేయగానే గ్రామంలోని నమోదిత తల్లులందరికీ మొబైల్‌కు వెంటనే SMS పంపబడుతుంది.',

    // Meal Types & Commodities
    'meal.morningSnack': 'ఉదయం అల్పాహారం (పండ్లు / ఉడకబెట్టిన గుడ్లు / శనగలు)',
    'meal.hotCookedMeal': 'మధ్యాహ్న వేడి తాజా భోజనం (కిచిడీ / పప్పు అన్నం)',
    'meal.eveningSnack': 'సాయంత్రం చిరుతిండి',
    'meal.takeHomeRation': 'టేక్ హోమ్ రేషన్ (బాలభోగ్ ప్యాకెట్లు)',
    'food.rice': 'ఫోర్టిఫైడ్ బియ్యం',
    'food.dal': 'కంది పప్పు',
    'food.oil': 'ఫోర్టిఫైడ్ సోయాబీన్ నూనె',
    'food.balbhog': 'బాలభోగ్ పోషక మిశ్రమం',
    'food.eggs': 'తాజా గుడ్లు',

    // Statuses
    'status.active': 'క్రియాశీలం',
    'status.inactive': 'నిష్క్రియం',
    'status.delivered': 'విజయవంతంగా చేరింది (DELIVERED)',
    'status.sent': 'పంపబడింది (SENT)',
    'status.pending': 'వేచి ఉంది',
    'status.lowStock': 'తక్కువ నిల్వ',
    'status.critical': 'తీవ్ర కొరత',
    'status.depleted': 'పూర్తిగా ఖాళీ (0 మిగిలింది)'
  }
};

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, defaultText?: string) => string;
  supportedLanguages: LanguageOption[];
  currentLanguageOption: LanguageOption;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem('applet_selected_language');
      if (saved && (saved === 'en' || saved === 'hi' || saved === 'mr' || saved === 'gu' || saved === 'te')) {
        return saved as SupportedLanguage;
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('applet_selected_language', lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      // ignore
    }
  }, [language]);

  const t = (key: string, defaultText?: string): string => {
    const langDict = TRANSLATIONS[language] || TRANSLATIONS.en;
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English
    if (TRANSLATIONS.en[key]) {
      return TRANSLATIONS.en[key];
    }
    return defaultText || key;
  };

  const currentLanguageOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        supportedLanguages: SUPPORTED_LANGUAGES,
        currentLanguageOption
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
