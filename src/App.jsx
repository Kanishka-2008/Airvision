const [aqiData, setAqiData] = useState(null);

useEffect(() => {
  fetch("http://localhost:5000/api/aqi")
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      setAqiData(data);
    })
    .catch((err) => console.error(err));
}, []);
import React, { useState, useEffect, useRef } from "react";
import {
  Wind, ChevronLeft, Home, Map as MapIcon, User, Eye, EyeOff, Mail, Lock,
  MapPin, TrendingUp, Sparkles, Car, Factory, CloudFog, AlertCircle,
  ShieldCheck, Building2, Users, ArrowRight, Bell, Navigation2, Check,
  Send, Bot, X
} from "lucide-react";

/* ---------------------------------------------------------------------
   AirVision AI — mobile app clickable prototype
   Screens: Splash -> Login -> Home -> Hotspot Map -> Hotspot Detail
            -> AI Prediction -> Government Action -> AI Assistant Chat
   Adds: city/location switcher (recomputes all data), AI chat assistant
--------------------------------------------------------------------- */

// ---------- design tokens ----------
const BG = "#F6F8FC";
const CARD = "#FFFFFF";
const INK = "#0F172A";
const MUTED = "#6B7688";
const LINE = "#E7EBF3";
const PRIMARY = "#2463EB";
const SKY = "#17A2D6";

const AQI_SCALE = [
  { max: 50, label: "Good", color: "#22B37A", bg: "#E7F7EF" },
  { max: 100, label: "Moderate", color: "#D6A21E", bg: "#FBF3DD" },
  { max: 150, label: "High", color: "#E0722C", bg: "#FCEEE3" },
  { max: 250, label: "Very High", color: "#E14B4B", bg: "#FCE8E8" },
  { max: 999, label: "Severe", color: "#8E2A55", bg: "#F6E4EC" },
];
function aqiInfo(v) {
  for (const s of AQI_SCALE) if (v <= s.max) return s;
  return AQI_SCALE[AQI_SCALE.length - 1];
}
function clampAqi(v) { return Math.max(20, Math.min(490, Math.round(v))); }

// ---------- cities ----------
const CITIES = [
  { code: "chennai", name: "Chennai", state: "Tamil Nadu", factor: 1.0 },
  { code: "delhi", name: "Delhi", state: "NCT of Delhi", factor: 2.35 },
  { code: "mumbai", name: "Mumbai", state: "Maharashtra", factor: 1.15 },
  { code: "bengaluru", name: "Bengaluru", state: "Karnataka", factor: 0.72 },
  { code: "kolkata", name: "Kolkata", state: "West Bengal", factor: 1.55 },
];

// ---------- hotspot templates (generic, instantiated per city) ----------
const HOTSPOT_TEMPLATES = [
  {
    id: "central", suffix: "Central Zone", baseAqi: 186, x: 34, y: 30,
    contributors: [
      { icon: Car, label: "Vehicle Emissions" },
      { icon: Factory, label: "Industrial Activity" },
      { icon: CloudFog, label: "Poor Air Dispersion" },
    ],
    analysis: "Pollution levels are high due to increased traffic congestion and industrial emissions concentrated near the transit corridor.",
    recommendation: "Avoid outdoor activities during peak traffic hours (8-10 AM, 6-8 PM).",
    basePredictedAqi: 220, predictedWindow: "next 6 hours",
    insight: "Pollution levels are expected to increase due to rising traffic and unfavorable wind dispersion conditions this evening.",
    govRecommendation: "Avoid outdoor activities between 2 PM - 6 PM.",
    basePopulation: 15000,
    actions: ["Deploy mobile air-quality sensors", "Increase pollution monitoring", "Restrict heavy vehicles temporarily", "Issue public health advisory"],
  },
  {
    id: "commercial", suffix: "Commercial Belt", baseAqi: 142, x: 66, y: 52,
    contributors: [
      { icon: Building2, label: "Construction Dust" },
      { icon: Car, label: "Traffic Congestion" },
      { icon: CloudFog, label: "Low Wind Speed" },
    ],
    analysis: "Ongoing construction combined with dense commercial traffic is driving particulate matter above safe thresholds.",
    recommendation: "Sensitive groups should limit prolonged outdoor exposure in this zone.",
    basePredictedAqi: 168, predictedWindow: "next 6 hours",
    insight: "Construction dust is expected to persist through the evening as wind speeds remain low across the belt.",
    govRecommendation: "Mandate wet-drilling and dust screens at active construction sites.",
    basePopulation: 9800,
    actions: ["Inspect active construction permits", "Enforce dust-control mandates", "Increase street sweeping frequency"],
  },
  {
    id: "industrial", suffix: "Industrial Park", baseAqi: 98, x: 50, y: 74,
    contributors: [
      { icon: Factory, label: "Industrial Stacks" },
      { icon: Car, label: "Diesel Fleet Movement" },
    ],
    analysis: "Emissions remain within moderate range, with minor contribution from diesel logistics fleet movement during shift changes.",
    recommendation: "General public can continue normal outdoor activity with routine precaution.",
    basePredictedAqi: 110, predictedWindow: "next 6 hours",
    insight: "Levels are expected to stay moderate with a slight uptick during the evening shift-change traffic window.",
    govRecommendation: "Continue routine monitoring; no immediate action required.",
    basePopulation: 4200,
    actions: ["Continue routine stack emission monitoring", "Schedule quarterly compliance audit"],
  },
];

