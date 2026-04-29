/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  MessageSquareWarning, 
  AlertTriangle, 
  ArrowRight, 
  RefreshCcw, 
  Info,
  ExternalLink,
  Ghost,
  MessageCircleOff,
  UserX,
  Mic,
  CreditCard,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  Download,
  FileText,
  Table,
  Copy,
  History,
  AlertCircle,
  Gift,
  Share2,
  Twitter,
  Users,
  Heart,
  ShieldPlus,
  Image as ImageIcon,
  Music,
  X,
  UploadCloud,
  Headphones,
  FileImage,
  Zap,
  MessageSquare,
  Check,
  Smartphone,
} from 'lucide-react';
import { analyzeConversation, AnalysisData } from './services/gemini';
import { AnalysisResult } from './types';
import { cn } from './lib/utils';
import Markdown from 'react-markdown';

const GASLIGHTING_GLOSSARY = [
  {
    name: "Denial",
    description: "The core of gaslighting where the manipulator simply refuses to admit that an event occurred or that a statement was made. This invalidates your perception of reality.",
    icon: Ghost,
    commonality: "Frequent",
    phrases: [
      "I never said that, you're making things up again.",
      "You're just remembering it wrong.",
      "That never happened, you must have dreamed it."
    ],
    image: "https://images.unsplash.com/photo-1590402494587-44b71d7772f6?auto=format&fit=crop&w=400&q=80"
  },
  {
    name: "Shifting Blame",
    description: "A defensive tactic where the manipulator redirects responsibility for their poor behavior onto you, often claiming your actions 'forced' them to act that way.",
    icon: UserX,
    commonality: "Frequent",
    phrases: [
      "I wouldn't have to yell if you just listened the first time.",
      "If you weren't so difficult, our relationship would be fine.",
      "You're the one who started this, I'm just reacting."
    ],
    image: "https://images.unsplash.com/photo-1516733968668-dbdce39c46ef?auto=format&fit=crop&w=400&q=80"
  },
  {
    name: "Trivializing",
    description: "Making your feelings or concerns seem unimportant or irrational. This makes you feel like you're 'overreacting' to genuine issues.",
    icon: MessageCircleOff,
    commonality: "Frequent",
    phrases: [
      "You're just being too sensitive.",
      "It's not that big of a deal, why are you crying?",
      "You're overreacting to something so small."
    ],
    image: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80"
  },
  {
    name: "Countering",
    description: "The manipulator questions your memory of events even when you're sure of them, leading you to doubt your own sanity and recollection.",
    icon: History,
    commonality: "Frequent",
    phrases: [
      "Your memory is always so foggy, let me tell you what actually happened.",
      "You have such a vivid imagination, that's not how it went.",
      "Are you sure? You were pretty tired/stressed that day."
    ],
    image: "https://images.unsplash.com/photo-1455582916367-25f7506cda29?auto=format&fit=crop&w=400&q=80"
  },
  {
    name: "Withholding",
    description: "The manipulator refuses to listen or says they don't understand, creates a 'wall' to avoid meaningful conversation or resolution.",
    icon: Lock,
    commonality: "Occasional",
    phrases: [
      "I'm not listening to this again.",
      "You're just trying to confuse me with your logic.",
      "I don't have time for your drama."
    ],
    image: "https://images.unsplash.com/photo-1504194104404-433180773017?auto=format&fit=crop&w=400&q=80"
  },
  {
    name: "Diverting",
    description: "Changing the subject or questioning your thoughts to move the focus away from their behavior and onto his/her own agenda.",
    icon: ArrowRight,
    commonality: "Occasional",
    phrases: [
      "Is that another crazy idea you got from your friends?",
      "We're not talking about me right now, let's talk about YOUR mistakes.",
      "Where did you even hear that? It sounds like nonsense."
    ],
    image: "https://images.unsplash.com/photo-1515248159178-508535a22955?auto=format&fit=crop&w=400&q=80"
  }
];

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const SEVERITY_COLORS = {
  low: '#fbbf24',    // amber-400
  medium: '#f59e0b', // amber-500
  high: '#ef4444'    // red-500
};

