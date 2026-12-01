import { MessageCircle } from 'lucide-react';
import type { Language } from '../types';
import { getTranslations } from '../i18n/translations';

interface WhatsAppButtonProps {
  lang: Language;
  phone?: string;
}

export function WhatsAppButton({ lang, phone = '+573159507623' }: WhatsAppButtonProps) {
  const t = getTranslations(lang);
  const waDigits = phone.replace(/[^0-9]/g, '') || '573159507623';
  const href = `https://wa.me/${waDigits}?text=${encodeURIComponent(t.whatsapp.prefill)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${t.whatsapp.label} (${phone})`}
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white shadow-lg border border-white/20 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e1065]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">{t.whatsapp.label}</span>
    </a>
  );
}
