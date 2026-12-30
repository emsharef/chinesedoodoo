'use client'

import { useSyncExternalStore } from 'react'
import Segmented from '@/components/Segmented'

type Theme = 'auto' | 'light' | 'dark'

function subscribe(onChange: () => void) {
    const watch = new MutationObserver(onChange)
    watch.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => watch.disconnect()
}

function setTheme(theme: Theme) {
    // A cookie, so the server can draw the first paint in the right colours.
    document.cookie = `theme=${theme}; path=/; max-age=31536000; samesite=lax`
    if (theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
}

export default function ThemePicker() {
    const theme = useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme as Theme) ?? 'auto', () => 'auto' as Theme)
    return (
        <Segmented<Theme>
            label="Colours"
            value={theme}
            onChange={setTheme}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
        />
    )
}