function buildHotspotsForCity(city) {
  return HOTSPOT_TEMPLATES.map((t) => ({
    ...t,
    name: `${city.name} ${t.suffix}`,
    aqi: clampAqi(t.baseAqi * city.factor),
    predictedAqi: clampAqi(t.basePredictedAqi * city.factor),
    population: Math.round(t.basePopulation * Math.max(city.factor, 0.6)),
  }));
}

// ---------- reusable atoms ----------
function StatusBar() {
  return (
    <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[12px] font-semibold" style={{ color: INK }}>
      <span>9:41</span>
      <div className="flex items-center gap-1">
        <div className="w-4 h-2.5 rounded-sm" style={{ border: `1px solid ${INK}` }} />
      </div>
    </div>
  );
}

function ScreenHeader({ title, onBack, right }) {
  return (
    <div className="flex items-center justify-between px-5 pt-2 pb-3">
      <button
        onClick={onBack}
        className="w-8 h-8 flex items-center justify-center rounded-full"
        style={{ background: onBack ? "#EEF2FB" : "transparent", visibility: onBack ? "visible" : "hidden" }}
      >
        <ChevronLeft size={18} color={INK} />
      </button>
      <span style={{ fontWeight: 700, fontSize: 15, color: INK }}>{title}</span>
      <div className="w-8 h-8">{right}</div>
    </div>
  );
}

function BottomNav({ active, onNav }) {
  const items = [
    { key: "home", label: "Home", icon: Home },
    { key: "map", label: "Map", icon: MapIcon },
    { key: "profile", label: "Profile", icon: User },
  ];
  return (
    <div className="flex items-center justify-around border-t px-2 py-2.5" style={{ borderColor: LINE, background: CARD }}>
      {items.map((it) => {
        const Icon = it.icon;
        const isActive = active === it.key;
        return (
          <button key={it.key} onClick={() => onNav(it.key)} className="flex flex-col items-center gap-0.5 px-3 py-1">
            <Icon size={19} color={isActive ? PRIMARY : "#A6AFC0"} strokeWidth={isActive ? 2.4 : 2} />
            <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500, color: isActive ? PRIMARY : "#A6AFC0" }}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function AqiOrb({ value, size = 128 }) {
  const info = aqiInfo(value);
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full animate-ping" style={{ background: info.color, opacity: 0.12 }} />
      <div className="absolute inset-2 rounded-full" style={{ background: info.color, opacity: 0.14 }} />
      <div
        className="relative flex flex-col items-center justify-center rounded-full"
        style={{ width: size - 16, height: size - 16, background: `conic-gradient(${info.color} ${Math.min(value / 3, 100)}%, #EEF1F7 0)` }}
      >
        <div className="flex flex-col items-center justify-center rounded-full" style={{ width: size - 40, height: size - 40, background: CARD }}>
          <span style={{ fontSize: 26, fontWeight: 800, color: INK, lineHeight: 1 }}>{value}</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: info.color, marginTop: 2, letterSpacing: "0.03em" }}>{info.label.toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
}

function PrimaryButton({ children, onClick, icon: Icon, style }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-bold text-[14px]"
      style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})`, color: "#fff", boxShadow: "0 8px 20px -8px rgba(36,99,235,0.55)", ...style }}
    >
      {children}
      {Icon && <Icon size={16} />}
    </button>
  );
}

function AskAiFab({ onOpen }) {
  return (
    <button
      onClick={onOpen}
      className="absolute bottom-5 right-5 z-30 w-14 h-14 rounded-full flex items-center justify-center"
      style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})`, boxShadow: "0 10px 24px -8px rgba(36,99,235,0.6)" }}
    >
      <Sparkles size={22} color="#fff" />
    </button>
  );
}

