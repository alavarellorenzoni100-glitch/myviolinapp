import React, { useState, useEffect, useRef } from 'react';

// --- CONFIGURAZIONE DATABASE DINAMICO ---
const APP_DATA = {
  lessons: [
    { id: 1, cat: "Tecnica", title: "Postura e Arco", lvl: "Base", content: "Focus sulla stabilità della spalla sinistra e la tenuta dell'arco a 'tana di lupo'." },
    { id: 2, cat: "Tecnica", title: "Corde Vuote", lvl: "Base", content: "Esercizi di arcata intera (punta-tallone) per un suono omogeneo su RE e LA." },
    { id: 3, cat: "Teoria", title: "Il Pentagramma", lvl: "Base", content: "Lettura delle prime note in prima posizione sulla corda LA (La, Si, Do#)." },
    { id: 4, cat: "Tecnica", title: "Il Primo Dito", lvl: "Intermedio", content: "Posizionamento del Si (corda LA) e Mi (corda RE). Usa il tuner per la precisione." },
    { id: 5, cat: "Pratica", title: "Scala di Re Maggiore", lvl: "Intermedio", content: "Esecuzione della scala su una ottava partendo dalla corda RE vuota." },
    { id: 6, cat: "Tecnica", title: "Vibrato Basics", lvl: "Avanzato", content: "Sviluppo del movimento oscillatorio del polso per ammorbidire il suono." },
    { id: 7, cat: "Tecnica", title: "Cambio Posizione", lvl: "Avanzato", content: "Tecnica dello shift per passare dalla prima alla terza posizione." }
  ],
  repertoire: [
    { id: 1, title: "Twinkle Twinkle", author: "Tradizionale", diff: "★☆☆" },
    { id: 2, title: "Inno alla Gioia", author: "L.V. Beethoven", diff: "★☆☆" },
    { id: 3, title: "Minuetto in Sol", author: "J.S. Bach", diff: "★★☆" },
    { id: 4, title: "Il Cigno", author: "C. Saint-Saëns", diff: "★★★" }
  ],
  strings: [
    { name: 'MI (E5)', freq: 659.25 },
    { name: 'LA (A4)', freq: 440.00 },
    { name: 'RE (D4)', freq: 293.66 },
    { name: 'SOL (G3)', freq: 196.00 }
  ]
};

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export default function ViolinApp() {
  const [view, setView] = useState('tuner');
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [pitch, setPitch] = useState({ note: '--', freq: 0, cents: 0 });

  const audioCtx = useRef(null);
  const analyser = useRef(null);
  const requestRef = useRef();

  // --- ENGINE AUDIO (Pitch Detection via Autocorrelazione) ---
  const startAudio = async () => {
    audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = audioCtx.current.createMediaStreamSource(stream);
    analyser.current = audioCtx.current.createAnalyser();
    analyser.current.fftSize = 2048;
    source.connect(analyser.current);
    setIsAudioActive(true);
    requestRef.current = requestAnimationFrame(detectPitch);
  };

  const detectPitch = () => {
    const buffer = new Float32Array(analyser.current.fftSize);
    analyser.current.getFloatTimeDomainData(buffer);
    const freq = autoCorrelate(buffer, audioCtx.current.sampleRate);

    if (freq !== -1) {
      const midi = 12 * (Math.log(freq / 440) / Math.log(2)) + 69;
      const noteName = NOTES[Math.round(midi) % 12];
      const cents = Math.floor((midi - Math.round(midi)) * 100);
      setPitch({ note: noteName, freq: freq.toFixed(2), cents });
    }
    requestRef.current = requestAnimationFrame(detectPitch);
  };

  const autoCorrelate = (buf, sampleRate) => {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    if (Math.sqrt(rms / buf.length) < 0.01) return -1;

    let r1 = 0, r2 = buf.length - 1, thres = 0.2;
    for (let i = 0; i < buf.length / 2; i++) if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    for (let i = 1; i < buf.length / 2; i++) if (Math.abs(buf[buf.length - i]) < thres) { r2 = buf.length - i; break; }
    const buffer = buf.slice(r1, r2);

    let c = new Array(buffer.length).fill(0);
    for (let i = 0; i < buffer.length; i++)
      for (let j = 0; j < buffer.length - i; j++) c[i] = c[i] + buffer[j] * buffer[j + i];

    let d = 0; while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < buffer.length; i++) {
      if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    }
    return sampleRate / maxpos;
  };

  useEffect(() => {
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  // --- RENDER LOGIC ---
  return (
    <div className="min-h-screen bg-[#0a0f1a] text-slate-200 flex font-sans">
      {/* Sidebar */}
      <nav className="w-20 lg:w-64 bg-[#111827] border-r border-slate-800 p-6 flex flex-col gap-8">
        <h1 className="text-emerald-500 font-black text-2xl hidden lg:block tracking-tighter">VIOLIN MASTER</h1>
        <div className="flex flex-col gap-2">
          <NavBtn active={view === 'tuner'} label="Feedback" icon="🎯" onClick={() => {setView('tuner'); setSelectedLesson(null)}} />
          <NavBtn active={view === 'lessons'} label="Lezioni" icon="📚" onClick={() => {setView('lessons'); setSelectedLesson(null)}} />
          <NavBtn active={view === 'repertoire'} label="Repertorio" icon="🎼" onClick={() => {setView('repertoire'); setSelectedLesson(null)}} />
        </div>
      </nav>

      {/* Main Container */}
      <main className="flex-1 p-8 lg:p-12 overflow-y-auto">
        <header className="mb-10 flex justify-between items-center">
          <div>
            <h2 className="text-4xl font-bold capitalize">{selectedLesson ? "Modulo Studio" : view}</h2>
            <p className="text-slate-500">Percorso interattivo professionale</p>
          </div>
          {isAudioActive && (
            <div className="flex items-center gap-2 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20 text-emerald-500 text-xs font-bold animate-pulse">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span> AUDIO ATTIVO
            </div>
          )}
        </header>

        {selectedLesson ? (
          <div className="max-w-3xl animate-in fade-in duration-500">
            <button onClick={() => setSelectedLesson(null)} className="text-emerald-500 mb-6 flex items-center gap-2 hover:underline">← Torna alle lezioni</button>
            <div className="bg-[#111827] border border-slate-800 p-10 rounded-[2.5rem]">
              <span className="text-emerald-500 font-bold text-xs uppercase">{selectedLesson.lvl}</span>
              <h3 className="text-3xl font-bold mt-2 mb-6">{selectedLesson.title}</h3>
              <p className="text-slate-400 text-lg leading-relaxed mb-8">{selectedLesson.content}</p>
              <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800">
                <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase">Obiettivo Pratico</h4>
                <p className="text-sm text-slate-500 italic">"Suona la scala di riferimento mantenendo l'indicatore del tuner al centro."</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {view === 'tuner' && <TunerSection pitch={pitch} active={isAudioActive} onStart={startAudio} />}
            {view === 'lessons' && <LessonsSection onSelect={setSelectedLesson} />}
            {view === 'repertoire' && <RepertoireSection />}
          </>
        )}
      </main>
    </div>
  );
}

// --- SOTTO-COMPONENTI ---

function NavBtn({ active, label, icon, onClick }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${active ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
      <span className="text-xl">{icon}</span>
      <span className="hidden lg:block font-medium">{label}</span>
    </button>
  );
}

function TunerSection({ pitch, active, onStart }) {
  const isPerfect = Math.abs(pitch.cents) < 10 && pitch.note !== '--';
  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 bg-[#111827] border border-slate-800 rounded-[3rem] p-16 text-center shadow-2xl relative overflow-hidden">
        <h3 className="text-slate-500 uppercase text-xs tracking-widest mb-10">Analisi Pitch</h3>
        <div className={`text-[12rem] font-black transition-all duration-150 ${isPerfect ? 'text-emerald-500 drop-shadow-[0_0_30px_rgba(16,185,129,0.3)]' : 'text-slate-800'}`}>
          {pitch.note}
        </div>
        <div className="mt-12 h-2 bg-slate-800 rounded-full w-full relative">
          <div className="absolute top-1/2 w-1 h-8 bg-emerald-500 -translate-y-1/2 transition-all duration-75" style={{ left: `${50 + pitch.cents / 2}%` }} />
          <div className="absolute top-1/2 left-1/2 w-4 h-4 border-2 border-emerald-500 rounded-full -translate-x-1/2 -translate-y-1/2" />
        </div>
        <p className="mt-8 font-mono text-slate-600">{pitch.freq} Hz</p>
        {!active && (
          <button onClick={onStart} className="mt-12 bg-emerald-600 hover:bg-emerald-500 px-12 py-4 rounded-full font-bold uppercase tracking-widest transition-all">Attiva Microfono</button>
        )}
      </div>
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Corde Vuote</h4>
        {APP_DATA.strings.map(s => (
          <div key={s.name} className="p-5 bg-[#111827] border border-slate-800 rounded-2xl flex justify-between">
            <span className="font-bold">{s.name}</span>
            <span className="text-emerald-500 font-mono text-sm">{s.freq}Hz</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LessonsSection({ onSelect }) {
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {APP_DATA.lessons.map(l => (
        <div key={l.id} onClick={() => onSelect(l)} className="bg-[#111827] border border-slate-800 p-8 rounded-3xl hover:border-emerald-500 transition-all group cursor-pointer">
          <div className="flex justify-between items-start mb-4 text-[10px] font-black uppercase">
            <span className="text-emerald-500">{l.lvl}</span>
            <span className="text-slate-600">{l.cat}</span>
          </div>
          <h4 className="text-xl font-bold group-hover:text-emerald-400 mb-3">{l.title}</h4>
          <p className="text-slate-500 text-sm line-clamp-2">{l.content}</p>
        </div>
      ))}
    </div>
  );
}

function RepertoireSection() {
  return (
    <div className="bg-[#111827] border border-slate-800 rounded-3xl overflow-hidden">
      {APP_DATA.repertoire.map(r => (
        <div key={r.id} className="p-6 border-b border-slate-800 last:border-0 flex justify-between items-center hover:bg-slate-800/50 transition">
          <div>
            <h4 className="font-bold text-lg text-slate-200">{r.title}</h4>
            <p className="text-slate-500 text-sm">{r.author}</p>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-emerald-500 text-sm font-mono">{r.diff}</span>
            <button className="text-xs bg-slate-800 px-4 py-2 rounded-lg hover:bg-slate-700 font-bold uppercase">Apri</button>
          </div>
        </div>
      ))}
    </div>
  );
}