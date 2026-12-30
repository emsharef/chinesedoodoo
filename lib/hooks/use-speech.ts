import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

const TAGS: Record<string, string> = { ja: 'ja-JP', ko: 'ko-KR', de: 'de-DE', it: 'it-IT', es: 'es-ES' }
const norm = (tag: string) => tag.replace('_', '-').toLowerCase()

function voiceFor(tag: string) {
    const voices = window.speechSynthesis.getVoices()
    return voices.find((v) => norm(v.lang) === norm(tag)) ?? voices.find((v) => norm(v.lang).startsWith(tag.slice(0, 2)))
}

function subscribe(onChange: () => void) {
    if (!('speechSynthesis' in window)) return () => {}
    window.speechSynthesis.addEventListener('voiceschanged', onChange)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onChange)
}

// Reads aloud with the device's own voices. `supported` is false when the
// device has no voice for the language.
export function useSpeech(language: string) {
    const tag = TAGS[language] ?? language
    const supported = useSyncExternalStore(subscribe, () => 'speechSynthesis' in window && !!voiceFor(tag), () => false)
    const [line, setLine] = useState<number | null>(null)
    const run = useRef(0) // stops callbacks from a cancelled reading

    const say = useCallback(
        (text: string, onEnd?: () => void) => {
            const utterance = new SpeechSynthesisUtterance(text)
            utterance.lang = tag
            utterance.voice = voiceFor(tag) ?? null
            utterance.rate = 0.85
            if (onEnd) utterance.onend = utterance.onerror = onEnd
            window.speechSynthesis.speak(utterance)
        },
        [tag],
    )

    const stop = useCallback(() => {
        run.current++
        setLine(null)
        if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }, [])

    const speak = useCallback((text: string) => { stop(); say(text) }, [say, stop])

    const readFrom = useCallback(
        (lines: string[], start: number) => {
            stop()
            const mine = run.current
            const next = (i: number) => {
                if (run.current !== mine) return
                if (i >= lines.length) return setLine(null)
                setLine(i)
                say(lines[i], () => next(i + 1))
            }
            next(start)
        },
        [say, stop],
    )

    useEffect(() => stop, [stop])
    return { supported, line, speak, readFrom, stop }
}
