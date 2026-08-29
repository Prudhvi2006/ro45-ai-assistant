import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Sparkles,
  Mic,
  MicOff,
  AlertCircle,
  Paperclip,
  Image as ImageIcon,
  FileText,
  X,
  Loader2,
  CheckCircle2,
  Volume2,
  Sliders,
  Globe,
  Radio,
  Plus,
  Brain,
  ChevronDown,
  AudioLines,
  Zap,
  GraduationCap,
  PlaySquare,
  Clipboard,
  BookOpen,
  FolderGit2,
} from 'lucide-react';
import { MessageAttachment, VoiceInputSettings, DEFAULT_VOICE_SETTINGS } from '../types';
import { AVAILABLE_MODELS } from '../data/personas';
import { AtSuggestionsPopup, AtSuggestionItem, AT_SUGGESTION_ITEMS } from './AtSuggestionsPopup';
import { LibraryModal } from './LibraryModal';

interface ChatInputProps {
  onSendMessage: (text: string, attachments?: MessageAttachment[]) => void;
  onSendImagePrompt?: (prompt: string, options?: { aspectRatio?: string; style?: string }) => void;
  onStopGeneration: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  voiceSettings?: VoiceInputSettings;
  onOpenVoiceSettings?: () => void;
  theme?: 'light' | 'dark' | string;
  isHeroPill?: boolean;
  selectedModel?: string;
  onSelectModel?: (modelId: string) => void;
  onOpenPersonaDrawer?: () => void;
  onOpenImageGen?: () => void;
  onOpenVideoStudio?: () => void;
  onOpenMusicStudio?: () => void;
  onOpenPrepModules?: () => void;
  onOpenProjectsStudio?: () => void;
  onOpenThumbnailStudio?: () => void;
  onOpenSettings?: () => void;
  useSearchGrounding?: boolean;
  onToggleSearchGrounding?: (enable: boolean) => void;
  placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onSendImagePrompt,
  onStopGeneration,
  isStreaming,
  disabled = false,
  voiceSettings = DEFAULT_VOICE_SETTINGS,
  onOpenVoiceSettings,
  theme = 'dark',
  isHeroPill = false,
  selectedModel = 'gemini-3.7-flash',
  onSelectModel,
  onOpenPersonaDrawer,
  onOpenImageGen,
  onOpenVideoStudio,
  onOpenMusicStudio,
  onOpenPrepModules,
  onOpenProjectsStudio,
  onOpenThumbnailStudio,
  onOpenSettings,
  useSearchGrounding = false,
  onToggleSearchGrounding,
  placeholder,
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100
  const [speechSuccessMsg, setSpeechSuccessMsg] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isAtMenuOpen, setIsAtMenuOpen] = useState(false);
  const [atSearchQuery, setAtSearchQuery] = useState('');
  const [atSelectedIndex, setAtSelectedIndex] = useState(0);
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);

  // ChatGPT-style Image Generation interactive state
  const [imageGenMode, setImageGenMode] = useState<boolean>(false);
  const [imageAspectRatio, setImageAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('1:1');
  const [imageStyle, setImageStyle] = useState<string>('Natural');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const atButtonRef = useRef<HTMLDivElement>(null);
  
  const isLight = theme === 'light';

  // Audio Recording & Web Speech Refs
  const isRecordingRef = useRef<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const webSpeechCapturedTextRef = useRef<string>('');
  const baseInputBeforeRecordingRef = useRef<string>('');
  const voiceSettingsRef = useRef<VoiceInputSettings>(voiceSettings);

  // Keep voice settings ref current
  useEffect(() => {
    voiceSettingsRef.current = voiceSettings;
  }, [voiceSettings]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setIsPlusMenuOpen(false);
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setIsModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const toggleAtMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlusMenuOpen(false);
    setIsAtMenuOpen((prev) => !prev);
    setAtSearchQuery('');
    textareaRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);

    // Detect @ symbol trigger
    const cursor = e.target.selectionStart || val.length;
    const textBeforeCursor = val.slice(0, cursor);
    const atMatch = textBeforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);
    if (atMatch) {
      setIsAtMenuOpen(true);
      setAtSearchQuery(atMatch[1] || '');
    } else if (!val.includes('@')) {
      setIsAtMenuOpen(false);
      setAtSearchQuery('');
    }
  };

  const handleSelectAtItem = (item: AtSuggestionItem) => {
    setIsAtMenuOpen(false);

    // Clean up any trailing @query from text
    const cursor = textareaRef.current?.selectionStart || input.length;
    const textBeforeCursor = input.slice(0, cursor);
    const textAfterCursor = input.slice(cursor);
    const cleanBefore = textBeforeCursor.replace(/(?:^|\s)@[a-zA-Z0-9_-]*$/, '').trimEnd();
    const prefix = cleanBefore ? `${cleanBefore} ` : '';

    if (item.actionType === 'video-gen') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenVideoStudio) {
        onOpenVideoStudio();
      } else {
        const newText = `${prefix}@video generate high quality cinematic video for: `;
        setInput(newText + textAfterCursor);
      }
      return;
    }

    if (item.actionType === 'music-gen') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenMusicStudio) {
        onOpenMusicStudio();
      } else {
        const newText = `${prefix}@music compose an instrumental track with style: `;
        setInput(newText + textAfterCursor);
      }
      return;
    }

    if (item.actionType === 'transcribe') {
      setInput(cleanBefore + textAfterCursor);
      if (!isRecording) {
        startRecording();
      }
      return;
    }

    if (item.actionType === 'persona') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenPersonaDrawer) {
        onOpenPersonaDrawer();
      }
      return;
    }

    if (item.actionType === 'settings') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenSettings) {
        onOpenSettings();
      }
      return;
    }

    if (item.actionType === 'prep') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenPrepModules) {
        onOpenPrepModules();
      } else {
        const newText = `${prefix}@prep start high-yield prep module on: `;
        setInput(newText + textAfterCursor);
      }
      return;
    }

    if (item.actionType === 'thumbnails') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenThumbnailStudio) {
        onOpenThumbnailStudio();
      } else {
        const newText = `${prefix}@thumbnails create viral YouTube thumbnail for: `;
        setInput(newText + textAfterCursor);
      }
      return;
    }

    if (item.actionType === 'pdf') {
      const newText = `${prefix}@pdf extract and summarize key points from document: `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'upload') {
      setInput(cleanBefore + textAfterCursor);
      fileInputRef.current?.click();
      return;
    }

    if (item.actionType === 'library') {
      setInput(cleanBefore + textAfterCursor);
      setIsLibraryModalOpen(true);
      return;
    }

    if (item.actionType === 'projects') {
      setInput(cleanBefore + textAfterCursor);
      if (onOpenProjectsStudio) {
        onOpenProjectsStudio();
      } else {
        const newText = `${prefix}@projects help me build this system as a Senior Architect: `;
        setInput(newText + textAfterCursor);
      }
      return;
    }

    if (item.actionType === 'image-gen') {
      if (onOpenImageGen) {
        setInput(cleanBefore + textAfterCursor);
        onOpenImageGen();
      } else {
        setImageGenMode(true);
        setInput(cleanBefore + textAfterCursor);
        setTimeout(() => {
          textareaRef.current?.focus();
        }, 50);
      }
      return;
    }

    if (item.actionType === 'web-search') {
      if (onToggleSearchGrounding) {
        onToggleSearchGrounding(true);
      }
      const newText = `${prefix}@web search for latest real-time info on `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'deep-research') {
      if (onSelectModel) {
        onSelectModel('gemini-2.5-pro');
      }
      const newText = `${prefix}@deep-research comprehensive analytical report on `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'visualize') {
      const newText = `${prefix}@visualize generate interactive charts, diagrams, and visual tools for `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'openai') {
      if (onOpenSettings) {
        onOpenSettings();
      }
      const newText = `${prefix}@openai configure API keys & analyze usage: `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'github') {
      const newText = `${prefix}@github triage pull requests, issues, and code repository for `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }

    if (item.actionType === 'canva') {
      const newText = `${prefix}@canva design graphics, social media banners, and layouts for `;
      setInput(newText + textAfterCursor);
      textareaRef.current?.focus();
      return;
    }
  };

  const handleLibrarySelectAttachments = (newAttachments: MessageAttachment[]) => {
    setAttachments((prev) => [...prev, ...newAttachments]);
  };

  useEffect(() => {
    if (!isStreaming && !isRecording && !isTranscribing) {
      textareaRef.current?.focus();
    }
  }, [isStreaming, isRecording, isTranscribing]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
    }
  }, [input]);

  // Cleanup all audio resources on unmount
  useEffect(() => {
    return () => {
      isRecordingRef.current = false;
      stopAllAudioResources();
    };
  }, []);

  const stopAllAudioResources = () => {
    // Stop Web Speech
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    // Stop Media Recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
      mediaRecorderRef.current = null;
    }

    // Stop Microphones Tracks
    if (audioStreamRef.current) {
      try {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch {}
      audioStreamRef.current = null;
    }

    // Close AudioContext
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
      gainNodeRef.current = null;
      analyserRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Setup Audio Wave Visualizer & Sensitivity Gain using Web Audio API
  const setupAudioMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.4;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);

      // GainNode calibrated by user voice input sensitivity
      const gainNode = audioCtx.createGain();
      const currentSensitivity = voiceSettingsRef.current?.sensitivity || 80;
      // Map sensitivity (20-100) to gain multiplier (0.5x to 2.5x)
      const gainMultiplier = Math.max(0.4, currentSensitivity / 45);
      gainNode.gain.value = gainMultiplier;
      gainNodeRef.current = gainNode;

      source.connect(gainNode);
      gainNode.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setAudioLevel(normalized);

        animFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (e) {
      console.warn('AudioContext visualizer notice:', e);
    }
  };

  // Function to initialize or restart SpeechRecognition
  const initSpeechRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) return null;

    try {
      const recognition = new SpeechRecognition();
      const currentSettings = voiceSettingsRef.current || DEFAULT_VOICE_SETTINGS;

      recognition.continuous = currentSettings.continuousListening;
      recognition.interimResults = true;

      // Apply language setting
      if (currentSettings.language && currentSettings.language !== 'auto') {
        recognition.lang = currentSettings.language;
      } else {
        recognition.lang = navigator.language || 'en-US';
      }

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript + ' ';
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        const currentCaptured = (finalTranscript + interimTranscript).trim();
        if (currentCaptured) {
          webSpeechCapturedTextRef.current = currentCaptured;
          const base = baseInputBeforeRecordingRef.current;
          const prefix = base ? (base.endsWith(' ') || base.endsWith('\n') ? base : base + ' ') : '';
          setInput(`${prefix}${currentCaptured}`);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Web Speech API event error (handled via fallback):', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError('Microphone permission blocked. Please allow mic access in your browser settings.');
        }
      };

      recognition.onend = () => {
        // If Continuous Listening is ON and the user is still actively recording,
        // automatically restart the speech recognition session to keep listening seamlessly!
        if (isRecordingRef.current && voiceSettingsRef.current?.continuousListening) {
          try {
            recognition.start();
          } catch {
            // Restart silently
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      return recognition;
    } catch (speechErr) {
      console.warn('Web Speech recognition start notice:', speechErr);
      return null;
    }
  };

  const startRecording = async () => {
    setSpeechError(null);
    setSpeechSuccessMsg(null);
    baseInputBeforeRecordingRef.current = input;
    webSpeechCapturedTextRef.current = '';
    audioChunksRef.current = [];
    setRecordingSeconds(0);

    // 1. Check & Request Microphone Access
    let stream: MediaStream;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access is not supported by your browser.');
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
    } catch (err: any) {
      console.error('Microphone access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setSpeechError('Microphone blocked. Please click the lock/camera icon in your address bar to allow microphone access.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setSpeechError('No microphone hardware detected on your device.');
      } else {
        setSpeechError(`Could not access microphone: ${err.message || err.name || 'Permission denied'}`);
      }
      setIsRecording(false);
      isRecordingRef.current = false;
      setTimeout(() => setSpeechError(null), 6000);
      return;
    }

    setIsRecording(true);
    isRecordingRef.current = true;

    // 2. Setup Audio Visualizer Meter with Sensitivity Gain
    setupAudioMeter(stream);

    // 3. Start Recording Timer
    const startTime = Date.now();
    timerIntervalRef.current = setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 500);

    // 4. Setup MediaRecorder for high-fidelity audio capture
    let mimeType = 'audio/webm';
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      mimeType = 'audio/webm;codecs=opus';
    } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
      mimeType = 'audio/mp4';
    } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
      mimeType = 'audio/ogg';
    }

    try {
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(250); // Collect slices every 250ms
    } catch (recErr) {
      console.warn('MediaRecorder init notice, falling back to standard recorder:', recErr);
      try {
        const fallbackRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = fallbackRecorder;
        fallbackRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };
        fallbackRecorder.start(250);
      } catch (err2) {
        console.error('Fatal MediaRecorder error:', err2);
      }
    }

    // 5. Concurrently Start Web Speech API with configured continuous listening and language
    initSpeechRecognition();
  };

  const stopRecording = async () => {
    if (!isRecording) return;
    setIsRecording(false);
    isRecordingRef.current = false;

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    // Stop Web Speech
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    // Stop Media Recorder & Process Audio
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {}
    }

    // Stop microphone tracks
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }

    // Check if Web Speech already captured solid text
    const liveCaptured = webSpeechCapturedTextRef.current.trim();
    if (liveCaptured && liveCaptured.length > 2) {
      // Live Web Speech provided text successfully
      setSpeechSuccessMsg('Voice transcribed successfully!');
      setTimeout(() => setSpeechSuccessMsg(null), 3000);
      return;
    }

    // If Web Speech didn't capture or was empty/blocked in iframe, transcribe with Gemini Multimodal Audio Engine if fallback enabled
    if (voiceSettingsRef.current?.useAiFallback !== false) {
      setIsTranscribing(true);

      // Wait a brief moment for recorder data to finish flushing
      await new Promise((resolve) => setTimeout(resolve, 300));

      try {
        const chunks = audioChunksRef.current;
        if (!chunks || chunks.length === 0) {
          throw new Error('No audio chunks were recorded. Please speak clearly into your microphone.');
        }

        const mimeType = recorder?.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunks, { type: mimeType });

        if (audioBlob.size < 1000) {
          // Less than 1KB, likely silence or accidental click
          setIsTranscribing(false);
          return;
        }

        // Convert Blob to Base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result);
          };
          reader.onerror = reject;
        });
        reader.readAsDataURL(audioBlob);
        const audioDataUrl = await base64Promise;

        // Send to server Gemini audio transcription endpoint
        const response = await fetch('/api/audio/transcribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            audioBase64: audioDataUrl,
            mimeType,
            language: voiceSettingsRef.current?.language,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Audio server error (${response.status})`);
        }

        const data = await response.json();
        const transcript = (data.transcript || '').trim();

        if (transcript) {
          const base = baseInputBeforeRecordingRef.current;
          const prefix = base ? (base.endsWith(' ') || base.endsWith('\n') ? base : base + ' ') : '';
          const fullNewInput = `${prefix}${transcript}`;
          setInput(fullNewInput);
          setSpeechSuccessMsg('Voice transcribed with Gemini Multimodal AI!');
          setTimeout(() => setSpeechSuccessMsg(null), 3500);
        } else {
          setSpeechError('No speech was detected. Try raising sensitivity or speaking closer to mic.');
          setTimeout(() => setSpeechError(null), 4000);
        }
      } catch (transcribeErr: any) {
        console.error('Audio transcription error:', transcribeErr);
        setSpeechError(transcribeErr.message || 'Could not transcribe voice recording.');
        setTimeout(() => setSpeechError(null), 5000);
      } finally {
        setIsTranscribing(false);
        audioChunksRef.current = [];
      }
    }
  };

  const cancelRecording = () => {
    isRecordingRef.current = false;
    stopAllAudioResources();
    setIsRecording(false);
    setIsTranscribing(false);
    audioChunksRef.current = [];
    // Revert input to before recording
    setInput(baseInputBeforeRecordingRef.current);
    setSpeechError(null);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      const isImage = file.type.startsWith('image/');
      const reader = new FileReader();

      if (isImage) {
        reader.onload = () => {
          const newAtt: MessageAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
            name: file.name,
            type: file.type || 'image/png',
            size: file.size,
            dataUrl: reader.result as string,
            isImage: true,
          };
          setAttachments((prev) => [...prev, newAtt]);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onload = () => {
          const content = reader.result as string;
          const newAtt: MessageAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
            name: file.name,
            type: file.type || 'text/plain',
            size: file.size,
            dataUrl: '',
            isImage: false,
            textContent: content.slice(0, 100000), // Cap at 100kb of text
          };
          setAttachments((prev) => [...prev, newAtt]);
        };
        reader.readAsText(file);
      }
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    // 1. Check if files or screenshots are in clipboard
    const files = clipboardData.files;
    if (files && files.length > 0) {
      e.preventDefault();
      handleFiles(files);
      return;
    }

    const items = clipboardData.items;
    if (items && items.length > 0) {
      const filesToProcess: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile();
          if (file) filesToProcess.push(file);
        }
      }
      if (filesToProcess.length > 0) {
        e.preventDefault();
        handleFiles(filesToProcess);
        return;
      }
    }

    // 2. Allow native text paste to proceed naturally, and auto-resize textarea
    setTimeout(() => {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
      }
    }, 0);
  };

  // Global window paste handler so users can hit Ctrl+V anywhere in chat to paste matter/files
  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      // If the user is currently focused on an input/textarea other than our chat textarea, do not intercept
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable) &&
        activeEl !== textareaRef.current
      ) {
        return;
      }

      const clipboardData = e.clipboardData;
      if (!clipboardData) return;

      // Check for pasted files/images
      const files = clipboardData.files;
      if (files && files.length > 0) {
        e.preventDefault();
        handleFiles(files);
        textareaRef.current?.focus();
        return;
      }

      const items = clipboardData.items;
      if (items && items.length > 0) {
        const filesToProcess: File[] = [];
        for (let i = 0; i < items.length; i++) {
          if (items[i].kind === 'file') {
            const file = items[i].getAsFile();
            if (file) filesToProcess.push(file);
          }
        }
        if (filesToProcess.length > 0) {
          e.preventDefault();
          handleFiles(filesToProcess);
          textareaRef.current?.focus();
          return;
        }
      }

      // If user is not focused on the textarea, paste text into the chat input and focus
      if (activeEl !== textareaRef.current) {
        const text = clipboardData.getData('text/plain') || clipboardData.getData('text');
        if (text) {
          e.preventDefault();
          setInput((prev) => (prev ? `${prev}\n${text}` : text));
          textareaRef.current?.focus();
          setTimeout(() => {
            const textarea = textareaRef.current;
            if (textarea) {
              textarea.style.height = 'auto';
              textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
            }
          }, 0);
        }
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, []);

  const handleManualPasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setInput((prev) => (prev ? `${prev}\n${text}` : text));
          textareaRef.current?.focus();
          return;
        }
      }
    } catch {
      // Fallback: focus textarea for Ctrl+V
      textareaRef.current?.focus();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter or Cmd+Enter to send immediately
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
      return;
    }

    // Enter without Shift to send
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
      return;
    }

    // Escape while recording cancels recording
    if (e.key === 'Escape' && isRecording) {
      e.preventDefault();
      cancelRecording();
      return;
    }
  };

  const handleSubmit = () => {
    if (isStreaming || isTranscribing) return;
    if (isRecording) {
      stopRecording();
    }
    const trimmed = input.trim();
    if (!trimmed && attachments.length === 0) return;

    // Handle Image Generation Mode or @image / /image commands
    if (
      imageGenMode ||
      trimmed.startsWith('@image') ||
      trimmed.startsWith('/image') ||
      trimmed.toLowerCase().startsWith('create image:') ||
      trimmed.toLowerCase().startsWith('generate image:')
    ) {
      let promptText = trimmed;
      if (promptText.startsWith('@image')) {
        promptText = promptText.replace(/^@image\s*/i, '').trim();
      } else if (promptText.startsWith('/image')) {
        promptText = promptText.replace(/^\/image\s*/i, '').trim();
      } else if (promptText.toLowerCase().startsWith('create image:')) {
        promptText = promptText.replace(/^create image:\s*/i, '').trim();
      } else if (promptText.toLowerCase().startsWith('generate image:')) {
        promptText = promptText.replace(/^generate image:\s*/i, '').trim();
      }

      if (!promptText) {
        textareaRef.current?.focus();
        return;
      }

      if (onSendImagePrompt) {
        onSendImagePrompt(promptText, {
          aspectRatio: imageAspectRatio,
          style: imageStyle,
        });
      } else {
        onSendMessage(`🎨 Create image: ${promptText}`, attachments);
      }

      setInput('');
      setAttachments([]);
      setImageGenMode(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      return;
    }

    onSendMessage(trimmed || (attachments.length > 0 ? 'Please analyze the attached file(s).' : ''), attachments);
    setInput('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const quickModifiers = [
    'Explain step-by-step',
    'Keep it concise',
    'Add code example',
    'Compare pros & cons',
  ];

  const handleModifierClick = (modifier: string) => {
    if (input.trim()) {
      setInput((prev) => `${prev}\n\n[Instruction: ${modifier}]`);
    } else {
      setInput(`${modifier}: `);
    }
    textareaRef.current?.focus();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-t px-3.5 sm:px-6 md:px-8 py-3 z-10 transition-colors ${
        isLight
          ? 'bg-white border-slate-200 shadow-xs'
          : 'bg-[#0B0E14]/95 border-slate-800/80 backdrop-blur-md'
      } ${
        isDraggingOver
          ? isLight
            ? 'bg-blue-50 border-blue-500'
            : 'bg-indigo-950/40 border-indigo-500/80'
          : ''
      }`}
    >
      <div className="max-w-3xl mx-auto space-y-2">
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.txt,.md,.json,.csv,.js,.ts,.tsx,.py,.html,.css,.sql"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />

        {/* Drag Overlay Notice */}
        {isDraggingOver && (
          <div className={`flex items-center justify-center p-3 rounded-xl border text-xs font-semibold animate-pulse ${
            isLight
              ? 'bg-blue-50 border-blue-400 text-blue-800'
              : 'bg-indigo-950/80 border-indigo-500 text-indigo-200'
          }`}>
            <ImageIcon className="w-4 h-4 mr-2" />
            <span>Drop pictures or files here to attach to chat</span>
          </div>
        )}

        {/* Attached Files & Pictures Preview Bar */}
        {attachments.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none animate-in fade-in slide-in-from-bottom-1 duration-150">
            {attachments.map((att) => (
              <div
                key={att.id}
                className={`flex items-center gap-2 p-1.5 pr-2 rounded-xl border text-xs shrink-0 max-w-[200px] shadow-xs ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                    : 'bg-slate-800/90 border-slate-700/80 text-slate-200'
                }`}
              >
                {att.isImage ? (
                  <img
                    src={att.dataUrl}
                    alt={att.name}
                    className={`w-7 h-7 rounded-lg object-cover border shrink-0 ${
                      isLight ? 'border-slate-300' : 'border-slate-700'
                    }`}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                    isLight
                      ? 'bg-blue-50 text-blue-600 border-blue-200'
                      : 'bg-indigo-950 text-indigo-400 border border-indigo-500/30'
                  }`}>
                    <FileText className="w-4 h-4" />
                  </div>
                )}
                <div className="truncate flex-1">
                  <div className="truncate font-medium text-[11px]">{att.name}</div>
                  <div className={`text-[9px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{formatFileSize(att.size)}</div>
                </div>
                <button
                  onClick={() => removeAttachment(att.id)}
                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                    isLight
                      ? 'text-slate-400 hover:text-slate-800 hover:bg-slate-200'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-700'
                  }`}
                  title="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Voice Recording Active Bar with Live Sound Waveform & Timer & Active Settings */}
        {isRecording && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-gradient-to-r from-red-950/80 via-slate-900 to-indigo-950/80 border border-red-500/60 text-red-200 text-xs shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-150">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>

              {/* Dynamic Sound Wave Bars responding to voice volume with sensitivity scaling */}
              <div className="flex items-center gap-1 h-5 px-2 bg-slate-950/80 rounded-lg border border-red-900/60">
                <Volume2 className="w-3.5 h-3.5 text-red-400 shrink-0 mr-1" />
                {[40, 70, 100, 60, 80].map((hRatio, idx) => {
                  const barHeight = Math.max(4, Math.min(18, (audioLevel / 100) * (hRatio / 5) + 4));
                  return (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-red-400 transition-all duration-75"
                      style={{ height: `${barHeight}px` }}
                    />
                  );
                })}
              </div>

              <div>
                <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                  <span>Listening...</span>
                  <span className="font-mono text-red-300 font-bold bg-red-950/60 px-1.5 py-0.5 rounded border border-red-800/60">
                    {formatTime(recordingSeconds)}
                  </span>
                  {voiceSettings?.continuousListening && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.2 text-[9px] font-bold rounded bg-red-500/20 text-red-300 border border-red-500/30">
                      <Radio className="w-2.5 h-2.5" /> Continuous
                    </span>
                  )}
                  {voiceSettings?.sensitivity && (
                    <span className="hidden md:inline-flex px-1.5 py-0.2 text-[9px] font-mono rounded bg-slate-800 text-slate-300 border border-slate-700">
                      Gain: {voiceSettings.sensitivity}%
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 hidden sm:block">
                  Speak naturally • Click Done &amp; Convert when finished
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenVoiceSettings && (
                <button
                  id="btn-voice-quick-settings"
                  type="button"
                  onClick={onOpenVoiceSettings}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                  title="Adjust Voice Sensitivity & Continuous Dictation Settings"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                id="btn-cancel-voice"
                type="button"
                onClick={cancelRecording}
                className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium border border-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-done-voice"
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/30 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Done &amp; Convert</span>
              </button>
            </div>
          </div>
        )}

        {/* AI Audio Transcription Loading Banner */}
        {isTranscribing && (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-indigo-950/80 border border-indigo-500/60 text-indigo-200 text-xs shadow-lg animate-in fade-in duration-150">
            <div className="flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
              <div>
                <span className="font-semibold text-white">Transcribing with Gemini Multimodal AI...</span>
                <p className="text-[10px] text-indigo-300">Converting voice to exact text with tone &amp; punctuation</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700/50">
              Processing
            </span>
          </div>
        )}

        {/* Speech success notice */}
        {speechSuccessMsg && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs animate-in fade-in duration-150">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span className="flex-1 font-medium">{speechSuccessMsg}</span>
          </div>
        )}

        {/* Speech error notice with action */}
        {speechError && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-950/60 border border-amber-500/50 text-amber-300 text-xs animate-in fade-in duration-150 shadow-md">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              <span className="leading-snug">{speechError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenVoiceSettings && (
                <button
                  onClick={onOpenVoiceSettings}
                  className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-200 underline cursor-pointer"
                >
                  Adjust Voice Settings
                </button>
              )}
              <button
                onClick={() => setSpeechError(null)}
                className="text-[11px] font-semibold text-amber-400 hover:text-amber-200 underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Quick Modifier Chips (only in standard chat mode) */}
        {!isHeroPill && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            <div className={`flex items-center gap-1 font-medium text-[11px] shrink-0 mr-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              <Sparkles className="w-3 h-3 text-indigo-500" />
              <span className="hidden sm:inline">Modifiers:</span>
            </div>
            {quickModifiers.map((mod, i) => (
              <button
                key={i}
                id={`btn-modifier-${i}`}
                onClick={() => handleModifierClick(mod)}
                disabled={isStreaming || isTranscribing}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all disabled:opacity-50 cursor-pointer ${
                  isLight
                    ? 'bg-slate-100/90 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 text-slate-600'
                    : 'bg-slate-900/80 hover:bg-indigo-950/80 hover:text-indigo-300 hover:border-indigo-500/40 border border-slate-800 text-slate-400'
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        )}

        {/* ChatGPT-style Image Generation Active Banner */}
        {imageGenMode && (
          <div
            className={`p-3 rounded-2xl border transition-all animate-in fade-in slide-in-from-bottom-2 duration-150 shadow-lg ${
              isLight
                ? 'bg-gradient-to-r from-amber-50/90 via-indigo-50/80 to-sky-50/90 border-amber-200/90 text-slate-800'
                : 'bg-gradient-to-r from-amber-950/40 via-indigo-950/50 to-slate-900/90 border-amber-500/40 text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-amber-500/20">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-amber-400 via-sky-400 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span>Create Image with AI</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                      Imagen Engine
                    </span>
                  </div>
                  <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Type a prompt below and press Enter to generate
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {onOpenImageGen && (
                  <button
                    type="button"
                    onClick={onOpenImageGen}
                    className={`text-[11px] px-2 py-1 rounded-lg border font-medium transition-colors cursor-pointer ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                    title="Open Full Image Studio"
                  >
                    Open Studio
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setImageGenMode(false)}
                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                    isLight
                      ? 'hover:bg-slate-200/80 text-slate-500 hover:text-slate-800'
                      : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  title="Exit Image Mode"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Aspect Ratio & Style Selector Controls */}
            <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              {/* Aspect Ratio Pills */}
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Ratio:
                </span>
                {(['1:1', '16:9', '9:16', '4:3'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setImageAspectRatio(ratio)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      imageAspectRatio === ratio
                        ? isLight
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-indigo-600 text-white shadow-xs'
                        : isLight
                        ? 'bg-white/80 border border-slate-200 text-slate-600 hover:bg-white'
                        : 'bg-slate-800/60 border border-slate-700/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ratio === '1:1' ? '1:1 Square' : ratio === '16:9' ? '16:9 Wide' : ratio === '9:16' ? '9:16 Tall' : '4:3'}
                  </button>
                ))}
              </div>

              {/* Style Selector Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                <span className={`text-[11px] font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Style:
                </span>
                {[
                  'Natural',
                  'Photorealistic',
                  'Anime',
                  '3D Render',
                  'Cyberpunk',
                  'Cinematic',
                  'Watercolor',
                ].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setImageStyle(st)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                      imageStyle === st
                        ? isLight
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-amber-500 text-white shadow-xs'
                        : isLight
                        ? 'bg-white/80 border border-slate-200 text-slate-600 hover:bg-white'
                        : 'bg-slate-800/60 border border-slate-700/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Prompt Ideas */}
            <div className="pt-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <span className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>
                Try:
              </span>
              {[
                'A cozy cyberpunk cafe in neon rain',
                'Futuristic glass house on Mars at sunset',
                'Cute red panda wearing tiny astronaut suit',
                'Studio Ghibli style lush floating island',
              ].map((sample, sIdx) => (
                <button
                  key={sIdx}
                  type="button"
                  onClick={() => {
                    setInput(sample);
                    textareaRef.current?.focus();
                  }}
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border whitespace-nowrap transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-white/80 hover:bg-indigo-50 border-slate-200 text-slate-600 hover:text-indigo-600'
                      : 'bg-slate-900/60 hover:bg-indigo-950/60 border-slate-800 text-slate-400 hover:text-indigo-300'
                  }`}
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Container: Sleek Rounded Pill matching Gemini & ChatGPT Screenshots */}
        <div
          className={`relative flex items-center transition-all ${
            isHeroPill
              ? `rounded-full border px-3 sm:px-4 py-2 sm:py-2.5 shadow-lg ${
                  isLight
                    ? 'bg-white/95 border-slate-200/90 shadow-[0_8px_30px_rgba(0,0,0,0.06)] hover:border-slate-300 focus-within:border-blue-400 focus-within:ring-3 focus-within:ring-blue-100'
                    : 'bg-[#131926]/95 border-slate-700/80 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:border-slate-600 focus-within:border-indigo-500 focus-within:ring-3 focus-within:ring-indigo-900/40'
                }`
              : `rounded-2xl border p-2 shadow-md ${
                  isLight
                    ? 'bg-white border-slate-200/90 shadow-sm focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100'
                    : 'bg-slate-900/80 border-slate-700/70 shadow-md focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20'
                }`
          } ${
            isRecording
              ? 'border-red-500 ring-2 ring-red-400/40'
              : isTranscribing
              ? 'border-indigo-500 ring-2 ring-indigo-400/30'
              : ''
          }`}
        >
          {/* @ Suggestions / Skills Popup Menu */}
          <AtSuggestionsPopup
            isOpen={isAtMenuOpen}
            onClose={() => setIsAtMenuOpen(false)}
            onSelectItem={handleSelectAtItem}
            searchQuery={atSearchQuery}
            theme={theme}
          />

          {/* Plus / Attachment Menu Button (Left-most) */}
          <div className="relative shrink-0" ref={plusMenuRef}>
            <button
              id="btn-attach-files"
              type="button"
              onClick={() => setIsPlusMenuOpen((prev) => !prev)}
              disabled={disabled || isStreaming || isTranscribing}
              className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-all cursor-pointer disabled:opacity-40 ${
                isLight
                  ? 'hover:bg-slate-100 text-slate-500 hover:text-slate-800 active:scale-95'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200 active:scale-95'
              }`}
              title="Attach files, images, or choose tools"
            >
              <Plus className={`w-5 h-5 stroke-[2] ${isPlusMenuOpen ? 'rotate-45 text-indigo-500' : ''} transition-transform duration-150`} />
            </button>

            {/* Plus Quick Action Flyout Menu */}
            {isPlusMenuOpen && (
              <div
                className={`absolute bottom-full left-0 mb-3 w-56 p-2 rounded-2xl shadow-2xl border z-50 animate-in fade-in zoom-in-95 duration-150 ${
                  isLight
                    ? 'bg-white border-slate-200 text-slate-700'
                    : 'bg-[#0E1422] border-slate-700 text-slate-200'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 text-slate-400">
                  Quick Actions &amp; Tools
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                  }`}
                >
                  <Paperclip className="w-4 h-4 text-indigo-500" />
                  <span>Attach Files or Photos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    setIsLibraryModalOpen(true);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-blue-500" />
                  <span>Add from Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    handleManualPasteFromClipboard();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Clipboard className="w-4 h-4 text-cyan-500" />
                    <span>Paste Matter (Ctrl+V)</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    Paste
                  </span>
                </button>
                {onOpenProjectsStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlusMenuOpen(false);
                      onOpenProjectsStudio();
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <FolderGit2 className="w-4 h-4 text-indigo-400" />
                      <span>Student Projects Studio</span>
                    </div>
                    <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      Senior Dev
                    </span>
                  </button>
                )}
                {onOpenImageGen && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlusMenuOpen(false);
                      onOpenImageGen();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-purple-500" />
                    <span>AI Image &amp; Graphic Studio</span>
                  </button>
                )}
                {onOpenPrepModules && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlusMenuOpen(false);
                      onOpenPrepModules();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-emerald-500" />
                    <span>Prep Modules &amp; Learning</span>
                  </button>
                )}
                {onOpenThumbnailStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlusMenuOpen(false);
                      onOpenThumbnailStudio();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-800 text-slate-100'
                    }`}
                  >
                    <PlaySquare className="w-4 h-4 text-red-500" />
                    <span>YouTube Creator Studio</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* @ Mention & Suggestions Button (Right next to +) */}
          <div className="relative shrink-0" ref={atButtonRef}>
            <button
              id="btn-at-suggestions"
              type="button"
              onClick={toggleAtMenu}
              disabled={disabled || isStreaming || isTranscribing}
              className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-all cursor-pointer disabled:opacity-40 select-none ${
                isAtMenuOpen
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/40 shadow-xs'
                  : isLight
                  ? 'hover:bg-slate-100 text-slate-500 hover:text-slate-800 active:scale-95'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200 active:scale-95'
              }`}
              title="Browse skills, plugins, files, & tools (@)"
            >
              <span className="font-semibold text-base leading-none">@</span>
            </button>
          </div>

          {/* Textarea Input */}
          <textarea
            ref={textareaRef}
            id="chat-input-textarea"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            disabled={disabled || isTranscribing}
            placeholder={
              isStreaming
                ? 'Generating response...'
                : isTranscribing
                ? 'Converting voice to text...'
                : isRecording
                ? 'Listening to your voice...'
                : imageGenMode
                ? 'Describe the image you want to create... (e.g. A cozy cyberpunk cafe in the rain)'
                : placeholder || 'Ask anything...'
            }
            rows={1}
            className={`w-full resize-none max-h-40 px-2.5 py-1 text-[14px] sm:text-[15px] bg-transparent focus:outline-hidden leading-relaxed ${
              isLight
                ? 'text-slate-800 placeholder-slate-400'
                : 'text-slate-100 placeholder-slate-400'
            }`}
          />

          {/* Right Controls inside Pill */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Model Reasoning / Think Selector Pill */}
            <div className="relative shrink-0" ref={modelMenuRef}>
              <button
                type="button"
                onClick={() => setIsModelMenuOpen((prev) => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  isLight
                    ? 'hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/80'
                    : 'hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-700/60'
                }`}
                title="Select Gemini Model or Reasoning Depth"
              >
                <Brain className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span className="hidden sm:inline">
                  {selectedModel.includes('pro') ? 'Pro Extended' : selectedModel.includes('lite') ? 'Flash Lite' : 'Flash 3.7'}
                </span>
                <span className="sm:hidden">
                  {selectedModel.includes('pro') ? 'Pro' : 'Fast'}
                </span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {/* Model Select Dropdown */}
              {isModelMenuOpen && onSelectModel && (
                <div
                  className={`absolute bottom-full right-0 mb-3 w-64 p-2 rounded-2xl shadow-2xl border z-50 animate-in fade-in zoom-in-95 duration-150 ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-800'
                      : 'bg-[#0E1422] border-slate-700 text-slate-100'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 text-slate-400">
                    Select Model Engine
                  </div>
                  {AVAILABLE_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSelectModel(m.id);
                        setIsModelMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
                        selectedModel === m.id
                          ? isLight
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'bg-indigo-950/80 text-indigo-300 font-semibold border border-indigo-500/40'
                          : isLight
                          ? 'hover:bg-slate-100 text-slate-700'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {m.id.includes('pro') ? (
                          <Brain className="w-3.5 h-3.5 text-purple-500" />
                        ) : m.id.includes('lite') ? (
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                        )}
                        <span>{m.name}</span>
                      </div>
                      <span className="text-[10px] opacity-70 font-mono">{m.speed}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Voice Dictation Mic Button */}
            <button
              id="btn-voice-record"
              type="button"
              onClick={toggleRecording}
              disabled={disabled || isStreaming || isTranscribing}
              className={`flex items-center justify-center w-8 h-8 rounded-full transition-all cursor-pointer disabled:opacity-40 ${
                isRecording
                  ? 'bg-red-600 hover:bg-red-500 text-white shadow-md ring-2 ring-red-400 animate-pulse'
                  : isTranscribing
                  ? 'bg-indigo-600 text-white animate-spin'
                  : isLight
                  ? 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Voice Input (Speech-to-Text)"
            >
              {isTranscribing ? (
                <Loader2 className="w-4 h-4" />
              ) : isRecording ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            {/* Signature Blue Audio / Send Pulse Button */}
            {isStreaming ? (
              <button
                id="btn-stop-generation"
                onClick={onStopGeneration}
                className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-red-600 hover:bg-red-500 text-white transition-all cursor-pointer shadow-md active:scale-95"
                title="Stop generation"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                id="btn-send-message"
                onClick={handleSubmit}
                disabled={(!input.trim() && attachments.length === 0) || disabled || isTranscribing}
                className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-all shadow-md active:scale-95 cursor-pointer disabled:cursor-not-allowed ${
                  input.trim() || attachments.length > 0
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/30'
                    : isLight
                    ? 'bg-blue-600/90 text-white hover:bg-blue-600 shadow-blue-500/20'
                    : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-600/30'
                } ${
                  (!input.trim() && attachments.length === 0) ? 'opacity-80' : 'opacity-100'
                }`}
                title={input.trim() ? 'Send Message (Enter)' : 'Audio Waveform & Submit'}
              >
                {input.trim() || attachments.length > 0 ? (
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                ) : (
                  <AudioLines className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Footer info note */}
        <div className={`flex items-center justify-between text-[11px] px-2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Google Gemini AI</span>
            </span>
            <span>•</span>
            <button
              onClick={onOpenVoiceSettings}
              className={`hover:underline cursor-pointer flex items-center gap-1 transition-colors ${
                isLight ? 'hover:text-slate-700' : 'hover:text-slate-300'
              }`}
            >
              <span>Voice: {voiceSettings.continuousListening ? 'Continuous' : 'Single'}</span>
            </button>
          </div>
          {input.length > 0 && (
            <span className="font-mono opacity-80">
              {input.length} chars
            </span>
          )}
        </div>
      </div>

      {/* Document & File Library Selector Modal */}
      <LibraryModal
        isOpen={isLibraryModalOpen}
        onClose={() => setIsLibraryModalOpen(false)}
        onSelectAttachments={handleLibrarySelectAttachments}
        theme={theme}
      />
    </div>
  );
};
