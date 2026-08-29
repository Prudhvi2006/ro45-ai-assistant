import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Sliders,
  Globe,
  Download,
  PanelLeft,
  ChevronDown,
  Sparkles,
  Zap,
  Cpu,
  Brain,
  Trash2,
  Check,
  Share2,
  Activity,
  Hash,
  LogOut,
  User as UserIcon,
  Play,
  BookOpen,
  Image as ImageIcon,
  Wand2,
  HelpCircle,
  Keyboard,
  FileText,
  FileDown,
  Settings,
} from 'lucide-react';
import { BotPersona, ModelOption, ChatMessage, UserAccount } from '../types';
import { AVAILABLE_MODELS } from '../data/personas';
import { RoLogo } from './RoLogo';
import { StudioDropdown } from './StudioDropdown';
import { Palette } from 'lucide-react';

interface ChatHeaderProps {
  currentPersona: BotPersona;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  systemInstruction: string;
  onOpenPersonaDrawer: () => void;
  onOpenHistorySidebar: () => void;
  onNewChat: () => void;
  onClearMessages: () => void;
  useSearchGrounding: boolean;
  onToggleSearchGrounding: () => void;
  messageCount: number;
  onExportMarkdown: () => void;
  onExportPdf?: () => void;
  messages: ChatMessage[];
  currentUser?: UserAccount | null;
  onLogout?: () => void;
  onOpenThumbnailStudio?: () => void;
  onOpenPrepModules?: () => void;
  onOpenProjectsStudio?: () => void;
  onOpenLogoStudio?: () => void;
  onOpenImageGen?: () => void;
  onOpenVideoStudio?: () => void;
  onOpenMusicStudio?: () => void;
  onOpenHelp?: () => void;
  onOpenUiCustomizer?: () => void;
  onOpenSettings?: () => void;
  theme?: 'light' | 'dark' | string;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  currentPersona,
  selectedModel,
  onSelectModel,
  systemInstruction,
  onOpenPersonaDrawer,
  onOpenHistorySidebar,
  onNewChat,
  onClearMessages,
  useSearchGrounding,
  onToggleSearchGrounding,
  messageCount,
  onExportMarkdown,
  onExportPdf,
  messages,
  currentUser,
  onLogout,
  onOpenThumbnailStudio,
  onOpenPrepModules,
  onOpenProjectsStudio,
  onOpenLogoStudio,
  onOpenImageGen,
  onOpenVideoStudio,
  onOpenMusicStudio,
  onOpenHelp,
  onOpenUiCustomizer,
  onOpenSettings,
  theme = 'dark',
}) => {
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [actionsDropdownOpen, setActionsDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const actionsDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  const isLight = theme === 'light';

  const activeModelObj =
    AVAILABLE_MODELS.find((m) => m.id === selectedModel) || AVAILABLE_MODELS[0];

  // Compute character and approximate token counts
  const stats = React.useMemo(() => {
    let charCount = 0;
    let userChars = 0;
    let botChars = 0;

    if (messages && messages.length > 0) {
      for (const m of messages) {
        const len = m.content ? m.content.length : 0;
        charCount += len;
        if (m.role === 'user') {
          userChars += len;
        } else {
          botChars += len;
        }
      }
    }

    const sysLen = systemInstruction ? systemInstruction.length : 0;
    const totalCharsWithSys = charCount + sysLen;
    // Standard ~4 characters per token estimate
    const approxTokens = Math.ceil(totalCharsWithSys / 4);

    return {
      messageChars: charCount,
      totalChars: totalCharsWithSys,
      approxTokens,
      userChars,
      botChars,
      sysChars: sysLen,
    };
  }, [messages, systemInstruction]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modelDropdownRef.current &&
        !modelDropdownRef.current.contains(event.target as Node)
      ) {
        setModelDropdownOpen(false);
      }
      if (
        actionsDropdownRef.current &&
        !actionsDropdownRef.current.contains(event.target as Node)
      ) {
        setActionsDropdownOpen(false);
      }
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getModelIcon = (id: string) => {
    if (id.includes('lite')) return <Zap className="w-4 h-4 text-amber-500" />;
    if (id.includes('pro')) return <Brain className="w-4 h-4 text-purple-600" />;
    if (id.includes('3.5')) return <Sparkles className="w-4 h-4 text-blue-500" />;
    return <Cpu className="w-4 h-4 text-emerald-600" />;
  };

  return (
    <header className={`sticky top-0 z-20 flex items-center justify-between px-3.5 sm:px-5 py-2.5 backdrop-blur-md border-b transition-colors ${
      isLight
        ? 'bg-white border-slate-200 shadow-xs text-slate-800'
        : 'bg-[#0B0E14]/95 border-slate-800/80 shadow-md text-slate-200'
    }`}>
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Sidebar Toggle */}
        <button
          id="btn-toggle-history-sidebar"
          onClick={onOpenHistorySidebar}
          className={`p-2 rounded-xl transition-colors cursor-pointer ${
            isLight
              ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
          }`}
          title="Conversation history"
        >
          <PanelLeft className="w-5 h-5" />
        </button>

        {/* Brand & Persona Pill */}
        <button
          id="btn-open-persona-drawer"
          onClick={onOpenPersonaDrawer}
          className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border text-left transition-all group cursor-pointer max-w-[200px] sm:max-w-xs truncate shadow-xs ${
            isLight
              ? 'border-slate-200 bg-white hover:bg-slate-50 hover:border-blue-300'
              : 'border-slate-800/90 bg-slate-900/80 hover:border-cyan-500/40 hover:bg-cyan-950/20'
          }`}
          title="Ro AI Chat Assistant - Customize persona and instructions"
        >
          <div className="shrink-0 group-hover:scale-105 transition-transform">
            <RoLogo size="xs" showText={false} />
          </div>
          <div className="truncate min-w-0">
            <div className={`text-xs font-bold truncate flex items-center gap-1.5 ${
              isLight ? 'text-slate-800' : 'text-slate-100'
            }`}>
              <span>{currentPersona.name}</span>
              <span className="text-[10px] px-1.5 py-0.2 font-semibold rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30">
                {currentPersona.badge}
              </span>
            </div>
            <p className={`text-[11px] truncate hidden sm:block ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}>
              {currentPersona.roleTitle}
            </p>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Token / Character Stats Display (Compact) */}
        <div
          id="session-stats-display"
          className={`relative group hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono select-none cursor-help transition-colors ${
            isLight
              ? 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
              : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 text-slate-300'
          }`}
          title={`Session Statistics: ${stats.totalChars.toLocaleString()} characters (~${stats.approxTokens.toLocaleString()} tokens)`}
        >
          <Activity className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <div className="flex items-center gap-1 text-[11px]">
            <span className={`font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
              {stats.approxTokens < 1000
                ? `~${stats.approxTokens}`
                : `~${(stats.approxTokens / 1000).toFixed(1)}k`}
            </span>
            <span className="text-slate-400 text-[10px]">tok</span>
          </div>

          {/* Hover Details Flyout Card */}
          <div className={`absolute right-0 top-full mt-2 w-60 p-3 rounded-xl border shadow-2xl text-[11px] font-sans z-40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-150 transform group-hover:translate-y-0 translate-y-1 ${
            isLight ? 'bg-white border-slate-200 text-slate-700 shadow-xl' : 'bg-[#0D131F] border-slate-800 text-slate-300'
          }`}>
            <div className={`flex items-center justify-between border-b pb-1.5 mb-2 ${isLight ? 'border-slate-100' : 'border-slate-800'}`}>
              <span className={`font-semibold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                <Hash className="w-3.5 h-3.5 text-indigo-500" />
                Session Usage
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 font-mono">
                ~4 ch/tok
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className={`font-sans ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Est. Total Tokens:</span>
                <span className="text-indigo-600 font-bold">~{stats.approxTokens.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className={`font-sans ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Total Characters:</span>
                <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>{stats.totalChars.toLocaleString()}</span>
              </div>
              <div className={`flex justify-between text-[10px] pt-1.5 border-t ${isLight ? 'border-slate-100 text-slate-500' : 'border-slate-800/80 text-slate-400'}`}>
                <span className="font-sans">• User Prompts:</span>
                <span>{stats.userChars.toLocaleString()} chars</span>
              </div>
              <div className={`flex justify-between text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                <span className="font-sans">• AI Responses:</span>
                <span>{stats.botChars.toLocaleString()} chars</span>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Studio Hub Launcher Button */}
        <StudioDropdown
          onOpenLogoStudio={() => onOpenLogoStudio && onOpenLogoStudio()}
          onOpenImageGen={() => onOpenImageGen && onOpenImageGen()}
          onOpenVideoStudio={() => onOpenVideoStudio && onOpenVideoStudio()}
          onOpenMusicStudio={() => onOpenMusicStudio && onOpenMusicStudio()}
          onOpenThumbnailStudio={() => onOpenThumbnailStudio && onOpenThumbnailStudio()}
          onOpenPrepModules={() => onOpenPrepModules && onOpenPrepModules()}
          onOpenProjectsStudio={() => onOpenProjectsStudio && onOpenProjectsStudio()}
          useSearchGrounding={useSearchGrounding}
          onToggleSearchGrounding={onToggleSearchGrounding}
        />

        {/* Quick Share Logo Button */}
        {onOpenLogoStudio && (
          <button
            id="btn-quick-share-logo"
            onClick={onOpenLogoStudio}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-xs group ${
              isLight
                ? 'border-cyan-200 bg-cyan-50 hover:bg-cyan-100/70 text-cyan-800'
                : 'border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300'
            }`}
            title="Share Ro Logo, Copy PNG or Download Vector"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-500 group-hover:scale-110 transition-transform" />
            <span className="hidden md:inline">Share Logo</span>
          </button>
        )}

        {/* Model Selector Dropdown */}
        <div className="relative" ref={modelDropdownRef}>
          <button
            id="btn-model-selector-dropdown"
            onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border shadow-xs transition-colors cursor-pointer ${
              isLight
                ? 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                : 'border-slate-800 hover:border-slate-700 bg-slate-900/70 text-slate-200'
            }`}
          >
            {getModelIcon(activeModelObj.id)}
            <span className={`font-semibold hidden sm:inline ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
              {activeModelObj.name}
            </span>
            <span className={`font-semibold sm:hidden ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
              {activeModelObj.name.replace('Gemini ', '')}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {modelDropdownOpen && (
            <div className={`absolute right-0 mt-1.5 w-72 sm:w-80 rounded-xl shadow-2xl border py-1.5 z-30 animate-in fade-in zoom-in-95 duration-100 ${
              isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0D131F] border-slate-800 text-slate-200'
            }`}>
              <div className={`px-3 py-1.5 border-b ${isLight ? 'border-slate-100' : 'border-slate-800'}`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Select Gemini Model
                </p>
              </div>
              <div className="max-h-72 overflow-y-auto p-1 space-y-0.5">
                {AVAILABLE_MODELS.map((model) => {
                  const isSelected = model.id === selectedModel;
                  return (
                    <button
                      key={model.id}
                      id={`btn-model-${model.id}`}
                      onClick={() => {
                        onSelectModel(model.id);
                        setModelDropdownOpen(false);
                      }}
                      className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        isSelected
                          ? isLight
                            ? 'bg-indigo-50 border border-indigo-200 text-indigo-900 font-medium'
                            : 'bg-indigo-950/70 border border-indigo-500/40 text-slate-100 font-medium'
                          : isLight
                          ? 'hover:bg-slate-50 text-slate-700 border border-transparent'
                          : 'hover:bg-slate-800/60 text-slate-300 border border-transparent'
                      }`}
                    >
                      <div className="mt-0.5">{getModelIcon(model.id)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                            {model.name}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                              isSelected
                                ? isLight
                                  ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                                  : 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
                                : isLight
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {model.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                          {model.description}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-indigo-400 mt-1 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* New Chat Button */}
        <button
          id="btn-new-chat"
          onClick={onNewChat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-colors cursor-pointer"
          title="Start fresh conversation (Ctrl+K)"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span className="hidden sm:inline">New Chat</span>
        </button>

        {/* UI & Wallpaper Customizer Button */}
        {onOpenUiCustomizer && (
          <button
            id="btn-header-customise-ui"
            onClick={onOpenUiCustomizer}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isLight
                ? 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100'
                : 'text-slate-400 hover:text-indigo-300 hover:bg-slate-800/80'
            }`}
            title="Customise UI, Theme & Wallpapers"
          >
            <Palette className="w-4 h-4" />
          </button>
        )}

        {/* Global Help & Keyboard Shortcuts Button */}
        {onOpenHelp && (
          <button
            id="btn-open-help-shortcuts"
            onClick={onOpenHelp}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer shadow-xs group ${
              isLight
                ? 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900'
                : 'border-slate-800 hover:border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-slate-100'
            }`}
            title="Help & Keyboard Shortcuts (Press ? or Ctrl+/)"
          >
            <Keyboard className="w-3.5 h-3.5 text-indigo-500 group-hover:scale-110 transition-transform" />
            <span className="hidden lg:inline">Help</span>
            <kbd className={`hidden xl:inline px-1.5 py-0.2 rounded text-[10px] font-mono border ${
              isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              ?
            </kbd>
          </button>
        )}

        {/* More Actions Dropdown */}
        <div className="relative" ref={actionsDropdownRef}>
          <button
            id="btn-more-chat-actions"
            onClick={() => setActionsDropdownOpen(!actionsDropdownOpen)}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isLight
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
            }`}
            title="More actions"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {actionsDropdownOpen && (
            <div className={`absolute right-0 mt-1.5 w-56 rounded-xl shadow-2xl border py-1.5 z-30 text-xs ${
              isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0D131F] border-slate-800 text-slate-200'
            }`}>
              {onOpenUiCustomizer && (
                <button
                  id="btn-dropdown-customise-ui"
                  onClick={() => {
                    onOpenUiCustomizer();
                    setActionsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 cursor-pointer ${
                    isLight ? 'text-indigo-600 hover:bg-indigo-50' : 'text-indigo-300 hover:bg-indigo-950/50'
                  }`}
                >
                  <Palette className="w-4 h-4 text-indigo-500" />
                  <span>Customise Theme &amp; Wallpaper</span>
                </button>
              )}
              {onOpenHelp && (
                <button
                  id="btn-dropdown-help-shortcuts"
                  onClick={() => {
                    onOpenHelp();
                    setActionsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 cursor-pointer ${
                    isLight ? 'text-indigo-600 hover:bg-indigo-50' : 'text-indigo-300 hover:bg-indigo-950/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Keyboard className="w-4 h-4 text-indigo-500" />
                    <span>Keyboard Shortcuts &amp; Help</span>
                  </div>
                  <kbd className={`px-1.5 py-0.2 rounded text-[10px] font-mono border ${
                    isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-800 text-indigo-300 border-slate-700'
                  }`}>
                    ?
                  </kbd>
                </button>
              )}
              {onOpenLogoStudio && (
                <button
                  onClick={() => {
                    onOpenLogoStudio();
                    setActionsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 cursor-pointer ${
                    isLight ? 'text-cyan-700 hover:bg-cyan-50' : 'text-cyan-300 hover:bg-cyan-950/50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-cyan-500" />
                  <span>Share Ro Logo &amp; Brand</span>
                </button>
              )}
              {onExportPdf && (
                <button
                  id="btn-export-chat-pdf"
                  onClick={() => {
                    onExportPdf();
                    setActionsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 cursor-pointer ${
                    isLight ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <FileDown className="w-4 h-4 text-blue-500" />
                  <span>Export Chat (PDF)</span>
                </button>
              )}
              {onExportMarkdown && (
                <button
                  id="btn-export-chat-md"
                  onClick={() => {
                    onExportMarkdown();
                    setActionsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 cursor-pointer ${
                    isLight ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>Export Chat (Markdown)</span>
                </button>
              )}
              <button
                id="btn-clear-messages"
                onClick={() => {
                  onClearMessages();
                  setActionsDropdownOpen(false);
                }}
                disabled={messageCount === 0}
                className="w-full flex items-center gap-2 px-3 py-2 text-red-500 hover:bg-red-500/10 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear this chat</span>
              </button>
            </div>
          )}
        </div>

        {/* Logged in User Profile & Sign Out Dropdown */}
        {currentUser && (
          <div className="relative" ref={userDropdownRef}>
            <button
              id="btn-user-profile-dropdown"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className={`flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1 rounded-xl border transition-all cursor-pointer ${
                isLight
                  ? 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                  : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 hover:border-slate-700'
              }`}
              title={`Logged in as ${currentUser.name} (${currentUser.email})`}
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className={`text-xs font-medium hidden lg:inline max-w-[110px] truncate ${
                isLight ? 'text-slate-800' : 'text-slate-200'
              }`}>
                {currentUser.name || currentUser.email.split('@')[0]}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:inline" />
            </button>

            {userDropdownOpen && (
              <div className={`absolute right-0 mt-1.5 w-60 rounded-xl shadow-2xl border p-2 z-30 text-xs animate-in fade-in zoom-in-95 duration-100 ${
                isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0D131F] border-slate-800 text-slate-200'
              }`}>
                <div className={`px-2 py-1.5 border-b mb-1 ${isLight ? 'border-slate-100' : 'border-slate-800/80'}`}>
                  <p className={`font-semibold truncate ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                    {currentUser.name || 'User'}
                  </p>
                  <p className={`text-[11px] truncate mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {currentUser.email}
                  </p>
                </div>
                <div className="space-y-1">
                  {onOpenSettings && (
                    <button
                      id="btn-header-open-settings"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenSettings();
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer text-left ${
                        isLight ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Settings &amp; Preferences</span>
                    </button>
                  )}
                  <div className={`px-2 py-1 text-[10px] flex items-center justify-between ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}>
                    <span>Active Session</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  </div>
                  {onLogout && (
                    <button
                      id="btn-sign-out"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-red-500 hover:bg-red-50 font-medium transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
