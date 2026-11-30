'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar } from '../Avatar';
import { useStore } from '@/lib/hooks';
import { formatTime } from '@/lib/permissions';
import { t, type Lang } from '@/lib/i18n';

export function CallScreen({ lang, onEnd }: { lang: Lang; onEnd: () => void }) {
  const s = useStore();
  const call = s.call;
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(call?.kind === 'voice');
  const [speaker, setSpeaker] = useState(true);

  useEffect(() => {
    if (!call) return;
    if (call.status !== 'connected') return;
    const i = setInterval(() => setElapsed(Math.floor((Date.now() - call.startedAt)/1000)), 1000);
    return () => clearInterval(i);
  }, [call?.status, call?.startedAt]);

  useEffect(() => {
    if (!call) return;
    // Request mic/camera in demo (permissions prompt)
    if (navigator.mediaDevices) {
      const constraints: MediaStreamConstraints = { audio: !muted, video: call.kind === 'video' && !camOff };
      navigator.mediaDevices.getUserMedia(constraints).catch(() => {/* ignore denied */});
    }
  }, [call?.kind, muted, camOff]);

  if (!call) return null;
  const user = s.getUser(call.userId);
  const connected = call.status === 'connected';
  const isVideo = call.kind === 'video' && !camOff;

  const mm = Math.floor(elapsed/60).toString().padStart(2,'0');
  const ss = (elapsed%60).toString().padStart(2,'0');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between"
      style={{
        background: isVideo
          ? 'radial-gradient(circle at center, #1b2b7a 0%, #0a0f2c 100%)'
          : 'linear-gradient(180deg, #0f1744 0%, #0a0f2c 100%)',
        color: 'white',
      }}
    >
      {/* Video placeholder */}
      {isVideo && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-[120px] opacity-20">📹</div>
        </div>
      )}

      {/* Top info */}
      <div className="safe-top w-full flex flex-col items-center pt-16 px-6 relative z-10">
        <div className="text-sm opacity-80 mb-8">
          {call.direction === 'outgoing'
            ? (connected ? (lang === 'fa' ? 'در حال تماس' : 'Connected') : (lang === 'fa' ? 'در حال زنگ زدن…' : 'Calling…'))
            : (connected ? (lang === 'fa' ? 'تماس برقرار شد' : 'Connected') : (lang === 'fa' ? 'تماس ورودی…' : 'Incoming call…'))}
        </div>

        <div className="relative">
          {!connected && (
            <>
              <div className="ring-wave" />
              <div className="ring-wave delay-1" />
              <div className="ring-wave delay-2" />
            </>
          )}
          <div className={connected ? '' : 'call-pulse'}>
            <Avatar name={user.name} color={user.color} avatar={user.avatar} size="lg" />
          </div>
        </div>
        <h1 className="text-2xl font-bold mt-6">{user.name}</h1>
        <div className="text-sm opacity-80 mt-1">
          {connected ? `${mm}:${ss}` : (call.kind === 'video' ? '📹 Video' : '📞 Voice')}
        </div>
      </div>

      {/* Self video preview in video calls */}
      {isVideo && (
        <div className="absolute top-24 end-4 w-28 h-40 rounded-2xl bg-black/50 border border-white/20 overflow-hidden z-20 flex items-center justify-center text-4xl">
          🤳
        </div>
      )}

      {/* Controls */}
      <div className="safe-bottom w-full flex items-center justify-center gap-5 pb-12 relative z-10 px-6">
        <ControlBtn
          icon={muted ? '🔇' : '🎤'}
          label={lang === 'fa' ? 'بی‌صدا' : 'Mute'}
          active={muted}
          onClick={() => setMuted(!muted)}
        />
        <ControlBtn
          icon={camOff ? '📷' : '📹'}
          label={call.kind === 'video' ? (camOff ? (lang === 'fa' ? 'دوربین خاموش' : 'Cam off') : (lang === 'fa' ? 'دوربین' : 'Camera')) : (lang === 'fa' ? 'دوربین' : 'Camera')}
          active={camOff}
          onClick={() => setCamOff(!camOff)}
        />
        <ControlBtn
          icon={speaker ? '🔊' : '🔈'}
          label={lang === 'fa' ? 'بلندگو' : 'Speaker'}
          active={speaker}
          onClick={() => setSpeaker(!speaker)}
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => { s.endCall(); onEnd(); }}
          className="w-16 h-16 rounded-full bg-red-500 text-white text-2xl shadow-lg shadow-red-500/50 flex items-center justify-center"
          style={{ marginInlineStart: 20 }}
        >
          📞
        </motion.button>
      </div>
    </motion.div>
  );
}

function ControlBtn({ icon, label, active, onClick }: { icon: string; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5">
      <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition ${active ? 'bg-white/20' : 'bg-white/10'}`}>
        {icon}
      </div>
      <span className="text-[11px] opacity-80">{label}</span>
    </button>
  );
}
