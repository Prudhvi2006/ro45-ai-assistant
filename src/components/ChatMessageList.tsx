import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  Bot,
  User,
  Copy,
  Check,
  RotateCcw,
  ExternalLink,
  Sparkles,
  ArrowDown,
  ChevronsDown,
  AlertCircle,
  Code2,
  GraduationCap,
  FolderGit2,
  Zap,
  Feather,
  Sliders,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Layers,
  MessageSquare,
  Maximize2,
  Minimize2,
  Grid,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Cake,
  PartyPopper,
  Mail,
  Gift,
  Heart,
  Clock,
  Calendar,
  CalendarDays,
  Send,
  Loader2,
  CheckCircle2,
  Edit2,
  Star,
  PlaySquare,
  Download,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import { ChatMessage, BotPersona, UserAccount, CustomUiSettings } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { RoLogo } from './RoLogo';
import { AttachmentGallery } from './AttachmentGallery';
import { GeneratedImageCard } from './GeneratedImageCard';
import { PdfDocumentCard } from './PdfDocumentCard';
import { detectPdfMetadata, downloadGeneratedPdf } from '../utils/pdfGenerator';

interface ChatMessageListProps {
  messages: ChatMessage[];
  currentPersona: BotPersona;
  isStreaming: boolean;
  onRetry: (messageId: string) => void;
  onSendPrompt: (prompt: string) => void;
  onSendImagePrompt?: (prompt: string, options?: { aspectRatio?: string; style?: string }) => void;
  onEditSystemInstruction: () => void;
  currentUser?: UserAccount | null;
  onUpdateUser?: (updated: Partial<UserAccount>) => void;
  theme?: 'light' | 'dark' | string;
  uiSettings?: CustomUiSettings;
  renderHeroInput?: React.ReactNode;
  onOpenImageGen?: () => void;
  onOpenPrepModules?: () => void;
  onOpenProjectsStudio?: () => void;
  onOpenThumbnailStudio?: () => void;
  onOpenUiCustomizer?: () => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  currentPersona,
  isStreaming,
  onRetry,
  onSendPrompt,
  onSendImagePrompt,
  onEditSystemInstruction,
  currentUser,
  onUpdateUser,
  theme = 'dark',
  uiSettings,
  renderHeroInput,
  onOpenImageGen,
  onOpenPrepModules,
  onOpenProjectsStudio,
  onOpenThumbnailStudio,
  onOpenUiCustomizer,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [viewMode, setViewMode] = useState<'chat' | 'gallery'>('chat');
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState<boolean>(() => {
    const saved = localStorage.getItem('gemini_chat_autoscroll');
    return saved !== null ? saved === 'true' : true;
  });

  const isLight = theme === 'light';

