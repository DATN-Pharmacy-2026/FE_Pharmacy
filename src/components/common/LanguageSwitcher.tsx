import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Globe } from 'lucide-react';

export const LanguageSwitcher: React.FC = () => {
  const { t, i18n } = useTranslation('common');
  const language = i18n.language?.startsWith('en') ? 'en' : 'vi';

  return (
    <Select value={language} onValueChange={(lng) => i18n.changeLanguage(lng)}>
      <SelectTrigger
        data-testid="language-select"
        aria-label={t('labels.language')}
        className="h-9 w-[148px] gap-2 border-slate-300 bg-white shadow-sm"
      >
        <Globe className="h-4 w-4 text-muted-foreground" />
        <SelectValue placeholder={t('labels.language')} />
      </SelectTrigger>
      <SelectContent align="end" className="border-slate-200 bg-white text-slate-950 shadow-xl">
        <SelectItem data-testid="language-option-vi" value="vi">
          {t('language.vi')}
        </SelectItem>
        <SelectItem data-testid="language-option-en" value="en">
          {t('language.en')}
        </SelectItem>
      </SelectContent>
    </Select>
  );
};
