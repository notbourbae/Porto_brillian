import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  Globe,
  Mail,
  Github,
  Instagram,
  Video,
  MessageSquare,
  Trash2,
  ArrowUpRight,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { Profile, Experience, Message } from './types';
import { DEFAULT_PROFILE, DEFAULT_PROJECTS, DEFAULT_EXPERIENCES } from './data';

import Navbar from './components/Navbar';
import ProjectManager from './components/ProjectManager';
import ExperienceTimeline from './components/ExperienceTimeline';
import ContactForm from './components/ContactForm';
import AdminLoginModal from './components/AdminLoginModal';
import ActiveBackground from './components/ActiveBackground';
import { supabase } from './lib/supabase';

const renderHeroHeading = (text: string) => {
  if (!text) return null;

  const lines = text.split('\n');
  const markerRegex = /(\{[^{}]+\}|\*\*[^*]+\*\*)/g;

  return lines.map((line, lineIdx) => {
    const parts = line.split(markerRegex);
    const renderedLine = parts.map((part, index) => {
      if (part.startsWith('{') && part.endsWith('}')) {
        return (
          <span key={index} className="font-serif italic font-medium text-brand-secondary">
            {part.slice(1, -1)}
          </span>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <span key={index} className="font-serif italic font-medium text-brand-secondary">
            {part.slice(2, -2)}
          </span>
        );
      }
      return part;
    });

    return (
      <React.Fragment key={lineIdx}>
        {renderedLine}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
};

export default function App() {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('ethereal_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const updated = { ...DEFAULT_PROFILE, ...parsed };
        if (
          parsed.name === 'ARIA WIJAYA' ||
          parsed.name === 'Aria Wijaya' ||
          parsed.name === 'Aria' ||
          parsed.name === 'BRILLIAN'
        ) {
          updated.name = DEFAULT_PROFILE.name;
        }
        if (!parsed.avatarUrl || typeof parsed.avatarUrl !== 'string' || !parsed.avatarUrl.trim()) {
          updated.avatarUrl = DEFAULT_PROFILE.avatarUrl;
        }
        if (parsed.skillCat2Tags === 'NETWORKING, VIBE CODING wkwk, WEB DEV, LINUX') {
          updated.skillCat2Tags = DEFAULT_PROFILE.skillCat2Tags;
        }
        return updated;
      } catch {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  });

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [defaultAvatarFailed, setDefaultAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
    setDefaultAvatarFailed(false);
  }, [profile.avatarUrl]);

  const [experiences, setExperiences] = useState<Experience[]>(() => {
    const saved = localStorage.getItem('ethereal_experiences');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        return DEFAULT_EXPERIENCES;
      }
    }
    return DEFAULT_EXPERIENCES;
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('ethereal_messages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // UI State
  const [activeSection, setActiveSection] = useState('hero');
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const [showInboundMessages, setShowInboundMessages] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return sessionStorage.getItem('ethereal_is_admin') === 'true';
  });
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('ethereal_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('ethereal_experiences', JSON.stringify(experiences));
  }, [experiences]);

  const fetchMessages = async () => {
    try {
      const response = await fetch('/api/messages');
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
        localStorage.setItem('ethereal_messages', JSON.stringify(data));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchProfileFromApi = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const data = await response.json();
        setProfile((prev) => ({
          ...prev,
          ...data,
          avatarUrl: data.avatarUrl || prev.avatarUrl || DEFAULT_PROFILE.avatarUrl,
        }));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const fetchExperiencesFromApi = async () => {
    try {
      const response = await fetch('/api/experiences');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          setExperiences(data);
          localStorage.setItem('ethereal_experiences', JSON.stringify(data));
        }
      }
    } catch (error) {
      console.error('Error fetching experiences:', error);
    }
  };

  useEffect(() => {
    fetchMessages();
    fetchProfileFromApi();
    fetchExperiencesFromApi();
    const interval = setInterval(fetchMessages, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['hero', 'about', 'skills', 'pengalaman', 'contact', 'messages-log-panel'];
      const scrollPos = window.scrollY + 180;

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleUpdateProfile = (updatedProfile: Profile) => {
    setAvatarFailed(false);
    setProfile(updatedProfile);
    fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProfile),
    }).catch((err) => console.error('Error saving profile:', err));
  };

  const handleUpdateExperiences = (updatedExps: Experience[]) => {
    setExperiences(updatedExps);
    fetch('/api/experiences', { method: 'DELETE' })
      .then(() =>
        Promise.all(
          updatedExps.map((exp) =>
            fetch('/api/experiences', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(exp),
            })
          )
        )
      )
      .catch((err) => console.error('Error saving experiences:', err));
  };

  const handleSendMessage = async (newMsg: Message): Promise<void> => {
    const response = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMsg),
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Gagal menyimpan pesan (Status ${response.status})`);
    }
    await fetchMessages();
  };

  const handleDeleteMessage = async (id: string) => {
    setAdminError(null);
    try {
      const response = await fetch(`/api/messages/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setConfirmDeleteMsgId(null);
        await fetchMessages();
      } else {
        setAdminError('Gagal menghapus ulasan karena respons server tidak valid.');
      }
    } catch (error: any) {
      setAdminError('Gagal menghapus ulasan: ' + (error?.message || 'Kesalahan jaringan'));
    }
  };

  const handleClearAllMessages = async () => {
    setAdminError(null);
    try {
      const response = await fetch('/api/messages', {
        method: 'DELETE',
      });
      if (response.ok) {
        setConfirmClearAll(false);
        await fetchMessages();
      } else {
        setAdminError('Gagal menghapus seluruh ulasan.');
      }
    } catch (error: any) {
      setAdminError('Gagal menghapus seluruh ulasan: ' + (error?.message || 'Kesalahan jaringan'));
    }
  };

  const handleResetDefaults = () => {
    localStorage.removeItem('ethereal_profile');
    localStorage.removeItem('ethereal_projects');
    localStorage.removeItem('ethereal_experiences');
    localStorage.removeItem('ethereal_messages');
    setAvatarFailed(false);
    setProfile(DEFAULT_PROFILE);
    setExperiences(DEFAULT_EXPERIENCES);
    setMessages([]);
    setIsWorkspaceOpen(false);
    fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DEFAULT_PROFILE),
    }).catch(() => {});
    fetch('/api/projects', { method: 'DELETE' }).catch(() => {});
    Promise.all(
      DEFAULT_PROJECTS.map((p) =>
        fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(p),
        })
      )
    ).catch(() => {});
    fetch('/api/experiences', { method: 'DELETE' }).catch(() => {});
    Promise.all(
      DEFAULT_EXPERIENCES.map((e) =>
        fetch('/api/experiences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(e),
        })
      )
    ).catch(() => {});
    fetch('/api/messages', { method: 'DELETE' }).catch(() => {});
  };

  const handleAdminLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem('ethereal_is_admin');
    setIsAdmin(false);
    setIsWorkspaceOpen(false);
  };

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      const authenticated = Boolean(session);
      setIsAdmin(authenticated);
      if (authenticated) {
        sessionStorage.setItem('ethereal_is_admin', 'true');
      } else {
        sessionStorage.removeItem('ethereal_is_admin');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const authenticated = Boolean(session);
      setIsAdmin(authenticated);
      if (authenticated) {
        sessionStorage.setItem('ethereal_is_admin', 'true');
      } else {
        sessionStorage.removeItem('ethereal_is_admin');
        setIsWorkspaceOpen(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAdminLoginSuccess = () => {
    sessionStorage.setItem('ethereal_is_admin', 'true');
    setIsAdmin(true);
    setIsWorkspaceOpen(true);
    setTimeout(() => {
      const targetEl = document.getElementById('portfolio-workspace-section');
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  const handleToggleWorkspace = () => {
    if (isAdmin) {
      const nextOpen = !isWorkspaceOpen;
      setIsWorkspaceOpen(nextOpen);
      if (nextOpen) {
        setTimeout(() => {
          const targetEl = document.getElementById('portfolio-workspace-section');
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
      }
    } else {
      setShowAdminLogin(true);
    }
  };

  const handleScrollTo = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 84;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
      setActiveSection(sectionId);
    }
  };

  const skillColumns = [
    {
      index: '01',
      title: profile.skillCat1Title || DEFAULT_PROFILE.skillCat1Title!,
      desc: profile.skillCat1Desc || DEFAULT_PROFILE.skillCat1Desc!,
      tags: profile.skillCat1Tags || DEFAULT_PROFILE.skillCat1Tags!,
    },
    {
      index: '02',
      title: profile.skillCat2Title || DEFAULT_PROFILE.skillCat2Title!,
      desc: profile.skillCat2Desc || DEFAULT_PROFILE.skillCat2Desc!,
      tags:
        profile.skillCat2Tags && profile.skillCat2Tags !== 'NETWORKING, VIBE CODING wkwk, WEB DEV, LINUX'
          ? profile.skillCat2Tags
          : DEFAULT_PROFILE.skillCat2Tags!,
    },
    {
      index: '03',
      title: profile.skillCat3Title || DEFAULT_PROFILE.skillCat3Title!,
      desc: profile.skillCat3Desc || DEFAULT_PROFILE.skillCat3Desc!,
      tags: profile.skillCat3Tags || DEFAULT_PROFILE.skillCat3Tags!,
    },
  ];

  const formatTagsLine = (rawTags: string) =>
    rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .join(' · ');

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-brand-surface text-brand-on-surface relative overflow-x-hidden selection:bg-brand-secondary selection:text-brand-on-secondary">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-secondary focus:text-brand-on-secondary focus:rounded-md focus:font-semibold"
        >
          Lewati ke konten utama
        </a>

        <ActiveBackground />

        <Navbar
          profile={profile}
          onScrollTo={handleScrollTo}
          activeSection={activeSection}
          isWorkspaceOpen={isWorkspaceOpen}
          onToggleWorkspace={handleToggleWorkspace}
        />

        <main
          id="main-content"
          className="max-w-6xl mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-24 space-y-28 sm:space-y-32 relative z-10"
        >
          {/* =========================================
              1. SPLIT-SCREEN HERO SECTION
             ========================================= */}
          <section id="hero">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Column: Editorial Typographic Hierarchy */}
              <div className="lg:col-span-7 flex flex-col justify-between py-2 space-y-8">
                <div className="space-y-6">
                  <h1 className="font-sans font-bold tracking-tight text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.08] text-brand-on-surface">
                    {renderHeroHeading(profile.heroHeading || DEFAULT_PROFILE.heroHeading!)}
                  </h1>

                  <p className="font-sans text-base sm:text-[17px] text-brand-on-surface-variant leading-relaxed max-w-[58ch]">
                    {profile.bio}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => handleScrollTo('contact')}
                    className="min-h-[44px] px-6 py-2.5 bg-brand-secondary hover:bg-brand-secondary-container text-brand-on-secondary font-sans text-sm font-semibold rounded-md transition-colors duration-150 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Mari Berdiskusi</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleScrollTo('about')}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-brand-on-surface-variant hover:text-brand-on-surface border border-white/10 hover:border-white/25 rounded-md transition-colors duration-150 cursor-pointer"
                  >
                    Tentang Saya
                  </button>
                </div>
              </div>

              {/* Right Column: Matching-Height Portrait Frame */}
              <div className="lg:col-span-5 flex">
                <div className="relative w-full min-h-[340px] sm:min-h-[420px] lg:min-h-full rounded-xl overflow-hidden border border-white/[0.08] bg-brand-surface-low group">
                  {!defaultAvatarFailed && (profile.avatarUrl || DEFAULT_PROFILE.avatarUrl) ? (
                    <img
                      src={!avatarFailed && profile.avatarUrl ? profile.avatarUrl : DEFAULT_PROFILE.avatarUrl}
                      alt={`Potret ${profile.name}`}
                      onError={() => {
                        if (!avatarFailed && profile.avatarUrl && profile.avatarUrl !== DEFAULT_PROFILE.avatarUrl) {
                          setAvatarFailed(true);
                        } else {
                          setDefaultAvatarFailed(true);
                        }
                      }}
                      className="object-cover object-center w-full h-full grayscale contrast-110 group-hover:grayscale-0 transition-all duration-500"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3 bg-brand-surface-low">
                      <div className="w-14 h-14 rounded-full border border-white/10 flex items-center justify-center text-brand-secondary">
                        <User className="w-6 h-6" />
                      </div>
                      <p className="font-sans text-sm font-medium text-brand-on-surface">
                        {profile.name}
                      </p>
                      <p className="font-sans text-xs text-brand-on-surface-variant">
                        {profile.role}
                      </p>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* =========================================
              2. ABOUT ME SECTION (Editorial Monograph)
             ========================================= */}
          <section id="about" className="max-w-3xl space-y-8 scroll-mt-24">
            <div className="space-y-2 border-b border-white/[0.08] pb-5">
              <p className="font-mono text-xs tabular-nums text-brand-secondary">01 · Profil</p>
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-brand-on-surface tracking-tight">
                Tentang Saya
              </h2>
            </div>

            <div className="space-y-5 text-brand-on-surface-variant font-sans text-base sm:text-[17px] leading-[1.75]">
              <p>{profile.aboutParagraph1 || DEFAULT_PROFILE.aboutParagraph1}</p>
              <p>{profile.aboutParagraph2 || DEFAULT_PROFILE.aboutParagraph2}</p>
            </div>

            <blockquote className="border-l-2 border-brand-secondary/50 pl-5 py-1">
              <p className="font-serif italic text-lg sm:text-xl text-brand-on-surface leading-relaxed">
                “{profile.aboutQuote || DEFAULT_PROFILE.aboutQuote}”
              </p>
            </blockquote>
          </section>

          {/* =========================================
              3. CAPABILITIES (Hairline Architectural Grid)
             ========================================= */}
          <section id="skills" className="space-y-10 scroll-mt-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end">
              <div className="lg:col-span-6 space-y-2">
                <p className="font-mono text-xs tabular-nums text-brand-secondary">02 · Kapabilitas</p>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-brand-on-surface tracking-tight">
                  Bidang yang Ditekuni
                </h2>
              </div>
              <div className="lg:col-span-6">
                <p className="font-sans text-[15px] text-brand-on-surface-variant leading-relaxed lg:text-right">
                  Perpaduan desain antarmuka, pengembangan web, dan rekayasa infrastruktur jaringan.
                </p>
              </div>
            </div>

            <div className="border-t border-b border-white/[0.08] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
              {skillColumns.map((col) => (
                <div
                  key={col.index}
                  className="py-8 md:px-8 first:md:pl-0 last:md:pr-0 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-3">
                    <span className="font-mono text-xs tabular-nums text-brand-secondary block">
                      {col.index}
                    </span>
                    <h3 className="font-sans font-semibold text-lg text-brand-on-surface">
                      {col.title}
                    </h3>
                    <p className="font-sans text-[15px] text-brand-on-surface-variant leading-relaxed">
                      {col.desc}
                    </p>
                  </div>

                  <p className="font-mono text-xs text-brand-muted pt-4 border-t border-white/[0.06]">
                    {formatTagsLine(col.tags)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* =========================================
              4. EDUCATION LEDGER
             ========================================= */}
          <section id="pengalaman" className="space-y-10 scroll-mt-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end">
              <div className="lg:col-span-6 space-y-2">
                <p className="font-mono text-xs tabular-nums text-brand-secondary">03 · Latar Belakang</p>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-brand-on-surface tracking-tight">
                  Riwayat Pendidikan
                </h2>
              </div>
              <div className="lg:col-span-6">
                <p className="font-sans text-[15px] text-brand-on-surface-variant leading-relaxed lg:text-right">
                  Jejak pembelajaran formal dari pendidikan dasar hingga informatika.
                </p>
              </div>
            </div>

            <ExperienceTimeline experiences={experiences} />
          </section>

          {/* =========================================
              5. STUDIO WORKSPACE EDITOR (ADMIN ONLY)
             ========================================= */}
          <AnimatePresence>
            {isWorkspaceOpen && (
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                id="portfolio-workspace-section"
                className="scroll-mt-24"
              >
                <ProjectManager
                  profile={profile}
                  onUpdateProfile={handleUpdateProfile}
                  onResetDefaults={handleResetDefaults}
                  onLogout={handleAdminLogout}
                  experiences={experiences}
                  onUpdateExperiences={handleUpdateExperiences}
                />
              </motion.section>
            )}
          </AnimatePresence>

          {/* =========================================
              6. CONTACT & COLLABORATION
             ========================================= */}
          <section id="contact" className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 scroll-mt-24">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
              <div className="space-y-3">
                <p className="font-mono text-xs tabular-nums text-brand-secondary">04 · Kontak</p>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-brand-on-surface tracking-tight">
                  {profile.contactTitle || DEFAULT_PROFILE.contactTitle}
                </h2>
                <p className="font-sans text-[15px] text-brand-on-surface-variant leading-relaxed max-w-md">
                  {profile.contactDesc || DEFAULT_PROFILE.contactDesc}
                </p>
              </div>

              <div className="space-y-4 py-4 border-t border-b border-white/[0.08]">
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center gap-3.5 py-1 text-brand-on-surface-variant hover:text-brand-secondary transition-colors duration-150 group"
                >
                  <Mail className="w-4 h-4 text-brand-secondary shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-xs text-brand-muted">Email</span>
                    <span className="font-sans text-sm text-brand-on-surface group-hover:text-brand-secondary font-medium break-all">
                      {profile.email}
                    </span>
                  </div>
                </a>

                <div className="flex items-center gap-3.5 py-1">
                  <Globe className="w-4 h-4 text-brand-secondary shrink-0" />
                  <div>
                    <span className="block text-xs text-brand-muted">Lokasi</span>
                    <span className="font-sans text-sm text-brand-on-surface font-medium">
                      {profile.location}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={profile.github || DEFAULT_PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-md border border-white/10 hover:border-white/25 text-brand-on-surface-variant hover:text-brand-on-surface inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150"
                  aria-label="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                  <span>GitHub</span>
                </a>
                <a
                  href={profile.instagram || DEFAULT_PROFILE.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-md border border-white/10 hover:border-white/25 text-brand-on-surface-variant hover:text-brand-on-surface inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150"
                  aria-label="Instagram Profile"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
                <a
                  href={profile.tiktok || DEFAULT_PROFILE.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-md border border-white/10 hover:border-white/25 text-brand-on-surface-variant hover:text-brand-on-surface inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150"
                  aria-label="TikTok Profile"
                >
                  <Video className="w-4 h-4" />
                  <span>TikTok</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactForm onSendMessage={handleSendMessage} />
            </div>
          </section>

          {/* =========================================
              7. VISITOR REVIEWS FEED (Single-Elevation)
             ========================================= */}
          <section id="messages-log-panel" className="space-y-8 scroll-mt-24">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
              <div className="space-y-1.5">
                <p className="font-mono text-xs tabular-nums text-brand-secondary">
                  05 · Catatan Pengunjung
                </p>
                <h2 className="font-sans font-bold text-2xl text-brand-on-surface tracking-tight">
                  Ulasan & Umpan Balik
                </h2>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {isAdmin && messages.length > 0 && (
                  confirmClearAll ? (
                    <div className="flex items-center gap-2 bg-brand-surface-low border border-white/10 px-3 py-1.5 rounded-md">
                      <span className="text-xs text-brand-on-surface-variant">Hapus semua ulasan?</span>
                      <button
                        type="button"
                        onClick={handleClearAllMessages}
                        className="px-2.5 py-1 text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 rounded cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="px-2 py-1 text-xs text-brand-on-surface-variant hover:text-brand-on-surface cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 rounded-md transition-colors cursor-pointer"
                    >
                      Hapus Semua ({messages.length})
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setShowInboundMessages((prev) => !prev)}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-md border border-white/10 hover:border-white/25 text-brand-on-surface-variant hover:text-brand-on-surface inline-flex items-center gap-2 transition-colors cursor-pointer"
                  id="btn-toggle-inbound-msgs"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-brand-secondary" />
                  <span className="tabular-nums">
                    {showInboundMessages ? `Sembunyikan (${messages.length})` : `Tampilkan Ulasan (${messages.length})`}
                  </span>
                </button>
              </div>
            </div>

            {adminError && (
              <div
                role="alert"
                className="bg-red-500/10 border border-red-400/30 text-red-300 px-4 py-3 rounded-md text-sm"
              >
                {adminError}
              </div>
            )}

            <AnimatePresence>
              {showInboundMessages && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {messages.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-white/10 rounded-xl">
                      <p className="font-sans text-sm text-brand-on-surface-variant">
                        Belum ada ulasan pengunjung. Jadilah yang pertama memberikan masukan melalui formulir di atas.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {messages.map((msg) => (
                        <article
                          key={msg.id}
                          className="bg-brand-surface-low border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between space-y-5"
                        >
                          <div className="space-y-4">
                            {isAdmin && (
                              <div className="flex justify-end">
                                {confirmDeleteMsgId === msg.id ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMessage(msg.id)}
                                      className="px-2.5 py-1 text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 rounded cursor-pointer"
                                    >
                                      Hapus
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteMsgId(null)}
                                      className="px-2 py-1 text-xs text-brand-on-surface-variant hover:text-brand-on-surface cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMsgId(msg.id)}
                                    className="p-1.5 text-brand-muted hover:text-red-300 rounded-md transition-colors cursor-pointer"
                                    aria-label={`Hapus ulasan dari ${msg.name}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            )}

                            <p className="font-sans text-[15px] text-brand-on-surface leading-relaxed whitespace-pre-line">
                              “{msg.message}”
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-brand-surface-container border border-white/10 flex items-center justify-center text-brand-secondary font-semibold text-xs shrink-0">
                                {msg.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-sans font-medium text-sm text-brand-on-surface truncate">
                                  {msg.name}
                                </p>
                                <p className="font-sans text-xs text-brand-muted truncate">
                                  {msg.email}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-xs tabular-nums text-brand-muted shrink-0">
                              {msg.timestamp.split(' - ')[0].split(' · ')[0]}
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </main>

        {/* =========================================
            8. QUIET ARCHITECTURAL FOOTER
           ========================================= */}
        <footer className="border-t border-white/[0.08] py-10 bg-brand-surface">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="font-sans font-semibold text-sm text-brand-on-surface">
                {profile.name}
              </p>
              <p className="font-sans text-xs text-brand-muted">
                © {new Date().getFullYear()} {profile.name} · {profile.location}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm text-brand-on-surface-variant">
              <a
                href={profile.github || DEFAULT_PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-on-surface transition-colors duration-150"
              >
                GitHub
              </a>
              <a
                href={profile.instagram || DEFAULT_PROFILE.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-on-surface transition-colors duration-150"
              >
                Instagram
              </a>
              <a
                href={profile.tiktok || DEFAULT_PROFILE.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-on-surface transition-colors duration-150"
              >
                TikTok
              </a>

              <button
                type="button"
                onClick={handleToggleWorkspace}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                  isWorkspaceOpen
                    ? 'border-brand-secondary/50 text-brand-secondary bg-brand-secondary/10'
                    : 'border-white/10 text-brand-on-surface-variant hover:text-brand-on-surface hover:border-white/25'
                }`}
                id="btn-workspace-toggle"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isWorkspaceOpen ? 'Tutup Editor' : 'Editor Konten'}</span>
              </button>
            </div>
          </div>
        </footer>

        <AnimatePresence>
          {showAdminLogin && (
            <AdminLoginModal
              isOpen={showAdminLogin}
              onClose={() => setShowAdminLogin(false)}
              onLoginSuccess={handleAdminLoginSuccess}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