// ---------- Location sheet (bottom sheet modal) ----------
function LocationSheet({ current, onSelect, onClose }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <div className="absolute inset-0" style={{ background: "rgba(10,15,25,0.45)" }} onClick={onClose} />
      <div className="relative rounded-t-[2rem] p-5 pb-7" style={{ background: CARD, boxShadow: "0 -12px 30px rgba(0,0,0,0.15)" }}>
        <div className="w-10 h-1.5 rounded-full mx-auto mb-4" style={{ background: LINE }} />
        <div className="flex items-center justify-between mb-3">
          <span style={{ fontSize: 15, fontWeight: 800, color: INK }}>Choose your city</span>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "#F1F3F8" }}>
            <X size={14} color={MUTED} />
          </button>
        </div>
        <div className="space-y-2">
          {CITIES.map((c) => {
            const isActive = c.code === current.code;
            return (
              <button
                key={c.code}
                onClick={() => onSelect(c)}
                className="w-full flex items-center justify-between rounded-2xl px-4 py-3"
                style={{ background: isActive ? "#EAF2FF" : "#F8FAFC", border: `1px solid ${isActive ? PRIMARY : LINE}` }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: isActive ? PRIMARY : "#EEF1F7" }}>
                    <MapPin size={14} color={isActive ? "#fff" : MUTED} />
                  </div>
                  <div className="text-left">
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: INK }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: MUTED }}>{c.state}</div>
                  </div>
                </div>
                {isActive && <Check size={16} color={PRIMARY} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- AI Assistant logic ----------
function generateAiReply(query, city, cityAqi, hotspots) {
  const q = query.toLowerCase();
  const worst = [...hotspots].sort((a, b) => b.aqi - a.aqi)[0];
  const info = aqiInfo(cityAqi);

  if (/(jog|walk|run|exercise|outdoor|outside)/.test(q)) {
    if (cityAqi <= 100) return `Air quality in ${city.name} is currently ${info.label.toLowerCase()} (AQI ${cityAqi}). It's a reasonable time for outdoor activity, though sensitive groups should still watch for symptoms.`;
    return `I'd hold off on strenuous outdoor activity right now. ${city.name}'s AQI is ${cityAqi} (${info.label}), driven mainly by ${worst.name}. Try early morning before 7 AM, or move your workout indoors today.`;
  }
  if (/(tomorrow|predict|forecast|later|tonight)/.test(q)) {
    return `Our forecast model projects ${worst.name} could reach AQI ${worst.predictedAqi} within the ${worst.predictedWindow}. ${worst.insight}`;
  }
  if (/(why|cause|reason|high|bad)/.test(q)) {
    return `In ${city.name}, the biggest contributor right now is ${worst.name} at AQI ${worst.aqi}. ${worst.analysis}`;
  }
  if (/(avoid|area|zone|where|hotspot)/.test(q)) {
    const ranked = [...hotspots].sort((a, b) => b.aqi - a.aqi).map((h) => `${h.name} (AQI ${h.aqi})`).join(", ");
    return `Here's how ${city.name}'s zones currently rank: ${ranked}. I'd recommend avoiding ${worst.name} until conditions improve.`;
  }
  if (/(mask|wear|protect|health|safe)/.test(q)) {
    return cityAqi > 150
      ? `With AQI at ${cityAqi} (${info.label}) in ${city.name}, I'd recommend an N95 mask if you're heading outdoors, especially near ${worst.name}.`
      : `AQI in ${city.name} is ${cityAqi} (${info.label}) — a mask isn't essential today, but keep one handy if you're near ${worst.name}.`;
  }
  return `Right now ${city.name}'s overall AQI is ${cityAqi} (${info.label}). The zone to watch is ${worst.name}, currently at AQI ${worst.aqi}. Ask me about outdoor safety, tomorrow's forecast, or which areas to avoid.`;
}

const SUGGESTIONS = [
  "Why is AQI high right now?",
  "Is it safe to jog outside?",
  "What will AQI be like later?",
  "Which areas should I avoid?",
];

function AssistantScreen({ city, cityAqi, hotspots, onBack }) {
  const [messages, setMessages] = useState([
    { role: "ai", text: `Hi, I'm your AirVision assistant. I'm watching ${city.name} right now — ask me anything about air quality, health risk, or forecasts.`, done: true },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  function send(text) {
    const q = (text || input).trim();
    if (!q) return;
    setMessages((m) => [...m, { role: "user", text: q, done: true }]);
    setInput("");
    setTyping(true);
    const full = generateAiReply(q, city, cityAqi, hotspots);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, { role: "ai", text: full, done: false }]);
      let i = 0;
      const iv = setInterval(() => {
        i += 3;
        setMessages((m) => {
          const copy = [...m];
          const last = copy[copy.length - 1];
          if (i >= full.length) {
            copy[copy.length - 1] = { ...last, text: full, done: true };
            clearInterval(iv);
          } else {
            copy[copy.length - 1] = { ...last, text: full.slice(0, i), done: false };
          }
          return copy;
        });
      }, 12);
    }, 650);
  }

  return (
    <div className="flex flex-col h-full" style={{ background: BG }}>
      <ScreenHeader
        title="AI Assistant"
        onBack={onBack}
        right={
          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})` }}>
            <Bot size={15} color="#fff" />
          </div>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-2">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className="max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed"
              style={
                m.role === "user"
                  ? { background: PRIMARY, color: "#fff", borderBottomRightRadius: 4 }
                  : { background: CARD, color: INK, border: `1px solid ${LINE}`, borderBottomLeftRadius: 4 }
              }
            >
              {m.text}
              {m.role === "ai" && !m.done && <span className="inline-block w-1.5 h-3 ml-0.5 align-middle animate-pulse" style={{ background: MUTED }} />}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-3.5 py-2.5 flex gap-1" style={{ background: CARD, border: `1px solid ${LINE}` }}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: MUTED, animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="px-4 pb-1.5 flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => send(s)}
            className="whitespace-nowrap px-3 py-1.5 rounded-full text-[11px] font-semibold flex-shrink-0"
            style={{ background: "#EAF2FF", color: PRIMARY, border: `1px solid ${LINE}` }}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="px-4 py-3 flex items-center gap-2" style={{ borderTop: `1px solid ${LINE}`, background: CARD }}>
        <div className="flex-1 flex items-center rounded-full px-3.5 py-2.5" style={{ background: "#F5F7FB", border: `1px solid ${LINE}` }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={`Ask about ${city.name}'s air quality...`}
            className="bg-transparent outline-none text-[12.5px] flex-1"
            style={{ color: INK }}
          />
        </div>
        <button onClick={() => send()} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: PRIMARY }}>
          <Send size={14} color="#fff" />
        </button>
      </div>
    </div>
  );
}

