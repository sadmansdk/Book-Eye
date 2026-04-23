/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Mail,
  User,
  Heart,
  Book,
  Sparkles,
  Search,
  ArrowRight,
  TrendingUp,
  Brain,
  Library,
  LogOut,
  ShieldCheck,
  Table as TableIcon
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { saveLead, getLeads, signInWithGoogle, auth } from './lib/firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';

// --- Types ---

type QuestionType = 'slider' | 'options' | 'multi-options';

interface BookRecommendation {
  title: string;
  author: string;
  whyItMatches: string;
  vibe: string;
}

interface AnalysisResult {
  score: number;
  archetype: string;
  summary: string;
  recommendations: BookRecommendation[];
}

interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options?: string[];
  labels?: { left: string; right: string };
  min?: number;
  max?: number;
}

interface UserInfo {
  name: string;
  email: string;
  country: string;
  profession: string;
  language: string;
}

// --- Gemini Initialization ---
const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

// --- Constants ---

const GENRE_OPTIONS = [
  "Fiction", "Non-Fiction", "Science & Technology", "Psychology",
  "Business & Entrepreneurship", "Self-Help & Productivity", "Philosophy",
  "History", "Biography & Memoirs", "Fantasy & Adventure",
  "Mystery & Thriller", "Romance", "Poetry", "Spirituality"
];

const QUESTIONS: Question[] = [
  {
    id: 'frequency',
    text: "Your weekly reading rhythm?",
    type: 'slider',
    min: 0,
    max: 7,
    labels: { left: "Occasional", right: "Dedicated" }
  },
  {
    id: 'genre',
    text: "Which archives pull you in?",
    type: 'multi-options',
    options: GENRE_OPTIONS
  },
  {
    id: 'focus',
    text: "Soul-stirring story or stark facts?",
    type: 'slider',
    labels: { left: "Lyrical Prose", right: "Cold Truth" }
  },
  {
    id: 'mood',
    text: "Your sanctuary atmosphere?",
    type: 'slider',
    labels: { left: "Breezy", right: "Hermetic Depth" }
  },
  {
    id: 'style',
    text: "How do you digest wisdom?",
    type: 'options',
    options: ['Visually', 'Analytically', 'Narratively', 'Hands-on']
  }
];

const BG_IMAGES = [
  "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&q=80&w=2000",
  "https://w0.peakpx.com/wallpaper/362/759/HD-wallpaper-white-book-page-on-gray-textile.jpg",
  "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&q=80&w=2000"
];

const INFO_STEPS: { field: keyof UserInfo; label: string; placeholder: string }[] = [
  { field: 'name', label: 'Name', placeholder: 'Your Name' },
  { field: 'email', label: 'Email', placeholder: 'Your Email' },
  { field: 'country', label: 'Country', placeholder: 'Your Country' },
  { field: 'profession', label: 'Profession', placeholder: 'Your Profession' },
  { field: 'language', label: 'Language', placeholder: 'Your Language' }
];

// --- Components ---

const Logo = ({ className = "" }: { className?: string }) => (
  <div className={`relative w-12 h-10 ${className}`}>
    <svg viewBox="0 0 100 80" className="w-full h-full drop-shadow-sm">
      {/* Green Standing Book */}
      <rect x="5" y="10" width="20" height="60" rx="2" fill="#43A047" />
      <rect x="8" y="10" width="14" height="60" fill="#2E7D32" opacity="0.3" />
      <rect x="5" y="12" width="20" height="2" fill="#ffffff" opacity="0.2" />
      <rect x="5" y="66" width="20" height="2" fill="#ffffff" opacity="0.2" />
      
      {/* Orange Leaning Book */}
      <g transform="rotate(-20 50 40) translate(15, -5)">
        <rect x="35" y="10" width="22" height="60" rx="2" fill="#FB8C00" />
        <rect x="38" y="10" width="16" height="60" fill="#E65100" opacity="0.3" />
        <rect x="35" y="12" width="22" height="2" fill="#ffffff" opacity="0.2" />
        <rect x="35" y="66" width="22" height="2" fill="#ffffff" opacity="0.2" />
      </g>
      
      {/* Red Lying Book */}
      <rect x="30" y="55" width="60" height="18" rx="3" fill="#D32F2F" />
      <rect x="30" y="58" width="60" height="12" fill="#C62828" opacity="0.4" />
      <rect x="33" y="61" width="54" height="6" rx="1" fill="#ffffff" />
      <path d="M30 65 L90 65" stroke="#B71C1C" strokeWidth="0.5" opacity="0.5" />
    </svg>
  </div>
);