  // Image Lightbox State
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name: string } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);

  // Birthday state
  const [isSendingBirthdayMail, setIsSendingBirthdayMail] = useState(false);
  const [birthdayMailNotice, setBirthdayMailNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Time & Date state (updates live)
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Compute Time Greeting
  const timeGreeting = useMemo(() => {
    const hour = currentTime.getHours();
    if (hour >= 5 && hour < 12) {
      return {
        greeting: 'Good morning',
        period: 'Morning',
        icon: <Sunrise className="w-5 h-5 text-amber-400" />,
        subtext: 'Wishing you a bright and energizing start to your day. What goals or questions are on your mind this morning?',
        badgeClass: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
      };
    } else if (hour >= 12 && hour < 17) {
      return {
        greeting: 'Good afternoon',
        period: 'Afternoon',
        icon: <Sun className="w-5 h-5 text-amber-300" />,
        subtext: 'Hope your day is flowing smoothly! Ro is ready to help you brainstorm, code, analyze, or draft ideas.',
        badgeClass: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30',
      };
    } else if (hour >= 17 && hour < 22) {
      return {
        greeting: 'Good evening',
        period: 'Evening',
        icon: <Sunset className="w-5 h-5 text-orange-400" />,
        subtext: 'Winding down or working on an evening project? Ro is right here to collaborate and keep you company.',
        badgeClass: 'bg-orange-950/40 text-orange-300 border-orange-500/30',
      };
    } else {
      return {
        greeting: 'Good night',
        period: 'Late Night',
        icon: <Moon className="w-5 h-5 text-indigo-400" />,
        subtext: 'Late hours are wonderful for quiet focus and creative breakthroughs. Ro is always up and by your side.',
        badgeClass: 'bg-indigo-950/50 text-indigo-300 border-indigo-500/30',
      };
    }
  }, [currentTime]);

  // Check if today is the user's birthday
  const isBirthdayToday = useMemo(() => {
    const birthdayStr = currentUser?.birthday;
    if (!birthdayStr) return false;

    const now = currentTime;
    const currentMonth = (now.getMonth() + 1).toString().padStart(2, '0');
    const currentDay = now.getDate().toString().padStart(2, '0');

    const parts = birthdayStr.split('-');
    if (parts.length === 3) {
      return parts[1] === currentMonth && parts[2] === currentDay;
    } else if (parts.length === 2) {
      return parts[0] === currentMonth && parts[1] === currentDay;
    }
    return false;
  }, [currentUser?.birthday, currentTime]);

  const currentYear = currentTime.getFullYear();
  const mailAlreadySentThisYear = currentUser?.lastBirthdayMailSentYear === currentYear;

  // Send Birthday Mail Handler
  const handleSendBirthdayMail = async (overrideEmail?: string, overrideName?: string) => {
    const targetEmail = overrideEmail || currentUser?.email || 'pardhupavan457@gmail.com';
    const targetName = overrideName || currentUser?.name || 'Friend';

    setIsSendingBirthdayMail(true);
    setBirthdayMailNotice(null);

    try {
      const res = await fetch('/api/user/send-birthday-mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          name: targetName,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to dispatch birthday email.');
      }

      if (onUpdateUser) {
        onUpdateUser({ lastBirthdayMailSentYear: currentYear });
      }

      setBirthdayMailNotice({
        type: 'success',
        message: data.emailSent
          ? `Ro Assistant delivered your birthday celebration email to ${targetEmail}! Check your inbox.`
          : `Birthday greeting dispatched for ${targetName} (${targetEmail})!`,
      });
    } catch (err: any) {
      setBirthdayMailNotice({
        type: 'error',
        message: err.message || 'Could not dispatch birthday email at this moment.',
      });
    } finally {
      setIsSendingBirthdayMail(false);
    }
  };

  // Calculate real-time attachments count and latest attachments
  const allAttachments = useMemo(() => {
    const list: { id: string; name: string; isImage: boolean; dataUrl: string; messageId: string }[] = [];
    messages.forEach((msg) => {
      if (msg.attachments && msg.attachments.length > 0) {
        msg.attachments.forEach((att) => {
          list.push({
            id: att.id,
            name: att.name,
            isImage: att.isImage,
            dataUrl: att.dataUrl,
            messageId: msg.id,
          });
        });
      }
    });
    return list;
  }, [messages]);

  // Handle auto-scroll on new message text / stream updates
  useEffect(() => {
    if (autoScroll && viewMode === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
    }
  }, [messages, isStreaming, autoScroll, viewMode]);

  const toggleAutoScroll = () => {
    setAutoScroll((prev) => {
      const next = !prev;
      localStorage.setItem('gemini_chat_autoscroll', String(next));
      if (next && viewMode === 'chat') {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
      return next;
    });
  };

  const handleScroll = () => {
    if (!containerRef.current || viewMode !== 'chat') return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const isFarFromBottom = scrollHeight - scrollTop - clientHeight > 100;
    setShowScrollBottom(isFarFromBottom);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const handleJumpToMessage = (messageId: string) => {
    setViewMode('chat');
    setTimeout(() => {
      const el = document.getElementById(`chat-message-${messageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMessageId(messageId);
        setTimeout(() => setHighlightedMessageId(null), 3000);
      }
    }, 150);
  };

  const handleCopyText = async (id: string, text: string) => {
    if (!text) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Fallback if clipboard API fails inside iframe
          const textArea = document.createElement('textarea');
          textArea.value = text;
          textArea.style.position = 'fixed';
          textArea.style.left = '-999999px';
          textArea.style.top = '-999999px';
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand('copy');
          textArea.remove();
        }
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const getPersonaIcon = (iconName: string) => {
    switch (iconName) {
      case 'Code2':
        return <Code2 className="w-4 h-4 text-indigo-400" />;
      case 'GraduationCap':
        return <GraduationCap className="w-4 h-4 text-blue-400" />;
      case 'Zap':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'Feather':
        return <Feather className="w-4 h-4 text-pink-400" />;
      case 'Sliders':
        return <Sliders className="w-4 h-4 text-indigo-400" />;
      default:
        return <Bot className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <div className={`flex-1 flex flex-col min-h-0 relative overflow-hidden transition-colors ${
      isLight ? 'bg-white' : 'bg-[#080B11]'
    }`}>
      {/* Top View Mode Switcher & Real-time Attachment Bar (Only when there are messages or attachments) */}
      {messages.length > 0 && (
        <div className={`px-3.5 sm:px-6 py-2.5 border-b backdrop-blur-md z-10 flex flex-wrap items-center justify-between gap-2 shrink-0 transition-colors ${
          isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0A0E17]/95 border-slate-800/80'
        }`}>
          {/* View Mode Tabs */}
          <div className={`flex items-center gap-1.5 p-1 rounded-xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/80 border-slate-800'
          }`}>
            <button
              id="btn-viewmode-chat"
              onClick={() => setViewMode('chat')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'chat'
                  ? isLight
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat Messages</span>
              <span className="text-[10px] opacity-80 font-mono">({messages.length})</span>
            </button>

            <button
              id="btn-viewmode-gallery"
              onClick={() => setViewMode('gallery')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer relative ${
                viewMode === 'gallery'
                  ? isLight
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'bg-cyan-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-cyan-500" />
              <span>Attachment Gallery</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                  allAttachments.length > 0
                    ? viewMode === 'gallery'
                      ? 'bg-white/20 text-white'
                      : 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                    : 'opacity-60'
                }`}
              >
                {allAttachments.length}
              </span>
              {allAttachments.length > 0 && viewMode !== 'gallery' && (
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse absolute -top-0.5 -right-0.5" />
              )}
            </button>
          </div>

          {/* Real-time Gallery Quick Strip / Status */}
          {allAttachments.length > 0 && viewMode === 'chat' && (
            <div className="flex items-center gap-2">
              <span className={`text-[11px] hidden md:inline ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {allAttachments.length} file{allAttachments.length === 1 ? '' : 's'} in session:
              </span>
              <div className="flex items-center -space-x-1.5 overflow-hidden">
                {allAttachments.slice(-4).map((att, aIdx) => (
                  <button
                    key={att.id || aIdx}
                    onClick={() => {
                      setViewMode('gallery');
                    }}
                    className={`w-6 h-6 rounded-md overflow-hidden border hover:scale-110 hover:z-10 transition-transform cursor-pointer ${
                      isLight ? 'border-slate-300 bg-slate-100' : 'border-slate-700 bg-slate-800'
                    }`}
                    title={`View ${att.name} in gallery`}
                  >
                    {att.isImage ? (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-cyan-50 text-cyan-700 text-[8px] font-bold font-mono">
                        DOC
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <button
                id="btn-quick-open-gallery"
                onClick={() => setViewMode('gallery')}
                className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer flex items-center gap-1 ml-1"
              >
                <span>Browse all</span>
                <span className="font-bold">→</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content: Either Gallery or Chat List */}
      {viewMode === 'gallery' ? (
        <AttachmentGallery
          messages={messages}
          onJumpToMessage={handleJumpToMessage}
          onSendPrompt={onSendPrompt}
          onCloseGalleryView={() => setViewMode('chat')}
        />
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-3.5 sm:px-6 md:px-8 py-6 space-y-6 scroll-smooth"
        >
          {messages.length === 0 ? (
            <div className="max-w-3xl mx-auto py-6 sm:py-10 flex flex-col items-center justify-center space-y-6 sm:space-y-8 animate-in fade-in duration-300">
              {/* Centered Hero Title matching screenshot */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-1 shadow-xs border bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gemini 2.5 &amp; 3.7 Intelligence</span>
                </div>
                <h1 className={`text-3xl sm:text-4xl md:text-5xl font-black tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-slate-100'
                }`}>
                  Ask away, {currentUser?.name || 'pardhu'}!
                </h1>
                <p className={`text-sm sm:text-base font-normal max-w-lg mx-auto ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  {timeGreeting.subtext || "What's on your mind today? Ask questions, attach documents, generate ideas, or explore creative modules."}
                </p>
              </div>

              {/* Centered Hero Floating Pill Input */}
              {renderHeroInput && (
                <div className="w-full">
                  {renderHeroInput}
                </div>
              )}

              {/* Quick Feature Action Badges */}
              <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
                {onOpenPrepModules && (
                  <button
                    onClick={onOpenPrepModules}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-slate-50 text-emerald-700 border-emerald-200 shadow-xs'
                        : 'bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Prep Modules</span>
                  </button>
                )}
                {onOpenProjectsStudio && (
                  <button
                    onClick={onOpenProjectsStudio}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-indigo-50 text-indigo-700 border-indigo-200 shadow-xs'
                        : 'bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-300 border-indigo-500/30'
                    }`}
                  >
                    <FolderGit2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Student Projects (Senior Dev)</span>
                  </button>
                )}
                {onOpenImageGen && (
                  <button
                    onClick={onOpenImageGen}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-slate-50 text-purple-700 border-purple-200 shadow-xs'
                        : 'bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 border-purple-500/30'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                    <span>AI Image Studio</span>
                  </button>
                )}
                {onOpenThumbnailStudio && (
                  <button
                    onClick={onOpenThumbnailStudio}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-slate-50 text-rose-700 border-rose-200 shadow-xs'
                        : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    <PlaySquare className="w-3.5 h-3.5 text-rose-500" />
                    <span>YouTube Studio</span>
                  </button>
                )}
              </div>

              {/* STARTER SUGGESTED PROMPTS */}
              <div className="w-full space-y-2.5 text-left pt-2">
                <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                  <span>Suggested Prompts to Explore</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentPersona.suggestedPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      id={`btn-starter-prompt-${idx}`}
                      onClick={() => onSendPrompt(prompt)}
                      className={`p-3.5 rounded-2xl border text-xs leading-relaxed transition-all shadow-xs group cursor-pointer text-left ${
                        isLight
                          ? 'bg-white hover:bg-blue-50/50 border-slate-200/80 hover:border-blue-300 text-slate-700 hover:text-blue-900'
                          : 'bg-slate-900/60 hover:bg-slate-800/80 border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-blue-500 group-hover:translate-x-0.5 transition-transform shrink-0 font-bold">
                          →
                        </span>
                        <span className="font-medium">{prompt}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* TIME-AWARE COMPANION GREETING & BIRTHDAY CARD */}
              <div className={`w-full p-5 rounded-3xl border shadow-xl relative overflow-hidden text-left ${
                isLight
                  ? 'bg-white border-slate-200'
                  : 'bg-gradient-to-b from-[#111827]/90 to-[#0B0F19]/90 border-slate-800/80'
              }`}>
                {/* Subtle top glow line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500 opacity-60" />

                <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b ${
                  isLight ? 'border-slate-100' : 'border-slate-800/80'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs border ${
                      isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-indigo-600/20 border-indigo-500/30'
                    }`}>
                      <RoLogo size="sm" showText={false} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${timeGreeting.badgeClass}`}>
                          {timeGreeting.icon}
                          <span>{timeGreeting.period}</span>
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span>Ro Companion</span>
                        </span>
                      </div>
                      <h2 className={`text-lg sm:text-xl font-bold mt-1 tracking-tight flex items-center gap-2 ${
                        isLight ? 'text-slate-800' : 'text-slate-100'
                      }`}>
                        <span>{timeGreeting.greeting}, {currentUser?.name || 'Friend'}!</span>
                      </h2>
                    </div>
                  </div>

                  {/* Live Clock & Date Badge */}
                  <div className={`flex sm:flex-col items-center sm:items-end justify-between sm:justify-center text-xs px-3 py-1.5 sm:p-0 rounded-xl border sm:border-0 shrink-0 ${
                    isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-900/80 border-slate-800 text-slate-400'
                  }`}>
                    <div className={`flex items-center gap-1.5 font-semibold ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>
                        {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] opacity-70">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* BIRTHDAY CELEBRATION (Displayed only if today is user's actual birthday) */}
                {isBirthdayToday && (
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-amber-950/80 via-purple-950/80 to-pink-950/80 border border-amber-500/50 shadow-xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0 shadow-lg text-lg">
                        🎂
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-amber-200 text-base sm:text-lg flex items-center gap-1.5">
                              <span>Happy Birthday, {currentUser?.name || 'Friend'}!</span>
                              <PartyPopper className="w-4 h-4 text-amber-400 animate-bounce" />
                            </h3>
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 uppercase tracking-wider">
                              Special Day
                            </span>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                          Ro Assistant wishes you an incredible birthday filled with happiness, new breakthroughs, and limitless creativity!
                        </p>

                        <div className="pt-2 flex flex-wrap items-center gap-2.5">
                          <button
                            id="btn-send-birthday-mail"
                            onClick={() => handleSendBirthdayMail()}
                            disabled={isSendingBirthdayMail}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-amber-800/60 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:cursor-not-allowed"
                          >
                            {isSendingBirthdayMail ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Sending Birthday Mail...</span>
                              </>
                            ) : (
                              <>
                                <Mail className="w-3.5 h-3.5" />
                                <span>
                                  {mailAlreadySentThisYear
                                    ? `Re-send Birthday Mail to ${currentUser?.email || 'Inbox'}`
                                    : `Send Ro Birthday Mail to ${currentUser?.email || 'Inbox'}`}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* CURRENT PERSONA & ROLE BAR */}
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-600/30 text-indigo-400 flex items-center justify-center text-xs font-bold">
                      {getPersonaIcon(currentPersona.iconName)}
                    </div>
                    <h3 className="font-bold text-slate-200 text-sm">
                      {currentPersona.name}
                    </h3>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] border border-slate-700">
                    <span>Role: {currentPersona.roleTitle}</span>
                    <button
                      id="btn-edit-role-banner"
                      onClick={onEditSystemInstruction}
                      className="text-indigo-400 hover:text-indigo-300 font-medium underline ml-1 cursor-pointer"
                    >
                      Customize
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {currentPersona.description}
                </p>
              </div>

              {/* STARTER SUGGESTED PROMPTS */}
              <div className="pt-1 space-y-2.5 text-left">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Suggested Prompts to Start</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentPersona.suggestedPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      id={`btn-starter-prompt-${idx}`}
                      onClick={() => onSendPrompt(prompt)}
                      className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-900/60 hover:border-indigo-500/50 hover:bg-indigo-500/10 text-slate-300 hover:text-slate-100 text-xs leading-relaxed transition-all shadow-sm group cursor-pointer text-left"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform shrink-0 font-bold">
                          →
                        </span>
                        <span className="font-medium">{prompt}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const isLastMessage = index === messages.length - 1;
                const isHighlighted = highlightedMessageId === msg.id;

                return (
                  <div
                    key={msg.id}
                    id={`chat-message-${msg.id}`}
                    className={`flex gap-3 sm:gap-4 transition-all duration-300 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {/* Bot Avatar */}
                    {!isUser && (
                      <div className="shrink-0 mt-0.5">
                        <RoLogo size="xs" showText={false} />
                      </div>
                    )}

                    {/* Message Bubble Container */}
                    <div
                      className={`group relative max-w-[88%] sm:max-w-[80%] ${
                        isUser ? 'text-right' : 'text-left'
                      }`}
                    >
                      {/* Sender Name & Timestamp */}
                      <div
                        className={`flex items-center gap-2 mb-1 text-[11px] ${
                          isLight ? 'text-slate-400' : 'text-slate-500'
                        } ${
                          isUser ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <span className={`font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                          {isUser ? 'You' : currentPersona.name}
                        </span>
                        {!isUser && msg.modelUsed && (
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                            isLight ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-indigo-950/60 text-indigo-300 border border-indigo-500/30'
                          }`}>
                            {msg.modelUsed}
                          </span>
                        )}
                        <span>•</span>
                        <span>
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Bubble Content */}
                      <div
                        className={`p-3.5 sm:p-4 rounded-2xl ${
                          uiSettings?.fontSize === 'sm'
                            ? 'text-[14px]'
                            : uiSettings?.fontSize === 'lg'
                            ? 'text-[16px]'
                            : 'text-[15px]'
                        } leading-relaxed transition-all duration-300 relative ${
                          isUser
                            ? isLight
                              ? 'bg-blue-600 text-white rounded-tr-xs shadow-md shadow-blue-500/10 font-normal selection:bg-blue-800'
                              : 'bg-indigo-600 text-white rounded-tr-xs shadow-lg shadow-indigo-500/10 font-normal selection:bg-indigo-800'
                            : uiSettings?.bubbleStyle === 'glass'
                            ? isLight
                              ? 'bg-white/80 backdrop-blur-md border border-slate-200/90 rounded-tl-xs shadow-lg text-slate-850'
                              : 'bg-slate-900/60 backdrop-blur-md border border-slate-700/60 rounded-tl-xs shadow-xl text-slate-100'
                            : uiSettings?.bubbleStyle === 'bordered'
                            ? isLight
                              ? 'bg-white border-2 border-indigo-400 rounded-tl-xs shadow-xs text-slate-900'
                              : 'bg-slate-950/90 border-2 border-indigo-500/50 rounded-tl-xs shadow-lg text-slate-100'
                            : uiSettings?.bubbleStyle === 'minimal'
                            ? isLight
                              ? 'bg-transparent border border-slate-300 rounded-tl-xs text-slate-900'
                              : 'bg-transparent border border-slate-700/80 rounded-tl-xs text-slate-100'
                            : isLight
                            ? 'bg-white border border-slate-200/90 rounded-tl-xs shadow-xs text-slate-850'
                            : 'bg-slate-850 border border-slate-700/60 rounded-tl-xs shadow-md text-slate-100 backdrop-blur-xs'
                        } ${
                          isHighlighted
                            ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-950 scale-[1.01]'
                            : ''
                        }`}
                      >
                        {/* Quick Top-Right Raw Markdown Copy Button for AI Messages */}
                        {!isUser && msg.content && (
                          <button
                            id={`btn-bubble-copy-markdown-${msg.id}`}
                            onClick={() => handleCopyText(msg.id, msg.content)}
                            className={`absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border shadow-xs cursor-pointer ${
                              copiedId === msg.id
                                ? isLight
                                  ? 'bg-blue-50 border-blue-300 text-blue-700 opacity-100'
                                  : 'bg-indigo-950/90 border-indigo-500/80 text-indigo-300 opacity-100'
                                : isLight
                                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
                                : 'bg-slate-900/85 hover:bg-slate-800 border-slate-700/80 text-slate-400 hover:text-slate-200'
                            }`}
                            title="Copy raw markdown response to clipboard"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span className="text-[10px] font-semibold">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span className="text-[10px]">Copy Markdown</span>
                              </>
                            )}
                          </button>
                        )}

                        {/* Render Attachments if present */}
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="space-y-2 mb-3">
                            <div className="flex flex-wrap gap-2.5">
                              {msg.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className={`rounded-2xl overflow-hidden border transition-all ${
                                    isUser
                                      ? 'bg-indigo-700/60 border-indigo-400/40 text-white'
                                      : isLight
                                      ? 'bg-slate-100 border-slate-200 text-slate-800'
                                      : 'bg-slate-900/90 border-slate-700/80 text-slate-200'
                                  }`}
                                >
                                  {att.isVideo ? (
                                    <div className="space-y-1 group/vid relative flex flex-col p-1">
                                      <div className="relative overflow-hidden bg-black/40 rounded-xl flex items-center justify-center">
                                        <video
                                          src={att.dataUrl}
                                          controls
                                          playsInline
                                          className="max-w-full sm:max-w-md max-h-[360px] w-auto h-auto rounded-xl bg-black"
                                        />
                                      </div>
                                      <div className="px-2 py-1 text-[11px] font-mono opacity-80 flex items-center justify-between gap-2">
                                        <span className="truncate max-w-[200px] text-rose-300">🎬 {att.name}</span>
                                        <a
                                          href={att.dataUrl}
                                          download={att.name}
                                          className="text-xs text-rose-400 hover:text-rose-300 font-sans underline"
                                        >
                                          Download
                                        </a>
                                      </div>
                                    </div>
                                  ) : att.isAudio ? (
                                    <div className="p-3 space-y-2 min-w-[240px] sm:min-w-[300px]">
                                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                                        <span>🎵 {att.name}</span>
                                      </div>
                                      <audio src={att.dataUrl} controls className="w-full h-9 rounded-lg" />
                                      <div className="flex justify-end">
                                        <a
                                          href={att.dataUrl}
                                          download={att.name}
                                          className="text-[11px] text-emerald-400 hover:text-emerald-300 underline"
                                        >
                                          Save Audio
                                        </a>
                                      </div>
                                    </div>
                                  ) : att.isImage ? (
                                    <div className="space-y-1 group/img relative flex flex-col">
                                      <div className="relative overflow-hidden bg-black/20 rounded-xl flex items-center justify-center">
                                        <img
                                          src={att.dataUrl}
                                          alt={att.name}
                                          className="max-w-full sm:max-w-md max-h-[380px] w-auto h-auto object-contain rounded-xl cursor-pointer hover:opacity-95 transition-opacity"
                                          referrerPolicy="no-referrer"
                                          onClick={() => {
                                            setLightboxImage({ src: att.dataUrl, name: att.name });
                                            setLightboxZoom(1);
                                          }}
                                        />
                                        <button
                                          onClick={() => {
                                            setLightboxImage({ src: att.dataUrl, name: att.name });
                                            setLightboxZoom(1);
                                          }}
                                          className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-white opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center gap-1 text-[10px] backdrop-blur-xs cursor-pointer"
                                          title="Open Full Image"
                                        >
                                          <Maximize2 className="w-3 h-3" />
                                          <span>Fit View</span>
                                        </button>
                                      </div>
                                      <div className="px-2.5 py-1.5 text-[11px] font-mono opacity-80 flex items-center justify-between gap-2">
                                        <span className="truncate max-w-[200px]">{att.name}</span>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            onClick={() => {
                                              setLightboxImage({ src: att.dataUrl, name: att.name });
                                              setLightboxZoom(1);
                                            }}
                                            className="text-cyan-400 hover:text-cyan-300 font-sans text-[10px] underline cursor-pointer"
                                          >
                                            View Full
                                          </button>
                                          <button
                                            onClick={() => setViewMode('gallery')}
                                            className="text-indigo-400 hover:text-indigo-300 font-sans text-[10px] underline cursor-pointer"
                                          >
                                            Gallery
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 p-2.5">
                                      <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                                      <div className="text-xs font-medium truncate max-w-[180px]">
                                        {att.name}
                                      </div>
                                      <button
                                        onClick={() => setViewMode('gallery')}
                                        className="text-[10px] text-cyan-400 hover:text-cyan-300 ml-1 cursor-pointer"
                                      >
                                        [View]
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {isUser ? (
                          <div className="whitespace-pre-wrap leading-relaxed text-left text-white">
                            {msg.content}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {/* Render AI Generated Image Card (ChatGPT DALL-E / Imagen style) */}
                            {msg.generatedImage && (
                              <div className="my-1">
                                <GeneratedImageCard
                                  data={msg.generatedImage}
                                  isLight={isLight}
                                  onRegenerate={(prompt, opts) => {
                                    if (onSendImagePrompt) {
                                      onSendImagePrompt(prompt, opts);
                                    } else {
                                      onSendPrompt(`Create image: ${prompt}`);
                                    }
                                  }}
                                  onOpenLightbox={(src, name) => {
                                    setLightboxImage({ src, name });
                                    setLightboxZoom(1);
                                  }}
                                />
                              </div>
                            )}

                             {msg.content ? (
                              <MarkdownRenderer content={msg.content} isLight={isLight} />
                            ) : null}

                            {/* Render PDF Document Card if generated/requested or structured document */}
                            {!isUser && msg.content && (
                              (() => {
                                const previousUserMsg = index > 0 ? messages[index - 1] : null;
                                const pdfMeta =
                                  msg.pdfDocument ||
                                  detectPdfMetadata(msg.content, previousUserMsg?.role === 'user' ? previousUserMsg.content : undefined);

                                if (pdfMeta) {
                                  return (
                                    <div className="my-2">
                                      <PdfDocumentCard
                                        title={pdfMeta.title}
                                        filename={pdfMeta.filename}
                                        duration={pdfMeta.duration}
                                        category={pdfMeta.category}
                                        content={msg.content}
                                        isLight={isLight}
                                      />
                                    </div>
                                  );
                                }
                                return null;
                              })()
                            )}

                            {/* Subtle 'Ro is typing...' animation while stream is active */}
                            {(msg.isStreaming || (isLastMessage && isStreaming && !msg.error)) && (
                              <div
                                className={`flex items-center gap-2 select-none animate-in fade-in duration-150 ${
                                  msg.content
                                    ? isLight
                                      ? 'pt-2 mt-1 border-t border-slate-200/80'
                                      : 'pt-2 mt-1 border-t border-slate-700/50'
                                    : 'py-1'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 shadow-xs">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isLight ? 'bg-indigo-600' : 'bg-indigo-400'
                                    } animate-bounce`}
                                    style={{ animationDelay: '0ms' }}
                                  />
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isLight ? 'bg-indigo-600' : 'bg-indigo-400'
                                    } animate-bounce`}
                                    style={{ animationDelay: '150ms' }}
                                  />
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isLight ? 'bg-indigo-600' : 'bg-indigo-400'
                                    } animate-bounce`}
                                    style={{ animationDelay: '300ms' }}
                                  />
                                </div>
                                <span
                                  className={`text-[11px] font-medium tracking-wide ${
                                    isLight ? 'text-indigo-700' : 'text-indigo-300'
                                  }`}
                                >
                                  Ro is typing...
                                </span>
                              </div>
                            )}

                            {/* Error state */}
                            {msg.error && (
                              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs flex flex-col gap-2">
                                <div className="flex items-start gap-2">
                                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                                  <div className="flex-1">
                                    <p className="font-semibold text-red-200">Generation Notice</p>
                                    <p className="mt-0.5 text-slate-300 leading-relaxed">{msg.error}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 pt-1 border-t border-red-900/50">
                                  <button
                                    onClick={() => onRetry(msg.id)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-900/60 hover:bg-red-800/80 text-red-100 font-medium text-[11px] transition-colors cursor-pointer border border-red-700/60"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Retry generation</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Grounding Sources (Search Results) */}
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="pt-2.5 mt-2.5 border-t border-slate-700/60">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                  Sources & Citations
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {msg.sources.map((src, sIdx) => (
                                    <a
                                      key={sIdx}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-indigo-950/80 text-indigo-300 text-[11px] font-medium transition-colors max-w-xs truncate border border-slate-700/80 hover:border-indigo-500/50"
                                    >
                                      <span className="truncate">{src.title}</span>
                                      <ExternalLink className="w-3 h-3 text-indigo-400 shrink-0" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action row below message */}
                      <div
                        className={`flex items-center gap-2 mt-2 transition-opacity ${
                          isUser
                            ? 'justify-end opacity-0 group-hover:opacity-100'
                            : 'justify-start opacity-90 group-hover:opacity-100'
                        }`}
                      >
                        {!isUser && msg.content && (
                          <>
                            <button
                              id={`btn-copy-assistant-msg-${msg.id}`}
                              onClick={() => handleCopyText(msg.id, msg.content)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                                copiedId === msg.id
                                  ? 'bg-indigo-950/80 border-indigo-500/60 text-indigo-300 shadow-sm'
                                  : 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                              }`}
                              title="Copy assistant response to clipboard"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-indigo-400" />
                                  <span className="text-[11px] font-semibold text-indigo-300">
                                    Copied to clipboard!
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span className="text-[11px]">Copy Text</span>
                                </>
                              )}
                            </button>

                            <button
                              id={`btn-export-pdf-${msg.id}`}
                              onClick={() => {
                                const previousUserMsg = index > 0 ? messages[index - 1] : null;
                                const meta = detectPdfMetadata(msg.content, previousUserMsg?.role === 'user' ? previousUserMsg.content : undefined);
                                downloadGeneratedPdf(msg.content, {
                                  title: meta?.title || 'Document_Export',
                                  filename: meta?.filename || 'Document.pdf',
                                  duration: meta?.duration,
                                  category: meta?.category || 'Formatted Document',
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border bg-slate-900/60 hover:bg-rose-950/50 border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 shadow-xs"
                              title="Download as formatted PDF"
                            >
                              <FileText className="w-3.5 h-3.5 text-rose-400" />
                              <span className="text-[11px]">Download PDF</span>
                            </button>
                          </>
                        )}

                        {isUser && (
                          <button
                            id={`btn-copy-user-msg-${msg.id}`}
                            onClick={() => handleCopyText(msg.id, msg.content)}
                            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors text-xs flex items-center gap-1 cursor-pointer"
                            title="Copy text"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-indigo-400" />
                                <span className="text-[10px] text-indigo-400 font-medium">
                                  Copied
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Copy</span>
                              </>
                            )}
                          </button>
                        )}

                        {!isUser && !msg.isStreaming && isLastMessage && (
                          <button
                            id={`btn-retry-msg-${msg.id}`}
                            onClick={() => onRetry(msg.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 transition-colors text-xs cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span className="text-[11px]">Regenerate</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* User Avatar */}
                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5 shadow-sm font-semibold text-xs">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Active Companion Typing Indicator Row if streaming and waiting for first token */}
              {isStreaming && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
                <div className="flex gap-3 sm:gap-4 justify-start animate-in fade-in duration-200">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 border border-indigo-500/40 flex items-center justify-center shrink-0 mt-0.5 shadow-lg shadow-indigo-500/20 text-white font-bold text-xs">
                    {getPersonaIcon(currentPersona.iconName)}
                  </div>
                  <div className="max-w-[88%] sm:max-w-[80%] text-left">
                    <div className={`flex items-center gap-2 mb-1 text-[11px] ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>
                      <span className={`font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        {currentPersona.name}
                      </span>
                    </div>
                    <div className={`p-3.5 sm:p-4 rounded-2xl rounded-tl-xs border shadow-sm ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-800'
                        : 'bg-slate-850 border-slate-700/60 text-slate-100'
                    }`}>
                      <div className="flex items-center gap-2 text-xs select-none">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 shadow-xs">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-indigo-600' : 'bg-indigo-400'} animate-bounce`}
                            style={{ animationDelay: '0ms' }}
                          />
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-indigo-600' : 'bg-indigo-400'} animate-bounce`}
                            style={{ animationDelay: '150ms' }}
                          />
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-indigo-600' : 'bg-indigo-400'} animate-bounce`}
                            style={{ animationDelay: '300ms' }}
                          />
                        </div>
                        <span className={`text-[11px] font-medium tracking-wide ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>
                          Ro is typing...
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}

          {/* Floating Scroll to Bottom & Auto-scroll Controls */}
          {messages.length > 0 && (showScrollBottom || isStreaming || !autoScroll) && (
            <div className="fixed bottom-24 right-4 sm:right-8 z-20 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
              {/* Auto-scroll Toggle Pill */}
              <button
                id="btn-toggle-auto-scroll"
                onClick={toggleAutoScroll}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border shadow-xl backdrop-blur-md transition-all cursor-pointer ${
                  autoScroll
                    ? 'bg-slate-900/90 hover:bg-slate-800 border-indigo-500/40 text-indigo-200'
                    : 'bg-amber-950/80 hover:bg-amber-900/90 border-amber-500/50 text-amber-200 ring-1 ring-amber-500/30'
                }`}
                title={
                  autoScroll
                    ? 'Auto-scroll is ON. Automatically keeps viewport at newest content.'
                    : 'Auto-scroll is PAUSED. Click to resume auto-scrolling.'
                }
              >
                <ChevronsDown
                  className={`w-3.5 h-3.5 ${
                    autoScroll && isStreaming ? 'text-indigo-400 animate-bounce' : ''
                  }`}
                />
                <span className="text-[11px]">
                  {autoScroll ? 'Auto-scroll ON' : 'Auto-scroll PAUSED'}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    autoScroll
                      ? isStreaming
                        ? 'bg-emerald-400 animate-ping'
                        : 'bg-emerald-500'
                      : 'bg-amber-400'
                  }`}
                />
              </button>

              {/* Jump to bottom button */}
              {showScrollBottom && (
                <button
                  id="btn-scroll-bottom"
                  onClick={scrollToBottom}
                  className="p-2 rounded-full bg-slate-900/90 text-slate-200 shadow-xl border border-slate-700 hover:bg-slate-800 hover:border-slate-600 hover:text-white transition-all cursor-pointer backdrop-blur-md"
                  title="Scroll to bottom"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* High-Resolution Full Image Lightbox Modal */}
          {lightboxImage && (
            <div
              className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200"
              onClick={() => setLightboxImage(null)}
            >
              {/* Top Controls Bar */}
              <div
                className="absolute top-4 inset-x-4 max-w-4xl mx-auto flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-white shadow-2xl backdrop-blur-md z-10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <ImageIcon className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="text-xs font-mono font-medium truncate max-w-xs sm:max-w-md">
                    {lightboxImage.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Zoom Controls */}
                  <div className="flex items-center gap-1 bg-slate-800 rounded-xl p-1 border border-slate-700">
                    <button
                      onClick={() => setLightboxZoom((prev) => Math.max(0.5, prev - 0.25))}
                      className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-mono px-1 text-slate-300">
                      {Math.round(lightboxZoom * 100)}%
                    </span>
                    <button
                      onClick={() => setLightboxZoom((prev) => Math.min(3, prev + 0.25))}
                      className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setLightboxZoom(1)}
                      className="px-2 py-1 rounded-lg hover:bg-slate-700 text-[10px] font-semibold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer"
                      title="Reset Fit"
                    >
                      Fit Screen
                    </button>
                  </div>

                  {/* Download */}
                  <a
                    href={lightboxImage.src}
                    download={lightboxImage.name || 'image'}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                    title="Download Original Image"
                  >
                    <Download className="w-4 h-4" />
                  </a>

                  {/* Close */}
                  <button
                    onClick={() => setLightboxImage(null)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 hover:text-rose-300 text-slate-400 border border-slate-700 transition-colors cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Centered Image Container */}
              <div
                className="max-w-[95vw] max-h-[82vh] overflow-auto p-4 flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={lightboxImage.src}
                  alt={lightboxImage.name}
                  className="max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl border border-slate-800 transition-transform duration-150"
                  style={{ transform: `scale(${lightboxZoom})` }}
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