export default function App() {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tier, setTier] = useState<'FREE' | 'PRO'>('FREE');
  const [isTrial, setIsTrial] = useState(false);
  const [showSecretInput, setShowSecretInput] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [secretCode, setSecretCode] = useState('');
  const [currentView, setCurrentView] = useState<'ANALYZER' | 'GLOSSARY' | 'LIVE_SESSION' | 'REFERRAL' | 'MARKETING' | 'FEEDBACK'>('ANALYZER');
  const [shareCount, setShareCount] = useState(0);
  const [feedbackState, setFeedbackState] = useState({
    name: '',
    email: '',
    category: 'FEATURE' as 'BUG' | 'FEATURE' | 'EXPERIENCE' | 'OTHER',
    message: '',
    submitted: false
  });

  // Load share count
  useEffect(() => {
    const saved = localStorage.getItem('clarity_shares');
    if (saved) setShareCount(parseInt(saved, 10));
  }, []);

  // Save share count
  useEffect(() => {
    localStorage.setItem('clarity_shares', shareCount.toString());
  }, [shareCount]);

  const handleShare = () => {
    const shareText = "I'm using Clarity to detect gaslighting in my conversations. Check it out and protect your peace: " + window.location.origin;
    
    if (navigator.share) {
      navigator.share({
        title: 'Clarity - Gaslighting Detector',
        text: shareText,
        url: window.location.origin,
      }).then(() => {
        if (shareCount < 10) setShareCount(prev => prev + 1);
      }).catch(console.error);
    } else {
      // Fallback: Copy to clipboard and increment
      navigator.clipboard.writeText(shareText);
      if (shareCount < 10) setShareCount(prev => prev + 1);
      setError("Link copied to clipboard! Share it with a friend to progress.");
    }
  };
  const [isUpgrading, setIsUpgrading] = useState(false);
  
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isMicInputActive, setIsMicInputActive] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [history, setHistory] = useState<{ id: string; text: string; result: AnalysisResult; date: string }[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<{ file: File; id: string; preview: string; type: 'image' | 'audio' }[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    let files: File[] = [];
    if ('files' in e.target && e.target.files) {
      files = Array.from(e.target.files);
    } else if ('dataTransfer' in e) {
      files = Array.from(e.dataTransfer.files);
    }

    const newFiles = await Promise.all(
      files.filter(f => f.type.startsWith('image/') || f.type.startsWith('audio/')).map(async (file) => {
        const id = Math.random().toString(36).substring(7);
        const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
        return { file, id, preview, type: (file.type.startsWith('image/') ? 'image' : 'audio') as 'image' | 'audio' };
      })
    );

    setAttachedFiles(prev => [...prev, ...newFiles]);
    setIsDragging(false);
  };

  const removeFile = (id: string) => {
    setAttachedFiles(prev => {
      const filtered = prev.filter(f => f.id !== id);
      const removed = prev.find(f => f.id === id);
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return filtered;
    });
  };

  // Load history
  useEffect(() => {
    const saved = localStorage.getItem('clarity_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  // Save history
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('clarity_history', JSON.stringify(history));
    }
  }, [history]);

  // Handle Stripe Success/Cancel
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('success')) {
      setTier('PRO');
      setError('Subscription activated successfully! Welcome to Tier 2.');
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (params.get('canceled')) {
      setError('Payment was canceled. You can try again whenever you are ready.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    setError(null);
    try {
      // Navigating directly to the provided Stripe Paylink
      window.location.href = "https://buy.stripe.com/8x25kEdXp9jfal7am0cjS03";
    } catch (err) {
      setError("Failed to open payment page. Please try again.");
      setIsUpgrading(false);
    }
  };

  const handleUpgradeLifetime = async () => {
    setIsUpgrading(true);
    setError(null);
    try {
      window.location.href = "https://book.stripe.com/dRm9AU7z19jf9h3fGkcjS05";
    } catch (err) {
      setError("Failed to open payment page. Please try again.");
      setIsUpgrading(false);
    }
  };

  const saveToHistory = (text: string, analysisResult: AnalysisResult) => {
    const newItem = {
      id: Date.now().toString(),
      text,
      result: analysisResult,
      date: new Date().toLocaleString()
    };
    setHistory(prev => [newItem, ...prev].slice(0, 10)); // Keep last 10
  };

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        
        if (isMicInputActive) {
          setText(prev => prev + (prev ? ' ' : '') + finalTranscript);
        } else {
          setTranscript(prev => prev + finalTranscript);
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech Recognition Error:', event.error);
        setIsRecording(false);
        setIsMicInputActive(false);
        
        let friendlyMessage = 'An error occurred with speech recognition.';
        switch(event.error) {
          case 'not-allowed':
            friendlyMessage = 'Microphone permission denied. Please allow microphone access in your browser settings.';
            break;
          case 'no-speech':
            friendlyMessage = 'No speech was detected. Please try speaking clearly into the microphone.';
            break;
          case 'network':
            friendlyMessage = 'Network error detected. Please check your internet connection.';
            break;
          default:
            friendlyMessage = `Speech error: ${event.error}. Please try again.`;
        }
        setError(friendlyMessage);
      };

      setRecognition(rec);
    }
  }, [isMicInputActive]);

  const toggleRecording = () => {
    if (!recognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
      setIsMicInputActive(false);
    } else {
      setTranscript('');
      setError(null);
      recognition.start();
      setIsRecording(true);
    }
  };

  const toggleMainMicInput = () => {
    if (!recognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    if (isMicInputActive) {
      recognition.stop();
      setIsMicInputActive(false);
      setIsRecording(false);
    } else {
      setIsMicInputActive(true);
      setError(null);
      recognition.start();
      setIsRecording(true);
    }
  };

  const exportData = (format: 'txt' | 'csv') => {
    if (!result) return;

    let content = '';
    let mimeType = '';
    let extension = '';

    if (format === 'txt') {
      content = `CLARITY ANALYSIS REPORT\n`;
      content += `========================\n\n`;
      content += `Summary: ${result.summary}\n`;
      content += `Overall Score: ${result.overallRating * 10}/100\n\n`;
      content += `Detected Techniques:\n`;
      result.detectedTechniques.forEach((t, i) => {
        content += `${i + 1}. ${t.technique} (Severity: ${t.severity})\n`;
        content += `   Quote: "${t.quote}"\n`;
        content += `   Explanation: ${t.explanation}\n`;
        content += `   Suggestion: ${t.suggestion}\n\n`;
      });
      content += `Reassurance: ${result.reassurance}\n`;
      mimeType = 'text/plain';
      extension = 'txt';
    } else if (format === 'csv') {
      content = 'Technique,Severity,Quote,Explanation,Suggestion\n';
      result.detectedTechniques.forEach(t => {
        const escapedExplanation = t.explanation.replace(/"/g, '""');
        const escapedSuggestion = t.suggestion.replace(/"/g, '""');
        content += `"${t.technique}","${t.severity}","${t.quote}","${escapedExplanation}","${escapedSuggestion}"\n`;
      });
      mimeType = 'text/csv';
      extension = 'csv';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clarity-analysis-${new Date().getTime()}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  // Live Analysis logic for Tier 2
  useEffect(() => {
    if (tier !== 'PRO' || !text.trim() || text.length < 20 || result) return;

    const timeoutId = setTimeout(() => {
      handleAnalyze();
    }, 2000); // 2 second debounce for live analysis

    return () => clearTimeout(timeoutId);
  }, [text, tier]);

  const handleAnalyze = async () => {
    if (!text.trim() && attachedFiles.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const fileData = await Promise.all(attachedFiles.map(async (f) => ({
        mimeType: f.file.type,
        data: await fileToBase64(f.file)
      })));

      const analysisInput: AnalysisData = {
        text,
        files: fileData
      };

      const data = await analyzeConversation(analysisInput);
      setResult(data);
      saveToHistory(text || (attachedFiles.length > 0 ? "[Media Analysis]" : ""), data);
      
      // Cleanup files after analysis if desired, or keep them. 
      // Attached files usually persist in the UI until reset.
      
      if (isTrial) {
        setTier('FREE');
        setIsTrial(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const unlockSecret = () => {
    const code = secretCode.toUpperCase();
    if (code === 'SECRET') {
      setTier('PRO');
      setIsTrial(false);
      setShowSecretInput(false);
      setSecretCode('');
    } else if (code === 'FEMC') {
      setTier('PRO');
      // For the "free month", we'll just set them to PRO. 
      // In a real app we'd track expiration, but here we'll just set PRO.
      setIsTrial(false); 
      setShowSecretInput(false);
      setSecretCode('');
      setError('Congratulations! You have unlocked 1 month of Pro access.');
    } else {
      setError('Invalid code');
    }
  };

  const reset = () => {
    setResult(null);
    setText('');
    setError(null);
  };

  const chartData = [
    { name: 'Score', value: result?.overallRating ?? 0 },
    { name: 'Empty', value: 10 - (result?.overallRating ?? 0) }
  ];

  return (
    <div className="min-h-screen transition-colors duration-500">
      {/* Header */}
      <header className="border-b border-natural-border bg-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white shadow-sm">
                <ShieldCheck size={24} />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold tracking-tight text-text-heading leading-none">CLARITY</h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">Perspective Restored</p>
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-brand-primary/10 text-brand-primary text-[8px] font-black rounded uppercase tracking-tighter">BETA</span>
                    {tier === 'PRO' && (
                      <span className="px-1.5 py-0.5 bg-brand-secondary text-white text-[8px] font-black rounded uppercase tracking-tighter">Tier 2</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <nav className="flex items-center gap-6">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-yellow-50 border border-yellow-100 rounded-full">
                <span className="text-[8px] font-black text-yellow-700 uppercase tracking-tighter">Early Stages</span>
                <span className="text-[8px] text-yellow-600/70 font-bold uppercase tracking-tighter">Open to suggestions</span>
              </div>
              <button 
                onClick={() => setCurrentView('ANALYZER')}
                className={cn(
                  "text-xs font-bold uppercase tracking-widest transition-colors",
                  currentView === 'ANALYZER' ? "text-brand-primary border-b-2 border-brand-primary pb-1" : "text-gray-400 hover:text-text-main"
                )}
              >
                Analyzer
              </button>
              <button 
                onClick={() => setCurrentView('GLOSSARY')}
                className={cn(
                  "text-xs font-bold uppercase tracking-widest transition-colors",
                  currentView === 'GLOSSARY' ? "text-brand-primary border-b-2 border-brand-primary pb-1" : "text-gray-400 hover:text-text-main"
                )}
              >
                Glossary
              </button>
              <button 
                onClick={() => setCurrentView('LIVE_SESSION')}
                className={cn(
                  "text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2",
                  currentView === 'LIVE_SESSION' ? "text-brand-primary border-b-2 border-brand-primary pb-1" : "text-gray-400 hover:text-text-main"
                )}
              >
                Live <span className="hidden sm:inline">Session</span>
                {tier !== 'PRO' && <Lock size={10} className="text-brand-secondary" />}
              </button>
              <button 
                onClick={() => setCurrentView('REFERRAL')}
                className={cn(
                  "px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all",
                  currentView === 'REFERRAL' ? "text-brand-primary" : "text-text-main/40 hover:text-text-main"
                )}
              >
                Earn Free
              </button>
              <button 
                onClick={() => setCurrentView('MARKETING')}
                className={cn(
                  "px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all",
                  currentView === 'MARKETING' ? "text-brand-secondary" : "text-text-main/40 hover:text-text-main"
                )}
              >
                Marketing
              </button>
              <button 
                onClick={() => setCurrentView('FEEDBACK')}
                className={cn(
                  "px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all",
                  currentView === 'FEEDBACK' ? "text-brand-primary" : "text-text-main/40 hover:text-text-main"
                )}
              >
                Feedback
              </button>
            </nav>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className="p-2 text-gray-400 hover:text-brand-primary hover:bg-natural-muted rounded-lg transition-colors relative"
                title="View History"
              >
                <History size={20} />
                {history.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-brand-secondary rounded-full" />}
              </button>
              <button 
                onClick={() => setShowSignIn(true)}
                className="hidden md:block px-4 py-1.5 bg-natural-muted text-text-main text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-gray-200 transition-colors"
              >
                Sign In
              </button>
              <button 
                onClick={reset}
                className="p-2 text-gray-400 hover:text-brand-primary hover:bg-natural-muted rounded-lg transition-colors"
                title="Reset analysis"
              >
                <RefreshCcw size={20} />
              </button>
            </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        <AnimatePresence mode="wait">
          {currentView === 'FEEDBACK' && (
            <motion.div 
              key="feedback"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-12"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1 bg-brand-primary/10 text-brand-primary rounded-full text-[10px] font-bold tracking-widest uppercase mb-4">
                  <MessageSquare size={12} />
                  Community Council
                </div>
                <h2 className="text-5xl font-serif text-text-heading">Shape CLARITY</h2>
                <p className="text-xl text-text-main/60 font-sans leading-relaxed">
                  We're in early BETA. Your feedback directly influences the next generation of emotional intelligence tools.
                </p>
              </div>

              {feedbackState.submitted ? (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white rounded-[40px] p-12 border border-brand-primary shadow-xl text-center space-y-6"
                >
                  <div className="w-16 h-16 bg-brand-primary rounded-full flex items-center justify-center text-white mx-auto">
                    <Check size={32} />
                  </div>
                  <h3 className="text-2xl font-serif">Thank you for your insight!</h3>
                  <p className="text-text-main/60">Our team reviews every piece of feedback during these early stages.</p>
                  <button 
                    onClick={() => setFeedbackState(prev => ({ ...prev, submitted: false }))}
                    className="text-brand-primary font-bold hover:underline"
                  >
                    Send another suggestion
                  </button>
                </motion.div>
              ) : (
                <div className="bg-white rounded-[40px] p-10 md:p-12 border border-natural-border shadow-xl space-y-8">
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Your Name (Optional)</label>
                      <input 
                        type="text"
                        value={feedbackState.name}
                        onChange={e => setFeedbackState(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-4 py-3 bg-natural-muted border border-natural-border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                        placeholder="Name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Email (Optional)</label>
                      <input 
                        type="email"
                        value={feedbackState.email}
                        onChange={e => setFeedbackState(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-4 py-3 bg-natural-muted border border-natural-border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                        placeholder="email@example.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">What are you sharing?</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(['BUG', 'FEATURE', 'EXPERIENCE', 'OTHER'] as const).map(cat => (
                        <button
                          key={cat}
                          onClick={() => setFeedbackState(prev => ({ ...prev, category: cat }))}
                          className={cn(
                            "px-4 py-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all",
                            feedbackState.category === cat 
                              ? "bg-brand-primary text-white border-brand-primary shadow-lg" 
                              : "bg-white border-natural-border text-text-main/60 hover:bg-gray-50"
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Your message</label>
                    <textarea 
                      value={feedbackState.message}
                      onChange={e => setFeedbackState(prev => ({ ...prev, message: e.target.value }))}
                      className="w-full h-40 px-4 py-3 bg-natural-muted border border-natural-border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all resize-none"
                      placeholder="I've noticed that..."
                    />
                  </div>

                  <button 
                    onClick={() => {
                      if (!feedbackState.message.trim()) return;
                      // Logic to save to Firebase will go here
                      console.log('Feedback submitted:', feedbackState);
                      setFeedbackState(prev => ({ ...prev, submitted: true }));
                    }}
                    disabled={!feedbackState.message.trim()}
                    className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold hover:bg-opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    Submit Perspective
                  </button>
                </div>
              )}

              <div className="text-center italic text-text-main/40 text-sm">
                "Honest feedback is the cornerstone of shared reality."
              </div>
            </motion.div>
          )}

          {currentView === 'MARKETING' && (
            <motion.div 
              key="marketing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-16"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1 bg-brand-primary/10 text-brand-primary rounded-full text-[10px] font-bold tracking-widest uppercase mb-4">
                  <Zap size={12} />
                  Launch Strategy
                </div>
                <h2 className="text-5xl font-serif text-text-heading">Marketing Concepts</h2>
                <p className="text-xl text-text-main/60 max-w-2xl mx-auto font-sans leading-relaxed">
                  Visual directions and messaging strategies for our early-stage rollout.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-12">
                <div className="space-y-6">
                  <div className="aspect-[4/5] bg-natural-muted rounded-[40px] overflow-hidden border border-natural-border shadow-inner flex items-center justify-center p-12 relative group">
                    <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                    <div className="relative z-10 text-center space-y-4">
                      <div className="w-20 h-20 bg-white rounded-3xl shadow-xl mx-auto flex items-center justify-center text-brand-primary transform -rotate-12 group-hover:rotate-0 transition-transform duration-500">
                        <Smartphone size={40} />
                      </div>
                      <h3 className="text-4xl font-serif text-text-heading">The Silent Guardian</h3>
                      <p className="text-sm font-bold uppercase tracking-widest text-brand-primary">Instagram Concept</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg font-serif">Direction: Peaceful Reality</h4>
                    <p className="text-text-main/60 text-sm leading-relaxed">
                      Soft lighting, glass-morphic UI, and empathetic messaging. Focuses on the "Aha!" moment when reality is restored. Tagline: "Trust your memory again."
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="aspect-[4/5] bg-[#0a0a0a] rounded-[40px] overflow-hidden border border-natural-border shadow-inner flex items-center justify-center p-12 relative group">
                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-brand-primary/10 to-transparent" />
                    <div className="relative z-10 text-center space-y-4">
                      <div className="w-20 h-20 bg-brand-primary rounded-3xl shadow-glow mx-auto flex items-center justify-center text-white transform rotate-12 group-hover:rotate-0 transition-transform duration-500">
                        <ShieldCheck size={40} />
                      </div>
                      <h3 className="text-4xl font-serif text-white">Systematic Logic</h3>
                      <p className="text-sm font-bold uppercase tracking-widest text-brand-primary/60">Technical Concept</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg font-serif">Direction: Detached Analysis</h4>
                    <p className="text-text-main/60 text-sm leading-relaxed">
                      Brutalist, high-contrast, noir-technical style. Positioned as a "logic firewall" for your emotions. Tagline: "Filter the noise. Keep the facts."
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-natural-muted/30 rounded-[40px] p-12 border border-natural-border text-center space-y-8">
                 <div className="max-w-xl mx-auto space-y-4">
                    <h3 className="text-3xl font-serif text-text-heading">Open to Suggestions</h3>
                    <p className="text-text-main/60">
                      CLARITY is still in early development. We're looking for feedback on features, pricing, or even the name itself.
                    </p>
                 </div>
                 <div className="flex flex-wrap justify-center gap-4">
                    <button 
                      onClick={() => setCurrentView('FEEDBACK')}
                      className="px-8 py-4 bg-text-heading text-white rounded-2xl font-bold hover:bg-black transition-all flex items-center gap-2"
                    >
                      <MessageSquare size={20} />
                      Share Feedback
                    </button>
                    <button 
                       onClick={() => setCurrentView('ANALYZER')}
                      className="px-8 py-4 bg-white border border-natural-border text-text-main rounded-2xl font-bold hover:bg-gray-50 transition-all"
                    >
                      Back to Analyzer
                    </button>
                 </div>
              </div>
            </motion.div>
          )}

          {currentView === 'REFERRAL' && (
            <motion.div 
              key="referral"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-12"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1 bg-brand-secondary/10 text-brand-secondary rounded-full text-[10px] font-bold tracking-widest uppercase mb-4">
                  <Gift size={12} />
                  Reward Program
                </div>
                <h2 className="text-5xl font-serif text-text-heading">Share Clarity, Get Pro</h2>
                <p className="text-xl text-text-main/60 max-w-2xl mx-auto font-sans leading-relaxed">
                  Help us reach more people. Share this tool with 10 friends and we'll give you a secret code for 1 free month of Pro access.
                </p>
              </div>

              <div className="bg-white rounded-[40px] p-10 md:p-16 border border-natural-border shadow-xl relative overflow-hidden text-center">
                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                   <Share2 className="w-64 h-64 -mr-20 -mt-20 text-brand-primary" />
                </div>

                <div className="relative z-10 space-y-10">
                  <div className="space-y-6 text-left">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Progress</span>
                      <span className="text-2xl font-serif text-text-heading">{shareCount}/10 Shares</span>
                    </div>
                    <div className="h-4 bg-natural-muted rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(shareCount / 10) * 100}%` }}
                        className="h-full bg-brand-primary rounded-full shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                      />
                    </div>
                  </div>

                  {shareCount >= 10 ? (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="p-8 bg-green-50 border border-green-200 rounded-3xl space-y-6"
                    >
                       <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white mx-auto shadow-lg">
                         <ShieldPlus size={32} />
                       </div>
                       <div className="space-y-2">
                         <h3 className="text-2xl font-serif text-green-800">Mission Accomplished!</h3>
                         <p className="text-green-700/70 font-sans">You've unlocked your reward. Use the code below in the Analyzer to redeem.</p>
                       </div>
                       <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                          <div className="px-8 py-4 bg-white border-2 border-dashed border-green-300 rounded-2xl font-mono text-2xl font-bold text-green-700 tracking-wider">
                            FEMC
                          </div>
                          <button 
                            onClick={() => {
                              setSecretCode('FEMC');
                              unlockSecret();
                              setCurrentView('ANALYZER');
                            }}
                            className="px-6 py-4 bg-green-600 text-white rounded-2xl font-bold hover:bg-green-700 transition-all flex items-center gap-2"
                          >
                            Redeem Now
                          </button>
                       </div>
                    </motion.div>
                  ) : (
                    <div className="flex flex-wrap justify-center gap-4">
                       <button 
                        onClick={handleShare}
                        className="px-8 py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg hover:shadow-brand-primary/20 transition-all flex items-center gap-3 transform hover:-translate-y-1"
                       >
                         <Share2 size={20} />
                         Share Link
                       </button>
                       <button 
                        onClick={() => {
                          const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent("Check out Clarity - an AI tool that detects gaslighting. Protect your mental health.")}&url=${encodeURIComponent(window.location.origin)}`;
                          window.open(url, '_blank');
                          if (shareCount < 10) setShareCount(prev => prev + 1);
                        }}
                        className="px-8 py-4 border border-natural-border text-text-main rounded-2xl font-bold hover:bg-gray-50 transition-all flex items-center gap-3"
                       >
                         <Twitter size={20} className="text-[#1DA1F2]" />
                         Post on X
                       </button>
                    </div>
                  )}

                  <p className="text-xs text-gray-400 font-bold uppercase tracking-[0.2em]">
                    Shares are tracked locally on your device
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                 <div className="p-8 bg-natural-muted/30 rounded-3xl border border-natural-border text-center space-y-4">
                    <div className="text-brand-primary mx-auto flex justify-center"><Users size={32} /></div>
                    <h4 className="font-serif text-lg">Support Community</h4>
                    <p className="text-sm text-text-main/60 font-sans">Helping friends recognize emotional manipulation early.</p>
                 </div>
                 <div className="p-8 bg-natural-muted/30 rounded-3xl border border-natural-border text-center space-y-4">
                    <div className="text-brand-secondary mx-auto flex justify-center"><Heart size={32} /></div>
                    <h4 className="font-serif text-lg">Mental Wellness</h4>
                    <p className="text-sm text-text-main/60 font-sans">Promoting healthy communication and boundaries.</p>
                 </div>
                 <div className="p-8 bg-natural-muted/30 rounded-3xl border border-natural-border text-center space-y-4">
                    <div className="text-brand-primary mx-auto flex justify-center"><ShieldCheck size={32} /></div>
                    <h4 className="font-serif text-lg">Pro Features</h4>
                    <p className="text-sm text-text-main/60 font-sans">Get high-fidelity technical analysis for free.</p>
                 </div>
              </div>
            </motion.div>
          )}

          {currentView === 'LIVE_SESSION' ? (
            <motion.div
              key="live-session"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-serif text-text-heading leading-tight">
                  Live <span className="text-brand-secondary">Session</span>
                </h2>
                <p className="text-lg text-text-main/80 max-w-2xl font-sans">
                  Real-time manipulation detection during phone calls or in-person conversations.
                </p>
              </div>

              {tier !== 'PRO' ? (
                <div className="bg-white rounded-3xl p-12 border border-natural-border shadow-sm text-center space-y-6 relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                     <Mic className="w-64 h-64 text-brand-secondary" />
                   </div>
                   <div className="w-20 h-20 bg-brand-secondary/10 border border-brand-secondary/20 rounded-full flex items-center justify-center mx-auto text-brand-secondary">
                     <Lock size={40} />
                   </div>
                   <div className="space-y-4 relative z-10">
                     <h3 className="text-2xl font-serif text-text-heading">Unlock Tier 2 Protection</h3>
                     <p className="text-text-main/60 max-w-md mx-auto">
                       The Live Session Analyst uses advanced audio-to-text processing to help you monitor manipulation cues in real-time. This is a Tier 2 exclusive feature.
                     </p>
                   </div>
                   <div className="flex flex-col md:flex-row items-center gap-6 relative z-10 w-full justify-center">
                      <div className="flex-1 max-w-xs w-full space-y-4">
                        <div className="text-center">
                          <p className="text-[10px] font-bold text-brand-secondary uppercase tracking-widest mb-1">Tier 2 Monthly</p>
                          <div className="text-2xl font-bold font-mono text-text-heading">
                            $10<span className="text-xs font-normal text-gray-400">/mo</span>
                          </div>
                        </div>
                        <button 
                          onClick={handleUpgrade}
                          disabled={isUpgrading}
                          className="w-full px-6 py-3 bg-brand-secondary text-white rounded-2xl font-bold font-sans shadow-lg hover:bg-brand-secondary-hover transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
                        >
                          {isUpgrading ? (
                            <RefreshCcw size={16} className="animate-spin" />
                          ) : (
                            <CreditCard size={16} />
                          )}
                          Monthly
                        </button>
                      </div>

                      <div className="hidden md:block w-px h-16 bg-natural-border/50" />

                      <div className="flex-1 max-w-xs w-full space-y-4">
                        <div className="text-center relative">
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-brand-primary text-white text-[7px] font-black rounded-full uppercase tracking-widest shadow-sm">Best Value</div>
                          <p className="text-[10px] font-bold text-brand-primary uppercase tracking-widest mb-1">Tier 2 Lifetime</p>
                          <div className="text-2xl font-bold font-mono text-text-heading">
                            $100<span className="text-xs font-normal text-gray-400"> LIFE</span>
                          </div>
                        </div>
                        <button 
                          onClick={handleUpgradeLifetime}
                          disabled={isUpgrading}
                          className="w-full px-6 py-3 bg-brand-primary text-white rounded-2xl font-bold font-sans shadow-lg hover:shadow-brand-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
                        >
                          {isUpgrading ? (
                            <RefreshCcw size={16} className="animate-spin" />
                          ) : (
                            <Zap size={16} />
                          )}
                          Lifetime
                        </button>
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-4">
                       SECURE 256-BIT ENCRYPTED PAYMENTS
                    </p>
                </div>
              ) : (
                <div className="grid gap-6">
                   <div className="bg-white rounded-3xl p-8 border border-natural-border shadow-sm flex flex-col items-center text-center space-y-8">
                     <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-3 h-3 rounded-full",
                          isRecording ? "bg-red-500 animate-pulse" : "bg-gray-300"
                        )} />
                        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                          {isRecording ? "Listening Securely..." : "Microphone Ready"}
                        </span>
                     </div>

                     <div className="flex items-center justify-center gap-1 h-20">
                        {[...Array(12)].map((_, i) => (
                           <motion.div 
                             key={i}
                             animate={isRecording ? { 
                               height: [10, Math.random() * 60 + 10, 10],
                               opacity: [0.3, 1, 0.3]
                             } : { height: 10, opacity: 0.1 }}
                             transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.05 }}
                             className="w-2 bg-brand-primary rounded-full"
                           />
                        ))}
                     </div>

                     <div className="p-6 bg-natural-muted/50 rounded-2xl w-full max-w-lg min-h-[100px] font-sans italic text-text-main/70 max-h-64 overflow-y-auto">
                        {transcript || "Transcription will appear here in real-time..."}
                     </div>

                     {error && (
                        <div className="px-6 py-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs font-medium flex items-center gap-2 max-w-lg">
                           <AlertCircle size={14} />
                           {error}
                        </div>
                     )}

                     <div className="flex gap-4">
                        <button 
                          onClick={toggleRecording}
                          className={cn(
                            "w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg",
                            isRecording ? "bg-red-500 text-white" : "bg-brand-primary text-white hover:scale-105"
                          )}
                        >
                          {isRecording ? <Pause size={32} /> : <Play size={32} fill="currentColor" />}
                        </button>
                        {transcript && !isRecording && (
                          <button 
                            onClick={() => {
                              setText(transcript);
                              setCurrentView('ANALYZER');
                            }}
                            className="h-20 px-8 bg-brand-secondary text-white rounded-3xl font-bold flex items-center gap-2"
                          >
                            Analyze Snippet <ArrowRight size={20} />
                          </button>
                        )}
                     </div>
                   </div>

                   <div className="p-6 bg-brand-primary/5 rounded-3xl border border-brand-primary/10 flex items-start gap-4">
                     <AlertCircle className="text-brand-primary shrink-0" size={24} />
                     <div className="space-y-1">
                        <h4 className="font-bold text-text-heading text-sm uppercase tracking-widest">Privacy Shield Active</h4>
                        <p className="text-xs text-text-main/60 leading-relaxed">
                          Transcription occurs in your browser. Only the text you choose to analyze is transmitted to the AI engine. No audio data is ever stored.
                        </p>
                     </div>
                   </div>
                </div>
              )}
            </motion.div>
          ) : currentView === 'GLOSSARY' ? (
            <motion.div
              key="glossary"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-serif text-text-heading leading-tight">
                  Gaslighting <span className="text-brand-primary">Glossary</span>
                </h2>
                <p className="text-lg text-text-main/80 max-w-2xl font-sans">
                  Understanding these common manipulation techniques is the first step toward reclaiming your reality.
                </p>
              </div>

              <div className="grid gap-10">
                {GASLIGHTING_GLOSSARY.map((item, idx) => (
                  <motion.div 
                    key={item.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-white rounded-[32px] border border-natural-border shadow-sm group hover:border-brand-primary transition-all overflow-hidden"
                  >
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-1/3 aspect-square md:aspect-auto relative overflow-hidden">
                        <img 
                          src={item.image} 
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-brand-primary/10 mix-blend-multiply" />
                        <div className="absolute top-4 left-4 px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-[8px] font-black uppercase tracking-widest shadow-sm">
                          {item.commonality}
                        </div>
                      </div>
                      <div className="flex-1 p-8 md:p-10 space-y-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-natural-muted flex items-center justify-center text-brand-primary shrink-0 transition-colors group-hover:bg-brand-primary group-hover:text-white">
                            <item.icon size={24} />
                          </div>
                          <h3 className="text-3xl font-serif text-text-heading">{item.name}</h3>
                        </div>
                        
                        <p className="text-text-main/80 text-lg leading-relaxed font-sans">
                          {item.description}
                        </p>

                        <div className="grid grid-cols-1 gap-6 pt-6 border-t border-natural-border/50">
                           <div className="space-y-4">
                              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <MessageSquareWarning size={14} className="text-brand-secondary" />
                                Common Phrases
                              </h4>
                              <div className="grid gap-3">
                                {item.phrases.map((phrase, pIdx) => (
                                  <div key={pIdx} className="flex items-start gap-3 p-4 bg-natural-muted/30 rounded-2xl border border-transparent hover:border-natural-border hover:bg-white transition-all">
                                    <span className="text-brand-secondary font-serif text-xl opacity-30">"</span>
                                    <p className="text-sm text-text-main/80 italic leading-relaxed">
                                      {phrase}
                                    </p>
                                    <span className="text-brand-secondary font-serif text-xl opacity-30 mt-auto ml-auto">"</span>
                                  </div>
                                ))}
                              </div>
                           </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="bg-natural-muted rounded-3xl p-8 text-center space-y-4">
                <h3 className="text-xl font-serif text-text-heading">Need immediate support?</h3>
                <p className="text-sm text-text-main/60 max-w-md mx-auto">
                  If you feel you are in an unsafe situation, please reach out to professional resources.
                </p>
                <div className="flex justify-center gap-4">
                  <a 
                    href="https://www.thehotline.org/" 
                    target="_blank" 
                    rel="noreferrer"
                    className="px-6 py-2 bg-brand-primary text-white rounded-xl text-sm font-bold shadow-sm hover:bg-brand-primary-hover transition-colors"
                  >
                    DV Hotline
                  </a>
                  <button 
                    onClick={() => setCurrentView('ANALYZER')}
                    className="px-6 py-2 bg-white border border-natural-border text-text-main rounded-xl text-sm font-bold hover:bg-gray-50 transition-colors"
                  >
                    Back to Analyzer
                  </button>
                </div>
              </div>
            </motion.div>
          ) : !result ? (
            <motion.div 
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-serif text-text-heading leading-tight">
                  Restore your <span className="text-brand-secondary">perspective.</span>
                </h2>
                <p className="text-lg text-text-main/80 max-w-2xl font-sans">
                  Paste a conversation, email, or message snippet below. CLARITY will help you identify potential manipulation techniques.
                </p>
              </div>

              <div 
                className={cn(
                  "glass-card rounded-3xl p-2 overflow-hidden bg-white relative transition-all border border-natural-border",
                  isDragging && "ring-2 ring-brand-primary ring-inset bg-brand-primary/5",
                  (text.trim() || attachedFiles.length > 0) ? "shadow-lg scale-[1.01]" : "shadow-sm"
                )}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => { e.preventDefault(); handleFileSelect(e); }}
              >
                <div className="absolute top-6 right-6 flex flex-col gap-2 z-10">
                   <button 
                    onClick={toggleMainMicInput}
                    className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-sm",
                      isMicInputActive ? "bg-red-500 text-white animate-pulse" : "bg-natural-muted text-brand-primary hover:bg-natural-border"
                    )}
                    title={isMicInputActive ? "Stop dictation" : "Start dictation"}
                   >
                     {isMicInputActive ? <Pause size={20} /> : <Mic size={20} />}
                   </button>
                   <button 
                    onClick={() => document.getElementById('file-upload')?.click()}
                    className="w-12 h-12 rounded-full flex items-center justify-center bg-natural-muted text-brand-primary hover:bg-natural-border transition-all shadow-sm"
                    title="Upload screenshot or audio"
                   >
                     <UploadCloud size={20} />
                   </button>
                   <input 
                    id="file-upload"
                    type="file"
                    multiple
                    accept="image/*,audio/*"
                    className="hidden"
                    onChange={handleFileSelect}
                   />
                   {isMicInputActive && (
                     <div className="flex gap-1 justify-center">
                        {[1,2,3].map(i => (
                          <motion.div 
                            key={i}
                            animate={{ height: [4, 12, 4] }}
                            transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                            className="w-1 bg-red-500 rounded-full"
                          />
                        ))}
                     </div>
                   )}
                </div>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste text here or drop screenshots/audio..."
                  className="w-full h-64 p-6 resize-none focus:outline-none text-lg text-text-main font-sans italic bg-transparent pr-20"
                />
                
                <AnimatePresence>
                  {attachedFiles.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="px-6 pb-4 flex flex-wrap gap-3"
                    >
                      {attachedFiles.map(file => (
                        <motion.div 
                          layout
                          key={file.id} 
                          className="relative group"
                        >
                          {file.type === 'image' ? (
                            <div className="w-20 h-20 rounded-xl overflow-hidden border border-natural-border shadow-sm bg-gray-50">
                              <img src={file.preview} alt="upload preview" className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-20 h-20 rounded-xl bg-brand-secondary/10 flex flex-col items-center justify-center text-brand-secondary border border-brand-secondary/20 shadow-sm">
                              <Headphones size={24} />
                              <span className="text-[8px] font-bold mt-1 uppercase">Audio</span>
                            </div>
                          )}
                          <button 
                            onClick={() => removeFile(file.id)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-20"
                          >
                            <X size={14} />
                          </button>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="p-4 bg-natural-muted/50 backdrop-blur-sm border-t border-natural-border flex flex-col sm:flex-row items-center justify-between gap-4 font-sans">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                      <div className="flex items-center -space-x-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 border border-white flex items-center justify-center"><FileImage size={10} className="text-blue-600" /></div>
                        <div className="w-6 h-6 rounded-full bg-purple-100 border border-white flex items-center justify-center"><Music size={10} className="text-purple-600" /></div>
                      </div>
                      <span>Screenshots & Audio Supported</span>
                    </div>
                    {tier === 'PRO' && text.length > 20 && !result && !isLoading && (
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-brand-primary/10 text-brand-primary rounded-lg animate-pulse">
                        <div className="w-1.5 h-1.5 bg-brand-primary rounded-full" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Live Analyzing...</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleAnalyze}
                    disabled={isLoading || !text.trim()}
                    className={cn(
                      "flex items-center gap-2 px-8 py-3 rounded-2xl font-bold transition-all shadow-md",
                      isLoading || !text.trim()
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-brand-secondary text-white hover:bg-brand-secondary-hover hover:shadow-lg active:scale-95"
                    )}
                  >
                    {isLoading ? (
                      <>
                        <RefreshCcw size={18} className="animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <span>Analyze Patterns</span>
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 animate-pulse">
                  <AlertTriangle size={20} />
                  <p className="font-medium">{error}</p>
                </div>
              )}

              {/* Educational Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-sm font-bold text-text-main/40 uppercase tracking-widest">Common Techniques</h3>
                  <button 
                    onClick={() => setCurrentView('GLOSSARY')}
                    className="text-xs font-bold text-brand-primary hover:text-brand-primary-hover flex items-center gap-1 transition-colors"
                  >
                    View Full Glossary <ArrowRight size={12} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {GASLIGHTING_GLOSSARY.map((item) => (
                    <div key={item.name} className="p-6 bg-white rounded-3xl border border-natural-border group hover:border-brand-primary transition-colors shadow-sm cursor-pointer" onClick={() => setCurrentView('GLOSSARY')}>
                      <div className="w-12 h-12 rounded-2xl bg-natural-muted flex items-center justify-center text-brand-primary mb-4">
                        <item.icon size={24} />
                      </div>
                      <h3 className="font-bold text-text-heading mb-2">{item.name}</h3>
                      <p className="text-sm text-text-main/70 leading-relaxed font-sans">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-10"
            >
              {/* Summary Header */}
              <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-sm border border-natural-border relative overflow-hidden flex flex-col md:flex-row items-center gap-10">
                <div className="absolute top-0 right-0 p-8 flex flex-col items-end opacity-5 pointer-events-none">
                   <ShieldCheck className="w-48 h-48 -mr-12 -mt-12 text-brand-primary" />
                </div>

                <div className="shrink-0 w-48 h-48 relative">
                   <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          startAngle={180}
                          endAngle={0}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={0}
                          dataKey="value"
                          stroke="none"
                        >
                          <Cell key={`cell-0`} fill={result.overallRating > 7 ? SEVERITY_COLORS.high : result.overallRating > 3 ? SEVERITY_COLORS.medium : '#10b981'} />
                          <Cell key={`cell-1`} fill="#f1f5f9" />
                        </Pie>
                      </PieChart>
                   </ResponsiveContainer>
                   <div className="absolute inset-0 flex flex-col items-center justify-center pt-10">
                      <span className="text-4xl font-bold font-mono text-text-heading">{result.overallRating * 10}</span>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Score</span>
                   </div>
                </div>

                <div className="relative z-10 flex-1 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="px-4 py-1 bg-natural-muted text-text-main/60 rounded-full text-[10px] font-bold tracking-widest uppercase">
                        CLARITY Analysis
                      </span>
                      <div className={cn(
                        "px-4 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase",
                        result.overallRating > 7 ? "bg-red-50 text-red-700" : 
                        result.overallRating > 3 ? "bg-brand-secondary/10 text-brand-secondary" : 
                        "bg-brand-primary/10 text-brand-primary"
                      )}>
                        {result.overallRating > 7 ? "High Manipulation" : 
                        result.overallRating > 3 ? "Moderate Concern" : 
                        "Low Concern"}
                      </div>
                    </div>

                    <div className="relative">
                      <button 
                        onClick={() => setShowExportMenu(!showExportMenu)}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-natural-border rounded-xl text-xs font-bold text-text-main hover:bg-gray-50 transition-colors shadow-sm"
                      >
                        <Download size={14} />
                        Extract Report
                      </button>
                      
                      <AnimatePresence>
                        {showExportMenu && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute right-0 mt-2 w-48 bg-white border border-natural-border rounded-2xl shadow-xl z-20 overflow-hidden"
                          >
                            <div className="p-2 space-y-1">
                              <button 
                                onClick={() => exportData('txt')}
                                className="w-full flex items-center gap-3 px-3 py-2 text-left text-xs font-medium hover:bg-natural-muted rounded-lg transition-colors"
                              >
                                <FileText size={14} className="text-gray-400" />
                                Text (.txt)
                              </button>
                              <button 
                                onClick={() => exportData('csv')}
                                className="w-full flex items-center gap-3 px-3 py-2 text-left text-xs font-medium hover:bg-natural-muted rounded-lg transition-colors"
                              >
                                <Table size={14} className="text-gray-400" />
                                Table (.csv)
                              </button>
                              <button 
                                onClick={() => {
                                  exportData('txt');
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2 text-left text-xs font-medium hover:bg-natural-muted rounded-lg transition-colors"
                              >
                                <Copy size={14} className="text-gray-400" />
                                Copy All
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <h2 className="text-3xl font-serif text-text-heading leading-tight">
                    {result.summary}
                  </h2>
                </div>
              </div>

              {/* Detected Techniques */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-gray-900 px-2 flex items-center gap-2">
                  <MessageSquareWarning size={20} className="text-indigo-600" />
                  Detected Techniques
                </h3>
                
                {result.detectedTechniques.length === 0 ? (
                  <div className="p-12 text-center bg-white border border-dashed border-natural-border rounded-3xl">
                    <ShieldCheck className="w-12 h-12 text-brand-primary mx-auto mb-4" />
                    <p className="text-text-main/50 font-sans font-medium">No malicious manipulation techniques detected.</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {result.detectedTechniques.map((item, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white rounded-3xl shadow-sm border border-natural-border overflow-hidden flex flex-col md:flex-row"
                      >
                        <div className="p-8 flex-1 space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <span className="w-8 h-8 rounded-full bg-natural-muted text-text-main/60 flex items-center justify-center font-bold text-xs">
                                {idx + 1}
                               </span>
                               <h4 className="font-serif font-bold text-lg text-text-heading">{item.technique}</h4>
                            </div>
                            <div className={cn(
                              "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest",
                              item.severity === 'high' ? "bg-red-100 text-red-600" :
                              item.severity === 'medium' ? "bg-amber-100 text-amber-600" :
                              "bg-blue-100 text-blue-600"
                            )}>
                              {item.severity} severity
                            </div>
                          </div>
                          
                          <blockquote className="pl-4 border-l-4 border-natural-muted italic text-text-main/60 font-sans">
                             "{item.quote}"
                          </blockquote>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Interpretation</h5>
                              <button 
                                onClick={() => {
                                  navigator.clipboard.writeText(`${item.technique}\nQuote: "${item.quote}"\nAnalysis: ${item.explanation}\nSuggestion: ${item.suggestion}`);
                                }}
                                className="text-[10px] bg-natural-muted hover:bg-brand-primary/10 text-gray-400 hover:text-brand-primary px-2 py-1 rounded transition-colors uppercase font-bold"
                              >
                                Copy detail
                              </button>
                            </div>
                            <div className="text-text-main/80 leading-relaxed text-sm prose prose-sm prose-stone max-w-none font-sans">
                              <Markdown>{item.explanation}</Markdown>
                            </div>
                          </div>
                        </div>

                        <div className="p-8 bg-brand-primary text-white md:w-80 space-y-4">
                           <div className="flex items-center gap-2 opacity-70 font-bold text-[10px] uppercase tracking-widest">
                              <AlertCircle size={16} />
                              <span>Growth Point</span>
                           </div>
                           <div className="text-sm leading-relaxed prose prose-sm prose-invert font-sans">
                              <Markdown>{item.suggestion}</Markdown>
                           </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reassurance Footer */}
              <div className="bg-brand-secondary rounded-3xl p-8 sm:p-10 text-white shadow-md relative overflow-hidden">
                 <div className="relative z-10 flex flex-col sm:flex-row items-center gap-8 text-center sm:text-left">
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                      <ShieldCheck size={40} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-serif font-bold">Trust your gut.</h3>
                      <p className="opacity-90 leading-relaxed max-w-xl font-sans">
                        {result.reassurance}
                      </p>
                    </div>
                 </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between pt-8 gap-6 border-t border-natural-border">
                <button 
                  onClick={reset}
                  className="flex items-center gap-2 text-text-main/50 font-bold hover:text-brand-primary transition-colors uppercase text-[10px] tracking-widest"
                >
                  <RefreshCcw size={18} />
                  <span>Start a new session</span>
                </button>
                <div className="flex items-center gap-4">
                  <a 
                    href="https://www.thehotline.org/" 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-2 text-[10px] font-bold text-text-main/40 hover:text-brand-primary transition-colors tracking-widest uppercase"
                  >
                    Resources <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-4xl mx-auto px-6 py-12 text-center space-y-4 border-t border-natural-border/50">
        <div className="flex flex-col items-center gap-4 mb-4">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setCurrentView('REFERRAL')}
              className="text-[10px] font-bold uppercase tracking-widest text-brand-secondary hover:underline cursor-pointer flex items-center gap-2"
            >
              <Gift size={12} />
              Earn Free Trial
            </button>
            <button 
              onClick={() => setCurrentView('FEEDBACK')}
              className="text-[10px] font-bold uppercase tracking-widest text-text-main/60 hover:text-brand-primary cursor-pointer flex items-center gap-2"
            >
              <MessageSquare size={12} />
              Feedback & Suggestions
            </button>
            <div className="w-px h-3 bg-natural-border" />
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-300">
              {text.length} characters
            </div>
          </div>
          
          {tier === 'FREE' ? (
            <button 
              onClick={() => setShowSecretInput(!showSecretInput)}
              className="text-[10px] font-bold text-text-main/20 hover:text-brand-secondary transition-colors uppercase tracking-widest"
            >
              Enter Secret Code
            </button>
          ) : (
            <div className="text-[10px] font-bold text-brand-secondary uppercase tracking-widest flex items-center gap-2">
              <ShieldCheck size={12} />
              Tier 2 Active • Live Analyze Enabled
            </div>
          )}

          <AnimatePresence>
            {showSecretInput && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="flex flex-col gap-2 items-center"
              >
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    placeholder="SECRET or TRIAL..."
                    className="px-3 py-1 bg-white border border-natural-border rounded-lg text-xs focus:outline-none focus:border-brand-secondary min-w-[150px]"
                    onKeyDown={(e) => e.key === 'Enter' && unlockSecret()}
                  />
                  <button 
                    onClick={unlockSecret}
                    className="px-3 py-1 bg-brand-secondary text-white text-xs font-bold rounded-lg"
                  >
                    Redeem
                  </button>
                </div>
                <p className="text-[9px] text-gray-400 font-medium">Use "SECRET" for full access or "TRIAL" for 1-time report</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {showHistory && (
            <motion.div 
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white shadow-2xl z-50 p-8 border-l border-natural-border overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-serif text-text-heading">Saved Sessions</h3>
                <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-text-main">
                  <ArrowRight size={24} />
                </button>
              </div>

              {history.length === 0 ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-12 h-12 bg-natural-muted rounded-2xl flex items-center justify-center mx-auto text-gray-400">
                    <History size={24} />
                  </div>
                  <p className="text-sm text-text-main/40 font-bold uppercase tracking-widest">No history yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {history.map((item) => (
                    <button 
                      key={item.id}
                      onClick={() => {
                        setText(item.text);
                        setResult(item.result);
                        setShowHistory(false);
                      }}
                      className="w-full p-4 border border-natural-border rounded-2xl text-left hover:border-brand-primary transition-all group"
                    >
                      <div className="flex justify-between items-start mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        <span>{item.date}</span>
                        <div className="flex items-center gap-1">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            item.result.overallRating > 7 ? "bg-red-400" : "bg-brand-primary"
                          )} />
                          {item.result.overallRating * 10}%
                        </div>
                      </div>
                      <p className="text-sm text-text-main font-sans line-clamp-2 text-text-main/70 italic">
                        "{item.text}"
                      </p>
                    </button>
                  ))}
                  
                  <button 
                    onClick={() => {
                      setHistory([]);
                      localStorage.removeItem('clarity_history');
                    }}
                    className="w-full py-3 text-xs font-bold text-red-500 uppercase tracking-widest hover:bg-red-50 rounded-xl transition-colors mt-8"
                  >
                    Clear History
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSignIn && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-text-heading/60 backdrop-blur-sm"
              onClick={() => setShowSignIn(false)}
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-sm rounded-[32px] p-8 shadow-2xl overflow-hidden relative"
                onClick={e => e.stopPropagation()}
              >
                <div className="text-center space-y-2 mb-8">
                  <h3 className="text-2xl font-serif text-text-heading">Welcome Back</h3>
                  <p className="text-sm text-text-main/60">Secure your insights with your account.</p>
                </div>

                <div className="space-y-3">
                  <button className="w-full flex items-center justify-center gap-3 py-3 border border-natural-border rounded-xl hover:bg-gray-50 transition-colors font-bold text-sm text-text-heading">
                    <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
                    Continue with Google
                  </button>
                  <button className="w-full flex items-center justify-center gap-3 py-3 bg-black text-white rounded-xl hover:bg-gray-900 transition-colors font-bold text-sm">
                    <span className="text-lg"></span>
                    Continue with Apple
                  </button>
                  
                  <div className="flex items-center gap-4 py-4">
                    <div className="flex-1 h-px bg-natural-border" />
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">or</span>
                    <div className="flex-1 h-px bg-natural-border" />
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Email or Number</label>
                      <input 
                        type="text" 
                        placeholder="hello@example.com"
                        className="w-full px-4 py-3 bg-natural-muted border border-transparent rounded-xl focus:bg-white focus:border-brand-primary outline-none transition-all"
                      />
                    </div>
                    <button className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold shadow-md hover:bg-brand-primary-hover transition-all">
                      Continue
                    </button>
                  </div>
                </div>

                <p className="mt-8 text-center text-[10px] text-gray-400 leading-relaxed uppercase tracking-tighter">
                  By signing in, you agree to our <br/> 
                  <span className="underline cursor-pointer">Terms of Service</span> and <span className="underline cursor-pointer">Privacy Policy</span>
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-[10px] font-bold text-text-main/30 tracking-widest uppercase">
          TRUST YOUR GUT • SET BOUNDARIES • YOU ARE NOT ALONE
        </p>
        <p className="text-xs text-text-main/40 max-w-lg mx-auto leading-relaxed">
          Built with care for emotional wellbeing. Clarity is an educational AI tool and not a substitute for professional mental health advice.
        </p>
      </footer>
    </div>
  );
}