// ===================== SCREENS =====================

function SplashScreen({ onContinue }) {
  return (
    <div onClick={onContinue} className="flex flex-col items-center justify-center h-full cursor-pointer" style={{ background: `linear-gradient(180deg, #FFFFFF 0%, #EFF5FF 100%)` }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center animate-pulse" style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})`, boxShadow: "0 16px 32px -12px rgba(36,99,235,0.5)" }}>
          <Wind size={38} color="#fff" />
        </div>
        <div className="text-center">
          <div style={{ fontSize: 22, fontWeight: 800, color: INK, letterSpacing: "-0.01em" }}>AirVision AI</div>
          <div style={{ fontSize: 12, color: MUTED, marginTop: 4, letterSpacing: "0.04em" }}>Detect · Predict · Protect</div>
        </div>
      </div>
      <div className="absolute bottom-16 flex flex-col items-center gap-2">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: PRIMARY, animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
        <span style={{ fontSize: 11, color: MUTED }}>Tap anywhere to continue</span>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [showPw, setShowPw] = useState(false);
  return (
    <div className="flex flex-col h-full px-6 pt-14" style={{ background: CARD }}>
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-6" style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})` }}>
        <Wind size={22} color="#fff" />
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color: INK }}>Welcome back</div>
      <div style={{ fontSize: 13, color: MUTED, marginTop: 4, marginBottom: 28 }}>Sign in to monitor air quality around you</div>

      <label style={{ fontSize: 12, fontWeight: 700, color: INK, marginBottom: 6 }}>Email address</label>
      <div className="flex items-center gap-2 rounded-xl px-3 py-3 mb-4" style={{ background: "#F5F7FB", border: `1px solid ${LINE}` }}>
        <Mail size={15} color={MUTED} />
        <input readOnly placeholder="you@example.com" className="bg-transparent outline-none text-sm flex-1" style={{ color: INK }} />
      </div>

      <label style={{ fontSize: 12, fontWeight: 700, color: INK, marginBottom: 6 }}>Password</label>
      <div className="flex items-center gap-2 rounded-xl px-3 py-3 mb-2" style={{ background: "#F5F7FB", border: `1px solid ${LINE}` }}>
        <Lock size={15} color={MUTED} />
        <input readOnly type={showPw ? "text" : "password"} placeholder="********" className="bg-transparent outline-none text-sm flex-1" style={{ color: INK }} />
        <button onClick={() => setShowPw((s) => !s)}>{showPw ? <EyeOff size={15} color={MUTED} /> : <Eye size={15} color={MUTED} />}</button>
      </div>
      <div className="text-right mb-8">
        <span style={{ fontSize: 12, color: PRIMARY, fontWeight: 600 }}>Forgot password?</span>
      </div>

      <PrimaryButton onClick={onLogin}>Log in</PrimaryButton>

      <div className="text-center mt-5">
        <span style={{ fontSize: 12, color: MUTED }}>Don't have an account? </span>
        <span style={{ fontSize: 12, color: PRIMARY, fontWeight: 700 }}>Sign up</span>
      </div>
    </div>
  );
}

