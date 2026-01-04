
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { DetectionResult, AudioStats, AppSettings } from './types';
import Visualizer from './components/Visualizer';
import DetectionLog from './components/DetectionLog';
import StatusPanel from './components/StatusPanel';
import SettingsModal from './components/SettingsModal';
import MobileAccessCard from './components/MobileAccessCard';

// Acoustic Analysis logic constants
const SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

const App: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [logs, setLogs] = useState<DetectionResult[]>([]);
  const [currentStatus, setCurrentStatus] = useState<'IDLE' | 'ANALYZING' | 'ALERT'>('IDLE');
  const [audioStats, setAudioStats] = useState<AudioStats>({ volume: 0, frequencyData: [] });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    confidenceThreshold: 0.7,
    alertDuration: 3000
  });
  
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastAlertTime = useRef<number>(0);
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const handleAcousticAlert = useCallback((args: { confidence: number; reasoning: string }) => {
    const now = Date.now();
    const currentSettings = settingsRef.current;

    if (args.confidence < currentSettings.confidenceThreshold) {
      return `Alert ignored: confidence (${args.confidence}) below threshold (${currentSettings.confidenceThreshold})`;
    }

    if (now - lastAlertTime.current < 5000) return "Alert received but throttled";

    lastAlertTime.current = now;
    const newResult: DetectionResult = {
      timestamp: now,
      isSpeakerOn: true,
      confidence: args.confidence,
      reasoning: args.reasoning
    };
    
    setLogs(prev => [newResult, ...prev].slice(0, 10));
    setCurrentStatus('ALERT');

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Speakerphone Detected", {
        body: `Acoustic alert: Speakerphone detected. Reason: ${args.reasoning}`,
        icon: 'https://cdn-icons-png.flaticon.com/512/564/564619.png'
      });
    }
    
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const beep = new AudioCtx();
    const osc = beep.createOscillator();
    const gain = beep.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, beep.currentTime);
    gain.gain.setValueAtTime(0.1, beep.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, beep.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(beep.destination);
    
    osc.start();
    osc.stop(beep.currentTime + 0.5);

    setTimeout(() => {
      setCurrentStatus(prev => prev === 'ALERT' ? 'ANALYZING' : prev);
    }, currentSettings.alertDuration);

    return "User notified";
  }, []);

  const stopSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsActive(false);
    setCurrentStatus('IDLE');
  }, []);

  const startAnalysis = async () => {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }

      setIsActive(true);
      setCurrentStatus('ANALYZING');
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: SAMPLE_RATE });
      audioContextRef.current = inputCtx;

      const detectSpeakerFunction: FunctionDeclaration = {
        name: 'reportSpeakerphoneDetected',
        parameters: {
          type: Type.OBJECT,
          description: 'Detection of speakerphone artifacts.',
          properties: {
            confidence: { type: Type.NUMBER },
            reasoning: { type: Type.STRING }
          },
          required: ['confidence', 'reasoning']
        }
      };

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Analyze audio for speakerphone artifacts (echo, reverb). Use confidence threshold: ${settingsRef.current.confidenceThreshold}.`,
          tools: [{ functionDeclarations: [detectSpeakerFunction] }]
        },
        callbacks: {
          onopen: () => {
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            const analyser = inputCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for(let i=0; i<dataArray.length; i++) sum += dataArray[i];
              setAudioStats({ volume: sum / dataArray.length, frequencyData: Array.from(dataArray) });

              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: btoa(String.fromCharCode(...new Uint8Array(int16.buffer))),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (message) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'reportSpeakerphoneDetected') {
                  const result = handleAcousticAlert(fc.args as any);
                  sessionPromise.then(session => session.sendToolResponse({
                    functionResponses: { id: fc.id, name: fc.name, response: { result } }
                  }));
                }
              }
            }
          },
          onerror: stopSession,
          onclose: stopSession
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setIsActive(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-950 text-gray-100 font-sans">
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} settings={settings} onSave={setSettings} />

      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-md sticky top-0 z-50 p-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <i className="fa-solid fa-shield-halved text-white text-xl"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight">SpeakerGuard <span className="text-blue-500">AI</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 text-gray-400 hover:text-white transition-colors hover:bg-gray-800 rounded-lg"
            >
              <i className="fa-solid fa-gear text-lg"></i>
            </button>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`}></div>
              <span className="text-sm font-medium hidden sm:inline">{isActive ? 'ONLINE' : 'OFFLINE'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <i className="fa-solid fa-tower-broadcast text-blue-400"></i> Kontrol Paneli
            </h2>
            <div className="space-y-4">
              <StatusPanel status={currentStatus} />
              <button
                onClick={isActive ? stopSession : startAnalysis}
                className={`w-full py-4 px-6 rounded-xl font-bold transition-all transform active:scale-95 flex items-center justify-center gap-3 ${
                  isActive ? 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xl shadow-blue-600/20'
                }`}
              >
                <i className={`fa-solid ${isActive ? 'fa-stop' : 'fa-play'}`}></i>
                {isActive ? 'Analizi Durdur' : 'Analizi Başlat'}
              </button>
            </div>
          </section>

          <MobileAccessCard />
        </div>

        <div className="lg:col-span-2 space-y-6">
          <section className="bg-gray-900 rounded-2xl border border-gray-800 p-6 h-[400px] flex flex-col">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <i className="fa-solid fa-chart-line text-blue-400"></i> Akustik Spektrum
            </h2>
            <div className="flex-1 bg-gray-950 rounded-xl overflow-hidden p-2">
              <Visualizer stats={audioStats} active={isActive} alert={currentStatus === 'ALERT'} />
            </div>
          </section>

          <section className="bg-gray-900 rounded-2xl border border-gray-800 p-6 flex-1">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <i className="fa-solid fa-clock-rotate-left text-blue-400"></i> Algılama Geçmişi
            </h2>
            <DetectionLog logs={logs} />
          </section>
        </div>
      </main>
    </div>
  );
};

export default App;
