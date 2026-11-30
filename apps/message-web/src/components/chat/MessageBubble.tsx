'use client';
import { useEffect, useState } from 'react';
import { formatTime } from '@/lib/permissions';
import type { Message } from '@/lib/store';

export function MessageBubble({ msg, isMine }: { msg: Message; isMine: boolean }) {
  const cls = isMine ? 'bubble bubble-me ms-auto' : 'bubble bubble-other';
  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} mb-1 px-3 msg-sent-pop`}>
      <div className={cls}>
        {msg.kind === 'text' && <span>{msg.text}</span>}
        {msg.kind === 'photo' && (
          <div className="bubble-media">
            {msg.mediaUrl ? (
              <img src={msg.mediaUrl} alt="" />
            ) : (
              <div style={{ width: 220, height: 180, display:'flex', alignItems:'center', justifyContent:'center', fontSize: 48, background:'linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))', borderRadius: 12 }}>
                🖼️
              </div>
            )}
          </div>
        )}
        {msg.kind === 'voice' && (
          <div className="voice-bubble">
            <div className="voice-play">▶</div>
            <div className="voice-wave">
              {Array.from({length:18}).map((_,i)=>(
                <div key={i} className="voice-bar" style={{height: `${6 + Math.abs(Math.sin(i*0.6))*16}px`}}/>
              ))}
            </div>
            <span className="text-xs opacity-70">{msg.duration ?? 0}:00</span>
          </div>
        )}
        {msg.kind === 'video' && (
          <div className="bubble-media">
            <div style={{width:220,height:160,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(0,0,0,0.3)',borderRadius:12,fontSize:40}}>
              ▶️
            </div>
          </div>
        )}
        <span className="bubble-meta">
          {formatTime(msg.createdAt)}
          {isMine && <CheckTails status={msg.status} />}
        </span>
      </div>
    </div>
  );
}

function CheckTails({ status }: { status: Message['status'] }) {
  if (status === 'sending') return <span className="opacity-50">🕐</span>;
  if (status === 'sent') return <span>✓</span>;
  if (status === 'delivered') return <span>✓✓</span>;
  if (status === 'read') return <span style={{color:'#60a5fa'}}>✓✓</span>;
  return <span className="text-red-300">!</span>;
}