function HomeScreen({ city, cityAqi, onOpenMap, onOpenPrediction, onOpenLocation, onOpenAssistant, onNav }) {
  const info = aqiInfo(cityAqi);
  return (
    <div className="flex flex-col h-full relative" style={{ background: BG }}>
      <div className="flex-1 overflow-y-auto px-5 pt-6 pb-2">
        <div className="flex items-center justify-between mb-1">
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: INK }}>Good Morning ☀️</div>
            <button onClick={onOpenLocation} className="flex items-center gap-1 mt-1" style={{ color: PRIMARY, fontSize: 12, fontWeight: 700 }}>
              <MapPin size={12} /> {city.name} <ChevronLeft size={12} className="-rotate-90" />
            </button>
          </div>
          <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <Bell size={16} color={MUTED} />
          </button>
        </div>

        {/* AQI hero card */}
        <div className="rounded-3xl mt-5 p-5 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <div>
            <div style={{ fontSize: 11, color: MUTED, fontWeight: 700, letterSpacing: "0.04em" }}>CURRENT AIR QUALITY</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span style={{ fontSize: 32, fontWeight: 800, color: INK }}>{cityAqi}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: info.bg, color: info.color }}>{info.label}</span>
            </div>
            <div style={{ fontSize: 11.5, color: MUTED, marginTop: 6 }}>{city.name}'s air quality update</div>
          </div>
          <AqiOrb value={cityAqi} size={92} />
        </div>

        {/* Hotspots card */}
        <button onClick={onOpenMap} className="w-full text-left rounded-3xl mt-4 p-4 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: "#FCE8E8" }}>
              <AlertCircle size={18} color="#E14B4B" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: INK }}>3 High-Risk Hotspots</div>
              <div style={{ fontSize: 11.5, color: MUTED }}>Tap to view pollution map</div>
            </div>
          </div>
          <ArrowRight size={16} color={MUTED} />
        </button>

        {/* AI Prediction teaser */}
        <button onClick={onOpenPrediction} className="w-full text-left rounded-3xl mt-4 p-4" style={{ background: `linear-gradient(135deg, #EAF2FF, #F1FAFE)`, border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles size={15} color={PRIMARY} />
            <span style={{ fontWeight: 700, fontSize: 13.5, color: INK }}>AI Prediction</span>
          </div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>Pollution may increase in 6 hrs</div>
          <div className="flex items-center gap-1" style={{ color: PRIMARY, fontSize: 12.5, fontWeight: 700 }}>
            View prediction <ArrowRight size={13} />
          </div>
        </button>

        {/* Ask AI card */}
        <button onClick={onOpenAssistant} className="w-full text-left rounded-3xl mt-4 p-4 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})` }}>
            <Bot size={18} color="#fff" />
          </div>
          <div className="flex-1">
            <div style={{ fontWeight: 700, fontSize: 13.5, color: INK }}>Ask the AI Assistant</div>
            <div style={{ fontSize: 11.5, color: MUTED }}>"Is it safe to jog right now?"</div>
          </div>
          <ArrowRight size={16} color={MUTED} />
        </button>

        <div className="grid grid-cols-2 gap-3 mt-4 mb-4">
          <div className="rounded-2xl p-3.5" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <TrendingUp size={16} color="#22B37A" />
            <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>7-day trend</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>Improving</div>
          </div>
          <div className="rounded-2xl p-3.5" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <ShieldCheck size={16} color={PRIMARY} />
            <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>Advisory</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>{cityAqi > 150 ? "Mask advised" : "Mask optional"}</div>
          </div>
        </div>
      </div>
      <AskAiFab onOpen={onOpenAssistant} />
      <BottomNav active="home" onNav={onNav} />
    </div>
  );
}

