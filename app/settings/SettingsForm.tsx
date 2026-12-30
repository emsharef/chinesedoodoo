'use client'

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import ConfirmButton from '@/components/ConfirmButton'
import Segmented from '@/components/Segmented'
import ThemePicker from '@/components/ThemePicker'
import { updatePassword } from '@/app/login/actions'
import { resetAccount, toggleDebugMode, updateFontSize, updateLanguage, updateLLMProvider } from './actions'

const LANGUAGES = [
    { value: 'zh-CN', own: '简体中文', label: 'Chinese, simplified' },
    { value: 'zh-TW', own: '繁體中文', label: 'Chinese, traditional' },
    { value: 'ja', own: '日本語', label: 'Japanese' },
    { value: 'ko', own: '한국어', label: 'Korean' },
    { value: 'de', own: 'Deutsch', label: 'German' },
    { value: 'it', own: 'Italiano', label: 'Italian' },
    { value: 'es', own: 'Español', label: 'Spanish' },
]
const SAMPLE = { small: 'text-lg', medium: 'text-[1.4rem]', large: 'text-[1.65rem]', xl: 'text-[2rem]' } as Record<string, string>

export default function SettingsForm(p: { email: string; language: string; fontSize: string; provider: string; debug: boolean; signOut: React.ReactNode }) {
    const router = useRouter()
    const [language, setLanguage] = useState(p.language)
    const [size, setSize] = useState(p.fontSize)
    const [provider, setProvider] = useState(p.provider)
    const [debug, setDebug] = useState(p.debug)
    const [failed, setFailed] = useState(false)
    const [password, savePassword, saving] = useActionState(
        async (_: { error?: string; success?: boolean } | null, form: FormData) => updatePassword(form),
        null as { error?: string; success?: boolean } | null,
    )

    // Show the choice at once; put it back if it can't be saved.
    function save<T>(set: (v: T) => void, before: T, next: T, action: (v: T) => Promise<unknown>) {
        set(next)
        setFailed(false)
        action(next).catch((err) => {
            console.error(err)
            set(before)
            setFailed(true)
        })
    }

    return (
        <>
            {failed && <p role="alert" className="text-retro-primary">That didn’t save. Check your connection and try again.</p>}

            <fieldset>
                <legend className="mb-3 font-serif text-2xl font-semibold">I’m learning</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                    {LANGUAGES.map((l) => (
                        <label key={l.value} className="flex min-h-14 items-center gap-3 rounded-lg border border-retro-line px-4 hover:border-retro-primary has-checked:border-retro-primary has-checked:bg-retro-paper has-focus-visible:outline-3 has-focus-visible:outline-retro-primary">
                            <input type="radio" name="language" checked={language === l.value} onChange={() => save(setLanguage, language, l.value, updateLanguage)} className="size-4 accent-retro-primary" />
                            <span lang={l.value} className="font-serif text-xl">{l.own}</span>
                            <span className="ml-auto text-sm text-retro-muted">{l.label}</span>
                        </label>
                    ))}
                </div>
                <p className="mt-2 text-retro-muted">Each language keeps its own stories, words and progress.</p>
            </fieldset>

            <section className="space-y-5">
                <h2 className="text-2xl">Reading</h2>
                <ThemePicker />
                <Segmented
                    label="Text size"
                    value={size}
                    onChange={(next) => save(setSize, size, next, updateFontSize)}
                    options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }, { value: 'xl', label: 'Largest' }]}
                />
                <p lang={language} className={`font-serif leading-relaxed ${SAMPLE[size]}`}>{language.startsWith('zh') ? '她慢慢抬起手，指着前面。' : language === 'ja' ? '夜でした。だれかが泣きました。' : language === 'ko' ? '문이 천천히 열렸다.' : language === 'de' ? 'Langsam geht die Tür auf.' : language === 'it' ? 'La porta si apre piano.' : 'La puerta se abre despacio.'}</p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl">Account</h2>
                <p>Signed in as {p.email}</p>
                <form action={savePassword} className="space-y-2">
                    <label htmlFor="password" className="block font-semibold">New password</label>
                    <div className="flex flex-wrap gap-2">
                        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={6} className="field min-w-52 flex-1" />
                        <button disabled={saving} className="btn btn-quiet">{saving ? 'Changing…' : 'Change password'}</button>
                    </div>
                    <p role="status" className={password?.error ? 'text-retro-primary' : 'text-retro-muted'}>{password?.error ?? (password?.success ? 'Password changed.' : 'At least 6 characters.')}</p>
                </form>
                {p.signOut}
            </section>

            <details>
                <summary className="min-h-11 content-center font-serif text-xl font-semibold">Advanced</summary>
                <div className="space-y-6 pt-3">
                    <Segmented label="Stories written by" value={provider} onChange={(next) => save(setProvider, provider, next, updateLLMProvider)} options={[{ value: 'anthropic', label: 'Claude' }, { value: 'openai', label: 'GPT' }]} />
                    <label className="flex min-h-11 items-center gap-3">
                        <input type="checkbox" checked={debug} onChange={(e) => save(setDebug, debug, e.target.checked, toggleDebugMode)} className="size-5 accent-retro-primary" />
                        Keep the writing instructions with each story
                    </label>
                    <ConfirmButton
                        label="Erase all my stories and words"
                        question="Erase every story, word and practice record, in every language? This can’t be undone."
                        confirm="Erase everything"
                        onConfirm={async () => { await resetAccount(); router.push('/') }}
                    />
                </div>
            </details>
        </>
    )
}