const BackgroundCarousel = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % BG_IMAGES.length);
    }, 12000); // Slower interval
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={BG_IMAGES[index]}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 4 }} // Slower transition (4s)
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('${BG_IMAGES[index]}')` }}
        >
          <div className="absolute inset-0 bg-book-bg-dark/60" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const AnimatedHeroText = ({ text }: { text: string }) => {
  const words = text.split(" ");
  return (
    <span className="inline-block">
      {words.map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, filter: "blur(10px)", y: 10 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          transition={{ duration: 1, delay: i * 0.2, ease: "easeOut" }}
          className="inline-block mr-[0.3em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

export default function App() {
  const [step, setStep] = useState<'hero' | 'info' | 'survey' | 'newsletter' | 'analyzing' | 'results' | 'admin' | 'login'>('hero');
  const [currentInfoIndex, setCurrentInfoIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userInfo, setUserInfo] = useState<UserInfo>({
    name: '', email: '', country: '', profession: '', language: ''
  });
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [wantsNewsletter, setWantsNewsletter] = useState<boolean | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      
      // Hidden /admin route logic
      if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
        if (!firebaseUser) {
          setStep('login');
        } else if (firebaseUser.email === 'sadmansdk@gmail.com') {
          fetchLeads();
          setStep('admin');
        }
      }
    });
    
    return () => unsubscribe();
  }, []);

  const isAdmin = user?.email === 'sadmansdk@gmail.com';

  const downloadLeadsCSV = () => {
    if (leads.length === 0) return;
    
    const headers = ["Date", "Name", "Email", "Country", "Profession", "Language", "Newsletter"];
    const rows = leads.map(lead => [
      lead.createdAt?.toDate?.()?.toLocaleDateString() || lead.createdAt?.toLocaleDateString() || "",
      lead.name,
      lead.email,
      lead.country,
      lead.profession,
      lead.language,
      lead.wantsNewsletter ? "Yes" : "No"
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `book_eye_leads_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAdminAuth = async () => {
    try {
      const u = await signInWithGoogle();
      if (u.email === 'sadmansdk@gmail.com') {
        fetchLeads();
        setStep('admin');
      } else {
        alert("Access Denied: Only sadmansdk@gmail.com can access the dashboard.");
        await signOut(auth);
      }
    } catch (err) {
      console.error("Auth failed", err);
    }
  };

  const fetchLeads = async () => {
    setIsLoadingLeads(true);
    try {
      const data = await getLeads();
      setLeads(data);
    } catch (err) {
      console.error("Failed to fetch leads", err);
    } finally {
      setIsLoadingLeads(false);
    }
  };

  const validateEmail = (email: string) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handleStart = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep('info');
  };

  const updateUserInfo = (field: keyof UserInfo, value: string) => {
    setError("");
    setUserInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleNextInfo = () => {
    const currentField = INFO_STEPS[currentInfoIndex].field;
    const val = userInfo[currentField];

    if (!val) {
      setError(`Please provide your ${INFO_STEPS[currentInfoIndex].label}`);
      return;
    }

    if (currentField === 'email' && !validateEmail(val)) {
      setError("Please enter a valid email address");
      return;
    }

    if (currentInfoIndex < INFO_STEPS.length - 1) {
      setCurrentInfoIndex(prev => prev + 1);
    } else {
      setStep('survey');
    }
  };

  const handleAnswer = (questionId: string, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const toggleMultiOption = (questionId: string, option: string) => {
    const current = (answers[questionId] as string[]) || [];
    if (current.includes(option)) {
      setAnswers(prev => ({ ...prev, [questionId]: current.filter(o => o !== option) }));
    } else {
      setAnswers(prev => ({ ...prev, [questionId]: [...current, option] }));
    }
  };

  const nextSurveyStep = () => {
    if (currentQuestionIndex < QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setStep('newsletter');
    }
  };

  const performAIAnalysis = async (newsletterPref: boolean) => {
    setWantsNewsletter(newsletterPref);
    setStep('analyzing');
    
    // Save to Firebase concurrently
    saveLead({
      ...userInfo,
      wantsNewsletter: newsletterPref
    }).catch(err => console.error("Firebase save failed:", err));

    const surveyPrompt = `
      Analyze this reader's profile and survey answers to provide a "Reader Behavior Score" (1-100), 
      a "Literary Archetype" name (creative and thematic), a brief 2-sentence summary of their reading persona, 
      and 7 highly relevant book recommendations.

      Reader Profile:
      - Name: ${userInfo.name}
      - Profession: ${userInfo.profession}
      - Country: ${userInfo.country}
      - Language: ${userInfo.language}

      Survey Answers (questions and choices):
      ${JSON.stringify(answers, null, 2)}
      
      Note: For the genre section, the user selected these: ${answers['genre']?.join(', ')}.
    `;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: surveyPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER, description: "Reader Behavior Score from 1 to 100" },
              archetype: { type: Type.STRING, description: "A creative name for their reading persona" },
              summary: { type: Type.STRING, description: "A few sentences describing their behavior" },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    author: { type: Type.STRING },
                    whyItMatches: { type: Type.STRING, description: "One sentence why it fits them" },
                    vibe: { type: Type.STRING, description: "A short vibe (e.g. 'Thought-Provoking', 'Immersive Fantasy')" }
                  },
                  required: ["title", "author", "whyItMatches", "vibe"]
                }
              }
            },
            required: ["score", "archetype", "summary", "recommendations"]
          }
        }
      });

      const result = JSON.parse(response.text);
      setAnalysis(result);
      setStep('results');
    } catch (err) {
      console.error("AI Analysis failed:", err);
      setError("The archives are momentarily misty. Please try completing your profile again.");
      setStep('survey');
    }
  };

  const currentQuestion = QUESTIONS[currentQuestionIndex];

  return (
    <div className="min-h-screen font-sans relative flex flex-col transition-colors duration-700">
      <BackgroundCarousel />
      
      {/* Navigation */}
      <nav className="relative z-50 flex justify-between items-center px-6 md:px-12 py-6 max-w-7xl mx-auto w-full">
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => {
              setStep('hero');
              setCurrentInfoIndex(0);
              setCurrentQuestionIndex(0);
            }}
          >
            <Logo className="group-hover:scale-110 transition-transform" />
            <span className="font-serif text-xl md:text-2xl font-bold tracking-tight text-white drop-shadow-md">
              BOOK EYE
            </span>
          </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow relative z-20 flex flex-col items-center justify-center py-4 px-6 overflow-hidden">
        <AnimatePresence mode="wait">
          
          {/* HERO STEP */}
          {step === 'hero' && (
            <motion.section
              key="hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center max-w-4xl py-8"
            >
              <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold mb-6 text-white leading-tight drop-shadow-xl">
                Archives that <br />
                <span className="text-white italic font-serif">
                  <AnimatedHeroText text="listen to your soul." />
                </span>
              </h1>
              
              <p className="text-base md:text-lg text-white/50 mb-8 max-w-xl mx-auto font-medium leading-relaxed drop-shadow">
                We trace the patterns of your subconscious curiosities to unearth literature 
                you never knew you were destined to read.
              </p>
              
              <button 
                onClick={handleStart}
                className="px-10 py-5 brand-gradient text-white rounded-2xl font-bold text-lg shadow-2xl hover:translate-y-[-2px] transition-all"
              >
                Assemble Profile
              </button>
            </motion.section>
          )}

          {/* SHARED BOOKLET CONTAINER FOR INFO & SURVEY */}
          {(step === 'info' || step === 'survey') && (
            <motion.section
              key={step + (step === 'info' ? currentInfoIndex : currentQuestionIndex)}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="w-full max-w-5xl py-4 perspective-1000"
            >
              <div className="booklet-card book-texture-bg flex flex-col md:flex-row min-h-[460px] text-book-ink">
                <div className="page-spine" />
                
                {/* Left Side: Context & Quotes */}
                <div className="w-full md:w-1/3 p-10 md:p-14 border-r border-stone-800/10 flex flex-col justify-between relative z-10">
                   <div>
                    <div className="flex items-center gap-3 text-book-green-primary mb-6">
                      <Logo className="scale-75 origin-left" />
                      <span className="text-[11px] font-bold uppercase tracking-[0.3em]">Archivist</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold mb-6">
                      {step === 'info' ? 'Entry' : `Chapter ${currentQuestionIndex + 1}`}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed italic font-serif">
                       {step === 'info' 
                        ? `"Name, Location, Profession. Tell me who seeks these archives."`
                        : `"Our choices define the stories we tell."`
                       }
                    </p>
                   </div>
                   
                   <div className="mt-8">
                     <div className="text-[9px] font-bold text-stone-400 mb-3 uppercase tracking-widest">
                        Status Card
                     </div>
                     <div className="h-1.5 w-full bg-stone-200/50 rounded-full overflow-hidden">
                       <motion.div 
                        initial={{ width: 0 }}
                        animate={{ 
                          width: step === 'info' 
                            ? `${((currentInfoIndex + 1) / INFO_STEPS.length) * 100}%`
                            : `${((currentQuestionIndex + 1) / QUESTIONS.length) * 100}%`
                        }}
                        className="h-full bg-book-green-primary" 
                       />
                     </div>
                   </div>
                </div>

                {/* Right Side: Interaction */}
                <div className="w-full md:w-2/3 p-10 md:p-14 flex flex-col justify-center relative z-10 overflow-y-auto">
                  <h4 className="text-xl font-bold mb-8 leading-snug">
                    {step === 'info' 
                      ? INFO_STEPS[currentInfoIndex].label
                      : currentQuestion.text
                    }
                  </h4>

                  {step === 'info' && (
                    <div className="space-y-6 max-w-md">
                      <div className="white-field overflow-hidden">
                        <input 
                           type={INFO_STEPS[currentInfoIndex].field === 'email' ? 'email' : 'text'}
                           placeholder={INFO_STEPS[currentInfoIndex].placeholder}
                           className="input-field"
                           value={userInfo[INFO_STEPS[currentInfoIndex].field]}
                           onChange={(e) => updateUserInfo(INFO_STEPS[currentInfoIndex].field, e.target.value)}
                           onKeyDown={(e) => e.key === 'Enter' && handleNextInfo()}
                           autoFocus
                        />
                      </div>
                      {error && (
                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 font-bold italic">{error}</motion.p>
                      )}
                    </div>
                  )}

                  {step === 'survey' && currentQuestion.type === 'slider' && (
                    <div className="space-y-12 max-w-md">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[10px] font-bold text-stone-400 uppercase">{currentQuestion.labels?.left}</span>
                        <div className="w-14 h-14 rounded-xl bg-white shadow-xl border border-stone-100 flex items-center justify-center text-book-green-deep text-2xl font-black">
                          {answers[currentQuestion.id] ?? 4}
                        </div>
                        <span className="text-[10px] font-bold text-stone-400 uppercase">{currentQuestion.labels?.right}</span>
                      </div>
                      <input 
                        type="range"
                        min={currentQuestion.min ?? 0}
                        max={currentQuestion.max ?? 100}
                        className="w-full h-2 bg-stone-200/50 rounded-full appearance-none cursor-pointer accent-book-green-primary"
                        onChange={(e) => handleAnswer(currentQuestion.id, parseInt(e.target.value))}
                        value={answers[currentQuestion.id] ?? 4}
                      />
                    </div>
                  )}

                  {step === 'survey' && (currentQuestion.type === 'options' || currentQuestion.type === 'multi-options') && (
                    <div className={`grid gap-3 ${currentQuestion.type === 'multi-options' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'flex flex-col max-w-md'}`}>
                      {currentQuestion.options?.map((option) => {
                        const isSelected = currentQuestion.type === 'multi-options' 
                          ? (answers[currentQuestion.id] || []).includes(option)
                          : answers[currentQuestion.id] === option;
                        return (
                          <button
                            key={option}
                            onClick={() => {
                              if (currentQuestion.type === 'multi-options') {
                                toggleMultiOption(currentQuestion.id, option);
                              } else {
                                handleAnswer(currentQuestion.id, option);
                                setTimeout(nextSurveyStep, 300);
                              }
                            }}
                            className={`p-4 rounded-xl border-2 text-left font-bold transition-all shadow-sm ${
                              isSelected
                              ? 'border-book-green-primary bg-white text-book-green-deep ring-4 ring-book-green-primary/5 scale-[1.02]'
                              : 'border-stone-100 bg-white/90 text-stone-500 hover:border-book-green-primary/30 hover:text-book-ink'
                            } ${currentQuestion.type === 'multi-options' ? 'text-[11px] py-3' : 'text-sm'}`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-14 flex justify-between items-center px-2">
                    <button 
                      onClick={() => {
                        if (step === 'info') {
                          if (currentInfoIndex > 0) setCurrentInfoIndex(p => p - 1);
                          else setStep('hero');
                        } else {
                          if (currentQuestionIndex > 0) setCurrentQuestionIndex(p => p - 1);
                          else {
                            setStep('info');
                            setCurrentInfoIndex(INFO_STEPS.length - 1);
                          }
                        }
                      }}
                      className="text-xs font-bold text-stone-400 uppercase tracking-widest hover:text-book-green-primary"
                    >
                      Back
                    </button>
                    
                    <button 
                      onClick={step === 'info' ? handleNextInfo : nextSurveyStep}
                      className="px-8 py-4 brand-gradient text-white rounded-xl font-bold shadow-xl text-[10px] uppercase tracking-widest flex items-center gap-2 hover:translate-y-[-2px] transition-all"
                    >
                      {step === 'info' 
                        ? (currentInfoIndex === INFO_STEPS.length - 1 ? 'Start Survey' : 'Next')
                        : (currentQuestion.type === 'multi-options' ? 'Continue' : currentQuestionIndex === QUESTIONS.length - 1 ? 'Analyze' : 'Next')
                      }
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* NEWSLETTER STEP */}
          {step === 'newsletter' && (
            <motion.section
              key="newsletter"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-sm text-center py-4"
            >
              <div className="booklet-card book-texture-bg p-8 md:p-10 text-book-ink">
                <Mail className="w-8 h-8 mx-auto text-book-green-primary mb-6" />
                <h2 className="text-2xl font-bold mb-2">Daily Digest?</h2>
                <p className="text-xs text-stone-500 mb-8 italic">"Shall we notify you as our archives expand for your tastes?"</p>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => performAIAnalysis(true)} className="py-3 rounded-lg font-bold brand-gradient text-white">YES</button>
                  <button onClick={() => performAIAnalysis(false)} className="py-3 rounded-lg font-bold bg-stone-100 text-stone-400">NO</button>
                </div>
              </div>
            </motion.section>
          )}

          {/* ANALYZING STEP */}
          {step === 'analyzing' && (
            <motion.section
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-md text-center py-4"
            >
              <div className="booklet-card book-texture-bg p-12 text-book-ink flex flex-col items-center">
                <div className="relative mb-8">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className="w-24 h-24 border-b-2 border-book-green-primary rounded-full"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="w-8 h-8 text-book-green-primary animate-pulse" />
                  </div>
                </div>
                <h2 className="font-serif text-2xl font-bold mb-4">Consulting the Archives</h2>
                <p className="text-sm text-stone-500 italic font-serif">Mapping your cognitive DNA to the vast library of human wisdom...</p>
              </div>
            </motion.section>
          )}

          {/* RESULTS STEP */}
          {step === 'results' && analysis && (
            <motion.section
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-6xl py-8 overflow-y-auto max-h-[85vh] scrollbar-thin scrollbar-thumb-stone-200"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Score & Profile */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="booklet-card book-texture-bg p-8 text-book-ink h-full border-l-4 border-book-green-primary">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 brand-gradient rounded-lg flex items-center justify-center text-white">
                        <Brain className="w-6 h-6" />
                      </div>
                      <h2 className="text-lg font-bold uppercase tracking-[0.2em] text-stone-400">Reader DNA</h2>
                    </div>

                    <div className="relative w-32 h-32 mx-auto mb-8 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-stone-100" />
                        <motion.circle 
                          cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                          strokeDasharray={364}
                          initial={{ strokeDashoffset: 364 }}
                          animate={{ strokeDashoffset: 364 - (364 * analysis.score) / 100 }}
                          transition={{ duration: 1.5, ease: "easeOut" }}
                          className="text-book-green-primary" 
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-black">{analysis.score}</span>
                        <span className="text-[10px] font-bold text-stone-400 uppercase">Score</span>
                      </div>
                    </div>

                    <h3 className="font-serif text-2xl font-black mb-2 text-center uppercase tracking-tight">{analysis.archetype}</h3>
                    <p className="text-sm text-stone-600 text-center italic font-serif leading-relaxed mb-8">
                      "{analysis.summary}"
                    </p>

                    <div className="pt-6 border-t border-stone-200">
                      <div className="grid grid-cols-2 gap-4 text-[10px] font-bold uppercase tracking-widest text-stone-400">
                        <div className="space-y-1">
                          <span className="block text-stone-300">Origin</span>
                          <span className="text-book-ink text-xs">{userInfo.country}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="block text-stone-300">Earhtly Role</span>
                          <span className="text-book-ink text-xs">{userInfo.profession}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => setStep('hero')}
                      className="w-full mt-8 py-3 text-[10px] font-bold text-stone-400 uppercase tracking-[0.3em] hover:text-book-green-primary transition-colors flex items-center justify-center gap-2"
                    >
                       <Library className="w-3 h-3" /> New Profile
                    </button>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="lg:col-span-2">
                  <div className="booklet-card book-texture-bg p-8 md:p-12 text-book-ink border-r-4 border-stone-800/5">
                    <div className="flex justify-between items-center mb-8">
                      <h2 className="font-serif text-3xl font-black italic">The Curated Archive</h2>
                      <div className="px-4 py-1.5 bg-stone-100 rounded-full text-[10px] font-black uppercase tracking-widest text-stone-400">
                        Top 7 Recommendations
                      </div>
                    </div>

                    <div className="grid gap-6">
                      {analysis.recommendations.map((book, idx) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 * idx }}
                          className="group relative bg-white/40 hover:bg-white/80 border border-stone-100 p-6 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-xl hover:translate-x-2"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-grow">
                              <div className="flex items-center gap-3 mb-2">
                                <Search className="w-3 h-3 text-book-green-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-book-green-primary">{book.vibe}</span>
                              </div>
                              <h4 className="font-serif text-xl font-bold group-hover:text-book-green-deep transition-colors">{book.title}</h4>
                              <p className="text-xs text-stone-400 font-bold mb-4">by {book.author}</p>
                              <p className="text-sm text-stone-600 leading-relaxed italic border-l-2 border-stone-100 pl-4 py-1 group-hover:border-book-green-primary transition-all">
                                {book.whyItMatches}
                              </p>
                            </div>
                            <div className="md:pl-6">
                               <button className="w-12 h-12 brand-gradient rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all duration-300 shadow-lg" onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(book.title + ' ' + book.author)}`, '_blank')}>
                                 <ArrowRight className="w-5 h-5" />
                               </button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
          {/* LOGIN STEP */}
          {step === 'login' && (
            <motion.section
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center max-w-md p-10 booklet-card book-texture-bg"
            >
              <div className="w-16 h-16 brand-gradient rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="font-serif text-3xl font-bold mb-4 text-book-ink">Archivist Access</h2>
              <p className="text-sm text-stone-500 mb-8 font-medium italic">
                "The records are sealed. Authenticate to view the registry."
              </p>
              <button 
                onClick={handleAdminAuth}
                className="w-full py-4 brand-gradient text-white rounded-xl font-bold shadow-lg flex items-center justify-center gap-3 hover:translate-y-[-2px] transition-all"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5 bg-white rounded p-0.5" alt="Google" />
                Sign in with Google
              </button>
              <button 
                onClick={() => setStep('hero')}
                className="mt-6 text-[10px] font-bold text-stone-400 uppercase tracking-widest hover:text-book-green-primary transition-colors"
              >
                Return to Surface
              </button>
            </motion.section>
          )}

          {/* ADMIN DASHBOARD */}
          {step === 'admin' && isAdmin && (
            <motion.section
              key="admin"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-6xl py-8"
            >
              <div className="booklet-card book-texture-bg p-8 md:p-12 text-book-ink">
                <div className="flex justify-between items-center mb-10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl brand-gradient flex items-center justify-center text-white">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black font-serif">Registry Archives</h2>
                      <p className="text-xs text-stone-400 font-bold uppercase tracking-widest">Admin Dashboard</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={downloadLeadsCSV}
                      className="flex items-center gap-2 px-4 py-3 bg-book-green-primary text-white rounded-lg hover:bg-book-green-deep transition-all shadow-md font-bold text-xs uppercase tracking-widest"
                      title="Export CSV"
                    >
                      <TableIcon className="w-4 h-4" /> Export CSV
                    </button>
                    <button 
                      onClick={fetchLeads}
                      className="p-3 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors"
                      title="Refresh"
                    >
                      <TrendingUp className={`w-5 h-5 ${isLoadingLeads ? 'animate-spin' : ''}`} />
                    </button>
                    <button 
                      onClick={() => signOut(auth).then(() => setStep('hero'))}
                      className="flex items-center gap-2 px-4 py-2 border border-stone-200 rounded-lg text-sm font-bold hover:bg-red-50 hover:text-red-500 transition-all"
                    >
                      <LogOut className="w-4 h-4" /> Exit
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-stone-100 shadow-sm">
                  <table className="w-full text-left border-collapse bg-white/50 backdrop-blur-sm">
                    <thead>
                      <tr className="bg-stone-50/80 border-b border-stone-100">
                        <th className="p-5 text-[10px] font-black uppercase tracking-widest text-stone-400">Date</th>
                        <th className="p-5 text-[10px] font-black uppercase tracking-widest text-stone-400">User</th>
                        <th className="p-5 text-[10px] font-black uppercase tracking-widest text-stone-400">Origin / Role</th>
                        <th className="p-5 text-[10px] font-black uppercase tracking-widest text-stone-400">Lang</th>
                        <th className="p-5 text-[10px] font-black uppercase tracking-widest text-stone-400">Digest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {leads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-stone-50/50 transition-colors">
                          <td className="p-5 text-xs text-stone-400 font-mono">
                            {lead.createdAt?.toDate().toLocaleDateString()}
                          </td>
                          <td className="p-5">
                            <div className="font-bold text-sm">{lead.name}</div>
                            <div className="text-xs text-stone-400">{lead.email}</div>
                          </td>
                          <td className="p-5">
                            <div className="text-xs font-bold">{lead.country}</div>
                            <div className="text-[10px] text-stone-400 italic">{lead.profession}</div>
                          </td>
                          <td className="p-5">
                            <span className="px-2 py-1 bg-stone-100 rounded text-[10px] font-bold text-stone-500">
                              {lead.language}
                            </span>
                          </td>
                          <td className="p-5">
                            {lead.wantsNewsletter ? (
                              <span className="flex items-center gap-1 text-book-green-primary text-[10px] font-black uppercase">
                                <Sparkles className="w-3 h-3" /> Yes
                              </span>
                            ) : (
                              <span className="text-stone-300 text-[10px] font-bold uppercase">No</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-50 py-6 px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center gap-4">
          {user && isAdmin && (
             <button 
              onClick={() => {
                fetchLeads();
                setStep('admin');
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-[10px] font-bold text-white uppercase tracking-widest transition-all"
            >
              <TableIcon className="w-3 h-3" /> Dashboard
            </button>
          )}
          <p className="text-white/20 text-[9px] font-bold uppercase tracking-[0.4em]">
            © 2026 BOOK EYE. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>
    </div>
  );
}
