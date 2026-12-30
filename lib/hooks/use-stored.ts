import { useCallback, useSyncExternalStore } from 'react'

const EVENT = 'stored-change'
function subscribe(onChange: () => void) {
    window.addEventListener(EVENT, onChange)
    window.addEventListener('storage', onChange)
    return () => {
        window.removeEventListener(EVENT, onChange)
        window.removeEventListener('storage', onChange)
    }
}

// A small preference kept in this browser.
export function useStored<T extends string>(key: string, fallback: T): [T, (value: T) => void] {
    const value = useSyncExternalStore(subscribe, () => (localStorage.getItem(key) as T | null) ?? fallback, () => fallback)
    const set = useCallback(
        (next: T) => {
            localStorage.setItem(key, next)
            window.dispatchEvent(new Event(EVENT))
        },
        [key],
    )
    return [value, set]
}