function MapScreen({ city, hotspots, onBack, onSelectHotspot, onOpenAssistant, onNav }) {
  const severityColor = (aqi) => aqiInfo(aqi).color;
  return (
    <div className="flex flex-col h-full relative" style={{ background: BG }}>
      <ScreenHeader title={`${city.name} Hotspot Map`} onBack={onBack} />
      <div className="flex-1 relative mx-4 rounded-3xl overflow-hidden" style={{ background: "linear-gradient(160deg, #E7F0FE, #F3F8FF)", border: `1px solid ${LINE}` }}>
        <svg className="absolute inset-0 w-full h-full opacity-40" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0,20 L100,35" stroke="#C7D6F0" strokeWidth="1.2" fill="none" />
          <path d="M10,0 L60,100" stroke="#C7D6F0" strokeWidth="1.2" fill="none" />
          <path d="M0,70 L100,60" stroke="#C7D6F0" strokeWidth="1.2" fill="none" />
          <path d="M80,0 L40,100" stroke="#C7D6F0" strokeWidth="1.2" fill="none" />
        </svg>
        {hotspots.map((h) => (
          <button
            key={h.id}
            onClick={() => onSelectHotspot(h)}
            className="absolute flex flex-col items-center"
            style={{ left: `${h.x}%`, top: `${h.y}%`, transform: "translate(-50%, -50%)" }}
          >
            <span className="rounded-full flex items-center justify-center animate-pulse" style={{ width: 16, height: 16, background: severityColor(h.aqi), boxShadow: `0 0 0 6px ${severityColor(h.aqi)}22` }} />
          </button>
        ))}
        <div className="absolute top-3 right-3 rounded-full w-9 h-9 flex items-center justify-center" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <Navigation2 size={15} color={PRIMARY} />
        </div>
        <div className="absolute bottom-3 left-3 right-3 rounded-2xl px-4 py-2.5 flex items-center justify-between" style={{ background: "rgba(255,255,255,0.92)", border: `1px solid ${LINE}` }}>
          {[{ l: "High", c: "#E14B4B" }, { l: "Medium", c: "#D6A21E" }, { l: "Safe", c: "#22B37A" }].map((x) => (
            <span key={x.l} className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: INK }}>
              <span className="w-2 h-2 rounded-full" style={{ background: x.c }} /> {x.l}
            </span>
          ))}
        </div>
      </div>
      <div className="px-5 py-4">
        <PrimaryButton onClick={onBack}>Back to Home</PrimaryButton>
      </div>
      <AskAiFab onOpen={onOpenAssistant} />
      <BottomNav active="map" onNav={onNav} />
    </div>
  );
}

