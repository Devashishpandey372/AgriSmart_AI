import { useEffect, useState } from 'react';
import { FiGlobe } from 'react-icons/fi';

export default function LanguageSwitch({ onChange }) {
  const [lang, setLang] = useState(() => localStorage.getItem('agrismart_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('agrismart_lang', lang);
    if (onChange) {
      onChange(lang);
    }
  }, [lang, onChange]);

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      title="Language preference (Full i18next translation arrives in Phase 6)"
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-agri-primary/40 hover:bg-agri-secondary/40 hover:text-agri-primary"
    >
      <FiGlobe className="h-3.5 w-3.5 text-agri-primary" />
      <span>{lang === 'en' ? 'EN | हिंदी' : 'हिंदी | EN'}</span>
    </button>
  );
}
