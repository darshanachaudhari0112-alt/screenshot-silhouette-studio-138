/** English / Marathi text for the menu, footer, home page and need form. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "mr";

/** English text is the key; anything without a Marathi entry stays in English. */
const MR: Record<string, string> = {
  // Menu and footer
  Projects: "प्रकल्प",
  Needs: "गरजा",
  "CSR opportunities": "CSR संधी",
  "How it works": "हे कसे चालते",
  About: "आमच्याविषयी",
  "Success stories": "यशोगाथा",
  FAQ: "नेहमीचे प्रश्न",
  Contact: "संपर्क",
  "Report a concern": "तक्रार नोंदवा",
  "Privacy and terms": "गोपनीयता व अटी",
  "Sign in": "साइन इन",
  "Create account": "खाते तयार करा",
  "My dashboard": "माझे डॅशबोर्ड",
  "Sign out": "साइन आउट",
  Menu: "मेनू",
  Explore: "पहा",
  Help: "मदत",
  "Independent college-project prototype. Not a government portal. No guarantee of CSR eligibility or funding. All organisations, people and figures shown are made-up sample data.":
    "हा स्वतंत्र महाविद्यालयीन प्रकल्पाचा नमुना आहे. हे सरकारी पोर्टल नाही. CSR पात्रता किंवा निधीची कोणतीही हमी नाही. येथील सर्व संस्था, व्यक्ती आणि आकडे काल्पनिक आहेत.",
  // Home
  "Prototype for Jalgaon district": "जळगाव जिल्ह्यासाठी नमुना",
  "Real needs. Trusted partners. Visible impact.": "खऱ्या गरजा. विश्वासू भागीदार. दिसणारा परिणाम.",
  "One place where Jalgaon's communities, NGOs, companies, donors and volunteers turn local problems into tracked projects.":
    "जळगावमधील समाज, स्वयंसेवी संस्था, कंपन्या, देणगीदार आणि स्वयंसेवक स्थानिक प्रश्नांना प्रकल्पात रूपांतरित करण्याचे एक ठिकाण.",
  "I need support": "मला मदत हवी आहे",
  "I want to contribute": "मला योगदान द्यायचे आहे",
  "Find a project": "प्रकल्प शोधा",
  "All sectors": "सर्व क्षेत्रे",
  "All talukas": "सर्व तालुके",
  Search: "शोधा",
  "From need to impact": "गरजेपासून परिणामापर्यंत",
  "Every step is recorded, so anyone can see where a project stands.":
    "प्रत्येक टप्प्याची नोंद होते, त्यामुळे प्रकल्प कुठे आहे हे कोणालाही कळते.",
  "Need raised": "गरज नोंदली",
  Verified: "पडताळणी झाली",
  Project: "प्रकल्प",
  Matched: "भागीदार मिळाला",
  Contribution: "योगदान",
  Impact: "परिणाम",
  "Recently updated projects": "नुकतेच अद्ययावत प्रकल्प",
  "See all projects": "सर्व प्रकल्प पहा",
  "Ways to contribute": "योगदानाचे मार्ग",
  Funds: "निधी",
  "Direct transfers to the implementing partner, recorded with evidence.":
    "अंमलबजावणी संस्थेला थेट हस्तांतरण, पुराव्यासह नोंद.",
  Products: "वस्तू",
  "Computers, furniture, books, pipes, tools and supplies.":
    "संगणक, फर्निचर, पुस्तके, पाईप, अवजारे आणि साहित्य.",
  Services: "सेवा",
  "Engineering, medical, training and professional expertise.":
    "अभियांत्रिकी, वैद्यकीय, प्रशिक्षण आणि व्यावसायिक कौशल्य.",
  Volunteers: "स्वयंसेवक",
  "Time to teach, plant, organise and follow up.": "शिकवणे, झाडे लावणे, आयोजन आणि पाठपुराव्यासाठी वेळ.",
  "What our badges mean": "आमच्या बॅजचा अर्थ",
  "A badge says exactly what was checked and when. It is never a guarantee.":
    "बॅज नेमके काय आणि केव्हा तपासले ते सांगतो. ती हमी नसते.",
  "Verified need": "पडताळलेली गरज",
  "Specified need details were checked by an authorised reviewer on a stated date.":
    "गरजेचा ठराविक तपशील अधिकृत परीक्षकाने नमूद तारखेला तपासला आहे.",
  "Organisation documents reviewed": "संस्थेची कागदपत्रे तपासली",
  "Listed documents were reviewed. Donors must still do their own due diligence.":
    "नमूद कागदपत्रे तपासली आहेत. देणगीदारांनी स्वतःची खात्री करणे आवश्यक आहे.",
  "CSR eligibility evidence pending": "CSR पात्रतेचा पुरावा प्रलंबित",
  "Required evidence is incomplete or not yet reviewed.": "आवश्यक पुरावा अपूर्ण आहे किंवा अजून तपासलेला नाही.",
  "Stay safe": "सुरक्षित रहा",
  "This portal never asks for bank PINs, card details or money. Report anything suspicious.":
    "हे पोर्टल कधीही बँक PIN, कार्ड तपशील किंवा पैसे मागत नाही. संशयास्पद गोष्ट कळवा.",
  // Need form
  "Tell us what is needed": "कशाची गरज आहे ते सांगा",
  "Fields marked * are required.": "* चिन्ह असलेली माहिती आवश्यक आहे.",
  "Short title": "थोडक्यात शीर्षक",
  Category: "वर्ग",
  "Choose one": "एक निवडा",
  Taluka: "तालुका",
  "Village or ward": "गाव किंवा वॉर्ड",
  "Who is affected": "कोणावर परिणाम होतो",
  "How many people": "किती लोक",
  "Describe the problem": "प्रश्नाचे वर्णन करा",
  Urgency: "तातडी",
  Low: "कमी",
  Medium: "मध्यम",
  High: "जास्त",
  "Estimated cost (₹)": "अंदाजे खर्च (₹)",
  "Support needed": "कोणती मदत हवी",
  "Supporting evidence (photo or document)": "पुरावा (फोटो किंवा कागदपत्र)",
  "Demo only: the file name is recorded, the file is not uploaded.":
    "फक्त नमुना: फाईलचे नाव नोंदले जाते, फाईल अपलोड होत नाही.",
  "Contact name (kept private)": "संपर्क व्यक्ती (खाजगी राहील)",
  "Mobile number (kept private)": "मोबाईल क्रमांक (खाजगी राहील)",
  "I agree that these details may be processed to check this need.":
    "ही गरज तपासण्यासाठी या माहितीचा वापर करण्यास माझी संमती आहे.",
  "You may show limited, non-personal project details publicly.":
    "वैयक्तिक नसलेला मर्यादित तपशील सार्वजनिक दाखवण्यास हरकत नाही.",
  "Submit need": "गरज सादर करा",
  "Your need was submitted": "तुमची गरज सादर झाली",
  "Keep this reference number": "हा संदर्भ क्रमांक जपून ठेवा",
  "Track status": "स्थिती पहा",
  "Submit another": "आणखी एक सादर करा",
  "This field is required": "ही माहिती आवश्यक आहे",
  "Enter a number above zero": "शून्यापेक्षा मोठा आकडा लिहा",
  "Enter a 10-digit mobile number": "१० अंकी मोबाईल क्रमांक लिहा",
  "Choose at least one": "किमान एक निवडा",
  "Consent is needed to submit": "सादर करण्यासाठी संमती आवश्यक आहे",
  "Water and sanitation": "पाणी व स्वच्छता",
  "Education and digital inclusion": "शिक्षण व डिजिटल साक्षरता",
  "Healthcare and nutrition": "आरोग्य व पोषण",
  "Agriculture and livelihoods": "शेती व उपजीविका",
  "Women empowerment": "महिला सक्षमीकरण",
  "Youth skills and employment": "युवा कौशल्य व रोजगार",
  Environment: "पर्यावरण",
  School: "शाळा",
  "Village / Gram Panchayat": "गाव / ग्रामपंचायत",
  "Health facility": "आरोग्य केंद्र",
  "Self-help group": "बचत गट",
  "Farmer group": "शेतकरी गट",
  "Community group": "समाज गट",
  "Equipment / materials": "उपकरणे / साहित्य",
  "Technical expertise": "तांत्रिक तज्ज्ञता",
  Jalgaon: "जळगाव",
  Bhusawal: "भुसावळ",
  Chalisgaon: "चाळीसगाव",
  Amalner: "अमळनेर",
  Chopda: "चोपडा",
  Raver: "रावेर",
  Yawal: "यावल",
  Pachora: "पाचोरा",
  Jamner: "जामनेर",
  Erandol: "एरंडोल",
  Parola: "पारोळा",
  Bhadgaon: "भडगाव",
  Dharangaon: "धरणगाव",
  Muktainagar: "मुक्ताईनगर",
  Bodwad: "बोदवड",
};

type LangContextValue = { lang: Lang; setLang: (lang: Lang) => void; t: (text: string) => string };

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      if (localStorage.getItem("jcc-lang") === "mr") setLangState("mr");
    } catch {
      // Storage can be blocked; English is the default.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem("jcc-lang", next);
    } catch {
      // Not remembered; the switch still applies now.
    }
  };

  const t = (text: string) => (lang === "mr" ? (MR[text] ?? text) : text);

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const context = useContext(LangContext);
  if (!context) throw new Error("useLang must be used inside LangProvider");
  return context;
}