function HotspotDetailScreen({ hotspot, onBack, onViewPrediction, onOpenAssistant }) {
  const info = aqiInfo(hotspot.aqi);
  return (
    <div className="flex flex-col h-full overflow-y-auto relative" style={{ background: BG }}>
      <ScreenHeader title="Hotspot Details" onBack={onBack} />
      <div className="px-5 pb-6">
        <div style={{ fontSize: 18, fontWeight: 800, color: INK }}>{hotspot.name}</div>
        <div className="flex items-center gap-2 mt-2">
          <span className="px-2.5 py-1 rounded-full text-[12px] font-bold" style={{ background: info.bg, color: info.color }}>&#9679; {info.label} Pollution</span>
        </div>

        <div className="rounded-3xl mt-4 p-5 flex items-center gap-4" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <AqiOrb value={hotspot.aqi} size={84} />
          <div>
            <div style={{ fontSize: 11, color: MUTED, fontWeight: 700 }}>AQI READING</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: INK }}>{hotspot.aqi}</div>
          </div>
        </div>

        <div style={{ fontSize: 13, fontWeight: 800, color: INK, marginTop: 20, marginBottom: 8 }}>Main Contributors</div>
        <div className="space-y-2">
          {hotspot.contributors.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${LINE}` }}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "#EEF2FB" }}>
                  <Icon size={15} color={PRIMARY} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: INK }}>{c.label}</span>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl mt-5 p-4" style={{ background: "#EAF2FF", border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles size={14} color={PRIMARY} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: INK }}>AI Analysis</span>
          </div>
          <p style={{ fontSize: 12.5, color: "#334", lineHeight: 1.5 }}>{hotspot.analysis}</p>
        </div>

        <div className="rounded-2xl mt-3 p-4" style={{ background: "#FCEEE3", border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-2 mb-1.5">
            <AlertCircle size={14} color="#E0722C" />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: INK }}>Recommended Action</span>
          </div>
          <p style={{ fontSize: 12.5, color: "#334", lineHeight: 1.5 }}>{hotspot.recommendation}</p>
        </div>

        <div className="mt-6">
          <PrimaryButton onClick={onViewPrediction} icon={ArrowRight}>View AI Prediction</PrimaryButton>
        </div>
      </div>
      <AskAiFab onOpen={onOpenAssistant} />
    </div>
  );
}

function PredictionScreen({ hotspot, onBack, onViewGovAction, onOpenAssistant }) {
  const info = aqiInfo(hotspot.predictedAqi);
  return (
    <div className="flex flex-col h-full overflow-y-auto relative" style={{ background: BG }}>
      <ScreenHeader title="AI Pollution Prediction" onBack={onBack} />
      <div className="px-5 pb-6">
        <div style={{ fontSize: 17, fontWeight: 800, color: INK }}>{hotspot.name}</div>
        <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>Prediction Card</div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <div style={{ fontSize: 10.5, color: MUTED, fontWeight: 700 }}>CURRENT AQI</div>
            <div className="flex items-center gap-2 mt-1.5">
              <span style={{ fontSize: 22, fontWeight: 800, color: INK }}>{hotspot.aqi}</span>
            </div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: aqiInfo(hotspot.aqi).bg, color: aqiInfo(hotspot.aqi).color }}>{aqiInfo(hotspot.aqi).label}</span>
          </div>
          <div className="rounded-2xl p-4" style={{ background: `linear-gradient(135deg, ${PRIMARY}, ${SKY})` }}>
            <div style={{ fontSize: 10.5, color: "#DCEBFF", fontWeight: 700 }}>PREDICTED AQI</div>
            <div className="flex items-center gap-2 mt-1.5">
              <span style={{ fontSize: 22, fontWeight: 800, color: "#fff" }}>{hotspot.predictedAqi}</span>
            </div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>{info.label}</span>
          </div>
        </div>
        <div style={{ fontSize: 11.5, color: MUTED, marginTop: 8, textAlign: "center" }}>Expected in {hotspot.predictedWindow}</div>

        <div className="rounded-2xl mt-5 p-4" style={{ background: "#EAF2FF", border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles size={14} color={PRIMARY} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: INK }}>AI Insight</span>
          </div>
          <p style={{ fontSize: 12.5, color: "#334", lineHeight: 1.5 }}>{hotspot.insight}</p>
        </div>

        <div className="rounded-2xl mt-3 p-4" style={{ background: "#FCEEE3", border: `1px solid ${LINE}` }}>
          <div className="flex items-center gap-2 mb-1.5">
            <AlertCircle size={14} color="#E0722C" />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: INK }}>Recommendation</span>
          </div>
          <p style={{ fontSize: 12.5, color: "#334", lineHeight: 1.5 }}>{hotspot.recommendation}</p>
        </div>

        <div className="mt-6">
          <PrimaryButton onClick={onViewGovAction} icon={ArrowRight}>Hotspot Details for Authorities</PrimaryButton>
        </div>
      </div>
      <AskAiFab onOpen={onOpenAssistant} />
    </div>
  );
}

function GovActionScreen({ hotspot, onBack, onViewMap }) {
  const info = aqiInfo(hotspot.aqi);
  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: BG }}>
      <ScreenHeader title="Government Action" onBack={onBack} />
      <div className="px-5 pb-6">
        <div className="rounded-2xl p-4 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${LINE}` }}>
          <div>
            <div style={{ fontSize: 10.5, color: MUTED, fontWeight: 700 }}>PRIORITY ZONE</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: INK, marginTop: 2 }}>{hotspot.name}</div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold" style={{ background: info.bg, color: info.color }}>&#9679; AQI {hotspot.aqi} - {info.label}</span>
        </div>

        <div style={{ fontSize: 13, fontWeight: 800, color: INK, marginTop: 20, marginBottom: 8 }}>AI-Recommended Actions</div>
        <div className="space-y-2">
          {hotspot.actions.map((a, i) => (
            <div key={i} className="flex items-start gap-3 rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${LINE}` }}>
              <div className="w-6 h-6 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0" style={{ background: "#FCE8E8" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#E14B4B" }}>{i + 1}</span>
              </div>
              <span style={{ fontSize: 12.5, color: INK, lineHeight: 1.4 }}>{a}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl mt-5 p-4 flex items-center gap-3" style={{ background: "#F1FAFE", border: `1px solid ${LINE}` }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "#DCEEFB" }}>
            <Users size={16} color={SKY} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: MUTED, fontWeight: 700 }}>ESTIMATED POPULATION AT RISK</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: INK }}>{hotspot.population.toLocaleString()}+</div>
          </div>
        </div>

        <div className="mt-6">
          <PrimaryButton onClick={onViewMap} icon={MapIcon}>View Hotspot Map</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

// ===================== APP SHELL =====================

export default function AirVisionAI() {
  const [screen, setScreen] = useState("splash");
  const [returnScreen, setReturnScreen] = useState("home");
  const [city, setCity] = useState(CITIES[0]);
  const [showLocationSheet, setShowLocationSheet] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState(null);

  const hotspots = buildHotspotsForCity(city);
  const cityAqi = clampAqi(92 * city.factor);
  const currentHotspot = activeHotspot || hotspots[0];

  const go = (s) => setScreen(s);
  const openAssistant = () => { setReturnScreen(screen); go("assistant"); };
  const selectCity = (c) => { setCity(c); setActiveHotspot(null); setShowLocationSheet(false); };

  let content;
  if (screen === "splash") content = <SplashScreen onContinue={() => go("login")} />;
  else if (screen === "login") content = <LoginScreen onLogin={() => go("home")} />;
  else if (screen === "home")
    content = (
      <HomeScreen
        city={city} cityAqi={cityAqi}
        onOpenMap={() => go("map")}
        onOpenPrediction={() => { setActiveHotspot(hotspots[0]); go("prediction"); }}
        onOpenLocation={() => setShowLocationSheet(true)}
        onOpenAssistant={openAssistant}
        onNav={(k) => (k === "map" ? go("map") : go("home"))}
      />
    );
  else if (screen === "map")
    content = (
      <MapScreen
        city={city} hotspots={hotspots}
        onBack={() => go("home")}
        onSelectHotspot={(h) => { setActiveHotspot(h); go("detail"); }}
        onOpenAssistant={openAssistant}
        onNav={(k) => (k === "home" ? go("home") : go("map"))}
      />
    );
  else if (screen === "detail")
    content = <HotspotDetailScreen hotspot={currentHotspot} onBack={() => go("map")} onViewPrediction={() => go("prediction")} onOpenAssistant={openAssistant} />;
  else if (screen === "prediction")
    content = <PredictionScreen hotspot={currentHotspot} onBack={() => go("detail")} onViewGovAction={() => go("gov")} onOpenAssistant={openAssistant} />;
  else if (screen === "gov")
    content = <GovActionScreen hotspot={currentHotspot} onBack={() => go("prediction")} onViewMap={() => go("map")} />;
  else if (screen === "assistant")
    content = <AssistantScreen city={city} cityAqi={cityAqi} hotspots={hotspots} onBack={() => go(returnScreen)} />;

  return (
    <div className="w-full min-h-screen flex items-center justify-center py-8" style={{ background: "#EEF1F6", fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" }}>
      <div className="relative" style={{ width: 375, height: 780 }}>
        <div className="absolute inset-0 rounded-[2.6rem]" style={{ background: "#111318", padding: 10, boxShadow: "0 30px 60px -20px rgba(0,0,0,0.45)" }}>
          <div className="relative w-full h-full rounded-[2.1rem] overflow-hidden" style={{ background: BG }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-20" />
            <div className="w-full h-full flex flex-col">
              <StatusBar />
              <div className="flex-1 min-h-0 relative">
                {content}
                {showLocationSheet && <LocationSheet current={city} onSelect={selectCity} onClose={() => setShowLocationSheet(false)} />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
