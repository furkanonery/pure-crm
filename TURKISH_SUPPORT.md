# Turkish Language Support (Türkçe Dil Desteği)

Turkish language support has been added to the Pure CRM application for both backend and frontend.

## Backend (Django)

### Configuration
- Turkish language is configured in `backend/crm/settings.py`
- Locale middleware is enabled to automatically detect language from browser settings
- Translation files are stored in `backend/locale/tr/LC_MESSAGES/`

### Using Translations in Django

```python
from django.utils.translation import gettext_lazy as _

# In models
class Customer(models.Model):
    name = models.CharField(_('Name'), max_length=200)
    email = models.EmailField(_('Email'))

# In views or serializers
error_message = _('Customer not found')
```

### Compiling Translations

To compile .po files to .mo files:

```bash
cd backend
python manage.py compilemessages -l tr
```

## Frontend (Next.js)

### Configuration
- `next-intl` library is used for internationalization
- Supported locales: English (en) and Turkish (tr)
- Default locale: English

### Translation Files
- English messages: `frontend/messages/en.json`
- Turkish messages: `frontend/messages/tr.json`

### Using Translations in React Components

```typescript
'use client'

import { useTranslations } from 'next-intl'

export function MyComponent() {
  const t = useTranslations()
  
  return (
    <h1>{t('common.save')}</h1>  // Displays "Save" or "Kaydet"
  )
}
```

### Language Switcher

A language switcher component is available at `frontend/src/components/language-switcher.tsx`. Add it to your layout:

```tsx
import { LanguageSwitcher } from '@/components/language-switcher'

export function Header() {
  return (
    <div>
      <LanguageSwitcher />
    </div>
  )
}
```

## Adding More Translations

### Backend

1. Add strings with `_()` wrapper in your code
2. Run: `python manage.py makemessages -l tr`
3. Edit `backend/locale/tr/LC_MESSAGES/django.po`
4. Compile: `python manage.py compilemessages -l tr`

### Frontend

1. Add new key-value pairs to `frontend/messages/en.json` and `frontend/messages/tr.json`
2. Use with: `const t = useTranslations(); t('new.key')`

## Supported Languages

- 🇬🇧 English (en)
- 🇹🇷 Turkish (tr)

To add more languages, follow the same structure in both backend and frontend.

## API Response Handling

When making API calls, the backend will return error messages in the user's preferred language based on Django's LANGUAGE_CODE setting or the Accept-Language header.

## Database Considerations

No database schema changes are required for translations. All translations are file-based and don't require migration.
